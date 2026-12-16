# Self-hosted Matrix deployment proposal

The owner's selected topology uses the shared GPU Linux server's static public IP in Iran as the TCP gateway. The owner-controlled personal Linux computer hosts the private PWA, terminates HTTPS, and runs Synapse, PostgreSQL and private media storage. The Windows computer is the development workstation. The two Linux hosts are intended to communicate over the building LAN. This proposal is for owner review before host access or deployment. [Loopback lab](../tools/matrix-poc/README.md)

## Selected topology

```mermaid
flowchart LR
    Phones["iPhone PWAs"] -->|"TLS over public TCP 443"| Gateway["Shared GPU server · TCP gateway"]
    Gateway -->|"Unterminated TLS over LAN TCP 8443"| Edge["Personal Linux · Nginx / HTTPS / private PWA"]
    Edge -->|"Loopback TCP 8008"| Synapse["Synapse"]
    Synapse -->|"Private bridge TCP 5432"| DB["PostgreSQL"]
    Synapse --> Media["Private media volume"]
```

The gateway keeps the forwarding configuration and its own logs only. The TLS keys, site build, Matrix state, database, media and backups belong on owner-controlled equipment. The gateway can observe traffic timing and volume and affect reachability. Browsers validate the certificate presented by the personal host. Keep gateway permissions, existing GPU services and building policy part of the review. The preparation uses existing infrastructure with zero additional subscriptions.

Plan for one Synapse process, one PostgreSQL database and no federation. An initial sizing estimate for two people is **2 spare vCPUs, 4 GB available RAM, and 20 GB free SSD space** with a separate backup location. Verify the estimate against concurrent workloads, available disk, storage growth and a synthetic soak. Confirm the public IP routing, ownership of ports 80 and 443, a stable personal-host LAN address and network segmentation before accepting the design.

## Read-only personal Linux inspection

The owner can run these commands on the personal computer. Use the existing account and report missing commands as missing. Review the output privately before sharing it because it can reveal internal addresses, interfaces and unrelated services.

```sh
cat /etc/os-release
uname -m
uname -r
nproc
free -h
df -hT / /var
lsblk -o NAME,TYPE,SIZE,FSTYPE,MOUNTPOINTS
ip -br address
ip route show
ip -6 route show
ss -lntup
command -v docker nginx certbot nft ufw
docker --version
docker compose version
docker ps --format '{{.Names}} {{.Ports}}'
nginx -V
systemctl is-enabled docker nginx
systemctl is-active docker nginx
systemctl list-timers --all
timedatectl status
```

For the installed firewall manager, an owner with administrative privileges can also read the current rules with `sudo nft list ruleset` or `sudo ufw status verbose`. After learning the gateway LAN IP, `ip route get <gateway-LAN-IP>` inspects the route without sending a probe. Report the selected interface, route source, listener conflicts, ability to reserve the personal-host LAN address, and spare resources. Confirm the intended GPU gateway binding and building LAN permission separately.

## Routing, ports, and media

