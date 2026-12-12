import { DurableObject } from 'cloudflare:workers'

interface Env {
  DB: D1Database
  ROOM: DurableObjectNamespace<SyntheticRoom>
  BECHAT_LOCAL?: string
}

type Author = 'demo-a' | 'demo-b'
type Fixture = 'fixture-hello' | 'fixture-ack' | 'fixture-reconnect'
type Message = {
  sequence: number
  author: Author
  operationId: string
  fixture: Fixture
}
type MessageInput = Pick<Message, 'operationId' | 'fixture'>

const fixtures: readonly string[] = [
  'fixture-hello',
  'fixture-ack',
  'fixture-reconnect',
]
const fields = 'sequence, author, operation_id AS operationId, fixture'
const pageSize = 25

function isAuthor(value: string | null): value is Author {
  return value === 'demo-a' || value === 'demo-b'
}

function identify(request: Request): Author | null {
  const cookies = request.headers.get('Cookie')?.split(';') ?? []
  const sessions = cookies
    .map((cookie) => cookie.trim())
    .filter((cookie) => cookie.startsWith('bechat_poc='))
  if (sessions.length !== 1) return null
  const token = sessions[0]?.slice('bechat_poc='.length)
  if (token === 'synthetic-seat-a') return 'demo-a'
  if (token === 'synthetic-seat-b') return 'demo-b'
  return null
}

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

function failure(status: number, error: string) {
  return json({ error }, status)
}

async function messageInput(request: Request): Promise<MessageInput | null> {
  if (
    request.headers.get('Content-Type')?.split(';', 1)[0] !== 'application/json'
  )
    return null
  const reader = request.body?.getReader()
  if (!reader) return null
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false })
    let text = ''
    let size = 0
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 256) {
        await reader.cancel()
        return null
      }
      text += decoder.decode(value, { stream: true })
    }
    const input: unknown = JSON.parse(text + decoder.decode())
    if (
      !input ||
      typeof input !== 'object' ||
      Object.keys(input).length !== 2 ||
      !('operationId' in input) ||
      !('fixture' in input)
    )
      return null
    const { operationId, fixture } = input
    if (
      typeof operationId !== 'string' ||
      !/^[a-z0-9-]{1,48}$/.test(operationId) ||
      typeof fixture !== 'string' ||
      !fixtures.includes(fixture)
    )
      return null
    return { operationId, fixture: fixture as Fixture }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

async function readMessages(db: D1Database, url: URL) {
  const cursor = url.searchParams.get('after') ?? '0'
  const after = Number(cursor)
  if (
    !/^\d+$/.test(cursor) ||
    !Number.isSafeInteger(after) ||
    url.searchParams.getAll('after').length > 1
  ) {
    return failure(400, 'invalid_cursor')
  }
  const { results } = await db
    .prepare(
      `SELECT ${fields} FROM synthetic_messages WHERE room = 1 AND sequence > ? ORDER BY sequence LIMIT ?`,
    )
    .bind(after, pageSize + 1)
    .all<Message>()
  const messages = results.slice(0, pageSize)
  return json({
    messages,
    nextAfter: messages.at(-1)?.sequence ?? after,
    hasMore: results.length > pageSize,
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (
      env.BECHAT_LOCAL !== 'synthetic-only' ||
      url.protocol !== 'http:' ||
      url.hostname !== '127.0.0.1'
    ) {
      return failure(404, 'local_only')
    }
    if (url.pathname === '/health' && request.method === 'GET')
      return json({ status: 'synthetic-only' })
    const author = identify(request)
    if (!author) return failure(401, 'unauthorized')

    if (
      url.pathname === '/api/conversation/messages' &&
      request.method === 'GET'
    ) {
      return readMessages(env.DB, url)
    }
    const room = env.ROOM.get(env.ROOM.idFromName('synthetic-room-1'))
    if (
      url.pathname === '/api/conversation/messages' &&
      request.method === 'POST'
    ) {
      if (request.headers.get('Origin') !== url.origin)
        return failure(403, 'origin_required')
      const input = await messageInput(request)
      if (!input) return failure(400, 'invalid_fixture')
      return room.fetch('http://room.internal/publish', {
        method: 'POST',
        headers: {
          'X-Synthetic-Author': author,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      })
    }
    if (
      url.pathname === '/api/conversation/realtime' &&
      request.method === 'GET'
    ) {
      if (request.headers.get('Origin') !== url.origin)
        return failure(403, 'origin_required')
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return failure(426, 'websocket_required')
      const headers = new Headers(request.headers)
      headers.delete('Cookie')
      headers.set('X-Synthetic-Author', author)
      return room.fetch('http://room.internal/listen', { headers })
    }
    return failure(404, 'unknown_route')
  },
} satisfies ExportedHandler<Env>

export class SyntheticRoom extends DurableObject<Env> {
  private queue = Promise.resolve()

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname
    const author = request.headers.get('X-Synthetic-Author')
    if (this.env.BECHAT_LOCAL !== 'synthetic-only' || !isAuthor(author)) {
      return failure(401, 'unauthorized')
    }
    if (
      path === '/listen' &&
      request.headers.get('Upgrade')?.toLowerCase() === 'websocket'
    ) {
      const [client, server] = Object.values(new WebSocketPair())
      if (!client || !server) return failure(503, 'socket_unavailable')
      this.ctx.acceptWebSocket(server)
      server.send(JSON.stringify({ type: 'ready' }))
      return new Response(null, { status: 101, webSocket: client })
    }
    if (path !== '/publish' || request.method !== 'POST')
      return failure(404, 'unknown_route')
    const input = await messageInput(request)
    if (!input) return failure(400, 'invalid_fixture')

    const write = this.queue.then(() => this.publish(author, input))
    this.queue = write.then(
      () => {},
      () => {},
    )
    return write
  }

  webSocketMessage(socket: WebSocket) {
    socket.close(1008, 'This stream only delivers fixture events')
  }

  webSocketClose(socket: WebSocket, code: number, reason: string) {
    if (code === 1005 || code === 1006 || code === 1015) socket.close()
    else socket.close(code, reason)
  }

  private async publish(author: Author, input: MessageInput) {
    const message = await this.env.DB.prepare(
      `INSERT INTO synthetic_messages (author, operation_id, fixture)
       VALUES (?, ?, ?)
       ON CONFLICT (author, operation_id) DO NOTHING
       RETURNING ${fields}`,
    )
      .bind(author, input.operationId, input.fixture)
      .first<Message>()

    if (!message) {
      const existing = await this.env.DB.prepare(
        `SELECT ${fields} FROM synthetic_messages WHERE author = ? AND operation_id = ?`,
      )
        .bind(author, input.operationId)
        .first<Message>()
      if (!existing) return failure(503, 'retry_write')
      if (existing.fixture !== input.fixture)
        return failure(409, 'operation_conflict')
      return json({ message: existing, duplicate: true })
    }

    const event = JSON.stringify({ type: 'fixture', message })
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState !== WebSocket.OPEN) continue
      try {
        socket.send(event)
      } catch {
        // The socket may close after the ready-state check. Durable history remains available.
      }
    }
    return json({ message, duplicate: false }, 201)
  }
}
