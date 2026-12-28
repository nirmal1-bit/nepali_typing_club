import { chooseCourse, useCourse } from '../course'
import { COURSES } from '../curriculum'

/** Which keyboard to learn. The choice also applies to the typing test. */
export default function CourseSwitch({ lessons }: { lessons?: boolean }) {
  const now = useCourse()
  return (
    <div className="courses" role="group" aria-label="Course">
      {Object.values(COURSES).map((c) => (
        <button key={c.id} aria-pressed={c.id === now.id} onClick={() => chooseCourse(c.id)}>
          <b>{c.name}</b><span>{c.about}{lessons && `, ${c.lessons.length} lessons`}</span>
        </button>
      ))}
    </div>
  )
}
