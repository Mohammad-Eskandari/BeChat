import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

type Status =
  'ready' | 'update' | 'updating' | 'registration-error' | 'update-error' | null
export const usePwaStatus = create<{ status: Status }>()(() => ({
  status: null,
}))
export const dismissPwaStatus = () => usePwaStatus.setState({ status: null })
const setStatus = (status: Status) => usePwaStatus.setState({ status })

let registration: ServiceWorkerRegistration | undefined
let previousController: ServiceWorker | null = null

export function setupPwa() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onOfflineReady: () => setStatus('ready'),
    onNeedRefresh: () => {
      if (usePwaStatus.getState().status === 'updating') return
      previousController = navigator.serviceWorker.controller
      setStatus('update')
    },
    onRegisteredSW: (_url, workerRegistration) => {
      registration = workerRegistration
    },
    // Reload only after this tab accepts the update and gains a new controller.
    onNeedReload: () => {},
    onRegisterError: () => setStatus('registration-error'),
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
