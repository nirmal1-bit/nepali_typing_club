import { useSyncExternalStore } from 'react'
import { course, kbd } from './course'
import { KB_THEMES, type KbThemeId } from './kbthemes'
import { chLabel } from './layout'
import { display } from './text'

// How the on-screen keyboard looks. Changes apply everywhere at once and are kept in the browser.
export interface KbSettings {
  theme: KbThemeId
  /** false: Nepali only, no English letter on the keys or in any hint. Each course has its own. */
  english: boolean
  legend: 'ne' | 'eq' | 'en'
  shift: boolean
  next: 'fill' | 'ring'
  zone: boolean
  shape: 'raised' | 'flat' | 'square'
  size: 's' | 'm'
  hands: boolean
  show: boolean
  pattern: boolean
}
/** As saved: `english` is for Preeti. Romanized goes by the sound of the English key, so it starts with them shown. */
type Saved = KbSettings & { englishRoman: boolean }
const DEFAULTS: Saved = { englishRoman: true, theme: 'graphite', english: false, legend: 'ne', shift: true, next: 'fill', zone: false, shape: 'raised', size: 'm', hands: true, show: true, pattern: true }
const ALLOWED: { [K in keyof Saved]: readonly Saved[K][] } = {
  englishRoman: [true, false],
  theme: KB_THEMES.map((t) => t.id), english: [true, false], legend: ['ne', 'eq', 'en'], shift: [true, false], next: ['fill', 'ring'],
  zone: [true, false], shape: ['raised', 'flat', 'square'], size: ['s', 'm'], hands: [true, false], show: [true, false], pattern: [true, false],
}
const KEY = 'ntc.keyboard.v1'

function load(): Saved {
  let saved: Record<string, unknown> = {}
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { /* damaged entry: use the defaults */ }
  const ok = Object.entries(ALLOWED).filter(([k, vals]) => (vals as readonly unknown[]).includes(saved[k])).map(([k]) => [k, saved[k]])
  return { ...DEFAULTS, ...Object.fromEntries(ok) }
}

const perCourse = (s: Saved) => ({ preeti: s as KbSettings, roman: { ...s, english: s.englishRoman } as KbSettings })
let current = load()
let shown = perCourse(current)
const subs = new Set<() => void>()
export function setKb(patch: Partial<KbSettings>) {
  const { english, ...rest } = patch
  current = { ...current, ...rest, ...(english !== undefined && { [course().id === 'roman' ? 'englishRoman' : 'english']: english }) }
  shown = perCourse(current)
  localStorage.setItem(KEY, JSON.stringify(current))
  subs.forEach((f) => f())
}
export const useKb = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => shown[course().id])

/** Nepali name of a key press: the letter it types. */
export const neLabel = (ch: string) => (ch === ' ' ? '␣' : display(kbd().legend(ch)))
/** How to name a key press in hints: "⇧K", or the Nepali letter itself when English is hidden. */
export function useKeyName() { return useKb().english ? chLabel : neLabel }
