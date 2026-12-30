import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { nextLesson, type Lesson } from '../curriculum'
import { kbd } from '../course'
import { listenTyping } from '../input'
import { advance, START, type Cursor, type Encoded } from '../preeti'
import { BRANCHES, CITY, ORCHARD } from '../scenes'
import { playKey } from '../sound'
import type { Progress, Result } from '../storage'
import Clusters from './Clusters'
import Coach from './Coach'
import { Art, GameTop, Lives, StartPanel } from './GameParts'
import ResultModal, { outcome } from './ResultModal'

interface Item { id: number; enc: Encoded; cur: Cursor; x: number; y: number; hue: number; size: number; font: number }
/** A word that was just finished (hit) or got away (lost), shown for a moment longer. */
interface Fx extends Item { hit: boolean; age: number }
interface Props {
  lesson: Lesson
  onSave: (id: number, r: Result, clean?: boolean) => void
  onExit: () => void
  onGoto: (id: number) => void
  progress: Progress
  free: boolean
}

const KITES = [['#f5b544', '#c8433a'], ['#fbf3dc', '#3f7fb5'], ['#f4a3a0', '#a12c4b'], ['#a6d8b4', '#2f7550']]
/** Columns are taken in this order, so words that follow each other never overlap. */
const ORDER = [0, 2, 4, 1, 3, 5]
const FX_SECONDS = 1

const GAMES = {
  balloon: {
    name: 'चङ्गा चेट', scene: CITY, columns: [9, 23, 38, 53, 67, 80], dir: -1, from: 100, end: -16, pace: 0.9, gap: 1.5,
    how: 'Type the word on a kite to cut its string before it flies away.', what: 'kites', hit: 'चेट!', cheer: 'चङ्गा चेट!', fail: 'Too many kites got away.',
  },
  fall: {
    name: 'सुन्तला टिप्ने', scene: ORCHARD, columns: [9, 25, 41, 58, 75, 91], dir: 1, from: -10, end: 78, pace: 0.85, gap: 2.4,
    how: 'Type the word on an orange and हाब्रे will catch it in the doko.', what: 'oranges', hit: 'टप्प!', cheer: 'मिठो!', fail: 'Too many oranges hit the ground.',
  },
}

function KiteArt({ hue, cut }: { hue: number; cut: boolean }) {
  const [paper, trim] = KITES[hue]
  return (
    <svg viewBox="0 0 150 176" aria-hidden>
      {!cut && <path d="M75 156C60 330 118 520 84 1100" fill="none" stroke="#fffaf0" strokeWidth="1.8" />}
      <path d="M75 154l-13 25l13-6l13 6Z" fill={trim} />
      <path className="edge" d="M75 4L148 80L75 156L2 80Z" fill={paper} />
      <path d="M75 4L111 42L39 42Z" fill={trim} />
      <path d="M75 4V156M2 80Q75 34 148 80" fill="none" stroke="#1b1a17" strokeOpacity=".16" strokeWidth="1.5" />
    </svg>
  )
}

const OrangeArt = () => (
  <svg viewBox="0 0 116 126" aria-hidden>
    <path d="M58 16q3-12-3-17" fill="none" stroke="#5b4030" strokeWidth="4" strokeLinecap="round" />
    <path d="M60 11q22-21 44-5q-19 19-44 5Z" fill="#4a824a" />
    <circle className="edge" cx="58" cy="68" r="54" fill="#f59a2e" />
    <path d="M20 56a40 40 0 0 1 22-26" fill="none" stroke="#ffd08a" strokeWidth="7" strokeLinecap="round" />
  </svg>
)

/** The basket, filling up to nine visible oranges. */
const Doko = ({ count }: { count: number }) => (
  <svg className="doko" viewBox="0 0 150 104" aria-hidden>
    {Array.from({ length: Math.min(count, 9) }, (_, i) => (
      <circle key={i} r="15" cx={i < 6 ? 27 + i * 19 : 46 + (i - 6) * 28} cy={i < 6 ? 13 : 3} fill={i % 2 ? '#f59a2e' : '#ee8a22'} />
    ))}
    <path d="M6 22L144 22L112 102L38 102Z" fill="#c8924c" />
    <path d={[1, 2, 3, 4, 5, 6, 7].map((i) => `M${6 + i * 17.2} 22L${38 + i * 9.2} 102`).join('')} stroke="#8d5f2a" strokeWidth="2.5" />
    <path d={[38, 54, 70, 86].map((y) => `M${6 + 0.4 * (y - 22)} ${y}L${144 - 0.4 * (y - 22)} ${y}`).join('')} stroke="#e6b873" strokeWidth="5" />
    <rect x="2" y="15" width="146" height="12" rx="6" fill="#a87434" />
  </svg>
)

