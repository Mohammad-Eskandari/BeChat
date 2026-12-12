import { offsetLocalDate } from '../domain/dates'
import type {
  CallRecord,
  Conversation,
  ImportantDate,
  Memory,
  Message,
  MoodEntry,
  PartnerProfile,
  RelationshipSettings,
  User,
  UserPreferences,
} from '../domain/models'

export const demoUser: User = {
  id: 'arman',
  name: { en: 'Arman', fa: 'آرمان' },
  avatar: appAsset('demo/arman.webp'),
}

export const demoPartner: PartnerProfile = {
  id: 'laleh',
  name: { en: 'Laleh', fa: 'لاله' },
  avatar: appAsset('demo/laleh.webp'),
  demoOnline: true,
}

export const demoConversation: Conversation = {
  id: 'our-chat',
  memberIds: [demoUser.id, demoPartner.id],
}

function demoTime(
  offset: number,
  hour: number,
  minute: number,
  now = new Date(),
) {
  const date = new Date(now)
  date.setDate(date.getDate() + offset)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

export function demoMessages(): Message[] {
  const rows = [
    [
      -1,
      21,
      12,
      'laleh',
      'The sky looked like a little watercolor tonight.',
      'آسمون امشب شبیه یه نقاشی آبرنگی بود.',
    ],
    [
      -1,
      21,
      14,
      'arman',
      'Next time, we watch it together. 💜',
      'دفعهٔ بعد با هم تماشاش می‌کنیم. 💜',
    ],
    [
      0,
      9,
      41,
      'laleh',
      'Good morning, my favorite person ☀️',
      'صبح بخیر، آدم موردعلاقه‌م ☀️',
    ],
    [
      0,
      9,
      42,
      'laleh',
      'I found that playlist we made on the way to the coast. It still feels like us.',
      'اون پلی‌لیستی رو پیدا کردم که تو راه ساحل ساختیم. هنوز حس خودمون رو داره.',
    ],
    [
      0,
      9,
      44,
      'arman',
      'The one we played on repeat for the whole drive? 😊',
      'همونی که کل مسیر هی از اول پخشش می‌کردیم؟ 😊',
    ],
    [
      0,
      9,
      45,
      'laleh',
      'That’s the one. I saved a photo from that day, too.',
      'آره همونه. یه عکس هم از اون روز نگه داشتم.',
    ],
    [
      0,
      9,
      47,
      'arman',
      'Let’s go back someday. Same songs, same seats. 🤍',
      'یه روز دوباره بریم. همون آهنگا، همون صندلیا. 🤍',
    ],
  ] as const

  const now = new Date()
  const lastDemoRow = rows.at(-1)!
  const lastDemoTime = Date.parse(
    demoTime(lastDemoRow[0], lastDemoRow[1], lastDemoRow[2], now),
  )
  const shift = Math.max(0, lastDemoTime - now.getTime() + 60_000)

  return rows.map(([offset, hour, minute, authorId, en, fa], index) => {
    const createdAt = new Date(
      Date.parse(demoTime(offset, hour, minute, now)) - shift,
    ).toISOString()
    return {
      id: `demo-${index}`,
      conversationId: demoConversation.id,
      authorId,
      text: { en, fa },
      createdAt,
      attachments: [],
      reactions: index === 4 ? [{ userId: demoPartner.id, emoji: '❤️' }] : [],
      demoReadReceipt:
        authorId === demoUser.id
          ? { userId: demoPartner.id, readAt: createdAt }
          : undefined,
    }
  })
}

export const memories: Memory[] = [
  {
    id: 'coast',
    caption: { en: 'The coast at sunset', fa: 'غروب کنار ساحل' },
    assetUrl: appAsset('demo/coast.webp'),
  },
  {
    id: 'coffee',
    caption: { en: 'Coffee for two', fa: 'قهوه برای دو نفر' },
    assetUrl: appAsset('demo/coffee.webp'),
  },
  {
    id: 'blossoms',
    caption: { en: 'Our spring walk', fa: 'قدم‌زدن بهاری ما' },
    assetUrl: appAsset('demo/blossoms.webp'),
  },
  {
    id: 'mountains',
    caption: { en: 'A morning in the mountains', fa: 'یک صبح در کوهستان' },
    assetUrl: appAsset('demo/mountains.webp'),
  },
]

export const callRecords: CallRecord[] = [
  {
    id: 'call-1',
    kind: 'video',
    direction: 'outgoing',
    occurredAt: demoTime(0, 8, 15),
    durationMinutes: 24,
  },
  {
    id: 'call-2',
    kind: 'voice',
    direction: 'incoming',
    occurredAt: demoTime(-1, 22, 8),
    durationMinutes: 16,
  },
  {
    id: 'call-3',
    kind: 'voice',
    direction: 'missed',
    occurredAt: demoTime(-3, 18, 30),
    durationMinutes: 0,
  },
]

export const importantDates: ImportantDate[] = [
  {
    id: 'picnic',
    title: { en: 'First spring picnic', fa: 'اولین پیک‌نیک بهاری' },
    date: offsetLocalDate(24),
  },
  {
    id: 'trip',
    title: { en: 'Coastal weekend', fa: 'آخر هفته کنار ساحل' },
    date: offsetLocalDate(48),
  },
]

export const mood: MoodEntry = {
  userId: demoPartner.id,
  label: { en: 'Feeling cozy', fa: 'حس آرامش' },
  emoji: '🌙',
}

export const defaultRelationship: RelationshipSettings = {
  startDate: '2024-06-08',
  nextMeetingDate: offsetLocalDate(12),
}

export const defaultPreferences: UserPreferences = {
  language: 'en',
  theme: 'system',
  nickname: '',
  density: 'comfortable',
  reduceMotion: false,
}
import { appAsset } from '../deployment'
