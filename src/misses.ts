// Remembers which Preeti keys the learner gets wrong, for the "Your weak keys" lessons.
const KEY = 'ntc.keystats.v1'
export type KeyStats = Record<string, [hits: number, misses: number]>
let stats: KeyStats = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } })()
let timer: ReturnType<typeof setTimeout> | undefined

export function getKeyStats(): KeyStats {
  return Object.fromEntries(Object.entries(stats).map(([k, [h, m]]) => [k, [h, m]]))
}
export function replaceKeyStats(next: KeyStats) {
  stats = Object.fromEntries(Object.entries(next).map(([k, [h, m]]) => [k, [h, m]]))
  clearTimeout(timer)
  localStorage.setItem(KEY, JSON.stringify(stats))
}

export function recordKey(ch: string, ok: boolean) {
  const [h, m] = stats[ch] ?? [0, 0]
  // fade old results so the list follows recent typing
  stats[ch] = h + m > 60 ? [h / 2 + +ok, m / 2 + +!ok] : [h + +ok, m + +!ok]
  clearTimeout(timer)
  timer = globalThis.setTimeout(() => localStorage.setItem(KEY, JSON.stringify(stats)), 500)
}
/** The keys missed most often, worst first. */
export function weakKeys(among: ReadonlySet<string>, n = 6): string[] {
  return Object.entries(stats)
    .filter(([k, [, m]]) => k !== ' ' && among.has(k) && m >= 1)
    .sort(([, a], [, b]) => b[1] / (b[0] + b[1] + 4) - a[1] / (a[0] + a[1] + 4))
    .slice(0, n).map(([k]) => k)
}
export const resetKeyStats = () => { stats = {}; localStorage.removeItem(KEY) }
/** The keys missed most in recent typing, with how many times. */
export function missedKeys(n: number): { ch: string; n: number }[] {
  return Object.entries(stats).map(([ch, [, m]]) => ({ ch, n: Math.round(m) }))
    .filter((k) => k.ch !== ' ' && k.n >= 1).sort((a, b) => b.n - a.n).slice(0, n)
}
