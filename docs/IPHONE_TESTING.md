# Physical iPhone validation

Complete this independently on **iPhone A** and **iPhone B** using fictional inputs. All rows start **Pending**. Replace each result with Pass, Fail, or Blocked after testing. Record device model, iOS version, local date/time, BeChat version and build commit, Wi-Fi provider or mobile operator, elapsed time for slow steps, and the exact symptom of a failure. Keep the record private. Use labels A and B instead of names, phone numbers, or IP addresses.

## Install

1. Open [BeChat](https://mohammad-eskandari.github.io/BeChat/) in Safari on the iPhone. Confirm the lock or secure connection and wait for the interface to load.
2. Use **Share → Add to Home Screen**. Depending on the Safari toolbar layout, Share is in the More menu. If the action is missing, use **Edit Actions**. Enable **Open as Web App** when offered, then tap **Add**.
3. Launch BeChat from its Home Screen icon. Open **Settings → Diagnostics**. Record the version and build commit. Confirm **Standalone**, wait for the service worker to control the page, and tap **Check connection**. [Apple’s iPhone installation guide](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)

## Checklist

| Check                                                                                                                                                                                                            | iPhone A | iPhone B |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- |
| Open the HTTPS URL in Safari and run the connection check on Wi-Fi.                                                                                                                                              | Pending  | Pending  |
| Switch Wi-Fi off, reopen Safari on mobile data, and run a fresh connection check.                                                                                                                                | Pending  | Pending  |
| Add to Home Screen, check the icon, and launch the installed app in standalone mode.                                                                                                                             | Pending  | Pending  |
| Open Chat, Our Universe, Calls, and Settings. Check back navigation and refresh a direct Settings link.                                                                                                          | Pending  | Pending  |
| Send fictional multiline notes, add emoji, reply, edit, react, and delete. Verify the latest note is visible and the chat resets on reload.                                                                      | Pending  | Pending  |
| Test English and Persian keyboards and a long note with Persian, English, numerals, and emoji. Check text direction, zoom, wrapping, and composer access.                                                        | Pending  | Pending  |
| Rotate both ways with the keyboard open and closed. In Safari, collapse and expand the address bar. Check safe areas, input and navigation visibility, and horizontal overflow.                                  | Pending  | Pending  |
| Switch English → Persian → English, then system → light → dark. Relaunch and verify the preferences persist.                                                                                                     | Pending  | Pending  |
| While online, warm the installed shell and confirm the worker controls it. Turn on airplane mode and turn Wi-Fi off. Close and reopen from Home Screen. Check all four sections and a fresh failed server check. | Pending  | Pending  |
| Restore the same network and rerun the server check. Repeat on the other network. Record connection and recovery time.                                                                                           | Pending  | Pending  |
| Test a real application update using the two-build procedure below.                                                                                                                                              | Pending  | Pending  |

## Update test

Start from an earlier **deployed Pages build** that already controls this install. Keep a fictional note in the active session while a later stable Pages build is deployed. Reopen or revisit online as needed for a worker check. When notified, choose **Later** and confirm the active session and the waiting update are visible. Choose **Update and reload** in Settings. Verify that the new build commit appears, session chat resets, local preferences persist, and offline reopening works after the new worker is active. If only one Pages build exists, this physical check stays pending for the next eligible release.

Record Safari and Home Screen results separately if they differ. If either iPhone or network fails, keep backend integration gated and retain the failing build, network type, steps, and visible error for investigation.
