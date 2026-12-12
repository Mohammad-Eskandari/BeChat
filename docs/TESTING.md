# Testing

Use Node.js 24 and the committed npm lockfile.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm audit
```

On Linux CI, use `npx playwright install --with-deps chromium webkit`. If Chromium downloads are unavailable locally, set `BECHAT_CHROMIUM_CHANNEL` to `msedge` or `chrome` when that browser is installed. PowerShell example:

```powershell
$env:BECHAT_CHROMIUM_CHANNEL = 'msedge'
npm run test:e2e
```

Vitest covers routes, theme and language switching, calendar calculations, repository behavior, persistence, and fallback on storage denial. Playwright runs the built output on desktop Chromium and an iPhone-sized WebKit context. It covers chat interactions, layout direction and overflow, settings and date persistence, call availability, manifest and icon details, offline navigation and composition, and confirmation of an actual service-worker revision before reload.

## Physical device checks

Playwright WebKit emulation checks browser rendering and behavior. Installation and system integration must be tested separately on hardware. Record build/tag, iPhone model, iOS version, network, and date. Verify:

- Safari Share → Add to Home Screen, correct app icon, and standalone launch from Home Screen.
- Portrait and landscape safe areas, enlarged text, theme switching, and Persian RTL.
- Composer access while typing with English and Persian keyboards, focus after reply/edit, rotation with the keyboard open, and multiline input.
- Offline launch after an online visit, cache behavior after eviction, reconnect, and app update prompts across two published demo builds.
- Initial asset load and reconnection on both intended users’ Iranian networks.

Physical iPhone installation, keyboard and standalone behavior, and network behavior remain unverified for this release. [Playwright browser coverage](https://playwright.dev/docs/browsers)
