import { memo, useMemo } from 'react'
import { Glyph } from '../glyphs'
import type { Stamp } from '../hooks/useTyping'
import { useKb } from '../kbsettings'
import { chLabel, keysLabel } from '../layout'
import type { Cluster, Encoded } from '../preeti'
import { useShowKeys } from '../showkeys'

interface Cl extends Cluster { i: number; k: string }
interface Word { cl: Cl[]; from: number; textEnd: number }

interface Props {
  enc: Encoded
  /** index of the syllable being typed */
  ci: number
  /** partial keystrokes already typed in the current syllable */
  typed?: string
  err?: boolean
  keys?: boolean
  /** syllables typed wrongly (typing test) */
  bad?: ReadonlySet<number>
  /** per-keystroke timestamps + session start, to show a speed above each finished word */
  stamps?: Stamp[]
  startedAt?: number
}

/** Renders text word by word, in syllables so Devanagari shaping stays intact. */
export default function Clusters({ enc, ci, typed = '', err, keys, bad, stamps, startedAt }: Props) {
  const labels = useShowKeys().on, { english } = useKb()
  const show = labels && english && !!keys
  const words = useMemo(() => {
    const out: Word[] = []
    let cur: Cl[] = [], textEnd = 0
    enc.cl.forEach((c, i) => {
      cur.push({ ...c, i, k: keysLabel(c.keys) })
      if (c.s === ' ') { out.push({ cl: cur, from: cur[0].from, textEnd }); cur = [] }
      else textEnd = c.to
    })
    if (cur.length) out.push({ cl: cur, from: cur[0].from, textEnd })
    return out
  }, [enc])
  const idx = ci < enc.cl.length ? enc.cl[ci].from : enc.total

  const wordWpm = (w: Word): number | null => {
    if (!stamps || !startedAt || idx < w.textEnd) return null
    const endStamp = stamps.find((x) => x.idx >= w.textEnd)
    if (!endStamp) return null
    const t0 = w.from === 0 ? startedAt : stamps.find((x) => x.idx >= w.from)?.t
    if (t0 === undefined) return null
    const n = stamps.filter((x) => x.idx > w.from && x.idx <= w.textEnd).length
    const dt = endStamp.t - t0
    if (dt <= 0 || n < 2) return null
    return Math.min(299, Math.round(n / 5 / (dt / 60000)))
  }

  return (
    <>
      {words.map((w, wi) => {
        const first = w.cl[0].i, last = w.cl[w.cl.length - 1].i
        const here = ci >= first && ci <= last
        return (
          <WordView key={wi} w={w} show={show} wpm={wordWpm(w)} err={here && !!err} typed={here ? typed : ''}
            // clamped, so words that are not being typed keep the same props and are not re-rendered
            ci={Math.max(first - 1, Math.min(ci, last + 1))}
            bad={bad ? w.cl.filter((c) => bad.has(c.i)).map((c) => c.i).join() : ''} />
        )
      })}
    </>
  )
}

const WordView = memo(function WordView({ w, ci, typed, bad, err, show, wpm }: { w: Word; ci: number; typed: string; bad: string; err: boolean; show: boolean; wpm: number | null }) {
  const wrong = bad.split(',')
  const state = (c: Cl) => `${c.i < ci ? 'done' : c.i === ci ? 'cur' : ''} ${c.i === ci && typed ? 'part' : ''} ${wrong.includes(String(c.i)) ? 'bad' : ''} ${c.i === ci && err ? 'err' : ''}`
  // Letters touch so the headline (शिरोरेखा) runs through the word; key labels get their own
  // row under the whole word, because a wide label would push its letter away from the next.
  return (
    <span className="w">
      {wpm !== null && <small className="wpm">{wpm} wpm</small>}
      <span className="wt">{w.cl.map((c) => {
        const opt = c.i === ci && typed ? (c.opts.find((o) => o.startsWith(typed)) ?? c.keys) : undefined
        return <span key={c.i} className={`ch ${state(c)}`}><Glyph s={c.s} keys={c.keys} typed={opt ? typed : undefined} opt={opt} /></span>
      })}</span>
      {show && (
        <span className="wk">
          {w.cl.map((c) => {
            if (c.i === ci && c.keys.length > 1) {
              const opt = c.opts.find((o) => o.startsWith(typed)) ?? c.keys
              return (
                <em key={c.i} className={`ek ${state(c)} ek-split`}>
                  {[...opt].map((ch, k) => (
                    <span key={k} className={k < typed.length ? 'ek-done' : k === typed.length ? (err ? 'ek-err' : 'ek-cur') : ''}>{chLabel(ch)}</span>
                  ))}
                </em>
              )
            }
            return <em key={c.i} className={`ek ${state(c)}`}>{c.k}</em>
          })}
        </span>
      )}
    </span>
  )
})
