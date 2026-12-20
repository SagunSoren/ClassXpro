import { useEffect, useSyncExternalStore } from 'react'

// Whether the sidebar is collapsed to an icon rail (desktop only). Shared by every
// page (each page renders its own AppShell) and remembered in this browser.

const storageKey = 'classxpro.sidebarCollapsed'
const listeners = new Set<() => void>()

function read() {
  try {
    return localStorage.getItem(storageKey) === 'true'
  } catch {
    return false // storage blocked (private mode, etc.): just start expanded
  }
}

let collapsed = read()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(subscribe, () => collapsed)
}

export function toggleSidebar() {
  collapsed = !collapsed
  try {
    localStorage.setItem(storageKey, String(collapsed))
  } catch {
    // Not remembered next visit, but still works for this one.
  }
  listeners.forEach((listener) => listener())
}

// Matches Tailwind's `lg` breakpoint: at this width and up the sidebar is always
// on screen; below it, it becomes a slide-in drawer.
const desktopQuery = '(min-width: 64rem)'

function subscribeToDesktop(listener: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

export function useIsDesktop() {
  return useSyncExternalStore(subscribeToDesktop, () => window.matchMedia(desktopQuery).matches)
}

/**
 * While the phone/tablet menu drawer is open: Esc closes it and the page behind
 * doesn't scroll. Shared by the super-admin and school layouts.
 */
export function useDrawerBehaviour(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, close])
}
