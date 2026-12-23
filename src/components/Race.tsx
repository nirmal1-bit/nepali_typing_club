import { useEffect, useState } from 'react'
import { lessonById, type Lesson } from '../curriculum'
import { useTyping } from '../hooks/useTyping'
import { playLose, playWin } from '../sound'
import type { Progress, Result } from '../storage'
import Clusters from './Clusters'
import Coach from './Coach'
import Keyboard from './Keyboard'
import NextKey from './NextKey'
import ResultModal, { outcome } from './ResultModal'

interface Props {
  lesson: Lesson
  onSave: (id: number, r: Result) => void
  onExit: () => void
  onGoto: (id: number) => void
  progress: Progress
  free: boolean
}

const BOTS = [{ n: 'Sita', e: '', f: 0.6 }, { n: 'Ram', e: '', f: 0.85 }, { n: 'Hari', e: '', f: 1.05 }]

export default function Race({ lesson, onSave, onExit, onGoto, progress, free }: Props) {
  const [count, setCount] = useState(3)
  const [result, setResult] = useState<(Result & ReturnType<typeof outcome> & { rank: number }) | null>(null)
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
    onSave(lesson.id, { stars, wpm, accuracy })
    if (stars) playWin()
    else playLose()
    setResult({ stars, wpm, accuracy, rank, ...change })
  })

  useEffect(() => {
    if (count <= 0) return
    const id = setTimeout(() => setCount((c) => c - 1), 800)
    return () => clearTimeout(id)
  }, [count])

  const restart = () => { t.reset(); setResult(null); setCount(3) }
  const nextL = lessonById(lesson.id + 1)
  const next = () => (nextL ? onGoto(nextL.id) : onExit())

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); restart() }
      if (e.key === 'Enter' && result && result.stars > 0) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const elapsed = t.started && !result ? (t.now - t.start) / 1000 : 0
  const me = Math.min(t.idx / t.enc.total, 1)
  const lanes: { n: string; e: string; p: number; you?: boolean }[] = [
    ...BOTS.map((b, i) => ({ n: b.n, e: b.e, p: Math.min(1, (elapsed * speeds[i]) / t.enc.total) })),
    { n: 'You', e: '', p: me, you: true },
  ]
  const target = t.target

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="ghost" onClick={onExit}>← Map</button>
        <div className="lesson-title"><small>Lesson {lesson.id} · game</small><h2>{lesson.title}</h2></div>
        <button className="ghost" onClick={restart}>↺ Restart <kbd>Esc</kbd></button>
      </div>

      <div className="track">
        {lanes.map((l) => (
          <div className={`lane ${l.you ? 'you' : ''}`} key={l.n}>
            <span className="lname">{l.n}</span>
            <div className="road"><span className="car" style={{ left: `calc(${l.p * 100}% - ${l.p * 28}px)` }} /><i className="flag" /></div>
          </div>
        ))}
        {count > 0 && <div className="countdown">{count}</div>}
      </div>

      <div className="stats">
        <div><b>{t.wpm}</b><span>WPM</span></div>
        <div><b>{t.acc}%</b><span>Accuracy</span></div>
      </div>
      <div className="with-coach">
        <div className="paper ne"><Clusters enc={t.enc} ci={t.ci} err={!!t.wrong} keys /></div>
        <Coach correct={t.correct} errors={t.errors} wpm={t.wpm} goal={goal} progress={me} active={!result} />
      </div>
      {count === 0 && <NextKey target={target} />}
      <Keyboard target={count === 0 ? target : null} wrong={t.wrong} />

      {result && (
        <ResultModal
          stars={result.stars}
          record={result.record}
          unlocked={result.unlocked}
          lesson={lesson} progress={progress} free={free}
          stats={[{ label: 'Place', value: `#${result.rank}` }, { label: 'WPM', value: result.wpm }, { label: 'Accuracy', value: `${result.accuracy}%` }]}
          failHint="You finished last. Try again!"
          onRetry={restart} onExit={onExit} onGoto={onGoto}
        />
      )}
    </div>
  )
}
