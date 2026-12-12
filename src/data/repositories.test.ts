import { expect, it, vi } from 'vitest'
import { createChatStore, createSettingsStore } from '../app/stores'
import { defaultPreferences, defaultRelationship, demoUser } from './fixtures'
import {
  createDemoChatRepository,
  createSettingsRepository,
  maxMessageLength,
} from './repositories'
import type { SettingsRepository } from './repositories'

it('adds a local multiline reply and enforces own-message editing and deletion', () => {
  const state = createChatStore()
  expect(state.getState().send('   ')).toBe(false)
  expect(state.getState().send('x'.repeat(maxMessageLength + 1))).toBe(false)
  expect(state.getState().send('Missing parent', 'missing')).toBe(false)
  expect(state.getState().send('  First line\nSecond line ', 'demo-0')).toBe(
    true,
  )
  const sent = state.getState().messages.at(-1)!
  expect(sent).toMatchObject({
    authorId: demoUser.id,
    text: 'First line\nSecond line',
    replyToId: 'demo-0',
  })
  expect(sent.demoReadReceipt).toBeUndefined()
  expect(state.getState().edit('demo-0', 'Changed')).toBe(false)
  expect(state.getState().remove('demo-0')).toBe(false)
  expect(state.getState().edit(sent.id, 'Changed')).toBe(true)
  expect(state.getState().messages.at(-1)).toMatchObject({
    text: 'Changed',
    editedAt: expect.any(String),
  })
  expect(state.getState().remove(sent.id)).toBe(true)
  expect(
    state.getState().messages.find((message) => message.id === sent.id),
  ).toBeUndefined()
})

it('replaces and toggles only the current user’s reaction', () => {
  const repository = createDemoChatRepository()
  repository.toggleReaction('demo-4', '❤️')
  expect(
    repository.list().find((message) => message.id === 'demo-4')?.reactions,
  ).toHaveLength(2)
  repository.toggleReaction('demo-4', '✨')
  expect(
    repository.list().find((message) => message.id === 'demo-4')?.reactions,
  ).toEqual([
    { userId: 'laleh', emoji: '❤️' },
    { userId: demoUser.id, emoji: '✨' },
  ])
  repository.toggleReaction('demo-4', '✨')
  expect(
    repository.list().find((message) => message.id === 'demo-4')?.reactions,
  ).toHaveLength(1)
})

it('persists preferences and relationship dates in IndexedDB across connections', async () => {
  const name = `test-${crypto.randomUUID()}`
  const repository = createSettingsRepository(name)
  expect(await repository.load()).toEqual({
    preferences: defaultPreferences,
    relationship: defaultRelationship,
  })
  const settings = {
    preferences: {
      ...defaultPreferences,
      language: 'fa',
      theme: 'dark',
      nickname: 'Demo',
    },
    relationship: { ...defaultRelationship, startDate: '2021-06-08' },
  } as const
  await repository.save(settings)
  expect(await createSettingsRepository(name).load()).toEqual(settings)
})

it('finishes loading after storage denial and recovers after a subsequent save', async () => {
  const denied = new Error('Storage unavailable')
  const save = vi
    .fn<SettingsRepository['save']>()
    .mockRejectedValueOnce(denied)
    .mockResolvedValueOnce(undefined)
  const store = createSettingsStore({
    load: () => Promise.reject(denied),
    save,
  })
  await store.getState().initialize()
  expect(store.getState()).toMatchObject({
    ready: true,
    storageError: true,
    preferences: defaultPreferences,
  })
  store.getState().updatePreferences({ theme: 'dark' })
  store.getState().updatePreferences({ nickname: 'Demo' })
  await vi.waitFor(() => expect(store.getState().storageError).toBe(false))
  expect(save).toHaveBeenNthCalledWith(2, {
    preferences: { ...defaultPreferences, theme: 'dark', nickname: 'Demo' },
    relationship: defaultRelationship,
  })
})
