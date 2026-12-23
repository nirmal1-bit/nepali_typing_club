import { useSyncExternalStore } from 'react'

/** The page lives in the address (#lesson=12, #test, #keyboard), so the browser's Back button works. */
const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
export const useHash = () => useSyncExternalStore(sub, () => location.hash)

/** `replace` keeps Back pointing at the course map when moving from one lesson to the next. */
export function go(hash: string, replace = false) {
  if (hash === location.hash) return
  history[replace ? 'replaceState' : 'pushState'](null, '', hash || location.pathname + location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  window.scrollTo(0, 0)
}
