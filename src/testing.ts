import { useCallback, useEffect, useState } from 'react'
import { LETTERS, NOTICES, REPORTS } from './course/text/loksewa.ts'
import { LEVELS } from './course/text/passages.ts'
import { COURSES } from './curriculum.ts'
import type { CourseId } from './preeti.ts'
import { ADMIN_WORDS, OFFICE_SENTENCES, SENTENCES, WORDS } from './words.ts'

export type Category = 'office' | 'general' | 'words' | 'mixed'
export const CATEGORIES: { id: Category; label: string; desc: string }[] = [
  { id: 'office', label: 'Official / Government', desc: 'Letters, notices, constitution & administration text' },
  { id: 'general', label: 'General sentences', desc: 'Everyday Nepali sentences' },
  { id: 'words', label: 'Word list', desc: 'Random words, no sentences' },
  { id: 'mixed', label: 'Mixed', desc: 'Everything shuffled together' },
]

const OFFICE = [...OFFICE_SENTENCES, ...[...LETTERS, ...NOTICES, ...REPORTS].map((x) => x.text)]
const GENERAL = [...SENTENCES, ...LEVELS.flatMap((l) => l.items.map((x) => x.text))]
const ALLW = [...WORDS, ...ADMIN_WORDS]
const shuffle = <T,>(a: T[]): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

/** Build a passage long enough that a fast typist can't finish it in the time. */
export function buildPassage(cat: Category, minutes: number, course: CourseId): string {
  const need = minutes * 420 // ~ code units, generous
  const pools: Record<Category, string[]> = {
    office: OFFICE, general: GENERAL, words: ALLW, mixed: [...OFFICE, ...GENERAL, ...ALLW.slice(0, 80)],
  }
  const sep = ' '
  const out: string[] = []
  let len = 0
  while (len < need) {
    for (const p of shuffle(pools[cat].filter(COURSES[course].kb.typeable))) {
      out.push(p); len += p.length + 1
      if (len >= need) break
    }
  }
  return out.join(sep)
}

export interface TestRecord {
  date: number; minutes: number; target: number; net: number; gross: number; accuracy: number; passed: boolean; cat: Category
  /** only set for the Romanized keyboard; older results are all Preeti */
  course?: 'roman'
}
export interface TestSettings { minutes: number; target: number; cat: Category; exam: boolean; hints: boolean }

const HKEY = 'ntc.tests.v1', SKEY = 'ntc.testsettings.v1'
const DEFAULTS: TestSettings = { minutes: 5, target: 25, cat: 'office', exam: true, hints: true }

export function useTestStore() {
  const [history, setHistory] = useState<TestRecord[]>(() => {
    try { return JSON.parse(localStorage.getItem(HKEY) ?? '[]') } catch { return [] }
  })
  const [settings, setSettings] = useState<TestSettings>(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SKEY) ?? '{}') } } catch { return DEFAULTS }
  })
  useEffect(() => { localStorage.setItem(HKEY, JSON.stringify(history)) }, [history])
  useEffect(() => { localStorage.setItem(SKEY, JSON.stringify(settings)) }, [settings])
  const add = useCallback((r: TestRecord) => setHistory((h) => [...h, r].slice(-50)), [])
  const replace = useCallback((next: TestRecord[]) => setHistory(next.slice(-50)), [])
  const clear = useCallback(() => setHistory([]), [])
  return { history, settings, setSettings, add, replace, clear }
}
