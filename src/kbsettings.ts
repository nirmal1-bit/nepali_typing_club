import { useSyncExternalStore } from 'react'
import { KB_THEMES, type KbThemeId } from './kbthemes'

// How the on-screen keyboard looks. Changes apply everywhere at once and are kept in the browser.
export interface KbSettings {
  theme: KbThemeId
  legend: 'ne' | 'eq' | 'en'
  shift: boolean
  next: 'fill' | 'ring'
  zone: boolean
  shape: 'raised' | 'flat' | 'square'
  size: 's' | 'm'
  hands: boolean
  pattern: boolean
}
const DEFAULTS: KbSettings = { theme: 'graphite', legend: 'ne', shift: true, next: 'fill', zone: false, shape: 'raised', size: 'm', hands: true, pattern: true }
const ALLOWED: { [K in keyof KbSettings]: readonly KbSettings[K][] } = {
  theme: KB_THEMES.map((t) => t.id), legend: ['ne', 'eq', 'en'], shift: [true, false], next: ['fill', 'ring'],
  zone: [true, false], shape: ['raised', 'flat', 'square'], size: ['s', 'm'], hands: [true, false], pattern: [true, false],
}
const KEY = 'ntc.keyboard.v1'

function load(): KbSettings {
  let saved: Record<string, unknown> = {}
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { /* damaged entry: use the defaults */ }
  const ok = Object.entries(ALLOWED).filter(([k, vals]) => (vals as readonly unknown[]).includes(saved[k])).map(([k]) => [k, saved[k]])
  return { ...DEFAULTS, ...Object.fromEntries(ok) }
}

let current = load()
const subs = new Set<() => void>()
export function setKb(patch: Partial<KbSettings>) {
  current = { ...current, ...patch }
  localStorage.setItem(KEY, JSON.stringify(current))
  subs.forEach((f) => f())
}
export const useKb = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => current)
