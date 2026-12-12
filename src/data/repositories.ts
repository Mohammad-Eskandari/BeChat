import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import { isDateKey } from '../domain/dates'
import type {
  Emoji,
  Message,
  RelationshipSettings,
  UserPreferences,
} from '../domain/models'
import {
  defaultPreferences,
  defaultRelationship,
  demoConversation,
  demoMessages,
  demoUser,
} from './fixtures'

export const maxMessageLength = 4000

export interface ChatRepository {
  list(): readonly Message[]
  send(text: string, replyToId?: string): boolean
  edit(id: string, text: string): boolean
  remove(id: string): boolean
  toggleReaction(id: string, emoji: Emoji): void
}

function validMessageText(raw: string) {
  const text = raw.trim()
  return text.length > 0 && text.length <= maxMessageLength ? text : null
}

export function createDemoChatRepository(
  initial = demoMessages(),
): ChatRepository {
  let messages = initial
  return {
    list: () => messages,
    send(raw, replyToId) {
      const text = validMessageText(raw)
      if (
        !text ||
        (replyToId && !messages.some((message) => message.id === replyToId))
      )
        return false
      messages = [
        ...messages,
        {
          id: crypto.randomUUID(),
          authorId: demoUser.id,
          conversationId: demoConversation.id,
          text,
          createdAt: new Date().toISOString(),
          replyToId,
          attachments: [],
          reactions: [],
        },
      ]
      return true
    },
    edit(id, raw) {
      const text = validMessageText(raw)
      if (
        !text ||
        !messages.some(
          (message) => message.id === id && message.authorId === demoUser.id,
        )
      )
        return false
      messages = messages.map((message) =>
        message.id === id
          ? { ...message, text, editedAt: new Date().toISOString() }
          : message,
      )
      return true
    },
    remove(id) {
      if (
        !messages.some(
          (message) => message.id === id && message.authorId === demoUser.id,
        )
      )
        return false
      messages = messages.filter((message) => message.id !== id)
      return true
    },
    toggleReaction(id, emoji) {
      messages = messages.map((message) => {
        if (message.id !== id) return message
        const existing = message.reactions.find(
          (reaction) => reaction.userId === demoUser.id,
        )
        const reactions = message.reactions.filter(
          (reaction) => reaction.userId !== demoUser.id,
        )
        if (existing?.emoji !== emoji)
          reactions.push({ userId: demoUser.id, emoji })
        return { ...message, reactions }
      })
    },
  }
}

export interface LocalSettings {
  preferences: UserPreferences
  relationship: RelationshipSettings
}

export interface SettingsRepository {
  load(): Promise<LocalSettings>
  save(settings: LocalSettings): Promise<void>
}

interface SettingsDatabase extends DBSchema {
  settings: { key: 'local'; value: LocalSettings }
}

function restoreSettings(saved?: LocalSettings): LocalSettings {
  const prefs = saved?.preferences
  const dates = saved?.relationship
  return {
    preferences: {
      language: prefs?.language === 'fa' ? 'fa' : defaultPreferences.language,
      theme:
        prefs?.theme === 'light' || prefs?.theme === 'dark'
          ? prefs.theme
          : defaultPreferences.theme,
      nickname:
        typeof prefs?.nickname === 'string'
          ? prefs.nickname.slice(0, 32)
          : defaultPreferences.nickname,
      density:
        prefs?.density === 'compact' ? 'compact' : defaultPreferences.density,
      reduceMotion: prefs?.reduceMotion === true,
    },
    relationship: {
      startDate:
        dates && isDateKey(dates.startDate)
          ? dates.startDate
          : defaultRelationship.startDate,
      nextMeetingDate:
        dates && isDateKey(dates.nextMeetingDate)
          ? dates.nextMeetingDate
          : defaultRelationship.nextMeetingDate,
    },
  }
}

export function createSettingsRepository(
  name = 'bechat-demo',
): SettingsRepository {
  let database: Promise<IDBPDatabase<SettingsDatabase>> | undefined
  const connect = () => {
    database ??= openDB<SettingsDatabase>(name, 1, {
      upgrade(db) {
        db.createObjectStore('settings')
      },
      blocking() {
        void database?.then((db) => db.close())
        database = undefined
      },
      terminated() {
        database = undefined
      },
    }).catch((error: unknown) => {
      database = undefined
      throw error
    })
    return database
  }
  return {
    async load() {
      return restoreSettings(await (await connect()).get('settings', 'local'))
    },
    async save(settings) {
      await (await connect()).put('settings', settings, 'local')
    },
  }
}
