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

## Physical device checks

Playwright checks browser rendering and behavior in emulation. Installation, the real keyboard, standalone behavior, and the intended Iranian networks require the owner to complete the [physical iPhone checklist](IPHONE_TESTING.md) on both devices. [Playwright browser coverage](https://playwright.dev/docs/browsers)
