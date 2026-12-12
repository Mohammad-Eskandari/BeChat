# Security and privacy

## Local prototype boundary

Use fictional data. The prototype exposes a static demo shell and sample content to anyone who can open the URL. It has no account system, remote message transport, or cryptographic protocol. Chat input is rendered as React text and held in memory. IndexedDB stores the requested local nickname, preferences, and relationship dates in plaintext. Browser site-data controls can clear the settings and cached shell. Anyone with access to the browser profile can access this data.

The production demo applies a CSP meta policy that restricts scripts, assets, connections, and workers to the app origin. It blocks native form submissions and permits inline style attributes for viewport and composer measurements. The same-origin connection probe reads a public marker using an uncached request with omitted credentials and referrer. It sends no app data. Ordinary hosting access logs are subject to the provider’s terms. Paths on the same origin do not isolate browser storage from one another. Real data will require a dedicated origin and a header policy with frame protections. Workbox precaches shipped public assets and the shell, with no runtime API caching rules. [OWASP CSP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html) · [OWASP browser storage and service-worker guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)

## Production requirements

- Server-provision exactly two authorized identities and disable registration. Reject every other identity. Test deny-by-default row-level, realtime, object storage, and server-function access by identity, conversation, and device.
- Serve over HTTPS. Protect credentials and sessions, implement device enrollment and revocation, and plan account recovery. Keep service-role or privileged keys server side. Validate input, constrain browser execution, and address CSRF when credentials are automatically sent.
- Protect media access with authenticated authorization and reviewed media encryption. Prevent content leakage in logs, monitoring, caches, and push previews. Default to generic notifications, exclude third-party tracking, and give each person independent privacy controls.
- Select an established, reviewed E2EE protocol and compatible libraries. Review the protocol and its implementation before handling sensitive content. Cover out-of-band identity verification, key rotation, revoked devices, device changes, recovery, media encryption, key and local persistence protection, and explicit handling of verification or decryption failures. Never silently downgrade encryption.
- Define disappearing-content and scheduling guarantees. Screenshots, participant copies, prior plaintext exposure, client-controlled clocks, and device tampering limit what client-only controls can guarantee.

## PWA threat model

An attacker who controls the deployment origin, release pipeline, active service worker, or a shipped dependency can change the JavaScript that handles plaintext and credentials. Review builds and changes, pin CI actions and the dependency lockfile, enforce appropriate CSP headers, minimize provider permissions, protect accounts and release access, and document worker rollback, unregister, and cache purge procedures. A CSP alone cannot stop a compromised trusted script.

Device loss, malicious browser extensions, shared profiles, notification previews, OS backups, screenshots, and browser storage eviction require separate controls. Review endpoint exposure and recovery tradeoffs with the two intended users. HTTPS protects transport and encrypted storage protects certain stored data. E2EE additionally requires that only authorized endpoints hold the keys to decrypt messages.
