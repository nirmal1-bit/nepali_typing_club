import { useSyncExternalStore } from 'react'

/** Clean path routing (/, /learn, /lesson/1, /roman/lesson/1, /test, /profile, /badges, /keyboard, /cheat-sheet). */
export const onRoute = (f: () => void) => {
  window.addEventListener('popstate', f)
  window.addEventListener('hashchange', f)
  return () => {
    window.removeEventListener('popstate', f)
    window.removeEventListener('hashchange', f)
  }
}

export function currentPath(): string {
  const h = location.hash
  if (h) {
    const m = h.match(/^#lesson=(\d+)$/)
    if (m) return `/lesson/${m[1]}`
    if (h === '#learn' || h === '#test' || h === '#profile' || h === '#badges' || h === '#keyboard' || h === '#welcome') {
      return `/${h.slice(1)}`
    }
  }
  return location.pathname.replace(/\/+$/, '') || '/'
}

export const useRoute = () => useSyncExternalStore(onRoute, currentPath)

/** `replace` keeps Back pointing at the course map when moving from one lesson to the next. */
export function go(path: string, replace = false) {
  const next = path.startsWith('/') ? path : `/${path}`
  if (next === currentPath() && !location.hash) return
  history[replace ? 'replaceState' : 'pushState'](null, '', next)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo(0, 0)
}
