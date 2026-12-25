import { useCallback, useEffect, useState } from 'react'

export interface Result { stars: number; wpm: number; accuracy: number }
export type Progress = Record<string, Result>

const KEY = 'ntc.progress.v4' // v4: real Preeti keys; results saved by lesson key, not number
const THEME = 'ntc.theme'
const FREE = 'ntc.free'

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(progress)) }, [progress])

  const save = useCallback((id: string, r: Result) => {
    setProgress((p) => {
      const old = p[id]
      if (old && (old.stars > r.stars || (old.stars === r.stars && old.wpm >= r.wpm))) return p
      return { ...p, [id]: r }
    })
  }, [])
  const replace = useCallback((next: Progress) => setProgress(next), [])
  const reset = useCallback(() => setProgress({}), [])
  return { progress, save, replace, reset }
}

export type Theme = 'dark' | 'light'
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem(THEME) as Theme) || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME, theme)
  }, [theme])
  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}

export function useFreeMode() {
  const [free, setFree] = useState(() => localStorage.getItem(FREE) === '1')
  useEffect(() => { localStorage.setItem(FREE, free ? '1' : '0') }, [free])
  return { free, toggle: () => setFree((f) => !f) }
}
