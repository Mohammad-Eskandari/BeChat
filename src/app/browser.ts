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

const standaloneQuery = '(display-mode: standalone)'
const subscribeStandalone = (callback: () => void) =>
  subscribeMedia(standaloneQuery, callback)

export function useStandalone() {
  return useSyncExternalStore(
    subscribeStandalone,
    () =>
      window.matchMedia(standaloneQuery).matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  )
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
          window.innerHeight - viewport.height >
            Math.min(120, window.innerHeight * 0.24)
        root.toggleAttribute('data-keyboard', keyboardVisible)
        if (keyboardVisible) {
          root.style.setProperty('--keyboard-height', `${viewport.height}px`)
          root.style.setProperty('--keyboard-top', `${viewport.offsetTop}px`)
        } else {
          root.style.removeProperty('--keyboard-height')
          root.style.removeProperty('--keyboard-top')
        }
      })
    }
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    window.addEventListener('focusin', measure)
    window.addEventListener('focusout', measure)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', measure)
      viewport.removeEventListener('scroll', measure)
      window.removeEventListener('focusin', measure)
      window.removeEventListener('focusout', measure)
      root.removeAttribute('data-keyboard')
      root.style.removeProperty('--keyboard-height')
      root.style.removeProperty('--keyboard-top')
    }
  }, [])
}