- The [gateway stream template](../deploy/matrix/gateway-stream.conf.example) goes inside Nginx's top-level `stream` context on the GPU server. Map public TCP 443 to personal-host LAN TCP 8443. Verify Nginx's stream module, available listener and binding after inspection. Keep GPU traffic and administrator access separate. If the LAN cannot enforce source isolation, qualify a dedicated authenticated point-to-point link between the two Linux hosts and bind the same forwarding flow to that link. [Nginx stream forwarding](https://nginx.org/en/docs/stream/ngx_stream_proxy_module.html)
- The [personal-host Nginx template](../deploy/matrix/nginx.conf.example) terminates HTTPS on the LAN address, serves the private PWA, and proxies Matrix to loopback. Restrict 8443 to the gateway's LAN source. Its PROXY protocol preface conveys the original client address. Configure `set_real_ip_from` for exactly the trusted gateway and reject access to the listener from other LAN sources at the network boundary. Generate `X-Forwarded-For` and `X-Forwarded-Proto` at the personal proxy and leave Synapse's `x_forwarded` confined to that proxy path. [Nginx real IP handling](https://nginx.org/en/docs/http/ngx_http_realip_module.html) · [Synapse reverse proxy](https://element-hq.github.io/synapse/latest/reverse_proxy.html)
- The [Compose template](../deploy/matrix/compose.yml.example) runs on the personal host. It binds Synapse TCP 8008 to loopback and keeps PostgreSQL TCP 5432 on the private bridge. The [bootstrap script](../deploy/matrix/init-db.sh) creates a non-superuser database role. Prepare independent generated passwords and the reviewed [homeserver configuration](../deploy/matrix/homeserver.yaml.example) under the ignored `deploy/matrix/runtime/` directory. Review required container read permissions, the policy module, logs and backups before adoption. Keep federation 8448, Docker, the database, and provisioning/admin endpoints outside the public routing policy.
- Preserve percent-encoded Matrix paths and allow enough read time for `/sync` long polls. Serve the PWA and API on the same dedicated origin with a header-based CSP, restricted navigation caching and uncached authenticated API and media responses. Verify WASM on the final policy and the two-account admission rules before operating a private instance.
- Store media in a dedicated non-public Synapse volume and use the authenticated Matrix client media endpoints. Deny legacy public media and remote media fetching. Matrix authenticated media validates a session. If the product requires room-scoped object grants, enforce that policy explicitly before enabling upload. Use the Matrix encrypted attachment format, leave metadata out of plaintext, and serve decrypted media only from short-lived local blob URLs. The lab tests text only. [Authenticated media](https://element-hq.github.io/synapse/latest/upgrade.html) · [Matrix encrypted attachments](https://spec.matrix.org/latest/client-server-api/#sending-encrypted-attachments)

## Choosing the HTTPS origin

| Option                                                      | Benefits                                                                                                                        | Qualification                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A stable free DNS hostname with a public CA certificate** | No purchased domain required. A stable DNS name is the better candidate for browser install identity, future passkeys and OIDC. | Duck DNS is a candidate free hostname provider. Confirm Iranian operator eligibility, continuity, activation and the permitted ACME challenge. No-IP Free requires manual confirmation every 30 days, which creates avoidable downtime for a permanent identity. Obtain approval before claiming a name. Keep the Matrix `server_name` separate from `public_baseurl` in the design. Treat `server_name` as permanent once real IDs exist. [Duck DNS FAQ](https://www.duckdns.org/faq.jsp) · [No-IP expiry](https://www.noip.com/support/knowledgebase/why-is-my-hostname-pending-deletion) · [Synapse configuration](https://element-hq.github.io/synapse/latest/usage/configuration/config_documentation.html#server_name) |
| **A publicly trusted IP certificate on the static address** | Removes the free DNS provider dependency for the first HTTPS connectivity test.                                                 | Let's Encrypt IP certificates use the `shortlived` profile and last 160 hours. Check the current ACME client, supported IP identifier challenges, inbound reachability from CA validators and automatic reload after renewal. DNS-01 does not validate an IP identifier. Treat iOS acceptance, IP-origin installation, continuity and the eventual WebAuthn RP ID as separate checks. Prefer a durable DNS name before real enrollment. [Let's Encrypt IP certificates](https://letsencrypt.org/2026/01/15/6day-and-ip-general-availability) · [ACME for IP identifiers](https://www.rfc-editor.org/rfc/rfc8738.html) · [WebAuthn RP ID](https://www.w3.org/TR/webauthn-3/#relying-party-identifier)                         |

Review current CA and DNS terms for this operator. ISRG explains that it provides services in sanctioned territories where permitted under applicable authorizations. That general position leaves exact eligibility, certificate validation from outside Iran and real iPhone trust to establish. Once approved, use unattended ACME renewal and a reload hook, test renewal and alert promptly on failure or a short expiry window. An IP certificate's short life makes an unrehearsed renewal path a release blocker. This review used public documentation and requested no hostname or certificate. [ISRG subscriber agreement update](https://community.letsencrypt.org/t/updating-the-let-s-encrypt-subscriber-agreement-to-v1-8/248355) · [Let's Encrypt repository](https://letsencrypt.org/repository/)

Keep the ACME client, account material, certificate and private key on the personal host. If DNS-01 is supported by the selected hostname provider, validation requires no public TCP 80 listener. For approved HTTP-01 validation, forward gateway public TCP 80 to the [personal ACME webroot](../deploy/matrix/personal-acme.conf.example) on LAN TCP 8080. That listener serves only the challenge path. Keep its firewall source restricted to the gateway and validate renewal and personal Nginx reload before relying on it.

## Synthetic connectivity

After the owner approves an exact origin, use the [qualification virtual host](../deploy/matrix/qualification.conf.example) with its [constant marker handler](../deploy/matrix/qualification-location.conf). It accepts a GET with no query, cookies or authorization and returns `bechat-qualification-v1` with `Cache-Control: no-store`. Use a separate approved HTTPS origin for the checker if testing in a browser. Configure its exact allowed origin, omit credentials, and keep access logging off. Use the [existing checker protocol](BACKEND_QUALIFICATION.md#isolated-checker-contract). Matrix sync uses long-poll HTTPS, so the echo WebSocket can stay disabled. Follow the first marker test with a separately approved synthetic Synapse sync and reconnect trial.

Record HTTPS status and latency, transport timeout, iOS/Safari conditions, and reconnect behavior from each iPhone on Wi-Fi and mobile data, without VPN. Repeat on a different day. Verify standalone launch, sleep and resume, account/session boundaries, logout, upgrade, and key recovery on the final origin before any real content. Frontend Pages evidence remains recorded independently. [Physical iPhone evidence](IPHONE_TESTING.md)

## Backup, service recovery, and updates

- Use a private, least-privilege PostgreSQL role and locale `C` with UTF-8. Preserve PostgreSQL, the same-point media volume, Synapse configuration and signing key, the release build and routing configuration. Store encrypted backups off the serving host, for example on the owner-controlled Windows machine. Keep recovery credentials separate. The Synapse signing key and database backup carry sensitive metadata, and the media backup contains ciphertext if the attachment gate is implemented. [Synapse PostgreSQL guide](https://element-hq.github.io/synapse/latest/postgres.html) · [PostgreSQL backup](https://www.postgresql.org/docs/17/backup.html)
- Use a coordinated maintenance window or a documented consistent snapshot. Test restoring a `pg_dump -Fc` archive with `pg_restore --exit-on-error`, restoring matching media and signing files, booting on an isolated network with the original Matrix server identity, and checking a historical encrypted event. Restore the client-side Matrix recovery key separately. Losing all client keys and backups can make server-restored history unreadable.
- Pin exact image versions and record architecture-specific image digests on adoption. Verify upstream advisories and apply supported patches for Linux, Docker, the proxy, Synapse, PostgreSQL, the browser SDK, WASM and web builds. Rehearse upgrades against a restored snapshot and account for Synapse database migrations before designing rollback. If a rollback requires an earlier schema, revert from a verified consistent backup and document the recoverable data boundary.
- Verify startup order from a cold restart. Personal networking and the stable LAN address must be available before the HTTPS listener binds. Start Docker and PostgreSQL, wait for the database before Synapse, check the loopback versions endpoint, then verify the gateway-to-personal path. Test recovery from either host rebooting and from LAN loss. Set up independent readiness, free disk, certificate expiry, backup age and service checks without third-party diagnostic collection. Keep logs short and local and exclude authorization headers, message content and sensitive filenames.
