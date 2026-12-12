import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

type Status =
  'ready' | 'update' | 'updating' | 'registration-error' | 'update-error' | null
type WorkerStatus =
  | 'development'
  | 'unsupported'
  | 'registering'
  | 'registered'
  | 'controlled'
  | 'failed'
export const usePwaStatus = create<{
  status: Status
  worker: WorkerStatus
  hasUpdate: boolean
}>()(() => ({
  status: null,
  worker: import.meta.env.PROD ? 'registering' : 'development',
  hasUpdate: false,
}))
export const dismissPwaStatus = () => usePwaStatus.setState({ status: null })
const setStatus = (status: Status) => usePwaStatus.setState({ status })

let registration: ServiceWorkerRegistration | undefined
let previousController: ServiceWorker | null = null

export function setupPwa() {
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) {
    usePwaStatus.setState({ worker: 'unsupported' })
    return
  }
  const serviceWorker = navigator.serviceWorker
  const syncWorker = () => {
    usePwaStatus.setState({
      worker: serviceWorker.controller
        ? 'controlled'
        : registration
          ? 'registered'
          : 'registering',
      hasUpdate: Boolean(registration?.waiting),
    })
  }
  serviceWorker.addEventListener('controllerchange', syncWorker)
  syncWorker()
  registerSW({
    immediate: true,
    onOfflineReady: () => setStatus('ready'),
    onNeedRefresh: () => {
      if (usePwaStatus.getState().status === 'updating') return
      previousController = navigator.serviceWorker.controller
      usePwaStatus.setState({ status: 'update', hasUpdate: true })
    },
    onRegisteredSW: (_url, workerRegistration) => {
      registration = workerRegistration
      syncWorker()
    },
    // Reload only after this tab accepts the update and gains a new controller.
    onNeedReload: () => {},
    onRegisterError: () =>
      usePwaStatus.setState({
        status: 'registration-error',
        worker: 'failed',
      }),
  })
}

export function activatePwaUpdate() {
  const serviceWorker = navigator.serviceWorker
  const current = serviceWorker.controller
  if (current && current !== previousController) {
    window.location.reload()
    return
  }
  const waiting = registration?.waiting
  if (!waiting) {
    setStatus('update-error')
    return
  }

  setStatus('updating')
  const timeout = window.setTimeout(updateFailed, 15_000)
  serviceWorker.addEventListener('controllerchange', reloadWhenControlled)

  function cleanup() {
    window.clearTimeout(timeout)
    serviceWorker.removeEventListener('controllerchange', reloadWhenControlled)
  }

  function reloadWhenControlled() {
    if (!serviceWorker.controller || serviceWorker.controller === current)
      return
    cleanup()
    window.location.reload()
  }

  function updateFailed() {
    cleanup()
    setStatus('update-error')
  }

  try {
    waiting.postMessage({ type: 'SKIP_WAITING' })
  } catch {
    updateFailed()
  }
}
