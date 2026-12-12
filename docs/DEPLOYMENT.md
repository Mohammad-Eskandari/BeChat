# Deployment

Version 0.1.0 ships as a local build and a source release. It uses no environment variables, hosting account, database, or deployment automation.

```sh
npm ci
npm run build
npm run preview
```

For a future hosted preview, serve `dist/` on a dedicated HTTPS origin. Configure SPA navigation fallback for app routes, revalidation for the HTML and service worker, and immutable caching for fingerprinted assets. Use explicit response headers for CSP, framing restrictions, referrer policy, and content type. Scope the worker to the BeChat origin or application path, and ensure static rewrite rules stay separate from future backend endpoints. `vite preview` is for local verification.

## Provider qualification

Cloudflare Pages Free and Supabase are provisional. Before production, confirm eligibility under each provider’s current policies, billing and quota behavior at zero spend, resource lifecycle, and recovery options. Published limits and pricing are starting points for capacity review. [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) · [Supabase pricing](https://supabase.com/pricing)

From both intended users’ actual mobile and fixed connections in Iran, verify DNS and HTTPS, initial asset load, repeat/offline load, API and realtime connectivity, storage transfers, and later push and call connectivity. Record operator, device, iOS version, test date, failures, recovery, and latency. Define an exit path and data export plan before adopting a provider. No provider eligibility or Iranian production network qualification has been performed for v0.1.0.

On iPhone, open the trusted HTTPS URL in Safari, use Share → Add to Home Screen, enable Open as Web App if offered, and tap Add. Launch from Home Screen once online to warm the application cache. The verified platform instructions are available from Apple. [Apple’s Safari installation guide](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)
