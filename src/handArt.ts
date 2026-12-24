// Line-art typing hands, traced from TypingClub's drawing style.
// Each finger is an open "∩" stroke (left side up, round pad, right side down) that
// widens toward the knuckles so neighbours meet in long Vs. The hand's outer edges and
// the thumbs are separate open strokes. No fill, no nails: just pencil-like lines.
// Coordinates: a keyboard 834 wide (key pitch 56, row pitch 57.6, home row centre y = 141.5).

export type Pt = { x: number; y: number }
export type Digit = 'lp' | 'lr' | 'lm' | 'li' | 'lt' | 'rt' | 'ri' | 'rm' | 'rr' | 'rp'
export type Tips = Record<Digit, Pt>

interface Spec { home: Pt; angle: number; wt: number; wb: number; len: number }

const TIP_BELOW = 18 // the fingertip rests on the lower part of its key, clear of the letters
const homeKey = (x: number): Pt => ({ x, y: 141.5 + TIP_BELOW })

// x: centres of A S D F / J K L ; ; angle: degrees the knuckle end swings outward
export const SPEC: Record<Exclude<Digit, 'lt' | 'rt'>, Spec> = {
  // knuckle ends sit 60px apart and each finger is 60px wide there, so neighbours meet in a V
  lp: { home: homeKey(123), angle: -4.6, wt: 41, wb: 60, len: 160 },
  lr: { home: homeKey(179), angle: -2.8, wt: 46, wb: 60, len: 178 },
  lm: { home: homeKey(235), angle: -1.3, wt: 47, wb: 60, len: 184 },
  li: { home: homeKey(291), angle: 0, wt: 46, wb: 60, len: 172 },
  ri: { home: homeKey(459), angle: 0, wt: 46, wb: 60, len: 172 },
  rm: { home: homeKey(515), angle: 1.3, wt: 47, wb: 60, len: 184 },
  rr: { home: homeKey(571), angle: 2.8, wt: 46, wb: 60, len: 178 },
  rp: { home: homeKey(627), angle: 4.6, wt: 41, wb: 60, len: 160 },
}
const THUMB = {
  lt: { home: { x: 357, y: 250 }, angle: -24, wt: 38, wb: 46 },
  rt: { home: { x: 407, y: 250 }, angle: 24, wt: 38, wb: 46 },
}

export const HOME_TIPS: Tips = {
  lp: SPEC.lp.home, lr: SPEC.lr.home, lm: SPEC.lm.home, li: SPEC.li.home,
  ri: SPEC.ri.home, rm: SPEC.rm.home, rr: SPEC.rr.home, rp: SPEC.rp.home,
  lt: THUMB.lt.home, rt: THUMB.rt.home,
}
/** Where a fingertip goes to press a key whose centre is c. */
export const tipFor = (c: Pt): Pt => ({ x: c.x, y: c.y + TIP_BELOW })

const rad = (d: number) => (d * Math.PI) / 180
const f = (n: number) => n.toFixed(1)

/** Local frame of a digit: origin at the top of the pad, +y runs down the finger. */
function frame(tip: Pt, base: Pt) {
  const dx = base.x - tip.x, dy = base.y - tip.y
  const L = Math.hypot(dx, dy) || 1
  const a = { x: dx / L, y: dy / L }      // along the finger, toward the knuckle
  const p = { x: a.y, y: -a.x }           // across the finger (local +x)
  const w = (x: number, y: number): Pt => ({ x: tip.x + p.x * x + a.x * y, y: tip.y + p.y * x + a.y * y })
  return { L, w }
}
const pt = (q: Pt) => `${f(q.x)},${f(q.y)}`

/** Knuckle end of a digit at rest (fixed while the tip reaches). */
function baseOf(d: Exclude<Digit, 'lt' | 'rt'>): Pt {
  const s = SPEC[d], t = rad(s.angle)
  return { x: s.home.x + Math.sin(t) * s.len, y: s.home.y + Math.cos(t) * s.len }
}

export interface DigitArt { d: Digit; path: string; outer: Pt; inner: Pt }

