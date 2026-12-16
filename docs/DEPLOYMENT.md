# Deployment

The public, fictional prototype targets [BeChat on GitHub Pages](https://mohammad-eskandari.github.io/BeChat/). GitHub Pages supports public GitHub Free repositories and provides HTTPS on the default domain. Published limits include a 1 GB site size and a soft 100 GB monthly bandwidth limit. GitHub documents its OFAC license covering cloud services for developers in Iran, subject to restricted-party rules and its other terms. This describes provider eligibility in general. Actual accessibility from both intended connections is measured separately. [Pages eligibility](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [Limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) · [Trade controls](https://docs.github.com/en/site-policy/other-site-policies/github-and-trade-controls)

The deployment uses the existing public repository and GitHub-hosted standard runners for public projects. Cloudflare Pages remains a fallback if GitHub Pages becomes unavailable. Recheck Cloudflare terms, quotas, and real network accessibility before switching. [Runner pricing and availability](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) · [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)

## Publishing

A published stable GitHub Release starts [the deployment workflow](../.github/workflows/pages.yml). It resolves the annotated release tag, verifies the version and ancestry on `main`, runs the quality checks on that revision, and uploads only the validated `dist-pages/` artifact. The publish job uses Pages and OIDC permissions. Repository CI remains independent. [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

If configuring a replacement repository or restoring Pages settings:

1. In **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source. Keep the existing public visibility and default HTTPS domain. Enable **Enforce HTTPS** where offered.
2. In **Settings → Environments → github-pages**, allow the `main` branch and the `v*` tag pattern under **Selected branches and tags**. The workflow verifies an anchored version pattern, a stable published release, and main ancestry before deployment. Keep any existing owner approval requirements.
3. Use **Actions → Deploy BeChat to GitHub Pages → Run workflow**, select **main**, and enter a published stable tag. Verify the resulting deployment URL in a fresh browser session.

Pages serves a single static HTML entry point at `/BeChat/`. Links such as `/BeChat/#/settings` use a fragment that the browser resolves in React Router. Their HTTP requests use `/BeChat/`, including on a refresh or an offline reopen. The manifest identity, start URL, and worker scope are all under that path. Server paths such as `/BeChat/settings` are outside the route contract. The root build keeps normal paths with a host that provides an SPA fallback. [GitHub project site URLs](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Deployment environment rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

## Reproduce the build locally

```sh
npm ci
npm run build:pages
node e2e/static-server.ts
```

Open the displayed loopback URL. The static server deliberately leaves unknown server paths at 404. Use `npm run build` and `npm run preview` to validate the root build.

## Rollback

1. Find the last successful Pages release and confirm its tag, CI results, and bundled application version.
2. Dispatch the workflow from `main` with that prior published Pages-capable tag. Verify its displayed build commit on the live site. Existing clients take the waiting worker when they accept the update or after the old sessions close.
3. For the first Pages release, v0.1.0 is a root-only build. If the hosted prototype must be withdrawn, an admin can unpublish Pages in **Settings → Pages**. For a live correction, release a new stable patch containing the fix or revert. Keep the existing branches and tags for traceability.

GitHub Pages hosts a static public demo. Account, authorization, media, and backend endpoints require separate qualification. [Backend qualification](BACKEND_QUALIFICATION.md) · [Physical iPhone checklist](IPHONE_TESTING.md)

The owner reported that v0.1.1 passed the listed frontend checks on both physical iPhones over the tested Iranian connections. That evidence covers the Pages deployment only. The backend checker in `tools/backend-check/` is a separate development entry and is excluded from the Pages artifact.

The proposed private backend uses its own origin, with HTTPS termination and all application services on the personal Linux host. The public-IP GPU host acts only as the TCP gateway. Host access and network qualification require owner approval. [Self-hosted Matrix proposal](MATRIX_DEPLOYMENT.md)
