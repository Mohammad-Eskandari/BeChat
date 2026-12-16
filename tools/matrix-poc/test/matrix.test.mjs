import assert from 'node:assert/strict'
import { createHmac, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { compose, prepare, startStack } from '../scripts/stack.mjs'
import { verifyReplayStore } from './replay-store.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const synapse = 'http://127.0.0.1:8418'
const clientApi = '/_matrix/client/v3'
const seats = ['bechat_a', 'bechat_b']
const testProject = `bechat-matrix-test-${randomBytes(6).toString('hex')}`

const lines = {
  a: 'MATRIX_LAB_A_TO_B',
  b: 'MATRIX_LAB_B_TO_A',
  offline: 'MATRIX_LAB_OFFLINE',
  revoked: 'MATRIX_LAB_AFTER_REVOKE',
}

function request(path, { method = 'GET', token, data } = {}) {
  return fetch(new URL(path, synapse), {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(8_000),
    redirect: 'error',
  })
}

async function until(description, probe) {
  const start = Date.now()
  for (;;) {
    const result = await probe()
    if (result) return result
    if (Date.now() - start > 45_000)
      throw new Error(`Timed out waiting for ${description}.`)
    await delay(400)
  }
}

async function ready() {
  await until('loopback Synapse', async () => {
    const response = await request('/_matrix/client/versions').catch(
      () => undefined,
    )
    if (!response?.ok) return false
    assert.ok((await response.json()).versions.includes('v1.11'))
    return true
  })
}

async function register(username, secret) {
  const password = randomBytes(24).toString('hex')
  const path = '/_synapse/admin/v1/register'
  const response = await request(path)
  assert.equal(response.status, 200)
  const { nonce } = await response.json()
  const mac = createHmac('sha1', secret)
    .update([nonce, username, password, 'notadmin'].join('\0'))
    .digest('hex')
  const created = await request(path, {
    method: 'POST',
    data: { nonce, username, password, admin: false, mac },
  })
  assert.equal(
    created.status,
    200,
    'Could not provision a fictional account on a fresh lab database',
  )
  const session = await created.json()
  // Shared-secret registration creates an implicit login. Revoke it before testing login/device boundaries.
  const logout = await request(`${clientApi}/logout`, {
    method: 'POST',
    token: session.access_token,
    data: {},
  })
  assert.equal(logout.status, 200)
  return password
}

function auditRows() {
  const sql = `SELECT json_build_object(
    'users', (SELECT json_agg(name ORDER BY name) FROM users),
    'rooms', (SELECT count(*) FROM rooms),
    'events', (SELECT json_agg(json_build_object('id', event_id, 'event', json::json)) FROM event_json)
  );`
  return JSON.parse(
    compose(
      [
        'exec',
        '-T',
        'postgres',
        'psql',
        '-XAt',
        '-U',
        'synapse',
        '-d',
        'synapse',
        '-v',
        'ON_ERROR_STOP=1',
        '-c',
        sql,
      ],
      { capture: true, project: testProject },
    ),
  )
}

async function browserSeat(browser, origin) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(origin)
  try {
    await page.waitForFunction(() => !!globalThis.matrixLab, undefined, {
      timeout: 15_000,
    })
  } catch (error) {
    throw new Error(
      `Loopback browser harness failed to load. ${errors.join('\n')}`,
      { cause: error },
    )
  }
  return {
    context,
    call(method, ...args) {
      return page.evaluate(
        ({ method, args }) => globalThis.matrixLab[method](...args),
        { method, args },
      )
    },
  }
}

