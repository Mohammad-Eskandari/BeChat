#!/bin/sh
set -eu

source_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
scratch="$(mktemp -d)"
project="bechat-layout-test-$(openssl rand -hex 6)"

compose() {
    docker compose --project-name "$project" -f "$scratch/compose.yml" "$@"
}

cleanup() {
    docker rm -f "$project-gateway" "$project-proxy" >/dev/null 2>&1 || :
    compose down --volumes >/dev/null 2>&1 || :
    rm -r -- "$scratch"
}
trap cleanup EXIT

cp "$source_dir/compose.yml.example" "$scratch/compose.yml"
cp "$source_dir/init-db.sh" "$scratch/"
mkdir -m 700 "$scratch/runtime"
openssl rand -hex 32 > "$scratch/runtime/postgres-root.txt"
openssl rand -hex 32 > "$scratch/runtime/synapse-db.txt"
db_password="$(cat "$scratch/runtime/synapse-db.txt")"
sed "s/REPLACE_WITH_THE_LOCAL_SYNAPSE_DB_SECRET/$db_password/" \
    "$source_dir/homeserver.yaml.example" > "$scratch/runtime/homeserver.yaml"
chmod 644 "$scratch/runtime/"*

compose config --quiet
if ! compose up -d --wait; then
    compose logs --no-color --tail=35
    exit 1
fi

role="$(compose exec -T postgres psql -U postgres -d synapse -XAt -c \
    "SELECT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole FROM pg_roles WHERE rolname='synapse'")"
test "$role" = t

# The disposable CA material exists only in this test directory. Both names
# terminate on the personal-host proxy. The gateway gets only a stream config.
openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
    -subj '/CN=bechat-template-fixture' \
    -addext 'subjectAltName=DNS:replace-me.example.invalid,DNS:qualifier.example.invalid' \
    -keyout "$scratch/key.pem" -out "$scratch/cert.pem" 2>/dev/null
lab_subnet="$(docker network inspect --format '{{(index .IPAM.Config 0).Subnet}}' "${project}_private")"
sed -e 's/listen 192.0.2.20:8443 ssl proxy_protocol;/listen 8443 ssl proxy_protocol;/' \
    -e "s@set_real_ip_from 192.0.2.11;@set_real_ip_from $lab_subnet;@" \
    -e 's/server 127.0.0.1:8008;/server synapse:8008;/' \
    -e 's@/etc/bechat/\(qualification-\)\?tls/fullchain.pem@/etc/nginx/fixture/cert.pem@' \
    -e 's@/etc/bechat/\(qualification-\)\?tls/privkey.pem@/etc/nginx/fixture/key.pem@' \
    -e 's@/etc/nginx/bechat/qualification-location.conf@/etc/nginx/qualification-location.conf@' \
    "$source_dir/nginx.conf.example" "$source_dir/qualification.conf.example" > "$scratch/nginx.conf"
docker run -d --name "$project-proxy" --network "${project}_private" \
    --network-alias personal \
    --mount "type=bind,source=$scratch/nginx.conf,target=/etc/nginx/conf.d/default.conf,readonly" \
    --mount "type=bind,source=$source_dir/qualification-location.conf,target=/etc/nginx/qualification-location.conf,readonly" \
    --mount "type=bind,source=$scratch/cert.pem,target=/etc/nginx/fixture/cert.pem,readonly" \
    --mount "type=bind,source=$scratch/key.pem,target=/etc/nginx/fixture/key.pem,readonly" \
    nginx:1.31.11-alpine >/dev/null

{
    printf 'events {}\nstream {\n'
    sed -e 's/192.0.2.10:443/443/' -e 's/192.0.2.20:8443/personal:8443/' "$source_dir/gateway-stream.conf.example"
    printf '}\n'
} > "$scratch/gateway.conf"
docker run -d --name "$project-gateway" --network "${project}_private" \
    --publish 127.0.0.1::443 \
    --mount "type=bind,source=$scratch/gateway.conf,target=/etc/nginx/nginx.conf,readonly" \
    nginx:1.31.11-alpine >/dev/null
bound="$(docker port "$project-gateway" 443/tcp)"
port="${bound##*:}"
marker="https://qualifier.example.invalid:$port/bechat-qualification/https"
matrix="https://replace-me.example.invalid:$port"

https() {
    curl --noproxy '*' --cacert "$scratch/cert.pem" \
        --resolve "qualifier.example.invalid:$port:127.0.0.1" \
        --resolve "replace-me.example.invalid:$port:127.0.0.1" "$@"
}

https -fsS --retry 8 --retry-connrefused --retry-delay 1 --max-time 5 \
    -D "$scratch/headers" "$marker" > "$scratch/marker"
test "$(cat "$scratch/marker")" = bechat-qualification-v1
grep -qi '^Cache-Control: no-store' "$scratch/headers"
test "$(https -sS --max-time 5 -o /dev/null -w '%{http_code}' "$marker?x=1")" = 400
test "$(https -sS --max-time 5 -o /dev/null -w '%{http_code}' -H 'Cookie: fixture=1' "$marker")" = 400
test "$(https -sS --max-time 5 -o /dev/null -w '%{http_code}' -X POST "$marker")" = 405

https -fsS --max-time 5 "$matrix/_matrix/client/versions" > "$scratch/versions"
grep -q '"v1.11"' "$scratch/versions"
for path in /_synapse/admin/v1/register /_matrix/client/v3/register /_matrix/client/v3/createRoom \
    /_matrix/federation/v1/version /_matrix/media/v3/download/example/fixture; do
    code="$(https -sS --max-time 5 -o /dev/null -w '%{http_code}' "$matrix$path")"
    test "$code" = 404
done
echo 'Loopback TLS passthrough and personal-host routes passed.'
