import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import WebSocket from 'ws'

process.env.WRANGLER_SEND_METRICS = 'false'
const { createTestHarness } = await import('wrangler')
const server = createTestHarness({
  workers: [
    {
      configPath: new URL('../wrangler.jsonc', import.meta.url),
      vars: { BECHAT_LOCAL: 'synthetic-only' },
    },
  ],
})

const path = '/api/conversation'
const sockets = new Set()
let origin

before(async () => {
  const { url } = await server.listen()
  origin = new URL(url)
  origin.hostname = '127.0.0.1'
  assert.equal((await request('/health')).status, 200)
  await server.getWorker().applyD1Migrations('DB')
})

after(async () => {
  for (const socket of sockets) socket.terminate()
  await server.close()
})

function request(route, token, options = {}) {
  const headers = new Headers(options.headers)
  if (token) headers.set('Cookie', `bechat_poc=${token}`)
  return fetch(new URL(route, origin), {
    ...options,
    headers,
    signal: AbortSignal.timeout(8_000),
  })
}

const a = 'synthetic-seat-a'
const b = 'synthetic-seat-b'

async function send(token, operationId, fixture = 'fixture-hello') {
  const response = await request(`${path}/messages`, token, {
    method: 'POST',
    headers: { Origin: origin.origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ operationId, fixture }),
  })
  return { status: response.status, body: await response.json() }
}

async function history(token, after = 0) {
  const response = await request(`${path}/messages?after=${after}`, token)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  return response.json()
}

function openSocket(token, requestOrigin = origin.origin) {
  const endpoint = new URL(`${path}/realtime`, origin)
  endpoint.protocol = 'ws:'
  const socket = new WebSocket(endpoint, {
    headers: { Cookie: `bechat_poc=${token}`, Origin: requestOrigin },
    handshakeTimeout: 8_000,
  })
  sockets.add(socket)
  socket.on('error', () => {})
  socket.once('close', () => sockets.delete(socket))
  const events = []
  socket.on('message', (message) => events.push(JSON.parse(message.toString())))
  return { socket, events }
}

async function nextEvent(connection) {
  if (connection.events.length === 0) {
    await once(connection.socket, 'message', {
      signal: AbortSignal.timeout(5_000),
    }).catch((cause) => {
      throw new Error('Expected a WebSocket event', { cause })
    })
  }
  return connection.events.shift()
}

async function connected(token) {
  const connection = openSocket(token)
  assert.deepEqual(await nextEvent(connection), { type: 'ready' })
  return connection
}

async function close(connection) {
  const closed = once(connection.socket, 'close', {
    signal: AbortSignal.timeout(5_000),
  }).catch((cause) => {
    throw new Error('Expected the WebSocket close handshake to finish', {
      cause,
    })
  })
  connection.socket.close(1000)
  await closed
}

test('only two synthetic identities can read, write, and subscribe', async () => {
  for (const token of [null, 'synthetic-seat-c']) {
    assert.equal((await request(`${path}/messages`, token)).status, 401)
    assert.equal((await send(token, 'unauthorized-attempt')).status, 401)
  }
  const forged = await request(`${path}/messages`, null, {
    headers: { 'X-Synthetic-Author': 'demo-a' },
  })
  assert.equal(forged.status, 401)
  const duplicateCookie = await request(`${path}/messages`, null, {
    headers: { Cookie: `bechat_poc=${a}; bechat_poc=${b}` },
  })
  assert.equal(duplicateCookie.status, 401)
  const foreignSocket = openSocket('synthetic-seat-c')
  await assert.rejects(once(foreignSocket.socket, 'open'), /401/)
  const wrongOrigin = openSocket(a, 'http://localhost:9000')
  await assert.rejects(once(wrongOrigin.socket, 'open'), /403/)
  assert.deepEqual((await history(a)).messages, [])
  assert.deepEqual((await history(b)).messages, [])
})

test('only one conversation and the fixed fixture payloads are accepted', async () => {
  assert.equal((await request('/api/conversations/2/messages', a)).status, 404)
  assert.equal((await send(a, 'bad-fixture', 'unrecognized')).status, 400)
  assert.equal((await send(a, 'bad operation id')).status, 400)
  const customAuthor = await request(`${path}/messages`, a, {
    method: 'POST',
    headers: { Origin: origin.origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      operationId: 'identity-override',
      fixture: 'fixture-hello',
      author: 'demo-b',
    }),
  })
  assert.equal(customAuthor.status, 400)
  assert.equal((await request(`${path}/messages?after=-1`, a)).status, 400)
  assert.equal(
    (await request(`${path}/messages?after=1&after=2`, a)).status,
    400,
  )
  assert.deepEqual((await history(a)).messages, [])
})