test(
  'Synapse PostgreSQL and Matrix Rust/WASM browser experiment',
  { timeout: 230_000 },
  async (t) => {
    prepare()
    t.after(() => compose(['down', '--volumes'], { project: testProject }))
    startStack(testProject)
    await ready()

    const { registration_shared_secret: secret } = JSON.parse(
      readFileSync(
        new URL('../.local/homeserver.json', import.meta.url),
        'utf8',
      ),
    )
    const [passwordA, passwordB] = await Promise.all(
      seats.map((seat) => register(seat, secret)),
    )
    const vite = await createServer({
      root,
      configFile: false,
      server: {
        host: '127.0.0.1',
        port: 8419,
        strictPort: true,
        proxy: { '/_matrix': synapse },
      },
    })
    t.after(() => vite.close())
    await vite.listen()

    const engine =
      process.env.BECHAT_MATRIX_BROWSER === 'webkit' ? webkit : chromium
    const channel =
      engine === chromium ? process.env.BECHAT_CHROMIUM_CHANNEL : undefined
    const browser = await engine.launch({ channel })
    t.after(() => browser.close())
    const origin = 'http://127.0.0.1:8419'
    await t.test(
      'qualifies the lab fingerprint store under concurrency, reload, restart, loss and invalid schema',
      { timeout: 50_000 },
      () => verifyReplayStore(engine, channel, origin),
    )
    const [a, b] = await Promise.all([
      browserSeat(browser, origin),
      browserSeat(browser, origin),
    ])
    const [sessionA, sessionB] = await Promise.all([
      a.call('login', seats[0], passwordA, 'Fixture A'),
      b.call('login', seats[1], passwordB, 'Fixture B'),
    ])
    await Promise.all([
      a.call('setUpIdentity', seats[0], passwordA),
      b.call('setUpIdentity', seats[1], passwordB),
    ])
    const room = await a.call('createRoom', sessionB.user_id)
    const roomApi = `${clientApi}/rooms/${encodeURIComponent(room)}`
    const eventPath = (id) => `${roomApi}/event/${encodeURIComponent(id)}`

    await t.test(
      'rejects anonymous access, public signup and the authenticated invitee before joining',
      async () => {
        assert.equal((await request(`${clientApi}/sync`)).status, 401)
        assert.equal(
          (
            await request(`${clientApi}/register`, {
              method: 'POST',
              data: {
                username: 'denied_signup_fixture',
                password: 'synthetic-only',
              },
            })
          ).status,
          403,
        )
        assert.equal(
          (
            await request(`${clientApi}/login`, {
              method: 'POST',
              data: {
                type: 'm.login.password',
                identifier: { type: 'm.id.user', user: seats[0] },
                password: 'incorrect-synthetic-password',
              },
            })
          ).status,
          403,
        )
        assert.equal(
          (
            await request(`${roomApi}/send/m.room.message/pre-join`, {
              method: 'PUT',
              token: sessionB.access_token,
              data: { msgtype: 'm.text', body: 'DENIED_FIXTURE' },
            })
          ).status,
          403,
        )
        assert.equal(
          (await request('/_matrix/federation/v1/version')).status,
          404,
        )
      },
    )

    await b.call('join', room)
    await Promise.all([a.call('ready', room), b.call('ready', room)])
    await t.test(
      'verifies both user identities with the SDK SAS ceremony',
      async () => {
        await a.call('inviteVerification', sessionB.user_id, room)
        await b.call('acceptVerification', sessionA.user_id)
        const [sasA, sasB] = await Promise.all([
          a.call('compareSas', true),
          b.call('compareSas', false),
        ])
        assert.equal(sasA.length, 7)
        assert.deepEqual(sasA, sasB)
        await Promise.all([
          a.call('confirmSas', sessionB.user_id),
          b.call('confirmSas', sessionA.user_id),
        ])
      },
    )

    let first, second, offline, afterRevocation
    await t.test(
      'encrypts both directions and deduplicates replay of the encrypted transaction',
      async () => {
        first = await a.call('send', room, lines.a, 'fixture-a-transaction')
        second = await b.call('send', room, lines.b)
        assert.equal(await b.call('receive', room, first), lines.a)
        assert.equal(await a.call('receive', room, second), lines.b)
        const wire = await request(eventPath(first), {
          token: sessionA.access_token,
        })
        assert.equal(wire.status, 200)
        const { type, content } = await wire.json()
        assert.equal(type, 'm.room.encrypted')
        const replay = await request(
          `${roomApi}/send/m.room.encrypted/fixture-a-transaction`,
          {
            method: 'PUT',
            token: sessionA.access_token,
            data: content,
          },
        )
        assert.equal(replay.status, 200)
        assert.equal((await replay.json()).event_id, first)
        assert.equal((await request(eventPath(first))).status, 401)
      },
    )

    const recoveryKey = await b.call('enableBackup')
    await t.test(
      'reconnects after a network interruption and decrypts the missed event',
      async () => {
        await b.context.setOffline(true)
        await assert.rejects(b.call('checkNetwork'))
        offline = await a.call('send', room, lines.offline)
        await b.context.setOffline(false)
        assert.equal(await b.call('checkNetwork'), true)
        await b.call('retrySync')
        assert.equal(await b.call('receive', room, offline), lines.offline)
      },
    )

    const restored = await browserSeat(browser, origin)
    let replacement
    await t.test(
      'restores encrypted history from key backup in a fresh browser context',
      async () => {
        const versionResponse = await request(
          `${clientApi}/room_keys/version`,
          { token: sessionB.access_token },
        )
        assert.equal(versionResponse.status, 200)
        const { version } = await versionResponse.json()
        await until('encrypted room-key upload', async () => {
          const response = await request(
            `${clientApi}/room_keys/keys?version=${encodeURIComponent(version)}`,
            { token: sessionB.access_token },
          )
          if (!response.ok) return false
          return (
            Object.keys((await response.json()).rooms?.[room]?.sessions ?? {})
              .length > 0
          )
        })
        replacement = await restored.call(
          'login',
          seats[1],
          passwordB,
          'Fixture B recovery',
          recoveryKey,
        )
        // Verify the history is opaque in this new browser until it restores the client's keys.
        const before = await restored.call('decryptFetched', room, first)
        assert.notEqual(before.body, lines.a)
        const result = await restored.call('restoreBackup')
        assert.ok(result.imported > 0)
        assert.deepEqual(await restored.call('decryptFetched', room, first), {
          type: 'm.room.message',
          body: lines.a,
          failed: false,
          reason: null,
        })
      },
    )

    await t.test(
      'accepts same-event decryption and withholds copied ciphertext under a different event identity',
      async () => {
        const original = await request(eventPath(first), {
          token: sessionA.access_token,
        })
        assert.equal(original.status, 200)
        const known = await restored.call('decryptFetched', room, first)
        assert.equal(
          known.body,
          lines.a,
          'Replay requires the same device to have successfully decrypted the original',
        )
        const originalEvent = await original.json()
        assert.deepEqual(
          await restored.call('decryptWire', originalEvent),
          known,
        )
        assert.deepEqual(
          await restored.call('decryptWire', {
            ...originalEvent,
            event_id: '$lab-replay-fixture',
          }),
          {
            type: 'm.room.encrypted',
            body: undefined,
            failed: true,
            reason: 'ciphertext_replay',
          },
        )
        assert.deepEqual(
          await restored.call('decryptWire', originalEvent),
          known,
        )
      },
    )

    await t.test(
      'revokes the original device and blocks further API access with its token',
      async () => {
        await restored.call('revoke', sessionB.device_id, seats[1], passwordB)
        assert.equal(
          (await request(`${clientApi}/sync`, { token: sessionB.access_token }))
            .status,
          401,
        )
        assert.equal(
          (await request(eventPath(first), { token: sessionB.access_token }))
            .status,
          401,
        )
        const devices = await request(`${clientApi}/devices`, {
          token: replacement.access_token,
        })
        assert.equal(devices.status, 200)
        assert.deepEqual(
          (await devices.json()).devices.map(({ device_id }) => device_id),
          [replacement.device_id],
        )
        await a.call(
          'rotateAfterRevocation',
          room,
          sessionB.user_id,
          sessionB.device_id,
          replacement.device_id,
        )
        afterRevocation = await a.call('send', room, lines.revoked)
        assert.equal(
          await restored.call('receive', room, afterRevocation),
          lines.revoked,
        )
        const original = await request(eventPath(first), {
          token: sessionA.access_token,
        })
        assert.equal(original.status, 200)
        assert.equal(
          (await b.call('decryptWire', await original.json())).body,
          lines.a,
        )
        const rotated = await request(eventPath(afterRevocation), {
          token: sessionA.access_token,
        })
        assert.equal(rotated.status, 200)
        const denied = await b.call('decryptWire', await rotated.json())
        assert.equal(denied.failed, true)
        assert.notEqual(denied.body, lines.revoked)
        await b.call('stop')
      },
    )

    await t.test(
      'inspects PostgreSQL and finds two users, one room and ciphertext for all fixtures',
      () => {
        const audit = auditRows()
        assert.deepEqual(
          audit.users,
          seats.map((seat) => `@${seat}:bechat-lab.test`),
        )
        assert.equal(audit.rooms, 1)
        const stored = JSON.stringify(audit.events)
        for (const fixture of Object.values(lines))
          assert.ok(!stored.includes(fixture))
        for (const eventId of [first, second, offline, afterRevocation]) {
          const event = audit.events.find(
            (candidate) => candidate.id === eventId,
          )?.event
          assert.equal(event?.type, 'm.room.encrypted')
          assert.equal(event.content.algorithm, 'm.megolm.v1.aes-sha2')
          assert.equal(typeof event.content.ciphertext, 'string')
          assert.equal(event.content.body, undefined)
        }
      },
    )
  },
)
