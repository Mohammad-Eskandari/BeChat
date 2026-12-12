import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

type Status = 'ready' | 'update' | 'registration-error' | 'update-error' | null
export const usePwaStatus = create<{ status: Status }>()(() => ({
  status: null,
}))
export const dismissPwaStatus = () => usePwaStatus.setState({ status: null })
const setStatus = (status: Status) => usePwaStatus.setState({ status })

let applyUpdate: ReturnType<typeof registerSW> | undefined

export function setupPwa() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  applyUpdate = registerSW({
    immediate: true,
    onOfflineReady: () => setStatus('ready'),
    onNeedRefresh: () => setStatus('update'),
    onRegisterError: () => setStatus('registration-error'),
  })
}

export async function activatePwaUpdate() {
  try {
    await applyUpdate?.()
  } catch {
    setStatus('update-error')
  }
}