/** One finger: open stroke, sides slightly bowed (joints), squarish round pad. */
export function fingerArt(d: Exclude<Digit, 'lt' | 'rt'>, tip: Pt): DigitArt {
  const s = SPEC[d]
  const { L, w } = frame(tip, baseOf(d))
  const r = s.wt / 2, b = s.wb / 2
  const left = d[0] === 'l'
  // tiny asymmetry so the two sides don't mirror perfectly (reads as hand-drawn)
  const kL = left ? 2.6 : 1.4, kR = left ? 1.4 : 2.6
  const path = [
    `M${pt(w(-b, L))}`,
    `C${pt(w(-b + 3, L * 0.66))} ${pt(w(-r - kL, L * 0.36))} ${pt(w(-r, r * 1.05))}`,
    `C${pt(w(-r + 0.5, -r * 0.42))} ${pt(w(r - 0.5, -r * 0.42))} ${pt(w(r, r * 1.05))}`,
    `C${pt(w(r + kR, L * 0.36))} ${pt(w(b - 3, L * 0.66))} ${pt(w(b, L))}`,
  ].join(' ')
  // "outer" = the side away from the hand's middle (pinky's outer side becomes the hand edge)
  const outer = left ? w(-b, L) : w(b, L)
  const inner = left ? w(b, L) : w(-b, L)
  return { d, path, outer, inner }
}

/** A thumb: short leg on the finger side, long leg that becomes the hand's inner edge. */
export function thumbArt(d: 'lt' | 'rt', tip: Pt): DigitArt {
  const s = THUMB[d], t = rad(s.angle)
  const base = { x: s.home.x + Math.sin(t) * 280, y: s.home.y + Math.cos(t) * 280 }
  const { w } = frame(tip, base)
  const r = s.wt / 2
  const sgn = d === 'lt' ? 1 : -1 // long leg on local +x for the left thumb, -x for the right
  const short = (k: number) => w(-sgn * k, 0)
  void short
  const longSide = sgn, shortSide = -sgn
  const path = [
    `M${pt(w(shortSide * (r + 3), 46))}`,
    `C${pt(w(shortSide * (r + 1), 30))} ${pt(w(shortSide * r, 16))} ${pt(w(shortSide * r, r))}`,
    `C${pt(w(shortSide * r, -r * 0.45))} ${pt(w(longSide * r, -r * 0.45))} ${pt(w(longSide * r, r))}`,
    `C${pt(w(longSide * (r + 1), 80))} ${pt(w(longSide * (r - 2), 170))} ${pt(w(longSide * (r + 6), 280))}`,
  ].join(' ')
  return { d, path, outer: w(longSide * (r + 6), 280), inner: w(shortSide * (r + 3), 46) }
}

/** Everything to draw for a pose. `active` digits are returned separately so they can be coloured. */
export function handArt(tips: Tips, active: Digit[] = [], side?: 'l' | 'r') {
  const all: DigitArt[] = [
    thumbArt('lt', tips.lt), thumbArt('rt', tips.rt),
    ...(['lp', 'lr', 'lm', 'li', 'ri', 'rm', 'rr', 'rp'] as const).map((d) => fingerArt(d, tips[d])),
  ]
  const digits = side ? all.filter((x) => x.d[0] === side) : all
  const by = Object.fromEntries(all.map((x) => [x.d, x])) as Record<Digit, DigitArt>
  // outer edges of the hands continue from the pinkies' outer sides, flaring a little
  const lo = by.lp.outer, ro = by.rp.outer
  const edges = [
    `M${pt(lo)} C${pt({ x: lo.x - 4, y: lo.y + 40 })} ${pt({ x: lo.x - 20, y: lo.y + 110 })} ${pt({ x: lo.x - 30, y: lo.y + 230 })}`,
    `M${pt(ro)} C${pt({ x: ro.x + 4, y: ro.y + 40 })} ${pt({ x: ro.x + 20, y: ro.y + 110 })} ${pt({ x: ro.x + 30, y: ro.y + 230 })}`,
  ]
  return {
    lines: [...digits.filter((x) => !active.includes(x.d)).map((x) => x.path), ...(side ? [edges[side === 'l' ? 0 : 1]] : edges)],
    active: digits.filter((x) => active.includes(x.d)).map((x) => x.path),
  }
}
