# Provider eligibility inquiry

Status **draft, unsent**. Start with Cloudflare through an official channel and save the provider's written response privately. Free support channels vary by plan. If an authoritative response is unavailable, the eligibility gate stays open. Use the same questions with Firebase only if Cloudflare cannot qualify, and with a managed Matrix host if it offers the private free tenant described below. [Cloudflare support options](https://developers.cloudflare.com/support/contacting-cloudflare-support/)

## Draft for Cloudflare

**Subject — Workers Free eligibility for a two-person private messaging PWA used from Iran**

Hello,

I am evaluating Cloudflare for BeChat, a personal, non-commercial messaging app used by exactly two people in Iran. The proposed operator would sign up and administer the account from Iran. There would be no public registration or discovery, ads, or commercial users. Both people would open the app on their iPhones over ordinary Iranian Wi-Fi and mobile data. Can your compliance or product team confirm the following in writing?

1. May the Iran-based operator create and administer a Cloudflare Free account for this use, and may both end users in Iran connect to the app? Please identify the applicable terms and any country, export-control, or product restrictions for Workers Free, D1 Free, SQLite-backed Durable Objects Free, and the assigned HTTPS `workers.dev` hostname.
2. Can the operator enable and keep all those features on Free indefinitely without a card, billing account, paid add-on, trial, purchased domain, or owned server? What fails when the individual quotas are exhausted? Does any feature enable metered charges, and what inactivity, retention, suspension, or export policy applies?
3. Is personal use of the assigned hostname suitable for the app and its stable WebAuthn relying-party ID? Are authenticated HTTPS, WebSocket upgrades and hibernation, and a reviewed identity library with Workers/D1 allowed on Free? Is an app-authenticated private ciphertext-media option available without billing?
4. Is sending standards-based Web Push from a Worker to Apple push endpoints permitted on Free for this use? Can we run an explicitly approved, temporary synthetic HTTPS and WebSocket fixture to measure latency and reconnection from both phones after eligibility is confirmed?
5. Are there additional product conditions for storing and relaying client-encrypted messages, or any separate review required for the proposed use? Can we export D1 data and delete the test project without enabling billing?

We are reviewing the communications-service authorization at 31 CFR § 560.540 and would appreciate your interpretation of the service's own eligibility requirements. Please forward these questions to the relevant team if needed. The evaluation uses synthetic fixtures. A reply is enough to start the review and requires no account or deployment on our behalf.

Thank you.

## Adaptations for other candidates

- **Firebase Spark.** Name Firebase Authentication, Realtime Database or Firestore, Firebase Hosting and its assigned HTTPS origins, and FCM. Ask whether Spark permits admin-only provisioning with public signup disabled, device-scoped revocation, and a trusted push sender without billing. Ask which product terms and country restrictions apply to each endpoint and whether ciphertext-only application export is available.
- **Managed Matrix.** Ask for a private managed homeserver on a provider HTTPS hostname with ongoing free, no-card access for two operator-provisioned identities. Confirm restricted discovery and federation, admin control of devices and sessions, authenticated encrypted media, Web Push for a third-party iPhone PWA, quotas, inactive-account policy, data export and recovery. Confirm eligibility for an Iran-based operator and both users, including the signup and media dependencies.
