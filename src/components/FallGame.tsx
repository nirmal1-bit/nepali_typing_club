import { useEffect, useRef, useState } from 'react'
import { lessonById, type Lesson } from '../curriculum'
import { listenTyping } from '../input'
import { advance, encode, START, type Cursor, type Encoded } from '../preeti'
import { playKey, playLose, playPop, playWin } from '../sound'
import type { Progress, Result } from '../storage'
import Clusters from './Clusters'
import Coach from './Coach'
import ResultModal, { outcome } from './ResultModal'

interface Item { id: number; text: string; enc: Encoded; cur: Cursor; x: number; y: number; hue: number }
interface Props {
  lesson: Lesson
  onSave: (id: number, r: Result) => void
  onExit: () => void
  onGoto: (id: number) => void
  progress: Progress
  free: boolean
}

const BALLOON_COLORS = [340, 20, 50, 140, 200, 260, 300]

export default function FallGame({ lesson, onSave, onExit, onGoto, progress, free }: Props) {
  const g = lesson.game!
  const balloon = g.mode === 'balloon'
  const [phase, setPhase] = useState<'ready' | 'play' | 'won' | 'lost'>('ready')
  const [, tick] = useState(0)
  const [lives, setLives] = useState(3)
  const [cleared, setCleared] = useState(0)
  const [errors, setErrors] = useState(0)
  const [change, setChange] = useState<ReturnType<typeof outcome>>()
  const [shake, setShake] = useState(false)
  const items = useRef<Item[]>([])
  const lock = useRef<number | null>(null)
  const st = useRef({ lives: 3, cleared: 0, errors: 0, hits: 0, spawn: 0, uid: 0, t0: 0 })

  const start = () => {
    items.current = []; lock.current = null
    st.current = { lives: 3, cleared: 0, errors: 0, hits: 0, spawn: 0, uid: 0, t0: Date.now() }
    setLives(3); setCleared(0); setErrors(0); setPhase('play')
  }

  const finish = (won: boolean) => {
    const s = st.current
    const stars = won ? s.lives : 0
    const mins = Math.max((Date.now() - s.t0) / 60000, 1 / 600)
    const wpm = Math.round(s.hits / 5 / mins)
    const accuracy = Math.round((s.hits / Math.max(s.hits + s.errors, 1)) * 100)
    setChange(outcome(progress, free, lesson, { stars, wpm }))
    onSave(lesson.id, { stars, wpm, accuracy })
    if (won) playWin()
    else playLose()
    setPhase(won ? 'won' : 'lost')
  }

  const nextL = lessonById(lesson.id + 1)
  const next = () => (nextL ? onGoto(nextL.id) : onExit())

  // game loop
  useEffect(() => {
    if (phase !== 'play') return
    let raf = 0, last = performance.now()
    const loop = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.1); last = t
      const s = st.current
      s.spawn -= dt
      if (s.spawn <= 0 && items.current.length < 5) {
        s.spawn = balloon ? 1.5 : 2.4
        const taken = new Set(items.current.map((i) => i.enc.cl[0].keys[0]))
        let text = g.items[Math.floor(Math.random() * g.items.length)]
        const first = (w: string) => encode(w).cl[0].keys[0]
        for (let k = 0; k < 8 && taken.has(first(text)); k++) text = g.items[Math.floor(Math.random() * g.items.length)]
        const x = 6 + Math.random() * (balloon ? 84 : 70)
        items.current.push({ id: s.uid++, text, enc: encode(text), cur: START, x, y: balloon ? 100 : -6, hue: BALLOON_COLORS[s.uid % BALLOON_COLORS.length] })
      }
      const v = g.speed * (balloon ? 0.9 : 1)
      let lost = 0
      items.current = items.current.filter((it) => {
        it.y += (balloon ? -1 : 1) * v * dt
        const gone = balloon ? it.y <= -2 : it.y >= 96
        if (gone) { lost++; if (lock.current === it.id) lock.current = null }
        return !gone
      })
      if (lost) {
        s.lives -= lost
        setLives(Math.max(s.lives, 0)); playLose()
        if (s.lives <= 0) { finish(false); return }
      }
      tick((n) => n + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onExit(); return }
      if (phase === 'ready') { if (e.key === 'Enter') { e.preventDefault(); start() } return }
      if (phase === 'won' && e.key === 'Enter') { e.preventDefault(); next(); return }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (phase !== 'play') return
    return listenTyping((ch, code) => {
      const s = st.current
      let it = items.current.find((i) => i.id === lock.current)
      if (!it) {
        it = items.current.filter((i) => advance(i.enc, i.cur, ch)).sort((a, b) => (balloon ? a.y - b.y : b.y - a.y))[0]
        if (it) lock.current = it.id
      }
      const to = it && advance(it.enc, it.cur, ch)
      if (it && to) {
        it.cur = to; s.hits++
        if (to.ci >= it.enc.cl.length) {
          items.current = items.current.filter((x) => x.id !== it!.id)
          lock.current = null; s.cleared++; setCleared(s.cleared); playPop()
          if (s.cleared >= g.target) finish(true)
        } else playKey(true, code)
      } else {
        s.errors++; setErrors(s.errors); playKey(false)
        setShake(true); setTimeout(() => setShake(false), 200)
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const s = st.current

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="ghost" onClick={onExit}>← Map</button>
        <div className="lesson-title"><small>Lesson {lesson.id} · game</small><h2>{lesson.title}</h2></div>
        <div className="lives">{[0, 1, 2].map((i) => <span key={i} className={i < lives ? 'on' : ''}>♥</span>)}</div>
      </div>
      <div className="bar"><div style={{ width: `${(cleared / g.target) * 100}%` }} /></div>

      <div className="with-coach">
        <div className={`arena ${balloon ? 'balloons' : 'rain'} ${shake ? 'shake' : ''}`}>
          {phase === 'ready' && (
            <div className="overlay">
              <h3>{lesson.title}</h3>
              <p>{lesson.desc}</p>
              <p>Clear <b>{g.target}</b> {balloon ? 'balloons' : 'words'}. You have 3 lives — keep them all for 3 stars.</p>
              <button className="primary" onClick={start} autoFocus>Start ↵</button>
            </div>
          )}
          {items.current.map((it) => (
            <div key={it.id} className={`fitem ne ${lock.current === it.id ? 'locked' : ''}`}
              style={{ left: `${it.x}%`, top: `${it.y}%`, ['--h' as string]: it.hue }}>
              <Clusters enc={it.enc} ci={it.cur.ci} keys />
            </div>
          ))}
          {!balloon && <div className="ground" />}
        </div>
        <Coach correct={s.hits} errors={s.errors} lost={3 - lives} progress={cleared / g.target} active={phase !== 'won' && phase !== 'lost'} />
      </div>
      <p className="hint">Cleared {cleared}/{g.target} · mistakes {errors} · Esc to leave</p>

      {(phase === 'won' || phase === 'lost') && (
        <ResultModal
          stars={phase === 'won' ? s.lives : 0}
          stats={[{ label: 'Cleared', value: s.cleared }, { label: 'Mistakes', value: s.errors }]}
          failHint="You ran out of lives."
          {...change} lesson={lesson} progress={progress} free={free}
          onRetry={start} onExit={onExit} onGoto={onGoto}
        />
      )}
    </div>
  )
}
