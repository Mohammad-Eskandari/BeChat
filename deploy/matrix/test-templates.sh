#!/bin/sh
set -eu

source_dir="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
scratch="$(mktemp -d)"
project="bechat-layout-test-$(openssl rand -hex 6)"

compose() {
    docker compose --project-name "$project" -f "$scratch/compose.yml" "$@"
}

cleanup() {
    docker rm -f "$project-proxy" >/dev/null 2>&1 || :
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

# Exercise the exact route blocks over loopback HTTP. The TLS listener and files
# remain owner review items. This step uses no certificate or ACME account.
sed -e 's/listen 443 ssl;/listen 8080;/' \
    -e '/^[[:space:]]*ssl_/d' \
    -e 's/server 127.0.0.1:8008;/server synapse:8008;/' \
    -e 's@/etc/nginx/bechat/qualification-location.conf@/etc/nginx/qualification-location.conf@' \
    "$source_dir/nginx.conf.example" "$source_dir/qualification.conf.example" > "$scratch/nginx.conf"
docker run -d --name "$project-proxy" --network "${project}_private" \
    --publish 127.0.0.1::8080 \
    --mount "type=bind,source=$scratch/nginx.conf,target=/etc/nginx/conf.d/default.conf,readonly" \
    --mount "type=bind,source=$source_dir/qualification-location.conf,target=/etc/nginx/qualification-location.conf,readonly" \
    nginx:1.31.11-alpine >/dev/null
bound="$(docker port "$project-proxy" 8080/tcp)"
url="http://$bound"
marker="$url/bechat-qualification/https"

curl -fsS --retry 8 --retry-connrefused --retry-delay 1 --max-time 5 \
    -H 'Host: qualifier.example.invalid' -D "$scratch/headers" "$marker" > "$scratch/marker"
test "$(cat "$scratch/marker")" = bechat-qualification-v1
grep -qi '^Cache-Control: no-store' "$scratch/headers"
test "$(curl -sS --max-time 5 -o /dev/null -w '%{http_code}' -H 'Host: qualifier.example.invalid' "$marker?x=1")" = 400
test "$(curl -sS --max-time 5 -o /dev/null -w '%{http_code}' -H 'Host: qualifier.example.invalid' -H 'Cookie: fixture=1' "$marker")" = 400
test "$(curl -sS --max-time 5 -o /dev/null -w '%{http_code}' -H 'Host: qualifier.example.invalid' -X POST "$marker")" = 405

curl -fsS --max-time 5 -H 'Host: replace-me.example.invalid' "$url/_matrix/client/versions" > "$scratch/versions"
grep -q '"v1.11"' "$scratch/versions"
for path in /_synapse/admin/v1/register /_matrix/client/v3/register /_matrix/client/v3/createRoom \
    /_matrix/federation/v1/version /_matrix/media/v3/download/example/fixture; do
    code="$(curl -sS --max-time 5 -o /dev/null -w '%{http_code}' -H 'Host: replace-me.example.invalid' "$url$path")"
    test "$code" = 404
done
echo 'Loopback deployment templates passed.'
