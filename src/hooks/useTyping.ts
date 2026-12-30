import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { course, kbd } from '../course'
import { listenTyping } from '../input'
import { strokeFor, type KeyStroke } from '../layout'
import { recordKey } from '../misses'
import { advance, nextChar, START, strokesDone, type Cursor } from '../preeti'
import { playKey } from '../sound'

export interface Stamp { idx: number; t: number }
export interface TypingDone { correct: number; errors: number; ms: number }

interface S { cur: Cursor; correct: number; errors: number; start: number }
const ZERO: S = { cur: START, correct: 0, errors: 0, start: 0 }

/** Keystroke engine: a key is accepted only if it continues `text` on the keyboard being learned. */
export function useTyping(text: string, active: boolean, onDone: (r: TypingDone) => void) {
  const enc = useMemo(() => kbd().encode(text), [text])
  const [s, setS] = useState<S>(ZERO)
  const [now, setNow] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const ref = useRef<S>(ZERO)
  const stamps = useRef<Stamp[]>([])
  const misses = useRef<Record<string, number>>({})
  const timer = useRef(0)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const reset = useCallback(() => {
    ref.current = ZERO; stamps.current = []; misses.current = {}; setS(ZERO); setNow(0); setWrong(null); setDone(false)
  }, [])

  useEffect(() => {
    if (!s.start || done) return
    const t = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(t)
  }, [s.start, done])

  useEffect(() => {
    if (!active || done) return
    return listenTyping((ch, code) => {
      const c = ref.current
      const exp = nextChar(enc, c.cur)
      if (exp === null) return
      const start = c.start || Date.now()
      if (!c.start) setNow(start)
      const to = advance(enc, c.cur, ch)
      let next: S
      if (to) {
        next = { cur: to, correct: c.correct + 1, errors: c.errors, start }
        playKey(code)
        recordKey(course().id, ch, true)
        stamps.current.push({ idx: strokesDone(enc, to), t: Date.now() })
      } else {
        next = { ...c, errors: c.errors + 1, start }
        misses.current[exp] = (misses.current[exp] ?? 0) + 1
        recordKey(course().id, exp, false)
        playKey(code)
        setWrong(code)
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setWrong(null), 250)
      }
      ref.current = next
      setS(next)
      if (next.cur.ci >= enc.cl.length) {
        setDone(true)
        doneRef.current({ correct: next.correct, errors: next.errors, ms: Date.now() - start })
      }
    })
  }, [enc, active, done])

  const mins = s.start ? Math.max(now - s.start, 1) / 60000 : 0
  const wpm = s.start && mins > 0.02 ? Math.round(s.correct / 5 / mins) : 0
  const acc = s.correct + s.errors ? Math.round((s.correct / (s.correct + s.errors)) * 100) : 100
  const ch = nextChar(enc, s.cur)
  const target: KeyStroke | null = ch === null ? null : strokeFor(ch)
  return {
    enc, ci: s.cur.ci, typed: s.cur.typed, idx: strokesDone(enc, s.cur), target, correct: s.correct, errors: s.errors, start: s.start,
    now, wrong, done, reset, wpm, acc, started: s.start > 0, stamps: stamps.current, misses: misses.current,
  }
}

export function scoreStars(acc: number, wpm: number, goal: number, minAcc: number): number {
  if (acc < minAcc) return 0
  if (acc >= 95 && wpm >= goal) return 3
  if (acc >= 90 && wpm >= goal * 0.7) return 2
  return 1
}
