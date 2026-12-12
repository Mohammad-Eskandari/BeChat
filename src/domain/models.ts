export type Language = 'en' | 'fa'
export type Theme = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'
export type Emoji = '❤️' | '😊' | '😂' | '✨' | '💕' | '🥰'

export interface User {
  id: string
  name: Record<Language, string>
  avatar: string
}

export interface PartnerProfile extends User {
  demoOnline: boolean
}

export interface Conversation {
  id: string
  memberIds: readonly [string, string]
}

export interface Attachment {
  id: string
  kind: 'image' | 'video' | 'document' | 'audio'
  name: string
  assetUrl?: string
}

export interface Reaction {
  userId: string
  emoji: Emoji
}

export interface ReadReceipt {
  userId: string
  readAt: string
}

export interface Message {
  id: string
  conversationId: string
  authorId: string
  text: string | Record<Language, string>
  createdAt: string
  editedAt?: string
  replyToId?: string
  attachments: Attachment[]
  reactions: Reaction[]
  demoReadReceipt?: ReadReceipt
}

export interface CallRecord {
  id: string
  kind: 'voice' | 'video'
  direction: 'incoming' | 'outgoing' | 'missed'
  occurredAt: string
  durationMinutes: number
}

export interface RelationshipSettings {
  startDate: string
  nextMeetingDate: string
}

export interface Memory {
  id: string
  caption: Record<Language, string>
  assetUrl: string
}

export interface ImportantDate {
  id: string
  title: Record<Language, string>
  date: string
}

export interface HeartbeatEvent {
  id: string
  senderId: string
  sentAt: string
}

export interface MoodEntry {
  userId: string
  label: Record<Language, string>
  emoji: string
}

export interface UserPreferences {
  language: Language
  theme: Theme
  nickname: string
  density: Density
  reduceMotion: boolean
}
