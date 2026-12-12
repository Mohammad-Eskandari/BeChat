# Local Cloudflare transport experiment

This standalone Wrangler package runs a Worker, D1 and a SQLite-backed Durable Object on the development machine. It uses two public fixture tokens and one room. No account is needed. The launcher binds to `127.0.0.1`, uses explicit local commands and disables Wrangler metrics. The Worker requires both the local marker and the loopback HTTP URL. The Wrangler configuration has no published routes or remote bindings. Both BeChat builds exclude this package.

```sh
npm --prefix tools/cloudflare-poc ci
npm --prefix tools/cloudflare-poc run typecheck
npm --prefix tools/cloudflare-poc test
npm --prefix tools/cloudflare-poc run dev
```

Tests use the pinned Wrangler test harness, an isolated D1 database and real loopback WebSockets. The manual server applies the migration to ignored `.wrangler/synthetic-state` so records survive local restarts. Wrangler also exposes its development inspector and Local Explorer on loopback. Those tooling interfaces sit outside the Worker's route authorization. Give the local process only synthetic inputs.

## Try a persistent fixture

With the manual server running, send a JSON fixture as seat A from PowerShell.

```powershell
$bechatLocal = 'http://127.0.0.1:8787'
$seatA = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$seatA.Cookies.SetCookies([uri]$bechatLocal, 'bechat_poc=synthetic-seat-a')
Invoke-RestMethod -Uri "$bechatLocal/api/conversation/messages" -Method Post `
  -WebSession $seatA -Headers @{ Origin = $bechatLocal } `
  -ContentType 'application/json' `
  -Body '{"operationId":"persistent-smoke","fixture":"fixture-reconnect"}'
```

Stop and start the same manual server. Seat B can read the stored row from the second process.

```powershell
$seatB = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$seatB.Cookies.SetCookies([uri]$bechatLocal, 'bechat_poc=synthetic-seat-b')
Invoke-RestMethod -Uri "$bechatLocal/api/conversation/messages?after=0" -WebSession $seatB
```

First submission returns HTTP 201. Repeating the same author, operation ID and fixture returns the original row with HTTP 200. Reusing the ID for another fixture returns HTTP 409. An absent, unknown or ambiguous cookie gives HTTP 401. The only payload values are `fixture-hello`, `fixture-ack`, and `fixture-reconnect`. Use a fictional alphanumeric operation ID with optional hyphens. The Worker validates the origin on writes and socket upgrades. `GET /health` exposes only the local test marker.

## Transport behavior

- Both fixture identities read the sole conversation. The Worker resolves the author from the fixture cookie and supplies it to the internal Durable Object. D1 owns the record sequence and author-scoped operation-ID constraint. A single room instance serializes writes and broadcasts. Broadcasting occurs after persistence and delivery is best effort.
- `GET /api/conversation/realtime` upgrades with an authorized cookie and the exact loopback Origin. It signals readiness before delivering new fixtures on the socket. On reconnect, subscribe first and buffer incoming live events. Page through `GET /api/conversation/messages?after=<cursor>` and merge buffered and persisted records by sequence. Use replay to advance the durable cursor past sequences confirmed by history. The harness forces an abrupt disconnect and a room eviction, then checks catch-up, overlap with live events and resumed delivery. A future client also needs to check for missed broadcasts if a socket stays open.
- The test has fixed, public identities and fixture payloads over local HTTP and WebSocket. Its results cover synthetic transport only. Production authentication, on-device E2EE, hosted hibernation and quotas, service eligibility and connectivity on the iPhones are separate qualification work. [Provider qualification](../../docs/BACKEND_QUALIFICATION.md) · [Encryption acceptance gates](../../docs/SECURITY.md#e2ee-design-and-implementation-candidates)
