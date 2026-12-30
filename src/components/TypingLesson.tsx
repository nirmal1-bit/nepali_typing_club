import { useEffect, useRef, useState } from 'react'
import { COURSES, nextLesson, type Lesson } from '../curriculum'
import { useScrollToCurrent } from '../hooks/useScroll'
import { scoreStars, useTyping } from '../hooks/useTyping'
import type { Progress, Result } from '../storage'
import { neLabel, useKb, useKeyName } from '../kbsettings'
import { CHARS, strokeFor } from '../layout'
import Clusters from './Clusters'
import Coach from './Coach'
import Keyboard from './Keyboard'
import Ne from './Ne'
import PreLesson from './PreLesson'
import ResultModal, { outcome } from './ResultModal'
import StepStrip from './StepStrip'

interface Props {
  lesson: Lesson
  onSave: (id: number, r: Result, clean?: boolean) => void
  onExit: () => void
  onGoto: (id: number) => void
  progress: Progress
  free: boolean
}

/** What the lit key alone can't show about new keys: typing order and Alt codes. */
function unitTip(units: string[], english: boolean) {
  if (units.includes('l')) return `ि is typed before its letter: कि is ${english ? 'L then S' : 'ि then क'}.`
  if (units.includes('{')) return 'र् is typed after the syllable: गर्नु ends with it.'
  if (units.some((u) => strokeFor(u[0]).alt)) return 'Hold Alt, type the four digits on the number pad (Num Lock on), then release Alt.'
  return ''
}

const ROMAN_TIPS: Record<string, [say: string, keys: string]> = {
  k: ['Every letter already has its अ sound, so क is just', 'k'],
  a: ['A sign is typed after its letter, and it is the same on every letter: का is', 'ka'],
  i: ['ि is typed after its letter, the way you say it: कि is', 'ki'],
  '/': ['् joins the letters around it: स्त is', 's/t'],
  '/r': ['र under a letter comes second: प्र is', 'p/r'],
  'r/=': ['The joiner key (=) keeps र् in front of य: र्\u200dय is', 'r/=y'],
}
function romanTip(units: string[], keyName: (ch: string) => string) {
  const u = units.find((x) => ROMAN_TIPS[x])
  if (!u) return ''
  const [say, keys] = ROMAN_TIPS[u]
  return `${say} ${[...keys].map(keyName).join(' then ')}.${units.includes('/+') ? ' Shift + = stops letters joining: श्रीमान्\u200cको.' : ''}`
}

/** New letters start with a warm-up on big keys, then the lesson itself. */
export default function TypingLesson(p: Props) {
  const [pre, setPre] = useState(p.lesson.kind === 'new')
  return pre
    ? <PreLesson lesson={p.lesson} onExit={p.onExit} onDone={() => setPre(false)} />
    : <TextLesson {...p} onKeys={p.lesson.kind === 'new' ? () => setPre(true) : undefined} />
}

function TextLesson({ lesson, onSave, onExit, onGoto, progress, free, onKeys }: Props & { onKeys?: () => void }) {
  const [result, setResult] = useState<(Result & ReturnType<typeof outcome>) | null>(null)
  const [text, setText] = useState(() => COURSES[lesson.course].text(lesson))
  const intro = lesson.kind === 'new' || lesson.kind === 'tip'
  const t = useTyping(text, !result, (r) => {
    const wpm = Math.round(r.correct / 5 / Math.max(r.ms / 60000, 1 / 600))
    const accuracy = Math.round((r.correct / Math.max(r.correct + r.errors, 1)) * 100)
    const res = { stars: intro ? 3 : scoreStars(accuracy, wpm, lesson.goalWpm, lesson.minAcc), wpm, accuracy }
    const change = outcome(progress, free, lesson, res)
    onSave(lesson.id, res, r.errors === 0)
    setResult({ ...res, ...change })
  })

  const restart = () => { t.reset(); setResult(null); setText(COURSES[lesson.course].text(lesson)) }
  const nextL = nextLesson(lesson)
  const next = () => (nextL ? onGoto(nextL.id) : onExit())

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); restart() }
      if (e.key === 'Enter' && result && result.stars > 0) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const { english, show, hands } = useKb(), keyName = useKeyName()
  const box = useRef<HTMLDivElement>(null)
  useScrollToCurrent(box, t.ci, false)
  const pct = Math.round((t.idx / t.enc.total) * 100)
  const f = lesson.kind === 'new' ? lesson.units : undefined
  // texts that would need a third line scroll inside two; an Alt code's label is as wide as several keys
  const long = t.enc.cl.reduce((n, c) => n + [...c.keys].reduce((k, ch) => k + (strokeFor(ch).alt ? 5 : 1), 0), 0) > 56

  return (
    <div className={`lesson${show ? '' : ' nokb'}`}>
      <div className="lesson-top">
        <button className="back" onClick={onExit}><span>←</span> <span className="mono dim">{lesson.id}</span> <span className="ne"><Ne>{lesson.title}</Ne></span></button>
        <StepStrip lesson={lesson} progress={progress} />
        {onKeys && <button className="txt" onClick={onKeys}>show keys</button>}
        <button className="txt" onClick={restart}>restart <kbd>esc</kbd></button>
      </div>

      <div className="stage-text">
        <div className="with-coach">
          <div className="lesson-words">
            <p className="lead">{f ? (lesson.course === 'roman' ? romanTip(f, keyName) : unitTip(f, english)) : english ? lesson.desc : lesson.desc.replace(/finger on ([FJ])\b/, (_, k) => `finger on ${neLabel(CHARS['Key' + k][0])}`)}</p>
            <div className={`paper ne ${long ? 'mid' : ''}`} ref={box}><Clusters enc={t.enc} ci={t.ci} typed={t.typed} err={!!t.wrong} keys stamps={t.stamps} startedAt={t.start} /></div>
          </div>
          <Coach correct={t.correct} errors={t.errors} wpm={t.wpm} goal={lesson.goalWpm} progress={pct / 100} active={!result} />
        </div>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        <div className="metrics mono">
          <span>speed (wpm): <b>{t.wpm}</b></span>
          <span>accuracy: <b className={t.errors ? 'errc' : ''}>{t.acc}%</b></span>
          <span className="dim">goal {lesson.goalWpm} wpm</span>
        </div>
        {show && <Keyboard target={t.target} wrong={t.wrong} />}
        {!t.started && !f && <p className="hint">{show ? (hands ? 'Start typing. The lit key is the next one to press, and the coloured finger presses it.' : 'Start typing. The lit key is the next one to press.') : 'Start typing.'}</p>}
      </div>

      {result && (
        <ResultModal
          stars={result.stars}
          record={result.record}
          unlocked={result.unlocked}
          lesson={lesson} progress={progress} free={free}
          stats={[{ label: 'wpm', value: result.wpm }, { label: 'accuracy', value: `${result.accuracy}%` }, { label: 'mistakes', value: t.errors }, { label: 'goal wpm', value: lesson.goalWpm }]}
          failHint={`You need at least ${lesson.minAcc}% accuracy to pass.`}
          note={intro ? 'Introduction lesson: speed and accuracy are not scored.' : result.stars < 3 ? `Three stars needs ${lesson.goalWpm} wpm at 95% accuracy.` : undefined}
          missed={Object.entries(t.misses).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => keyName(k))}
          onRetry={restart} onExit={onExit} onGoto={onGoto}
        />
      )}
    </div>
  )
}

