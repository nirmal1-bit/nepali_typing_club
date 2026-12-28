import { useEffect, useRef, useState } from 'react'
import { useCourse } from '../course'
import type { Stage } from '../curriculum'
import type { Progress } from '../storage'
import CourseSwitch from './CourseSwitch'
import Habre, { type HabreMood } from './Habre'
import LessonKey, { lessonAccess } from './LessonKey'
import Ne from './Ne'

interface Props {
  progress: Progress
  free: boolean
  /** the lesson just left, if any */
  last: number | null
  onStart: (id: number) => void
}

const PETS: HabreMood[] = ['surprised', 'happy', 'proud', 'namaste']
const NAP_MS = 45_000

/** हाब्रे greets with a namaste, then waves and watches the mouse. Each press gets another
 *  reaction; left alone it falls asleep, and wakes with a start. */
function Greeter() {
  const [mood, setMood] = useState<HabreMood>('namaste')
  const pets = useRef(0)
  useEffect(() => {
    if (mood === 'sleepy') {
      const wake = () => setMood('surprised')
      const on = ['pointermove', 'keydown', 'wheel'] as const
      on.forEach((e) => window.addEventListener(e, wake, { once: true, passive: true }))
      return () => on.forEach((e) => window.removeEventListener(e, wake))
    }
    if (mood === 'wave') {
      let t = 0
      const rest = () => { clearTimeout(t); t = window.setTimeout(() => setMood('sleepy'), NAP_MS) }
      const on = ['pointermove', 'keydown', 'wheel'] as const
      on.forEach((e) => window.addEventListener(e, rest, { passive: true }))
      rest()
      return () => { clearTimeout(t); on.forEach((e) => window.removeEventListener(e, rest)) }
    }
    const t = setTimeout(() => setMood('wave'), mood === 'surprised' ? 1600 : 3400)
    return () => clearTimeout(t)
  }, [mood])
  return (
    <button className="habre-pet" aria-label="Say hello to Habre the red panda" onClick={() => setMood(PETS[pets.current++ % PETS.length])}>
      <Habre mood={mood} size={140} look />
    </button>
  )
}

const smooth = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

