import { useEffect, useMemo, useRef, useState } from 'react'
import { COURSES, type Lesson } from '../curriculum'
import { Glyph } from '../glyphs'
import { listenTyping } from '../input'
import { useKb, useKeyName } from '../kbsettings'
import { strokeFor } from '../layout'
import { playKey } from '../sound'
import { display } from '../text'
import Keyboard from './Keyboard'
import Ne from './Ne'

/** Rows of five for one, two, three or four new letters: each letter a few times, then all of them mixed. */
const ROWS = [
  [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 1], [1, 1, 1, 1, 0], [0, 1, 0, 1, 1]],
  [[0, 0, 0, 1, 1], [1, 0, 2, 2, 2], [0, 1, 2, 1, 0]],
  [[0, 0, 0, 1, 1], [1, 2, 2, 2, 0], [3, 3, 3, 1, 2], [0, 3, 1, 2, 3]],
]
const PAUSE_MS = 420

/** Before a new-letter lesson: press each new letter a few times, with one hand showing the finger. */
export default function PreLesson({ lesson, onDone, onExit }: { lesson: Lesson; onDone: () => void; onExit: () => void }) {
  const units = lesson.units!
  const { english, show } = useKb(), keyName = useKeyName()
  const rows = ROWS[units.length - 1]
  /** row, tile in the row, key within the letter */
  const [at, setAt] = useState({ row: 0, tile: 0, key: 0 })
  const [wrong, setWrong] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const row = rows[at.row], full = at.tile >= row.length
  // while a finished row is showing its last tick, the hand stays on the last key
  const unit = units[row[Math.min(at.tile, row.length - 1)]]
  const ch = unit[full ? unit.length - 1 : at.key]
  const target = useMemo(() => strokeFor(ch), [ch])
  // only letters met so far are printed on the keys
  const known = useMemo(() => new Set(COURSES[lesson.course].lessons.slice(0, lesson.id).flatMap((l) => l.units ?? []).join('')), [lesson])

  useEffect(() => {
    if (full) return
    return listenTyping((typed, code) => {
      playKey(code)
      if (typed !== ch) {
        setWrong(code)
        later(() => setWrong(null), 260)
        return
      }
      setWrong(null)
      if (at.key + 1 < unit.length) { setAt({ ...at, key: at.key + 1 }); return }
      setAt({ ...at, tile: at.tile + 1, key: 0 })
      if (at.tile + 1 === row.length) later(() => (at.row + 1 < rows.length ? setAt({ row: at.row + 1, tile: 0, key: 0 }) : onDone()), PAUSE_MS)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, full])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onExit() }
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); onDone() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const names = lesson.keys.map(display)
  return (
    <div className={`lesson pre${show ? '' : ' nokb'}`}>
      <div className="lesson-top">
        <button className="back" onClick={onExit}><span>←</span> <span className="mono dim">{lesson.id}</span> <span className="ne">{names.length > 1 ? 'Keys: ' : 'Key: '}<Ne>{names.join(' & ')}</Ne></span></button>
        <span className="pre-rows" role="img" aria-label={`Row ${at.row + 1} of ${rows.length}`}>{rows.map((_, i) => <i key={i} className={i < at.row ? 'done' : i === at.row ? 'cur' : ''} />)}</span>
        <button className="txt" onClick={onDone}>skip <kbd>enter</kbd></button>
      </div>
      <div className="tiles" key={at.row}>
        {row.map((u, i) => {
          const state = i < at.tile ? 'done' : i === at.tile ? 'cur' : ''
          return (
            <div key={i} className={`tile ${state} ${state === 'cur' && wrong ? 'bad' : ''}`}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M4 12.5l5.5 5.5L20 7" /></svg>
              <div>
                <span className="tile-ch ne"><Glyph s={display(lesson.keys[u])} keys={units[u]} /></span>
                {/* without English, one-key letters need no label: the letter is the key */}
                {(english || units[u].length > 1) && <span className={`tile-keys ${english ? 'mono' : 'ne'}`}>{[...units[u]].map((c, k) => <em key={k} className={state === 'cur' ? (k < at.key ? 'done' : k === at.key ? 'cur' : '') : ''}>{keyName(c)}</em>)}</span>}
              </div>
            </div>
          )
        })}
      </div>
      {show && <Keyboard target={target} wrong={wrong} known={known} oneHand />}
    </div>
  )
}
