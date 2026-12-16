# Architecture

React renders a Vite-built SPA with strict TypeScript. React Router provides four routes and a recovery screen for unknown routes. The root build uses normal URL paths. The GitHub Pages build uses fragment routes under the repository path. Zustand binds UI to local state. Tailwind supplies reset and utility support alongside CSS design tokens and component styles. Lucide provides icons, and Motion's mini entry point powers the opt-in heartbeat animation.

| Path                        | Responsibility                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `src/app/`                  | Shell, routes, translations, browser integration, Zustand stores, PWA registration |
| `src/features/`             | Chat, Our Universe, Calls, and Settings                                            |
| `src/domain/`               | Product models and calendar arithmetic                                             |
| `src/data/`                 | Fictional fixtures, adapter interfaces, and local repositories                     |
| `src/ui/` and `src/styles/` | Reusable controls, dialogs, tokens, responsive layouts                             |
| `public/`                   | Bundle-owned branding, app icons, fictional media                                  |
| `e2e/`                      | Production-build browser checks                                                    |

`ChatRepository` owns the in-memory message list and validates local operations. The page session preserves changes between routes. A reload starts with the fixtures. New messages have no partner receipt. Replies resolve their quoted text from the current message list and display an unavailable state if a parent is deleted.

`SettingsRepository` stores a single validated preferences and relationship-date record in IndexedDB. The app awaits hydration before rendering the main screen. Save transactions are serialized within a tab and failures surface in the UI. Each tab keeps its own in-memory view. A later write from a different tab can overwrite the record. Browser storage clearing or eviction can reset it.

The generated Workbox service worker precaches static build files and bundled fixtures. A narrow navigation allowlist gives the app a cached shell. Pages requests use the scoped entry point and the root build permits its known route paths. The app prompts before activating a waiting update. The Settings connection probe stays outside the precache. Future application APIs use distinct URL paths and require an explicit caching design.

Future remote adapters will need asynchronous operations, authenticated identities, retry semantics, idempotency, and reconciliation. TanStack Query is deferred until there is server state. GitHub Pages serves the public prototype. Backend, push, and WebRTC choices remain provisional.

## v0.2.0 preparation on develop

`src/features/auth-demo/` owns a route-local fictional flow. It only uses stock identities and a display-only sample password. It does not create sessions for the other four sections. The route can reopen from the existing PWA shell. The public deployment still runs the tagged v0.1.1 build.

`tools/backend-check/` is a separate development HTML entry that neither production build includes. The transport interface supports a fixed HTTPS marker and optional bounded WebSocket echo for reviewed origins. Approval remains empty and network actions require an owner click. Production plans are kept separately in the [authentication design](AUTHENTICATION.md), [logical schema](DATABASE_SCHEMA.md), [encryption plan](SECURITY.md#e2ee-design-and-implementation-candidates), and [provider evidence](BACKEND_QUALIFICATION.md).

`tools/cloudflare-poc/` is a standalone local Worker package with a separate lockfile, a D1 migration and a SQLite-backed Durable Object. It has no frontend adapter or approved checker target. D1 stores an ordered history for one room and enforces a unique operation ID per fictional author. One Durable Object handles writes and publishes after the D1 commit. On reconnect, a client subscribes, buffers new events and replays bounded D1 pages from its last applied sequence. The client can reconcile both streams by sequence. The experiment exercises persistence and delivery with fixed synthetic fixtures. A production adapter requires eligible hosting, secure identity and browser E2EE. [Local reproduction](../tools/cloudflare-poc/README.md)

`tools/matrix-poc/` is a separate Synapse and PostgreSQL Compose lab with a browser Matrix SDK using Rust/WASM. The owner's deployment design uses the shared GPU Linux server solely for TCP forwarding. The personal Linux host terminates HTTPS and owns the PWA, Synapse, PostgreSQL, and private media. The Windows workstation is for development. Physical topology and resources still need owner qualification. Matrix is the primary backend architecture and the Cloudflare tool remains a fallback experiment. [Self-hosted deployment](MATRIX_DEPLOYMENT.md) · [Matrix lab](../tools/matrix-poc/README.md)

Keep the synchronous demo repository for the public UI. A future private shell can use an asynchronous, provider-neutral chat port that projects authorized and decrypted Matrix events into the current message model. Matrix manages encryption, timeline sync and key recovery. BeChat owns UI state, product constraints, verification prompts and failure handling. [Matrix adapter design](MATRIX_CHAT_ADAPTER.md)