const zero = () => ({ lives: 3, cleared: 0, errors: 0, hits: 0, spawn: 0, uid: 0, t0: Date.now(), secs: 0, end: '' as '' | 'won' | 'lost', x: 50 })

/** The two games where words move: kites to cut and oranges to catch. */
export default function FallGame({ lesson, onSave, onExit, onGoto, progress, free }: Props) {
  const g = lesson.game!
  const kites = g.mode === 'balloon'
  const G = kites ? GAMES.balloon : GAMES.fall
  const [phase, setPhase] = useState<'ready' | 'play' | 'won' | 'lost'>('ready')
  const [, tick] = useState(0)
  const [change, setChange] = useState<ReturnType<typeof outcome>>()
  const [miss, setMiss] = useState(false)
  const missTimer = useRef(0)
  const items = useRef<Item[]>([])
  const fx = useRef<Fx[]>([])
  const lock = useRef<number | null>(null)
  const st = useRef(zero())

  const start = () => {
    items.current = []; fx.current = []; lock.current = null
    st.current = zero()
    setMiss(false); setPhase('play')
  }

  const finish = () => {
    const s = st.current, won = s.end === 'won'
    const stars = won ? s.lives : 0
    const wpm = Math.round(s.hits / 5 / Math.max(s.secs / 60, 1 / 600))
    const accuracy = Math.round((s.hits / Math.max(s.hits + s.errors, 1)) * 100)
    setChange(outcome(progress, free, lesson, { stars, wpm }))
    onSave(lesson.id, { stars, wpm, accuracy }, s.errors === 0)
    setPhase(won ? 'won' : 'lost')
  }

  const nextL = nextLesson(lesson)
  const next = () => (nextL ? onGoto(nextL.id) : onExit())

  // game loop
  useEffect(() => {
    if (phase !== 'play') return
    let raf = 0, last = performance.now()
    const loop = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.1); last = t
      const s = st.current
      fx.current.forEach((f) => { f.age += dt })
      fx.current = fx.current.filter((f) => f.age < FX_SECONDS)
      if (s.end) {
        // let the last kite fall or the last orange land before the score appears
        if (!fx.current.length) { finish(); return }
      } else {
        s.spawn -= dt
        if (s.spawn <= 0 && items.current.length < 5) {
          s.spawn = G.gap
          const taken = new Set(items.current.map((i) => i.enc.cl[0].keys[0]))
          const pick = () => g.items[Math.floor(Math.random() * g.items.length)]
          let text = pick()
          for (let k = 0; k < 8 && taken.has(kbd().encode(text).cl[0].keys[0]); k++) text = pick()
          const long = Math.max(0, text.length - 4)
          items.current.push({
            id: s.uid, enc: kbd().encode(text), cur: START, x: G.columns[ORDER[s.uid % 6]] + Math.random() * 3 - 1.5, y: G.from, hue: s.uid % 4,
            size: kites ? Math.min(236, 150 + long * 14) : Math.min(206, 116 + long * 14), font: long > 3 ? 27 : 34,
          })
          s.uid++
        }
        for (const it of items.current) it.y += G.dir * g.speed * G.pace * dt
        const gone = items.current.filter((it) => (kites ? it.y <= G.end : it.y >= G.end))
        if (gone.length) {
          items.current = items.current.filter((it) => !gone.includes(it))
          if (gone.some((it) => it.id === lock.current)) lock.current = null
          fx.current.push(...gone.map((it) => ({ ...it, hit: false, age: 0 })))
          s.lives = Math.max(0, s.lives - gone.length)
          if (!s.lives) { s.end = 'lost'; s.secs = (Date.now() - s.t0) / 1000; items.current = [] }
        }
      }
      tick((n) => n + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); if (phase === 'won' || phase === 'lost') start(); else onExit(); return }
      if (e.key !== 'Enter' || e.repeat) return
      if (phase === 'ready') { e.preventDefault(); start() }
      if (phase === 'won') { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (phase !== 'play') return
    return listenTyping((ch, code) => {
      const s = st.current
      playKey(code)
      if (s.end) return
      let it = items.current.find((i) => i.id === lock.current)
      // the word closest to getting away goes first
      if (!it) it = items.current.filter((i) => advance(i.enc, i.cur, ch)).sort((a, b) => G.dir * (b.y - a.y))[0]
      const to = it && advance(it.enc, it.cur, ch)
      if (!it || !to) {
        s.errors++
        setMiss(true)
        clearTimeout(missTimer.current)
        missTimer.current = window.setTimeout(() => setMiss(false), 220)
        return
      }
      const done = it
      done.cur = to; s.hits++; s.x = done.x; lock.current = done.id
      if (to.ci < done.enc.cl.length) return
      items.current = items.current.filter((x) => x !== done)
      fx.current.push({ ...done, hit: true, age: 0 })
      lock.current = null; s.cleared++
      if (s.cleared >= g.target) { s.end = 'won'; s.secs = (Date.now() - s.t0) / 1000; items.current = [] }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])
  useEffect(() => () => clearTimeout(missTimer.current), [])

  const s = st.current
  const word = (it: Item, more: CSSProperties = {}, cut = false) => (
    <div key={it.id} className={`g-item ${kites ? 'kite' : 'orange'} ${lock.current === it.id ? 'locked' : ''}`}
      style={{ left: `${it.x}%`, top: `${it.y}%`, width: it.size, fontSize: it.font, ...(kites && !cut ? { rotate: `${Math.sin(it.y / 5 + it.id) * 5}deg` } : {}), ...more }}>
      {kites ? <KiteArt hue={it.hue} cut={cut} /> : <OrangeArt />}
      <div className="g-word ne"><Clusters enc={it.enc} ci={it.cur.ci} typed={it.cur.typed} keys /></div>
    </div>
  )
  const landing = (f: Fx) => {
    if (kites) return word(f, { opacity: 1 - f.age / FX_SECONDS, translate: `${f.age * 90}px ${f.age * f.age * 260}px`, rotate: `${f.age * 150}deg` }, true)
    const k = f.age / 0.45
    return k < 1 && word(f, { top: `${f.y + (74 - f.y) * k ** 1.6}%`, scale: `${1 - k * 0.55}` })
  }

  return (
    <div className="game">
      <GameTop no={lesson.id} name={G.name} onExit={onExit}>
        <span className="game-bar"><i style={{ width: `${(s.cleared / g.target) * 100}%` }} /></span>
        <span className="game-count">{s.cleared} of {g.target}</span>
        <Lives left={s.lives} />
      </GameTop>
      <div className={`stage ${miss ? 'oops' : ''}`}>
        <Art svg={G.scene} className="scene" />
        {!kites && <Art svg={BRANCHES} className="branches" />}
        {items.current.map((it) => word(it))}
        {fx.current.map((f) => f.hit && landing(f))}
        {fx.current.map((f) => f.hit
          ? <span key={`p${f.id}`} className="g-pop ne" style={{ left: `${f.x}%`, top: `${kites ? Math.min(f.y, 84) + 4 - f.age * 6 : 56 - f.age * 8}%`, opacity: Math.min(1, (FX_SECONDS - f.age) * 3) }}>{G.hit}</span>
          : !kites && <span key={`p${f.id}`} className="g-splat" style={{ left: `${f.x}%`, opacity: 1 - f.age / FX_SECONDS }} />)}
        <div className={kites ? 'g-roof' : 'g-catch'} style={kites ? undefined : { left: `${s.x}%` }}>
          <Coach correct={s.hits} errors={s.errors} lost={3 - s.lives} cleared={s.cleared} cheer={G.cheer} progress={s.cleared / g.target} active={phase === 'ready' || phase === 'play'} />
          {!kites && <Doko count={s.cleared} />}
        </div>
        {phase === 'ready' && (
          <StartPanel name={G.name} title={lesson.title} onStart={start}>{G.how} Clear {g.target} {G.what} with 3 lives.</StartPanel>
        )}
      </div>

      {(phase === 'won' || phase === 'lost') && (
        <ResultModal
          stars={phase === 'won' ? s.lives : 0}
          stats={[{ label: 'Cleared', value: s.cleared }, { label: 'Mistakes', value: s.errors }]}
          failHint={G.fail}
          {...change} lesson={lesson} progress={progress} free={free}
          onRetry={start} onExit={onExit} onGoto={onGoto}
        />
      )}
    </div>
  )
}
