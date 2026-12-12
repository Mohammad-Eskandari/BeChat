import type { ApprovedTarget } from './approved-targets'
import { ProbeFailure } from './probe'
import type { QualificationTransport } from './probe'

export const syntheticMarker = 'bechat-qualification-v1'

function waitForSocket(
  socket: WebSocket,
  eventName: 'open' | 'message',
  signal: AbortSignal,
  send?: () => void,
) {
  return new Promise<Event>((resolve, reject) => {
    const listeners = new AbortController()
    const options = { once: true, signal: listeners.signal }
    const fail = (error: unknown) => {
      listeners.abort()
      reject(error)
    }
    if (signal.aborted) {
      fail(signal.reason)
      return
    }
    socket.addEventListener(
      eventName,
      (event) => {
        listeners.abort()
        resolve(event)
      },
      options,
    )
    socket.addEventListener(
      'error',
      () =>
        fail(
          new ProbeFailure(
            eventName === 'open' ? 'network-or-policy' : 'interrupted',
          ),
        ),
      options,
    )
    socket.addEventListener(
      'close',
      () => fail(new ProbeFailure('interrupted')),
      options,
    )
    signal.addEventListener('abort', () => fail(signal.reason), options)
    try {
      send?.()
    } catch {
      fail(new ProbeFailure('interrupted'))
    }
  })
}

export function createBrowserTransport(
  target: ApprovedTarget,
): QualificationTransport {
  const origin = new URL(target.origin)
  if (
    origin.protocol !== 'https:' ||
    origin.origin !== target.origin ||
    !target.approvalReference.trim()
  ) {
    throw new Error(
      'An approved HTTPS origin without a path or credentials is required.',
    )
  }
  const httpsEndpoint = new URL('/bechat-qualification/https', origin)
  const socketEndpoint = new URL('/bechat-qualification/socket', origin)
  socketEndpoint.protocol = 'wss:'
  return {
    async https(signal) {
      const response = await fetch(httpsEndpoint, {
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal,
      })
      if (!response.ok || (await response.text()) !== syntheticMarker) {
        throw new ProbeFailure('unexpected-response')
      }
    },
    connect: target.webSocket
      ? async (signal) => {
          const socket = new WebSocket(socketEndpoint)
          try {
            await waitForSocket(socket, 'open', signal)
          } catch (error) {
            socket.close()
            throw error
          }
          return {
            async echo(attempt) {
              if (socket.readyState !== WebSocket.OPEN)
                throw new ProbeFailure('interrupted')
              const response = await waitForSocket(
                socket,
                'message',
                attempt,
                () => {
                  socket.send(syntheticMarker)
                },
              )
              if (
                !(response instanceof MessageEvent) ||
                response.data !== syntheticMarker
              ) {
                throw new ProbeFailure('unexpected-response')
              }
            },
            close: () => socket.close(),
          }
        }
      : undefined,
  }
}
