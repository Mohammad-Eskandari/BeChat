import { useEffect, useSyncExternalStore } from 'react'

function subscribeMedia(query: string, callback: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

const darkQuery = '(prefers-color-scheme: dark)'
const motionQuery = '(prefers-reduced-motion: reduce)'
const subscribeDark = (callback: () => void) =>
  subscribeMedia(darkQuery, callback)
const subscribeMotion = (callback: () => void) =>
  subscribeMedia(motionQuery, callback)

export function useSystemDark() {
  return useSyncExternalStore(
    subscribeDark,
    () => window.matchMedia(darkQuery).matches,
  )
}

export function useSystemReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
  )
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine)
}

export function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const root = document.documentElement
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const element = document.activeElement
        const editing =
          element instanceof HTMLTextAreaElement ||
          (element instanceof HTMLInputElement &&
            ['text', 'date'].includes(element.type))
        const keyboardVisible =
          editing &&
          Math.abs(viewport.scale - 1) < 0.01 &&
          window.innerHeight - viewport.height > 120
        root.toggleAttribute('data-keyboard', keyboardVisible)
        if (keyboardVisible) {
          root.style.setProperty('--keyboard-height', `${viewport.height}px`)
        } else {
          root.style.removeProperty('--keyboard-height')
        }
      })
    }
    viewport.addEventListener('resize', measure)
    window.addEventListener('focusin', measure)
    window.addEventListener('focusout', measure)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', measure)
      window.removeEventListener('focusin', measure)
      window.removeEventListener('focusout', measure)
      root.removeAttribute('data-keyboard')
      root.style.removeProperty('--keyboard-height')
    }
  }, [])
}
