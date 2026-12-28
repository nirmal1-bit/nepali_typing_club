import type { ReactNode } from 'react'
import type { Lesson } from '../curriculum'
import type { Progress } from '../storage'
import { display } from '../text'

export type KeyState = 'done' | 'cur' | 'open' | 'lock'

/** Whether a lesson has been passed, is next, is open, or is still locked. */
export function lessonAccess(lessons: Lesson[], progress: Progress, free: boolean) {
  const passed = (id: number) => (progress[lessons[id - 1].key]?.stars ?? 0) > 0
  const open = (id: number) => free || id === 1 || passed(id) || passed(id - 1)
  const cont = lessons.find((l) => !passed(l.id)) ?? lessons[lessons.length - 1]
  const state = (id: number): KeyState => (passed(id) ? 'done' : id === cont.id ? 'cur' : open(id) ? 'open' : 'lock')
  /** the lesson that leads to a locked one */
  const wayTo = (id: number) => { let i = id; while (!open(i)) i--; return i }
  return { passed, cont, state, wayTo }
}

export const Lock = ({ size = 24 }: { size?: number }) => (
  <svg className="lk-lock" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <path d="M8 11V8a4 4 0 0 1 8 0v3" /><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" />
  </svg>
)

export const Stars = ({ n, size = 14 }: { n: number; size?: number }) => (
  <span className="lk-stars" aria-hidden>
    {[1, 2, 3].map((i) => (
      <svg key={i} className={i <= n ? 'on' : ''} width={size} height={size} viewBox="0 0 24 24">
        <path d="M12 1.8L15.1 8.6L22.5 9.4L17 14.4L18.5 21.7L12 18L5.5 21.7L7 14.4L1.5 9.4L8.9 8.6Z" fill="currentColor" />
      </svg>
    ))}
  </span>
)

/** What is printed on the key. */
function face(l: Lesson): string {
  switch (l.kind) {
    case 'new': case 'pattern': case 'tricky': return l.keys.map(display).join(' ')
    case 'practice': return 'Practice'
    case 'review': return 'Review'
    case 'words': return 'शब्द'
    case 'sentences': return 'वाक्य'
    case 'travel': return l.title.replace(/:.*/, '')
    case 'anchor': return l.title.replace(/ only.*/, '')
    case 'dynamic': return 'Weak keys'
    case 'test': return 'Test'
    case 'tip': return 'Typing tip'
    default: return l.title
  }
}

interface Props {
  id?: string
  lesson: Lesson
  state: KeyState
  stars?: number
  /** plays the unlocking bounce */
  fresh?: boolean
  shake?: boolean
  onPress?: () => void
  /** a pop-over belonging to this key */
  children?: ReactNode
}

/** A lesson drawn as a keyboard key: pressed in once passed, lit when next, with a lock until its turn. */
export default function LessonKey({ id, lesson: l, state, stars = 0, fresh, shake, onPress, children }: Props) {
  const text = face(l), ne = /[\u0900-\u097f]/.test(text)
  // a row of single letters is sized by how many there are: signs and joins add characters, not width
  const parts = text.split(' '), letters = ne && parts.every((x) => /^(?:[\u0905-\u0939\u25cc]\u094d[\u200c\u200d]?)*[\u0905-\u0939\u25cc]?[\u093e-\u094c\u0901-\u0903]*$/.test(x))
  const size = letters ? (parts.length > 4 ? 'xs' : parts.length > 2 ? 'sm' : '') : text.length > 9 ? 'xs' : text.length > 5 || !ne ? 'sm' : ''
  const label = state === 'done' ? `${stars} stars` : state === 'cur' ? 'start' : state === 'lock' ? 'locked' : 'not done'
  return (
    <span className="lk-wrap" id={id}>
      <button className={`lk ${state} ${size} ${fresh ? 'fresh' : ''} ${shake ? 'shake' : ''}`} onClick={onPress} title={l.title}
        aria-label={`Lesson ${l.id}, ${l.title}, ${label}`}>
        <span className="lk-n mono">{l.id}</span>
        {state === 'lock' && <Lock />}
        <span className={ne ? 'lk-t ne' : 'lk-t'}>{text}</span>
        {state === 'cur' && <span className="lk-go">Start</span>}
        {state === 'done' && <Stars n={stars} />}
      </button>
      {children}
    </span>
  )
}
