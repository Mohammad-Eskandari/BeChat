# BeChat

**bechat.** · Our little universe.

BeChat is an iPhone-first web app for one couple. Version 0.1.1 is a public **local-data prototype** with fictional profiles, messages, memories, and call history. Use fictional input. Chat lasts for the page session. The browser saves display preferences and relationship dates when storage is available.

Open [BeChat on GitHub Pages](https://mohammad-eskandari.github.io/BeChat/) in Safari and follow the [physical iPhone checklist](docs/IPHONE_TESTING.md). Use **Settings → Diagnostics** to record the build, display mode, worker state, and a fresh same-origin connectivity result.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Chat is the default screen. Our Universe, Calls, and Settings are in the main navigation.

## Verify the production build

```sh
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

Run `npm run preview` for the root build or `node e2e/static-server.ts` for the Pages build. Both use the service worker on loopback. A physical iPhone needs a trusted HTTPS origin. Details are in [Testing](docs/TESTING.md) and [Deployment](docs/DEPLOYMENT.md).

## Project reference

- [Product spec](docs/PRODUCT_SPEC.md) and [roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), and [decisions](docs/DECISIONS.md)
- [Security](docs/SECURITY.md) and [deployment](docs/DEPLOYMENT.md)
- [Physical iPhone validation](docs/IPHONE_TESTING.md) and [backend qualification](docs/BACKEND_QUALIFICATION.md)
- [Testing](docs/TESTING.md), [Git workflow](docs/GIT_WORKFLOW.md), and [contributor instructions](AGENTS.md)
- [Changelog](CHANGELOG.md)
