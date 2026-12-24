import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useCoachOn } from '../coach'
import Habre, { type HabreMood } from './Habre'

interface Props {
  /** running totals of right and wrong keys; both 0 means not started */
  correct: number
  errors: number
  /** leave out where speed is not measured */
  wpm?: number
  goal?: number
  /** lives lost, in the games */
  lost?: number
  /** words finished, in the games, and what हाब्रे says for each */
  cleared?: number
  cheer?: string
  /** false once the result is showing */
  active?: boolean
  /** how far through the text or the clock, 0 to 1 */
  progress?: number
}

const STREAKS: Record<number, [HabreMood, string]> = { 30: ['good', 'राम्रो!'], 75: ['happy', 'शाबास!'], 150: ['proud', 'कमाल!'] }
const TEA_MS = 9000, SLEEP_MS = 40000
const fresh = () => ({ correct: 0, errors: 0, lost: 0, cleared: 0, streak: 0, recent: [] as boolean[], until: 0, rank: 0, tier: 0, paceAt: 0, nudgeAt: 0, t0: 0, rough: false, base: 'type' as HabreMood })

/** हाब्रे beside the text: types along with you and reacts to mistakes, streaks, pace and pauses. */
function CoachView({ correct, errors, wpm = 0, goal = 0, lost = 0, cleared = 0, cheer, active = true, progress = 0 }: Props) {
  const [look, setLook] = useState<{ mood: HabreMood; say?: string }>({ mood: 'wave' })
  const m = useRef(fresh())
  const back = useRef(0), tea = useRef(0), nap = useRef(0)

  const stop = () => [back, tea, nap].forEach((t) => clearTimeout(t.current))
  useEffect(() => stop, [])

  useEffect(() => {
    const s = m.current, now = Date.now()
    const show = (mood: HabreMood, say?: string) => setLook((p) => (p.mood === mood && p.say === say ? p : { mood, say }))
    // a stronger reaction may cut a weaker one short, never the other way round
    const react = (rank: number, mood: HabreMood, say: string, ms: number) => {
      if (now < s.until && rank < s.rank) return false
      s.until = now + ms; s.rank = rank
      show(mood, say)
      clearTimeout(back.current)
      back.current = window.setTimeout(() => show(s.base), ms)
      return true
    }

    if (!active) { stop(); show('idle'); return }
    if (!correct && !errors && !lost) {
      m.current = fresh()
      stop()
      show('wave', 'सुरु गरौँ!')
      return
    }
    const right = correct > s.correct, bad = errors > s.errors, hurt = lost > s.lost
    const caught = cleared > s.cleared
    s.cleared = cleared
    s.correct = correct; s.errors = errors; s.lost = lost
    if (!right && !bad && !hurt) return

    if (!s.t0) s.t0 = now
    if (right || bad) {
      clearTimeout(tea.current); clearTimeout(nap.current)
      tea.current = window.setTimeout(() => show('tea', 'चिया खाऔँ?'), TEA_MS)
      nap.current = window.setTimeout(() => show('sleepy'), SLEEP_MS)
      if (now >= s.until) show(s.base)
      s.recent = [...s.recent, bad].slice(-12)
    }

    if (hurt) { s.streak = 0; react(4, 'sad', 'ओहो!', 1800); return }
    if (bad) {
      s.streak = 0
      if (s.recent.filter(Boolean).length >= 4) { s.recent = []; s.rough = true; react(4, 'dizzy', 'बिस्तारै!', 2600) }
      else react(3, 'surprised', 'उफ्!', 900)
      return
    }

    s.streak++
    const praise = STREAKS[s.streak] ?? (s.streak % 150 === 0 ? STREAKS[150] : undefined)
    if (praise) react(1, ...praise, 2000)
    else if (caught && cheer) react(0, 'happy', cheer, 1200)
    if (s.rough && s.streak >= 10 && react(2, 'relief', 'ठीक भयो!', 2200)) s.rough = false
    if (progress >= 0.9 && s.base !== 'focus' && correct >= 30) { s.base = 'focus'; react(2, 'focus', 'अब थोरै!', 2200) }
    if (!goal || correct < 20 || now - s.t0 < 4000) return
    const tier = wpm >= goal * 1.5 ? 2 : wpm >= goal ? 1 : 0
    if (tier > s.tier && now - s.paceAt > 6000) {
      if (react(2, tier === 2 ? 'cool' : 'good', tier === 2 ? 'कति छिटो!' : 'राम्रो गति!', tier === 2 ? 3200 : 2400)) { s.tier = tier; s.paceAt = now }
    } else if (wpm < goal * 0.8) {
      s.tier = 0 // earn it again
      if (wpm < goal * 0.6 && s.streak >= 10 && now - s.t0 > 12000 && now - Math.max(s.nudgeAt, s.paceAt) > 25000) {
        if (react(1, 'wave', 'अलि छिटो!', 2000)) s.nudgeAt = now
      }
    }
  // totals drive this; wpm, goal and progress are read as they are at that keystroke
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correct, errors, lost, active])

  const pace = goal ? wpm / goal : 0.8
  const tap = pace >= 1.4 ? '.28s' : pace >= 1 ? '.38s' : pace >= 0.6 ? '.56s' : '.8s'
  return (
    <div className="coach" style={{ '--tap': tap } as CSSProperties} aria-hidden>
      <Habre mood={look.mood} size={156} />
      {look.say && <span className="coach-say ne" key={look.say}>{look.say}</span>}
    </div>
  )
}

export default memo(function Coach(p: Props) {
  return useCoachOn() ? <CoachView {...p} /> : null
})
