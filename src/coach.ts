import { useSyncExternalStore } from 'react'

/** Whether हाब्रे keeps you company on the typing screens. */
const KEY = 'ntc.habre'
let on = localStorage.getItem(KEY) !== 'off'
const subs = new Set<() => void>()

export const useCoachOn = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => on)
export function toggleCoach() {
  on = !on
  localStorage.setItem(KEY, on ? 'on' : 'off')
  subs.forEach((f) => f())
}
