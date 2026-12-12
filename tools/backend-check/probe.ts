export type Failure =
  | 'timeout'
  | 'cancelled'
  | 'network-or-policy'
  | 'unexpected-response'
  | 'interrupted'

export class ProbeFailure extends Error {
  constructor(readonly kind: Failure) {
    super(kind)
  }
}

export interface ProbeSocket {
  echo(signal: AbortSignal): Promise<void>
  close(): void
}

export interface QualificationTransport {
  https(signal: AbortSignal): Promise<void>
  connect?: (signal: AbortSignal) => Promise<ProbeSocket>
}

export interface Measurement {
  step: 'https' | 'websocket' | 'echo'
  milliseconds: number
  outcome: 'passed' | Failure
}

async function measure<T>(
  step: Measurement['step'],
  signal: AbortSignal,
  operation: (signal: AbortSignal) => Promise<T>,
  report: Measurement[],
) {
  const start = performance.now()
  const attempt = new AbortController()
  let timedOut = false
  const timeout = setTimeout(() => {
    timedOut = true
    attempt.abort()
  }, 6_000)
  const cancel = () => attempt.abort()
  signal.addEventListener('abort', cancel, { once: true })
  let outcome: Measurement['outcome'] = 'passed'
  try {
    if (signal.aborted) throw signal.reason
    return await operation(attempt.signal)
  } catch (error) {
    outcome = signal.aborted
      ? 'cancelled'
      : timedOut
        ? 'timeout'
        : error instanceof ProbeFailure
          ? error.kind
          : 'network-or-policy'
    return null
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', cancel)
    report.push({
      step,
      outcome,
      milliseconds: Math.round(performance.now() - start),
    })
  }
}

function pause(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, 1_000)
    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

export async function runQualification(
  transport: QualificationTransport,
  signal: AbortSignal,
) {
  const report: Measurement[] = []
  if (
    (await measure('https', signal, transport.https, report)) === null ||
    !transport.connect
  )
    return report
  const socket = await measure('websocket', signal, transport.connect, report)
  if (!socket) return report
  try {
    for (let sample = 0; sample < 3; sample += 1) {
      if (
        (await measure(
          'echo',
          signal,
          (attempt) => socket.echo(attempt),
          report,
        )) === null
      )
        break
      if (sample < 2) await pause(signal)
    }
  } catch {
    report.push({ step: 'echo', outcome: 'cancelled', milliseconds: 0 })
  } finally {
    socket.close()
  }
  return report
}
