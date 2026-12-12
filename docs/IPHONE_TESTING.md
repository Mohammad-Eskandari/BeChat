# Physical iPhone validation

The owner reported **22/22 checks passed** on the deployed **v0.1.1** prototype, with 11 passes on each physical iPhone. The physical-device and Pages accessibility gates are satisfied for the reported conditions. Device models, iOS versions, carriers and timestamps were not provided. Cross-version PWA updates and backend eligibility or connectivity remain unverified.

Use fictional inputs during repeat tests. Keep detailed device, carrier and timing notes private. Use labels A and B instead of names, phone numbers, or IP addresses.

## Install

1. Open [BeChat](https://mohammad-eskandari.github.io/BeChat/) in Safari on the iPhone. Confirm the lock or secure connection and wait for the interface to load.
2. Use **Share → Add to Home Screen**. Depending on the Safari toolbar layout, Share is in the More menu. If the action is missing, use **Edit Actions**. Enable **Open as Web App** when offered, then tap **Add**.
3. Launch BeChat from its Home Screen icon. Open **Settings → Diagnostics**. Record the version and build commit. Confirm **Standalone**, wait for the service worker to control the page, and tap **Check connection**. [Apple’s iPhone installation guide](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)

## Owner-reported results

| Reported check                           | iPhone A | iPhone B |
| ---------------------------------------- | -------- | -------- |
| Website accessibility without VPN        | Pass     | Pass     |
| Wi-Fi connectivity                       | Pass     | Pass     |
| Mobile data connectivity                 | Pass     | Pass     |
| Add to Home Screen installation          | Pass     | Pass     |
| Standalone application launch            | Pass     | Pass     |
| Chat composer and keyboard compatibility | Pass     | Pass     |
| All four navigation sections             | Pass     | Pass     |
| Light and dark themes                    | Pass     | Pass     |
| Persian language and RTL layout          | Pass     | Pass     |
| Offline reopening                        | Pass     | Pass     |
| Settings connection diagnostics          | Pass     | Pass     |

For detailed regression checks, repeat navigation, rotation and keyboard handling, long mixed-language notes, theme persistence, an offline reopen after warming the worker, and the server check after reconnection. Record individual results if these cases are tested separately.

## Update test

Status **pending on both devices**. This check is outside the 22 reported passes.

Start from an earlier **deployed Pages build** that already controls this install. Keep a fictional note in the active session while a later stable Pages build is deployed. Reopen or revisit online as needed for a worker check. When notified, choose **Later** and confirm the active session and the waiting update are visible. Choose **Update and reload** in Settings. Verify that the new build commit appears, session chat resets, local preferences persist, and offline reopening works after the new worker is active. If only one Pages build exists, this physical check stays pending for the next eligible release.

Record Safari and Home Screen results separately if they differ. For a future backend trial, record the exact approved endpoint and run the [separate qualification procedure](BACKEND_QUALIFICATION.md) from both devices and network types.