test('both seats receive live events and simultaneous retries write and broadcast once', async () => {
  const first = await connected(a)
  const second = await connected(b)
  try {
    const attempts = await Promise.all([send(a, 'same-op'), send(a, 'same-op')])
    assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 201])
    assert.equal(attempts.filter(({ body }) => body.duplicate).length, 1)
    const canonical = attempts[0].body.message
    assert.equal(canonical.author, 'demo-a')
    assert.deepEqual(attempts[1].body.message, canonical)
    assert.deepEqual(await nextEvent(first), {
      type: 'fixture',
      message: canonical,
    })
    assert.deepEqual(await nextEvent(second), {
      type: 'fixture',
      message: canonical,
    })
    assert.equal((await send(a, 'same-op', 'fixture-ack')).status, 409)

    const partner = await send(b, 'same-op', 'fixture-ack')
    assert.equal(partner.status, 201)
    assert.equal(partner.body.message.author, 'demo-b')
    assert.ok(partner.body.message.sequence > canonical.sequence)
    assert.deepEqual(await nextEvent(first), {
      type: 'fixture',
      message: partner.body.message,
    })
    assert.deepEqual(await nextEvent(second), {
      type: 'fixture',
      message: partner.body.message,
    })
    assert.deepEqual((await history(b)).messages, [
      canonical,
      partner.body.message,
    ])
  } finally {
    await Promise.all([close(first), close(second)])
  }
})

test('reconnect catches up from D1 after a disconnect and an object restart, then resumes live events', async () => {
  const initial = await connected(b)
  const before = await send(a, 'before-disconnect')
  assert.equal(before.status, 201)
  const cursor = (await nextEvent(initial)).message.sequence
  const dropped = once(initial.socket, 'close', {
    signal: AbortSignal.timeout(5_000),
  })
  initial.socket.terminate()
  await dropped
  const missed = await send(a, 'while-offline', 'fixture-reconnect')
  assert.equal(missed.status, 201)
  await server.getWorker().evictDurableObject('ROOM', {
    name: 'synthetic-room-1',
    webSockets: 'close',
  })

  const next = await connected(b)
  try {
    const overlapping = await send(a, 'during-catch-up')
    assert.equal(overlapping.status, 201)
    const recovered = await history(b, cursor)
    assert.deepEqual(recovered.messages, [
      missed.body.message,
      overlapping.body.message,
    ])
    assert.equal(recovered.hasMore, false)
    assert.equal(recovered.nextAfter, overlapping.body.message.sequence)
    const buffered = await nextEvent(next)
    assert.deepEqual(buffered, {
      type: 'fixture',
      message: overlapping.body.message,
    })
    const combined = new Map(
      [...recovered.messages, buffered.message].map((message) => [
        message.sequence,
        message,
      ]),
    )
    assert.deepEqual([...combined.values()], recovered.messages)
    const retry = await send(a, 'while-offline', 'fixture-reconnect')
    assert.deepEqual(retry, {
      status: 200,
      body: { message: missed.body.message, duplicate: true },
    })
    const live = await send(a, 'after-reconnect')
    assert.equal(live.status, 201)
    assert.deepEqual(await nextEvent(next), {
      type: 'fixture',
      message: live.body.message,
    })
  } finally {
    await close(next)
  }
})

test('history pages use a bounded, ordered cursor with no repeated records', async () => {
  const initial = await history(b)
  for (let index = 0; index < 26; index += 1) {
    assert.equal((await send(b, `page-${index}`)).status, 201)
  }
  const firstPage = await history(b, initial.nextAfter)
  assert.equal(firstPage.messages.length, 25)
  assert.equal(firstPage.hasMore, true)
  const secondPage = await history(b, firstPage.nextAfter)
  assert.equal(secondPage.hasMore, false)
  assert.equal(secondPage.messages.length, 1)
  const all = [...firstPage.messages, ...secondPage.messages]
  assert.deepEqual(
    all.map((message) => message.operationId),
    Array.from({ length: 26 }, (_, i) => `page-${i}`),
  )
})
