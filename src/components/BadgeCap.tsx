import { BADGE_ART } from '../badgeArt'
import { groupOf, type Badge } from '../badges'
import { Lock } from './LessonKey'

/** A badge drawn as a collectible keycap. Its colour comes from its group; locked ones are grey. */
export default function BadgeCap({ badge, earned, size = 112 }: { badge: Badge; earned: boolean; size?: number }) {
  return (
    <span className={`cap-b ${earned ? groupOf(badge).id : 'locked'}`} style={{ '--c': `${size}px` } as React.CSSProperties} aria-hidden>
      <span className="cap-top"><svg viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: BADGE_ART[badge.id] }} /></span>
      {!earned && <span className="cap-lock"><Lock size={Math.max(16, size * 0.18)} /></span>}
    </span>
  )
}

export const Meter = ({ value, goal }: { value: number; goal: number }) => (
  <span className="prog"><i style={{ width: `${Math.min(100, (value / goal) * 100)}%` }} /></span>
)
/** "18 of 20 wpm" */
export const howFar = (b: Badge, v: number) => (b.goal === 1 ? 'Not yet' : `${Math.min(v, b.goal)} of ${b.goal} ${b.unit}`)
export const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(y !== new Date().getFullYear() && { year: 'numeric' }) })
}
