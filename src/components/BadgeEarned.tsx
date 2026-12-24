import { useEffect, useRef } from 'react'
import { groupOf, type Badge } from '../badges'
import { playBadge } from '../sound'
import BadgeCap from './BadgeCap'
import Habre from './Habre'

/** Full-screen celebration. While it is up, keys go to it and not to the lesson behind. */
export default function BadgeEarned({ badge, has, onClose, onAll }: { badge: Badge; has: Record<string, string>; onClose: () => void; onAll: () => void }) {
  const ok = useRef<HTMLButtonElement>(null)
  const next = groupOf(badge).badges.find((b) => !(b.id in has))
  const rung = useRef('')
  useEffect(() => { if (rung.current !== badge.id) { rung.current = badge.id; void playBadge() } ok.current?.focus() }, [badge])
  useEffect(() => {
    const t0 = Date.now()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return
      e.stopImmediatePropagation()
      // a learner still typing or already pressing Enter should not skip it unseen
      if (e.key === ' ' || Date.now() - t0 < 600) { e.preventDefault(); return }
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [badge, onClose])
  return (
    <div className="earned" role="dialog" aria-modal="true" aria-label={`You earned a badge: ${badge.title}`}>
      <span className="dim">You earned a badge</span>
      <div className="earned-art"><Habre mood="happy" size={230} /><span key={badge.id}><BadgeCap badge={badge} earned size={200} /></span></div>
      <h1>{badge.title} <span className="ne">{badge.ne}</span></h1>
      <p>{badge.won}{next && ` Next: ${next.title}. ${next.how}.`}</p>
      <div className="actions">
        <button className="ghost" onClick={onAll}>See all badges</button>
        <button className="primary" ref={ok} onClick={onClose}>Continue</button>
      </div>
    </div>
  )
}
