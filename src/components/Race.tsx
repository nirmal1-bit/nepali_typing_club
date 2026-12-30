import { useEffect, useState, type CSSProperties } from 'react'
import { nextLesson, type Lesson } from '../curriculum'
import { useTyping } from '../hooks/useTyping'
import { BUS, ROAD, SCOOTER, TEMPO, TRUCK } from '../scenes'
import type { Progress, Result } from '../storage'
import Clusters from './Clusters'
import { Art, GameTop, StartPanel } from './GameParts'
import Habre from './Habre'
import NextKey from './NextKey'
import ResultModal, { outcome } from './ResultModal'

interface Props {
  lesson: Lesson
  onSave: (id: number, r: Result, clean?: boolean) => void
  onExit: () => void
  onGoto: (id: number) => void
  progress: Progress
  free: boolean
}

const BOTS = [{ n: 'Sita', art: TEMPO, f: 0.6 }, { n: 'Ram', art: BUS, f: 0.85 }, { n: 'Hari', art: TRUCK, f: 1.05 }]
const PLACE = ['', '1st', '2nd', '3rd', '4th']

/** Pokhara to Kathmandu: every key moves the scooter. */
export default function Race({ lesson, onSave, onExit, onGoto, progress, free }: Props) {
  const [count, setCount] = useState<number | null>(null)
  const [result, setResult] = useState<(Result & ReturnType<typeof outcome> & { rank: number; secs: number }) | null>(null)
  const text = lesson.text
  const goal = Math.max(lesson.goalWpm, 6)
  const speeds = BOTS.map((b) => (goal * b.f * 5) / 60) // chars per second

  const t = useTyping(text, count === 0 && !result, (r) => {
    const secs = r.ms / 1000
    const rank = 1 + speeds.filter((sp) => t.enc.total / sp < secs).length
    const stars = rank === 1 ? 3 : rank === 2 ? 2 : rank === 3 ? 1 : 0
    const wpm = Math.round(r.correct / 5 / Math.max(r.ms / 60000, 1 / 600))
    const accuracy = Math.round((r.correct / Math.max(r.correct + r.errors, 1)) * 100)
    const change = outcome(progress, free, lesson, { stars, wpm })
    onSave(lesson.id, { stars, wpm, accuracy }, r.errors === 0)
    setResult({ stars, wpm, accuracy, rank, secs, ...change })
  })

  useEffect(() => {
    if (!count) return
    const id = setTimeout(() => setCount(count - 1), 800)
    return () => clearTimeout(id)
  }, [count])

  const restart = () => { t.reset(); setResult(null); setCount(3) }
  const nextL = nextLesson(lesson)
  const next = () => (nextL ? onGoto(nextL.id) : onExit())

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); if (count === null) onExit(); else restart() }
      if (e.key === 'Enter' && result && result.stars > 0) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const elapsed = t.started && !result ? (t.now - t.start) / 1000 : 0
  const me = Math.min(t.idx / t.enc.total, 1)
  const at = speeds.map((sp) => Math.min(1, ((result?.secs ?? elapsed) * sp) / t.enc.total))
  const place = result?.rank ?? 1 + at.filter((p) => p > me).length
  const ready = count === null
  const lane = (p: number) => ({ '--p': p }) as CSSProperties

  return (
    <div className="game">
      <GameTop no={lesson.id} name="पोखरा – काठमाडौँ" onExit={onExit}>
        <span className="game-stats">
          <span>Place <b className="acc">{PLACE[place]}</b></span>
          <span>WPM <b>{t.wpm}</b></span>
          <span>Accuracy <b>{t.acc}%</b></span>
        </span>
        <button className="ghost" onClick={restart} disabled={ready}>Restart <kbd>esc</kbd></button>
      </GameTop>
      <div className="stage road">
        <Art svg={ROAD} className="scene" />
        {BOTS.map((b, i) => (
          <div key={b.n} className={`rider r${i}`} style={lane(at[i])}><b>{b.n}</b><Art svg={b.art} className="ride" /></div>
        ))}
        <div className="rider r3 you" style={lane(me)}>
          <b>You</b>
          <div className="ride"><Habre mood={t.wrong ? 'surprised' : 'focus'} size={88} /><Art svg={SCOOTER} className="scooter" /></div>
        </div>
        {!!count && <div className="countdown ne" role="status">{['', '१', '२', '३'][count]}</div>}
        {ready && <StartPanel name="गाडी दौड" title={lesson.title} onStart={() => setCount(3)}>Every key you type moves your scooter. Reach the Kathmandu gate first.</StartPanel>}
      </div>
      <div className="race-text">
        <div className="paper ne"><Clusters enc={t.enc} ci={t.ci} typed={t.typed} err={!!t.wrong} keys /></div>
        <NextKey target={t.target} />
      </div>

      {result && (
        <ResultModal
          stars={result.stars}
          record={result.record}
          unlocked={result.unlocked}
          lesson={lesson} progress={progress} free={free}
          stats={[{ label: 'Place', value: PLACE[result.rank] }, { label: 'WPM', value: result.wpm }, { label: 'Accuracy', value: `${result.accuracy}%` }]}
          failHint="You finished last. Try again!"
          onRetry={restart} onExit={onExit} onGoto={onGoto}
        />
      )}
    </div>
  )
}
