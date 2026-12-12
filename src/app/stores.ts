import { create } from 'zustand'
import type {
  Emoji,
  HeartbeatEvent,
  Message,
  RelationshipSettings,
  UserPreferences,
} from '../domain/models'
import {
  defaultPreferences,
  defaultRelationship,
  demoUser,
} from '../data/fixtures'
import {
  createDemoChatRepository,
  createSettingsRepository,
} from '../data/repositories'
import type {
  ChatRepository,
  LocalSettings,
  SettingsRepository,
} from '../data/repositories'

interface ChatState {
  messages: readonly Message[]
  send(text: string, replyToId?: string): boolean
  edit(id: string, text: string): boolean
  remove(id: string): boolean
  react(id: string, emoji: Emoji): void
}

export function createChatStore(
  repository: ChatRepository = createDemoChatRepository(),
) {
  return create<ChatState>()((set) => {
    const refresh = () => set({ messages: repository.list() })
    return {
      messages: repository.list(),
      send(text, replyToId) {
        const changed = repository.send(text, replyToId)
        if (changed) refresh()
        return changed
      },
      edit(id, text) {
        const changed = repository.edit(id, text)
        if (changed) refresh()
        return changed
      },
      remove(id) {
        const changed = repository.remove(id)
        if (changed) refresh()
        return changed
      },
      react(id, emoji) {
        repository.toggleReaction(id, emoji)
        refresh()
      },
    }
  })
}

interface SettingsState extends LocalSettings {
  ready: boolean
  storageError: boolean
  initialize(): Promise<void>
  updatePreferences(patch: Partial<UserPreferences>): void
  updateRelationship(relationship: RelationshipSettings): void
}

export function createSettingsStore(
  repository: SettingsRepository = createSettingsRepository(),
) {
  let initialization: Promise<void> | undefined
  let pendingSave = Promise.resolve()
  return create<SettingsState>()((set, get) => {
    function save() {
      const { preferences, relationship } = get()
      pendingSave = pendingSave
        .then(() => repository.save({ preferences, relationship }))
        .then(
          () => set({ storageError: false }),
          () => set({ storageError: true }),
        )
    }
    return {
      preferences: defaultPreferences,
      relationship: defaultRelationship,
      ready: false,
      storageError: false,
      initialize() {
        initialization ??= repository.load().then(
          (saved) => set({ ...saved, ready: true }),
          () => set({ ready: true, storageError: true }),
        )
        return initialization
      },
      updatePreferences(patch) {
        set({ preferences: { ...get().preferences, ...patch } })
        save()
      },
      updateRelationship(relationship) {
        set({ relationship })
        save()
      },
    }
  })
}

export const useChat = createChatStore()
export const useSettings = createSettingsStore()
export const useHeartbeat = create<{
  latest: HeartbeatEvent | null
  count: number
  beat(): void
}>()((set) => ({
  latest: null,
  count: 0,
  beat: () =>
    set(({ count }) => ({
      count: count + 1,
      latest: {
        id: crypto.randomUUID(),
        senderId: demoUser.id,
        sentAt: new Date().toISOString(),
      },
    })),
}))