export default function Home(p: Props) {
  const { id } = useCourse()
  // arrive at the next lesson when it is further down than the first screen; not after a course
  // switch, which would carry the switch off the screen
  useEffect(() => {
    const f = requestAnimationFrame(() => {
      const el = document.getElementById('next-key')
      if (el && el.getBoundingClientRect().bottom > innerHeight - 20) el.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(f)
  }, [])
  return <CourseMap key={id} {...p} />
}

function CourseMap({ progress, free, last, onStart }: Props) {
  const { id: course, stages, lessons } = useCourse()
  const FOLDS = course === 'roman' ? 'ntc.sections.roman3' : 'ntc.sections'
  const { passed, cont, state, wayTo } = lessonAccess(lessons, progress, free)
  const results = lessons.flatMap((l) => progress[l.key] ?? [])
  const stars = results.reduce((a, r) => a + r.stars, 0)
  const done = results.filter((r) => r.stars > 0).length
  const best = results.reduce((a, r) => Math.max(a, r.wpm), 0)

  const [tip, setTip] = useState<number | null>(null)
  /** which way the next lesson is, when it is off the screen */
  const [away, setAway] = useState<'up' | 'down' | null>(null)
  // sections the learner folded or unfolded; otherwise only finished ones are folded
  const [folds, setFolds] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(FOLDS) ?? '{}') ?? {} } catch { return {} }
  })
  useEffect(() => { localStorage.setItem(FOLDS, JSON.stringify(folds)) }, [folds, FOLDS])
  const isOpen = (s: Stage) => folds[s.id] ?? s.lessons.some((l) => !passed(l.id))
  const anyOpen = stages.some(isOpen)

  const flip = (s: Stage, section: HTMLElement) => {
    setTip(null)
    // folding from halfway down: keep the heading where the learner clicked it
    if (isOpen(s) && section.getBoundingClientRect().top < 0) section.scrollIntoView()
    setFolds({ ...folds, [s.id]: !isOpen(s) })
  }
  const flipAll = () => { setTip(null); setFolds(Object.fromEntries(stages.map((s) => [s.id, !anyOpen]))) }

  const target = () => document.getElementById('next-key') ?? document.getElementById(`section-${cont.stage}`)
  const goNext = () => {
    setTip(null)
    setFolds((f) => ({ ...f, [cont.stage]: true }))
    requestAnimationFrame(() => target()?.scrollIntoView({ block: 'center', behavior: smooth() }))
  }

  useEffect(() => {
    const look = () => {
      const r = target()?.getBoundingClientRect()
      setAway(!r ? null : r.bottom < 60 ? 'up' : r.top > innerHeight - 20 ? 'down' : null)
    }
    look()
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', look)
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('resize', look) }
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null)
      if (e.key === 'Enter' && e.target === document.body) { e.preventDefault(); onStart(cont.id) }
    }
    const outside = (e: PointerEvent) => { if (!(e.target as Element).closest('.lk-wrap')) setTip(null) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', outside) }
  }, [cont.id, onStart])

  return (
    <div className="home">
      <CourseSwitch lessons />
      <section className="next">
        <Greeter />
        <div className="next-t">
          <span className="dim">{done === lessons.length ? 'All lessons passed' : `Next: lesson ${cont.id}`}</span>
          <h1 className="ne"><Ne>{cont.title}</Ne></h1>
          <div className="prog"><i style={{ width: `${(done / lessons.length) * 100}%` }} /></div>
          <p><span><b>{done}</b> of {lessons.length} lessons</span><span><b>{stars}</b> stars</span><span><b>{best}</b> wpm best</span></p>
        </div>
        <button className="primary" onClick={() => onStart(cont.id)}>Start lesson</button>
      </section>

      <button className="fold-all" onClick={flipAll}>{anyOpen ? 'Collapse all' : 'Expand all'}</button>

      {stages.map((s) => {
        const open = isOpen(s), n = s.lessons.filter((l) => passed(l.id)).length, full = n === s.lessons.length
        return (
          <section className="sec" key={s.id} id={`section-${s.id}`}>
            <h2>
              <button aria-expanded={open} onClick={(e) => flip(s, e.currentTarget.closest('section')!)}>
                <span className={`sec-n mono ${s.id === cont.stage ? 'on' : full ? 'full' : ''}`}>{s.id}</span>
                <span className="sec-t">{s.title} <span className="ne">{s.ne}</span></span>
                <span className="sec-c">{full ? 'Finished' : n || s.id === cont.stage ? `${n} of ${s.lessons.length}` : `${s.lessons.length} lessons`}</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </button>
            </h2>
            {open && (
              <div className="keys">
                {s.lessons.map((l) => {
                  const st = state(l.id), way = st === 'lock' ? wayTo(l.id) : 0, off = l.id - way
                  return (
                    <LessonKey key={l.id} id={l.id === cont.id ? 'next-key' : undefined} lesson={l} state={st} stars={progress[l.key]?.stars} shake={tip === l.id}
                      fresh={st === 'cur' && !!last && last === l.id - 1}
                      onPress={() => (st === 'lock' ? setTip(tip === l.id ? null : l.id) : onStart(l.id))}>
                      {tip === l.id && (
                        <span className="lk-tip" role="status" ref={keepInside}>
                          <b>This key is locked</b>
                          <span>{off === 1 ? `Pass lesson ${way} to unlock it.` : `It is ${off} lessons away. Lesson ${way} is next on the way.`}</span>
                          <button className="primary" onClick={() => onStart(way)}>Start lesson {way}</button>
                        </span>
                      )}
                    </LessonKey>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}

      {away && (
        <button className="primary back" onClick={goNext}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={away === 'up' ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'} /></svg>
          Go to lesson {cont.id}
        </button>
      )}
    </div>
  )
}

/** Shifts a pop-over left when it would run off the right edge, and scrolls it into view. */
function keepInside(el: HTMLElement | null) {
  if (!el) return
  const over = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 16)
  if (over > 0) el.style.left = `${-over}px`
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
