# Local Matrix lab

This package is isolated from the frontend and both production bundles. It runs Synapse 1.167.0, PostgreSQL 17.12 and Matrix JS SDK 45.2.0 with Rust/WASM crypto 18.9.2. The browser harness runs on secure loopback in two isolated browser contexts. Credentials and recovery material are generated for the test. The browser keeps them in test memory. The SDK uses its browser IndexedDB crypto store.

Run with Node 24, Docker Engine in Linux-container mode, and Docker Compose.

```sh
npm --prefix tools/matrix-poc ci
npm --prefix tools/matrix-poc exec -- playwright install chromium webkit
npm --prefix tools/matrix-poc run typecheck
npm --prefix tools/matrix-poc audit
npm --prefix tools/matrix-poc test
```

By default the lab launches Chromium. Set `BECHAT_MATRIX_BROWSER=webkit` to run WebKit and optionally select an installed Chromium-family browser with `BECHAT_CHROMIUM_CHANNEL=msedge`. The branch-only Matrix CI runs both engines on disposable Linux runners.

The test uses ports 8418 and 8419 on `127.0.0.1`, starts its own uniquely named Compose project and removes only that project's generated volumes on exit. The PostgreSQL port remains internal. The generated Compose settings are ignored in `.local/`. The lab uses a reserved `.test` server name, disabled public registration and a private non-federated room. The automated test provisions exactly two ordinary users via Synapse's local shared-secret mechanism. Logs and results should contain only synthetic references.

For manual Compose configuration validation without an active engine, run these from this directory.

```sh
npm run prepare:local
docker compose --env-file .local/stack.env config --quiet
```

The browser test requires port 8418 to be free. The separate `npm run up` and `npm run down` commands manage a persistent manual lab at that port if needed. Its generated Docker volumes are retained after `down`. Keep Docker image pulls, fixture runs and database inspection local to the test environment.

The suite exercises built-in denial of anonymous reads, public signup and an invitee's pre-join send, user-to-user SAS comparison and cross-signing trust, two-way ciphertext delivery, transaction retry, long-poll reconnection, a fresh-browser key-backup restore, token revocation and PostgreSQL event-row inspection for fixed plaintext markers. The browser checks that the original event can be processed again and that an in-memory replay fixture with identical ciphertext and a different event ID cannot expose plaintext through the lab's presentation guard. The original is decrypted successfully by the same browser first. The replay guard is scoped to the lab and exact ciphertext copies. [Replay finding and production gate](../../docs/SECURITY.md#matrix-lab-replay-investigation)

The deployment smoke test runs the gateway and the personal-host proxy in isolated local containers. On Linux, run `sh deploy/matrix/test-templates.sh` from the repository root. See the production approval boundaries separately. [Deployment](../../docs/MATRIX_DEPLOYMENT.md) · [Adapter design](../../docs/MATRIX_CHAT_ADAPTER.md) · [Synapse release](https://github.com/element-hq/synapse/releases/tag/v1.167.0) · [PostgreSQL versions](https://www.postgresql.org/support/versioning/) · [SDK release](https://github.com/matrix-org/matrix-js-sdk/releases/tag/v45.2.0)
