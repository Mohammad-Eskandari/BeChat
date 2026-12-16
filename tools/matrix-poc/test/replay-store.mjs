import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// These byte strings stand in for opaque wire data. No Matrix session, keys,
// authenticated messages, account credentials or homeserver writes are involved.
const storageFixture = {
  device: 'replay-storage-test',
  room: '!replay-storage:bechat-lab.test',
  ciphertext: 'Z3VhcmQtc3RvcmFnZS1maXh0dXJl',
  eventId: '$storage-original',
}
const duplicate = { ...storageFixture, eventId: '$storage-alternate' }
const independent = {
  ...storageFixture,
  eventId: '$storage-independent',
  ciphertext: 'YW5vdGhlci1zdG9yYWdlLWZpeHR1cmU',
}

function decide(page, fixture) {
  return page.evaluate(async (data) => {
    const { openReplayGuard } = await import('/browser/replay-guard.ts')
    const guard = await openReplayGuard(data.device)
    try {
      return await guard.accept({
        getId: () => data.eventId,
        getRoomId: () => data.room,
        getTs: () => 1,
        getWireContent: () => ({
          algorithm: 'm.megolm.v1.aes-sha2',
          ciphertext: data.ciphertext,
        }),
      })
    } finally {
      guard.close()
    }
  }, fixture)
}

async function openPage(context, origin) {
  const page = await context.newPage()
  await page.goto(origin)
  return page
}

export async function verifyReplayStore(engine, channel, origin) {
  const profile = await mkdtemp(join(tmpdir(), 'bechat-replay-store-'))
  let context
  try {
    context = await engine.launchPersistentContext(profile, { channel })
    const first = await openPage(context, origin)
    const second = await openPage(context, origin)

    // Both tabs operate on the guard only. The Matrix SDK crypto store has no
    // simultaneous writers here. The first committed event binds the bytes.
    const concurrent = await Promise.all([
      decide(first, storageFixture),
      decide(second, duplicate),
    ])
    assert.deepEqual([...concurrent].sort(), [false, true])
    const [accepted, denied] = concurrent[0]
      ? [storageFixture, duplicate]
      : [duplicate, storageFixture]

    await first.reload()
    assert.equal(await decide(first, accepted), true)
    assert.equal(await decide(first, denied), false)
    assert.equal(await decide(second, independent), true)

    await context.close()
    context = undefined
    context = await engine.launchPersistentContext(profile, { channel })
    const reopened = await openPage(context, origin)
    assert.equal(await decide(reopened, accepted), true)
    assert.equal(await decide(reopened, denied), false)

    await reopened.evaluate((device) => {
      return new Promise((resolve, reject) => {
        const request = globalThis.indexedDB.deleteDatabase(
          `bechat-lab-replay-${device}`,
        )
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
        request.onblocked = () =>
          reject(new Error('Guard store deletion blocked'))
      })
    }, storageFixture.device)
    assert.equal(
      await decide(reopened, denied),
      true,
      'An empty store has no history',
    )
    assert.equal(await decide(reopened, accepted), false)

    const damaged = {
      ...storageFixture,
      device: 'replay-storage-invalid-schema',
    }
    await reopened.evaluate((device) => {
      return new Promise((resolve, reject) => {
        const request = globalThis.indexedDB.open(
          `bechat-lab-replay-${device}`,
          1,
        )
        request.onsuccess = () => {
          request.result.close()
          resolve()
        }
        request.onerror = () => reject(request.error)
      })
    }, damaged.device)
    await assert.rejects(decide(reopened, damaged), /NotFoundError/)
  } finally {
    await context?.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 3 })
  }
}
