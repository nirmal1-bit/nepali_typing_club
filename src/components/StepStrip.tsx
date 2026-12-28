import { COURSES, type Lesson } from '../curriculum'
import type { Progress } from '../storage'

/** TypingClub-style strip: one bar per lesson in this stage. */
export default function StepStrip({ lesson, progress }: { lesson: Lesson; progress: Progress }) {
  const stage = COURSES[lesson.course].stages.find((s) => s.id === lesson.stage)
  if (!stage) return null
  const i = stage.lessons.findIndex((l) => l.id === lesson.id)
  // long sections show only the bars around the current lesson
  const from = Math.max(0, Math.min(i - 20, stage.lessons.length - 40))
  return (
    <div className="steps" aria-label={`Lesson ${i + 1} of ${stage.lessons.length} in stage ${stage.id}`}>
      <div className="steps-bars">
        {stage.lessons.slice(from, from + 40).map((l) => (
          <span key={l.id} title={`${l.id}. ${l.title}`}
            className={l.id === lesson.id ? 'cur' : (progress[l.key]?.stars ?? 0) > 0 ? 'done' : ''} />
        ))}
      </div>
      <span className="steps-n mono">{i + 1} / {stage.lessons.length}</span>
    </div>
  )
}
