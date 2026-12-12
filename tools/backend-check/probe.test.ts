import { afterEach, expect, it, vi } from 'vitest'
import { approvedTargets } from './approved-targets'
import { createBrowserTransport, syntheticMarker } from './browser-transport'
import { ProbeFailure, runQualification } from './probe'

const fixture = {
  label: 'Synthetic unit fixture',
  origin: 'https://probe.invalid',
  approvalReference: 'test only',
  webSocket: false,
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('ships with no approved endpoints and rejects credentialed origins', () => {
  expect(approvedTargets).toEqual([])
  expect(() =>
    createBrowserTransport({
      ...fixture,
      origin: 'https://secret@probe.invalid',
    }),
  ).toThrow()
})

it('requests a fixed marker without credentials, redirects, referrer, cache or a body', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(syntheticMarker))
  vi.stubGlobal('fetch', fetch)
  const report = await runQualification(
    createBrowserTransport(fixture),
    new AbortController().signal,
  )
  expect(report).toEqual([
    { step: 'https', outcome: 'passed', milliseconds: expect.any(Number) },
  ])
  const [url, options] = fetch.mock.calls[0]!
  expect(url.href).toBe('https://probe.invalid/bechat-qualification/https')
  expect(options).toMatchObject({
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  expect(options).not.toHaveProperty('body')
})

it('reports a wrong response and does not proceed to a socket', async () => {
  const connect = vi.fn()
  const report = await runQualification(
    {
      https: () => Promise.reject(new ProbeFailure('unexpected-response')),
      connect,
    },
    new AbortController().signal,
  )
  expect(report[0]?.outcome).toBe('unexpected-response')
  expect(connect).not.toHaveBeenCalled()
})

it('takes three measurements on one synthetic socket and closes it', async () => {
  vi.useFakeTimers()
  const socket = { echo: vi.fn().mockResolvedValue(undefined), close: vi.fn() }
  const connect = vi.fn().mockResolvedValue(socket)
  const result = runQualification(
    { https: async () => {}, connect },
    new AbortController().signal,
  )
  await vi.advanceTimersByTimeAsync(2_000)
  expect((await result).map((item) => item.outcome)).toEqual(
    Array(5).fill('passed'),
  )
  expect(socket.echo).toHaveBeenCalledTimes(3)
  expect(socket.close).toHaveBeenCalledOnce()
})

it('classifies a dropped socket and allows a separate owner-initiated retry', async () => {
  const close = vi.fn()
  const echo = vi
    .fn()
    .mockRejectedValueOnce(new ProbeFailure('interrupted'))
    .mockResolvedValue(undefined)
  const transport = {
    https: async () => {},
    connect: async () => ({ echo, close }),
  }
  const signal = new AbortController().signal
  const first = await runQualification(transport, signal)
  expect(first.at(-1)?.outcome).toBe('interrupted')
  expect(close).toHaveBeenCalledOnce()
  vi.useFakeTimers()
  const next = runQualification(transport, signal)
  await vi.advanceTimersByTimeAsync(2_000)
  expect((await next).at(-1)?.outcome).toBe('passed')
  expect(close).toHaveBeenCalledTimes(2)
})

it('classifies deadlines and cancels without starting a request when already aborted', async () => {
  vi.useFakeTimers()
  const https = vi.fn(
    (signal: AbortSignal) =>
      new Promise<void>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        })
      }),
  )
  const result = runQualification({ https }, new AbortController().signal)
  await vi.advanceTimersByTimeAsync(6_000)
  expect((await result)[0]?.outcome).toBe('timeout')
  expect(
    (await runQualification({ https }, AbortSignal.abort()))[0]?.outcome,
  ).toBe('cancelled')
  expect(https).toHaveBeenCalledOnce()
})
