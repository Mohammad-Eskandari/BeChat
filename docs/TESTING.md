# Testing

Use Node.js 24 and the committed npm lockfile.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run build:pages
npx playwright install chromium webkit
npm run test:e2e
npm audit
npm exec -- prettier --check .
```

On Linux CI, use `npx playwright install --with-deps chromium webkit`. If Chromium downloads are unavailable locally, set `BECHAT_CHROMIUM_CHANNEL` to `msedge` or `chrome` when that browser is installed. PowerShell example:

```powershell
$env:BECHAT_CHROMIUM_CHANNEL = 'msedge'
npm run test:e2e
```

Vitest covers routes, theme and language switching, calendar calculations, repository behavior, persistence, and fallback on storage denial. Playwright runs both build targets on desktop Chromium and iPhone-sized WebKit. It covers chat interactions, layout direction, settings, call previews, assets, manifest and worker scope, direct links and refresh, offline reopening, same-origin diagnostics, reconnection, and a waiting worker revision. The Pages fixture serves static files without an SPA rewrite. On mobile WebKit a regression test simulates a shorter visual viewport for keyboard layout.

After publication, verify the HTTPS response, fragment routes and refresh, icons and worker scope, Settings version and commit, same-origin probe, and offline reopening from a cold browser tab after warming the cache. Record the test network and engine. Test updates across actual hosted revisions separately.

## Preparation checks on develop

Open Settings → Authentication demo, or use `/auth-demo` in the root build and `/BeChat/#/auth-demo` in the Pages fixture. This screen uses fictional selections without editable credentials. Unit tests cover visibility, loading, authentication failure, and unauthorized access. The browser matrix verifies simulated sign-in, session expiry, logout cancel/confirmation, route reload and state reset, continued access to fictional chat, and dark Persian RTL offline reopening on both build targets.

The backend checker is a development-only entry with an empty approval registry. Its tests use synthetic adapters and replace fetch locally to verify a fixed no-credentials request, bounded timing, error classification, and an independent reconnect run. Use the [checker procedure](BACKEND_QUALIFICATION.md#isolated-checker-contract) only for owner-approved eligible origins.

The Cloudflare transport package uses Wrangler's local Workerd harness, a real D1 migration and loopback HTTP and WebSocket requests. Run it independently of the frontend.

```sh
npm --prefix tools/cloudflare-poc ci
npm --prefix tools/cloudflare-poc run typecheck
npm --prefix tools/cloudflare-poc test
```

The five tests verify unauthorized requests and socket upgrades, the single-room fixed-payload contract, concurrent duplicate and conflicting writes, live delivery to both seats, abrupt socket loss with object eviction and replay, and bounded history pagination. A separate manual run wrote an HTTP 201 fixture as one seat and read the row as the second seat after restarting Wrangler from persisted D1 state. These checks cover transport only. Hosted quotas and hibernation behavior, production authentication, encryption, and iPhone backend connectivity require separate verification. [Local reproduction](../tools/cloudflare-poc/README.md)

### Matrix and deployment templates

The loopback-only Matrix lab checks two fictional identities on Chromium and WebKit. Install its separate lockfile and browser tools with the [lab commands](../tools/matrix-poc/README.md). Its eight scenarios cover account and room access, SAS verification, both directions of encrypted text and transaction retry, long-poll reconnect, key-backup recovery, same-event processing and rejection of copied ciphertext under a different event identity, device revocation and key rotation, and inspection of PostgreSQL event storage.

The December 16 CI run passed all eight scenarios on both browsers. It also passed the TLS passthrough smoke test, which verifies that the personal-host fixture serves HTTPS through the gateway and that internal and provisioning routes stay blocked. The local Windows Docker engine was unavailable, so these checks ran on GitHub's isolated Linux runners. The replay case passes at the lab's plaintext presentation boundary. Production qualification still requires complete ratchet-index-level replay handling. [Matrix CI results](https://github.com/Mohammad-Eskandari/BeChat/actions/runs/49739284663) · [Replay investigation](SECURITY.md#matrix-lab-replay-investigation)

The lab's ninth scenario passed on Chromium and WebKit using synthetic bytes in a separate persistent browser profile. It checks concurrent same-fingerprint decisions from two pages, persistence across reload and clean browser restart, the first-observation boundary after the guard store is deleted, and rejection when the database schema is unusable. Matrix crypto-store concurrency, independent session-and-index enforcement, and replay-state recovery after complete browser storage loss remain unqualified. [Expanded Matrix CI results](https://github.com/Mohammad-Eskandari/BeChat/actions/runs/49756337393) · [Lifecycle qualification](MATRIX_REPLAY_QUALIFICATION.md#lifecycle-and-acceptance-evidence)

## Physical device checks

The owner reported **22/22 passes** for the listed frontend checks on v0.1.1 across both physical iPhones. Playwright coverage is separate. Cross-version updates, backend eligibility and backend connectivity remain unverified. [Physical iPhone evidence](IPHONE_TESTING.md) · [Playwright browser coverage](https://playwright.dev/docs/browsers)
