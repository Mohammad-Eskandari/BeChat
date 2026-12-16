# Decisions

## Artwork prompt

The built-in image generator produced the source contact sheet. The individual WebP files are in [public/demo](../public/demo).

> Create a 3:2 landscape contact sheet of six separate photographic tiles, EXACT THREE columns and TWO rows, each tile square, no visible gutters, no text, no marks, no border. This will be cropped into six distinct tiny local demo assets for a romantic messaging application. Top left tile: close portrait of a fictional Iranian young adult woman with dark wavy hair, smiling softly, dusty pink garment, centered face against warm blush studio background. Top middle: portrait of a fictional Iranian young adult man with dark slightly curly hair, light stubble, neutral cream shirt, centered face against taupe studio background. Top right: muted peach sunset over the Caspian Sea with small waves seen from a beach, candid travel photo. Bottom left: two cups of coffee on a walnut cafe table with soft light and a dried flower, intimate editorial photography. Bottom middle: plum and lavender blossoms with green leaves in a sunny garden, narrow depth of field. Bottom right: golden-hour mountain scenery with misty pink sky. Warm, soft analog grain, tasteful natural editorial photography, distinct images meet exactly at thirds and half canvas.

## Implementation decisions

### v0.2.0 preparation

- Accept the owner-reported 22/22 frontend passes across both iPhones for the tested v0.1.1 conditions. Track real backend connectivity, provider eligibility, and cross-version PWA updates independently.
- Keep the public GitHub Pages build on v0.1.1. Add a route-local, fictional auth preview on develop with no editable credential fields. Keep design, data, and transport separate from any production identity system.
- Keep the synthetic checker outside published builds with no preapproved targets. The owner selected the shared GPU server as TCP gateway, with HTTPS termination and the complete BeChat stack on personal Linux. Windows stays the development workstation. Prefer TLS passthrough over the building LAN, subject to resource and network qualification. Preserve the zero-cost Cloudflare and Firebase options as conditional fallback research. [Backend qualification](BACKEND_QUALIFICATION.md) · [Matrix deployment](MATRIX_DEPLOYMENT.md)
- Keep the Wrangler test package local and outside both frontend builds. Use D1 for canonical history and duplicate detection, and a single SQLite-backed Durable Object for ordered, best-effort socket broadcasts. Recover missed fixtures from paginated history. The tests establish transport behavior only. [Local experiment](../tools/cloudflare-poc/README.md)
- Prefer passkey-based enrollment and server-revocable sessions with two immutable authorization seats. Choose the auth library and RP origin after the host is qualified.
- Validate the Matrix SDK's browser E2EE against an isolated Synapse and PostgreSQL stack. Preserve the provider-neutral application boundary and the public prototype. Keep real messaging disabled until the production server policy, deployment, iPhone and security review gates pass. [Matrix adapter design](MATRIX_CHAT_ADAPTER.md)
- Use a lab-only presentation guard for byte-identical ciphertext. The pinned SDK accepted repeat ciphertext under a different event identity in the earlier lab. Full ratchet-index-level replay handling remains a production security gate. [Replay investigation](SECURITY.md#matrix-lab-replay-investigation)

### v0.1.1

- GitHub Pages hosts the public fictional prototype on the existing repository. Provider eligibility and physical accessibility remain separate checks.
- The Pages build uses a fragment router under `/BeChat/`. The root build keeps normal routes. This meets Pages’ static routing contract without custom 404 scripting or an SPA rewrite.
- The connection probe runs on request against an uncached public file and sends no application data. Browser hints and display mode are shown separately. The displayed commit is the Git checkout revision, and the release workflow builds from a clean tagged tree.
- A stable release on main triggers deployment after verification. Manual rollback selects a prior published Pages-capable tag and rebuilds it with the same checks.
- Physical installation and Iranian connectivity are owner validation gates for v0.2.0. The backend remains provider-neutral pending eligibility and network evidence.

### v0.1.0

| Decision                                                       | Rationale and follow-up                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fictional Laleh and Arman, one conversation                    | Makes the demo concrete without using personal data. Replace fixtures with owner-approved enrollment in a later milestone.                                                                                                                                                                   |
| In-memory chat                                                 | Limits retention and keeps the prototype out of the sensitive persistence path. A later queue needs an E2EE-aware design.                                                                                                                                                                    |
| IndexedDB for settings                                         | Asynchronous same-origin persistence for a small non-sensitive demo record. Revisit multi-tab synchronization if live settings sharing is needed.                                                                                                                                            |
| Provider-neutral interfaces                                    | Future adapters can change after Iranian eligibility and connectivity checks. A server-backed cache library can be added when there is server state.                                                                                                                                         |
| Build-only worker with a static allowlist and prompted updates | Legacy shells can operate offline. Users see a warning before a reload clears their current demo session.                                                                                                                                                                                    |
| Local date-only relationship settings                          | Counts completed calendar days, avoiding elapsed-hour errors at time-zone changes. The device’s current local date drives the demo view.                                                                                                                                                     |
| Bundled photography                                            | Small WebP assets are generated fictional portraits and scenery. The built-in image generator produced one contact sheet prompted for two Iranian adult portraits, a Caspian sunset, two coffees, blossoms, and mountains in warm editorial light. Each tile was exported to `public/demo/`. |
| Workbox build-time glob override                               | Workbox selected an older glob and minimatch chain with open advisories. The scoped override selects a patched version. Remove it when upstream dependencies resolve to a patched version.                                                                                                   |
