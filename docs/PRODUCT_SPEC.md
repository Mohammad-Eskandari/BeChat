# Product specification

BeChat is a private messaging and relationship space for two people. The brand is **bechat.** and the tagline is **Our little universe.** Its production topology is exactly two authorized accounts, one shared conversation, and one shared relationship space. It excludes public sign-up, profiles, discovery, advertisements, groups, channels, and communication with third parties.

Both intended users own iPhones and live in Iran. Safari’s Add to Home Screen flow is the primary mobile installation method. Mobile and desktop web share the same four sections. The budget is zero, with no paid Apple Developer membership or App Store distribution required. Assume slow or intermittent connections and qualify services with both users before rollout.

## Application sections

| Section      | v0.1.0                                                                                                                              | Production direction                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Chat         | Single fictional conversation, timestamps, labeled presence and receipts, local composer, replies, reactions, editing, and deletion | One real conversation with private sync and the messaging capabilities below               |
| Our Universe | Relationship counter and meeting countdown, local heartbeat, fictional previews                                                     | Shared private relationship features with consent                                          |
| Calls        | Sample call history and unavailable controls                                                                                        | Voice and video calls, screen sharing where supported, and call history                    |
| Settings     | Themes, language, local nickname, spacing, reduced motion, installation guidance                                                    | Account security, notifications, device management, independent privacy, and customization |

## Messaging requirements

- Real-time text, emoji, replies, editing, deletion for both users, emoji reactions, and pinned messages.
- Typing indicators, online status, configurable last seen, and sending, sent, delivered, seen, and failed states.
- Message search and pagination, scheduled, silent, and disappearing messages.
- Photo, video, full-quality media, documents, files, voice messages with waveform, round video messages, stickers, GIFs, and shared media gallery.
- Voice and video calls, screen sharing when supported, call history, and push notifications.
- Offline queues, reliable reconnection and synchronization, and duplicate prevention.

## Relationship features

| Feature              | Intended behavior                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heartbeat            | Send a lightweight affectionate event with an in-app heart animation and optional push. Browser support governs vibration.                                              |
| Relationship Counter | Show duration from a configurable start date.                                                                                                                           |
| Important Dates      | Shared anniversaries, birthdays, events, and optional reminders.                                                                                                        |
| Our Memories         | Private shared photo and memory album.                                                                                                                                  |
| Time Capsules        | Make content available at a future date. Client-only scheduling is presentation, since device clocks and local code can be changed and preloaded plaintext can be read. |
| Open When Letters    | Prepare letters for specific emotional situations.                                                                                                                      |
| Mood Sharing         | Allow voluntary disclosure. Never infer mood or monitor people without consent.                                                                                         |
| Until We Meet        | Shared countdown to the next meeting.                                                                                                                                   |
| Our Bucket List      | Collaborative plans and experiences.                                                                                                                                    |
| Sleep Together       | Low-light calling UI subject to browser background-call capabilities.                                                                                                   |

Sensitive sharing is opt-in. Both users have independent privacy controls.
