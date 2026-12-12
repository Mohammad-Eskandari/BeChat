# BeChat

**bechat.** · Our little universe.

BeChat is an iPhone-first web app for one couple. Version 0.1.0 is a **local prototype** with fictional profiles, messages, memories, and call history. Use fictional input. Chat changes are held in memory for the current page session. Local display preferences and relationship dates are saved in this browser when storage is available.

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
npx playwright install chromium webkit
npm run test:e2e
npm audit
```

Run `npm run preview` to open the already built app on localhost. This enables the service worker and installable manifest. A physical iPhone needs a trusted HTTPS origin. Open the in-app instructions under **Settings → Install on iPhone**. Details and device verification steps are in [Testing](docs/TESTING.md) and [Deployment](docs/DEPLOYMENT.md).

## Project reference

- [Product spec](docs/PRODUCT_SPEC.md) and [roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), and [decisions](docs/DECISIONS.md)
- [Security](docs/SECURITY.md) and [deployment](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md), [Git workflow](docs/GIT_WORKFLOW.md), and [contributor instructions](AGENTS.md)
- [Changelog](CHANGELOG.md)
