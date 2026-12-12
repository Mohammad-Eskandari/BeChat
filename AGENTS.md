# BeChat contributor instructions

- Read the applicable material in `docs/`. Stay within the owner's current milestone and keep the product spec, roadmap, and decisions current.
- Inspect status, branch, remote, history, tags, and project files before changes. Preserve work and existing remote settings. Fetch when permitted and develop on `develop`. Keep `main` for tested releases. Follow [Git workflow](docs/GIT_WORKFLOW.md) and use Conventional Commits. Never overwrite shared history or bypass protection.
- Keep strict TypeScript and clear feature boundaries. Put reusable UI in `src/ui`, domain types and rules in `src/domain`, and provider adapters behind local interfaces. Keep styles on centralized tokens and use logical CSS properties.
- Keep spend at zero. Verify provider eligibility, reachable endpoints from both intended Iranian networks, and free quotas before deployment. Bundle assets locally and design for intermittent connectivity.
- Prioritize Safari Home Screen installation, standalone behavior, safe areas, keyboard access, narrow widths, desktop layouts, both writing directions, and reduced motion. Record real iPhone checks separately from emulation.
- Keep fictional prototype fixtures and inputs local. Never commit secrets, credentials, or personal content. Never expose a service-role key. Production requires exactly two server-authorized accounts, deny-by-default access, private media, and reviewed E2EE before making security claims. See [Security](docs/SECURITY.md).
- Add regression coverage for changed behavior. Keep the lockfile committed, use `npm ci`, and run lint, strict type checking, unit tests, production build, browser tests, and dependency review before release. Validate WCAG-oriented interaction, layout, and localization as appropriate.
- Report the tests and Git operations that actually succeeded, known limitations, and anything unverified. Keep completed work on `develop` when an applicable release gate is blocked.
