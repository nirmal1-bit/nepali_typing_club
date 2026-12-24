import { memo, useEffect, useRef, useState } from 'react'
import { handArt, HOME_TIPS, tipFor, type Digit, type Pt, type Tips } from '../handArt'
import { KB_W, KEY_CENTER } from '../kbgeometry'
import { FINGER, isLeftHand, type KeyStroke } from '../layout'

// The hands are drawn on a keyboard 834 wide; the SVG scales them to the real one.
const W = 834, H = 374
const at = (code: string): Pt | null => {
  const c = KEY_CENTER[code]
  return c ? { x: (c.x * W) / KB_W, y: (c.y * W) / KB_W } : null
}

/** Which digits press the key, and where every fingertip goes. */
function pose(target: KeyStroke | null): { on: Digit[]; tips: Tips } {
  const tips = { ...HOME_TIPS }, on: Digit[] = []
  if (!target) return { on, tips }
  if (target.alt) { tips.lt = tipFor(at('Alt')!); return { on: ['lt'], tips } }
  const f = FINGER[target.code], c = at(target.code)
  if (f === 'th') on.push('rt') // the thumb already rests on the space bar
  else if (c) { tips[f as Digit] = tipFor(c); on.push(f as Digit) }
  if (target.shift) {
    const left = isLeftHand(target.code), d = left ? 'rp' : 'lp'
    tips[d] = tipFor(at(left ? 'ShiftRight' : 'ShiftLeft')!)
    on.push(d)
  }
  return { on, tips }
}

/**
 * Line-drawn hands over the keyboard, in the style of TypingClub: open pencil strokes, no
 * fill. The finger to use is drawn in the theme's finger colour and glides to its key.
 */
export default memo(function Hands({ target, oneHand }: { target: KeyStroke | null; oneHand?: boolean }) {
  const [tips, setTips] = useState<Tips>(() => pose(target).tips)
  const cur = useRef<Tips>(tips)

  useEffect(() => {
    const goal = pose(target).tips, from = cur.current
    const digits = (Object.keys(goal) as Digit[]).filter((d) => goal[d].x !== from[d].x || goal[d].y !== from[d].y)
    if (!digits.length) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      const k = still ? 1 : Math.min(1, Math.max(0, now - t0) / 160), e = 1 - (1 - k) ** 3
      const next = { ...goal }
      for (const d of digits) next[d] = { x: from[d].x + (goal[d].x - from[d].x) * e, y: from[d].y + (goal[d].y - from[d].y) * e }
      cur.current = next
      setTips(next)
      if (k < 1) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [target])

  // For Alt codes the right hand is on the number pad, so only the left one is drawn.
  const on = pose(target).on
  const alone = oneHand && on.length > 0 && on.every((d) => d[0] === on[0][0])
  const art = handArt(tips, on, target?.alt ? 'l' : alone ? (on[0][0] as 'l' | 'r') : undefined)
  const rest = art.lines.join(' '), active = art.active.join(' ')
  return (
    <svg className="hands" viewBox={`0 0 ${W} ${H}`} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {/* the halo keeps the lines visible on both light and dark keys */}
      <path d={rest} stroke="var(--k-halo)" strokeWidth={3} strokeOpacity={0.45} />
      <path d={rest} stroke="var(--k-hand)" strokeWidth={1.5} strokeOpacity={0.75} />
      <path d={active} stroke="var(--k-halo)" strokeWidth={7} />
      <path d={active} className="finger" stroke="var(--k-fing)" strokeWidth={3.4} />
    </svg>
  )
})
