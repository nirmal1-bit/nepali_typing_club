import { COURSES, nextLesson, type Lesson } from '../curriculum'
import type { Progress } from '../storage'
import Habre from './Habre'
import LessonKey, { lessonAccess, Stars } from './LessonKey'
import Ne from './Ne'

/** What a result changed: worked out before it is saved. */
export function outcome(progress: Progress, free: boolean, lesson: Lesson, r: { stars: number; wpm: number }) {
  const old = progress[lesson.key], next = nextLesson(lesson)
  return {
    /** faster than ever before, with at least as many stars */
    record: !!old?.stars && r.stars >= old.stars && r.wpm > old.wpm,
    /** passing this opened the next key */
    unlocked: r.stars > 0 && !old?.stars && !free && !!next && !progress[next.key]?.stars,
  }
}

interface Props {
  lesson: Lesson
  progress: Progress
  free: boolean
  stars: number
  record?: boolean
  unlocked?: boolean
  stats: { label: string; value: string | number }[]
  failHint?: string
  /** keys missed most (English labels) */
  missed?: string[]
  note?: string
  onRetry: () => void
  onExit: () => void
  onGoto: (id: number) => void
}

export default function ResultModal({ lesson, progress, free, stars, record, unlocked, stats, failHint, missed, note, onRetry, onExit, onGoto }: Props) {
  const passed = stars > 0
  const { lessons } = COURSES[lesson.course], next = nextLesson(lesson)
  const { state } = lessonAccess(lessons, progress, free)
  const from = Math.max(0, Math.min(lesson.id - 3, lessons.length - 6))
  const hint = passed ? note : failHint
  return (
    <div className="modal score" role="dialog" aria-label="Lesson result">
      <div className="score-top">
        <Habre mood={!passed ? 'sad' : record ? 'record' : stars === 3 ? 'garland' : stars === 2 ? 'good' : 'relief'} size={230} />
        <div>
          <span className="dim">Lesson {lesson.id} {passed ? 'passed' : 'not passed yet'}</span>
          <h3 className="ne">{!passed ? 'फेरि प्रयास गरौँ' : record ? 'नयाँ रेकर्ड!' : ['', 'पास भयो!', 'राम्रो!', 'शाबास!'][stars]}</h3>
          <div role="img" aria-label={`${stars} of 3 stars`}><Stars n={stars} size={46} /></div>
          <div className="score-stats">{stats.map((s) => <div key={s.label}><b className="mono">{s.value}</b><span>{s.label}</span></div>)}</div>
        </div>
      </div>
      {(hint || !!missed?.length) && (
        <p className="score-hint">
          {hint && <span>{hint}</span>}
          {!!missed?.length && <span>Keys you missed most: {missed.map((k) => <kbd key={k} className="cap">{k}</kbd>)}</span>}
        </p>
      )}
      <section className="score-keys">
        <h4>{!passed ? (next && state(next.id) === 'lock' ? 'Pass this one to unlock the next key' : 'Try this key again') : unlocked ? 'A new key is unlocked' : 'Your keys'}</h4>
        <div className="keys">
          {lessons.slice(from, from + 6).map((l) => {
            const st = state(l.id)
            const go = l.id === lesson.id ? onRetry : st === 'lock' ? undefined : () => onGoto(l.id)
            return <LessonKey key={l.id} lesson={l} state={st} stars={progress[l.key]?.stars} fresh={unlocked && l.id === lesson.id + 1} onPress={go} />
          })}
        </div>
      </section>
      <div className="actions">
        <button className="ghost" onClick={onRetry}>Try again <kbd>esc</kbd></button>
        <button className="ghost" onClick={onExit}>All lessons</button>
        {passed && next && <button className="primary" autoFocus onClick={() => onGoto(next.id)}><span className="ne"><Ne>{`Next: ${next.title}`}</Ne></span></button>}
      </div>
    </div>
  )
}
