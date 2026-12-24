// The learner's name, practice days and badges. Like everything else here it is kept only in this browser.

export interface Log {
  name: string
  /** results finished on each day, by local date (2026-12-23) */
  days: Record<string, number>
  /** lessons passed at least once with no mistakes */
  clean: string[]
  /** has practised before 7 in the morning */
  early: boolean
  /** badge id -> date earned; empty when it was earned before dates were kept */
  badges: Record<string, string>
}

const KEY = 'ntc.profile.v1'
export const EMPTY: Log = { name: '', days: {}, clean: [], early: false, badges: {} }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const before = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)

export function loadLog(): Log | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return v && { ...EMPTY, ...v } } catch { return null }
}
export const saveLog = (l: Log) => localStorage.setItem(KEY, JSON.stringify(l))

/** Notes that something was finished just now. */
export function logPractice(l: Log, cleanLesson?: string, now = new Date()): Log {
  const day = dayKey(now)
  return {
    ...l,
    days: { ...l.days, [day]: (l.days[day] ?? 0) + 1 },
    clean: cleanLesson && !l.clean.includes(cleanLesson) ? [...l.clean, cleanLesson] : l.clean,
    early: l.early || (now.getHours() >= 3 && now.getHours() < 7),
  }
}
/** Days practised in a row up to today. Today not being done yet does not break it. */
export function streak(l: Pick<Log, 'days'>, now = new Date()): number {
  let d = now, n = 0
  if (!l.days[dayKey(d)]) d = before(d)
  while (l.days[dayKey(d)]) { n++; d = before(d) }
  return n
}

/* ---- a copy of everything, as a file ---- */
const APP = 'nepali-typing-club'
export function saveCopy() {
  const data: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('ntc.')) data[k] = localStorage.getItem(k)! }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: APP, saved: new Date().toISOString(), data }, null, 1)], { type: 'application/json' }))
  a.download = `typing-club-progress-${dayKey()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
/** Reads a saved copy. Returns null when the file is something else or is damaged. */
export function readCopy(text: string): { data: Record<string, string>; lessons: number; saved: Date } | null {
  try {
    const f = JSON.parse(text)
    if (f.app !== APP || !f.data) return null
    const data = Object.fromEntries(Object.entries(f.data).filter(([k, v]) => k.startsWith('ntc.') && typeof v === 'string')) as Record<string, string>
    const progress = JSON.parse(data['ntc.progress.v4'] ?? '{}') as Record<string, { stars: number; wpm: number; accuracy: number }>
    for (const r of Object.values(progress)) if (![r.stars, r.wpm, r.accuracy].every(Number.isFinite)) return null
    for (const k of ['ntc.profile.v1', 'ntc.tests.v1', 'ntc.keystats.v1']) if (data[k]) JSON.parse(data[k])
    return { data, lessons: Object.values(progress).filter((r) => r.stars > 0).length, saved: new Date(f.saved) }
  } catch { return null }
}
export function restoreCopy(data: Record<string, string>) {
  Object.keys(localStorage).filter((k) => k.startsWith('ntc.')).forEach((k) => localStorage.removeItem(k))
  Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v))
  location.assign(location.pathname)
}
