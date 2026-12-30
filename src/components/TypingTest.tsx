import { useEffect, useMemo, useRef, useState } from 'react'
import { course, kbd, useCourse } from '../course'
import { useKb } from '../kbsettings'
import { chLabel, strokeFor } from '../layout'
import { listenTyping } from '../input'
import { advance, nextChar, START, type Cursor } from '../preeti'
import { useScrollToCurrent } from '../hooks/useScroll'
import { display } from '../text'
import { playKey } from '../sound'
import { buildPassage, CATEGORIES, type TestRecord, type useTestStore } from '../testing'
import Habre from './Habre'
import Keyboard from './Keyboard'
import NextKey from './NextKey'
import { Switch } from './Settings'
import Clusters from './Clusters'
import Coach from './Coach'
import CourseSwitch from './CourseSwitch'

type Store = ReturnType<typeof useTestStore>

/** one keystroke: where the cursor was before it, what was expected and typed */
interface Entry { before: Cursor; ok: boolean; exp: string; typed: string }
interface Summary {
  gross: number; net: number; accuracy: number; keyAcc: number; typed: number; wrong: number; secs: number
  misses: { exp: string; got: string; n: number }[]; passed: boolean
}

export default function TypingTest({ store, onPractised }: { store: Store; onPractised: () => void }) {
  const { settings, setSettings, add, replace } = store
  const now = useCourse(), roman = now.id === 'roman'
  const mine = (r: TestRecord) => (r.course === 'roman') === roman
  const history = store.history.filter(mine)
  const [phase, setPhase] = useState<'setup' | 'run' | 'done'>('setup')
  const [text, setText] = useState('')
  const [runId, setRunId] = useState(0)
  const [summary, setSummary] = useState<Summary | null>(null)

  const begin = () => { setText(buildPassage(settings.cat, settings.minutes, now.id)); setRunId((n) => n + 1); setSummary(null); setPhase('run') }
  const finish = (s: Summary) => {
    setSummary(s); setPhase('done')
    onPractised()
    add({ date: Date.now(), minutes: settings.minutes, target: settings.target, net: s.net, gross: s.gross,
      accuracy: s.accuracy, passed: s.passed, cat: settings.cat, ...(roman && { course: 'roman' as const }) } satisfies TestRecord)
  }

  if (phase === 'run') return <Run key={runId} text={text} store={store} onFinish={finish} onRestart={begin} onCancel={() => setPhase('setup')} />
  if (phase === 'done' && summary) return <Done s={summary} store={store} onAgain={begin} onSetup={() => setPhase('setup')} />

  const best = history.reduce((a, r) => Math.max(a, r.net), 0)
  const set = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) => setSettings({ ...settings, [k]: v })
  return (
    <div className="ttest">
      <h1 className="ne">टाइपिङ परीक्षा</h1>
      <div className="setup">
        <div className="setup-form">
          <section>
            <h2>Keyboard</h2>
            <CourseSwitch />
          </section>
          <section>
            <h2>How long</h2>
            <div className="choices four">{[1, 2, 5, 10].map((m) => (
              <button key={m} aria-pressed={settings.minutes === m} onClick={() => set('minutes', m)}><b>{m} min</b></button>))}
            </div>
          </section>
          <section>
            <h2>Speed to reach</h2>
            <div className="speed">
              <button aria-label="5 wpm less" onClick={() => set('target', Math.max(5, settings.target - 5))}>−</button>
              <label><input type="number" aria-label="Target speed in wpm" min={5} max={120} value={settings.target}
                onChange={(e) => set('target', Math.min(120, Math.max(5, Number(e.target.value) || 5)))} /> wpm</label>
              <button aria-label="5 wpm more" onClick={() => set('target', Math.min(120, settings.target + 5))}>+</button>
              <p className="dim">Check the latest Lok Sewa notice for the exact speed.</p>
            </div>
          </section>
          <section>
            <h2>What to type</h2>
            <div className="choices">{CATEGORIES.map((c) => (
              <button key={c.id} aria-pressed={settings.cat === c.id} onClick={() => set('cat', c.id)}><b>{c.label}</b><span>{c.desc}</span></button>))}
            </div>
          </section>
          <section>
            <h2>Rules</h2>
            <div className="choices">
              <button aria-pressed={settings.exam} onClick={() => set('exam', true)}><b>Exam mode</b><span>Mistakes stay in red and Backspace works, like the real test</span></button>
              <button aria-pressed={!settings.exam} onClick={() => set('exam', false)}><b>Strict practice</b><span>Wrong keys do not move you on. Good for accuracy</span></button>
            </div>
            <div className="srow"><div><b>Keyboard hints</b><span>Turn off to practise like the exam</span></div><Switch on={settings.hints} label="Keyboard hints" onFlip={() => set('hints', !settings.hints)} /></div>
          </section>
        </div>
        <aside className="setup-go">
          <Habre mood="type" size={190} />
          <b>{settings.minutes} min at {settings.target} wpm</b>
          <span className="dim">{CATEGORIES.find((c) => c.id === settings.cat)?.label}, {settings.exam ? 'exam mode' : 'strict practice'}</span>
          <button className="primary" onClick={begin}>Start test</button>
          <span className="dim">The clock starts on your first key.</span>
        </aside>
      </div>

      {history.length > 0 && (
        <section className="history">
          <header><h2>Your {now.name} results</h2><span>Best net: <b>{best} WPM</b></span>
            <button className="ghost" onClick={() => confirm(`Clear your ${now.name} test results?`) && replace(store.history.filter((r) => !mine(r)))}>Clear</button></header>
          <div className="hrows">
            {[...history].reverse().slice(0, 10).map((r) => (
              <div className="hrow" key={r.date}>
                <span>{new Date(r.date).toLocaleDateString()}</span>
                <span>{r.minutes} min</span>
                <div className="hbar"><div style={{ width: `${Math.min(100, (r.net / Math.max(r.target, r.net, 1)) * 100)}%` }} className={r.passed ? 'pass' : ''} /></div>
                <b>{r.net} WPM</b><span>{r.accuracy}%</span>
                <span className={r.passed ? 'pass-t' : 'fail-t'}>{r.passed ? 'Passed' : `Target ${r.target}`}</span>
              </div>))}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------------- running test ---------------- */
function Run({ text, store, onFinish, onRestart, onCancel }: { text: string; store: Store; onFinish: (s: Summary) => void; onRestart: () => void; onCancel: () => void }) {
  const { settings } = store
  const { show } = useKb()
  const total = settings.minutes * 60
  const [, force] = useState(0)
  const st = useRef({ cur: START, entries: [] as Entry[], keys: 0, badKeys: 0, start: 0, done: false })
  const [now, setNow] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [tabArmed, setTabArmed] = useState(false)
  const tabRef = useRef({ armed: false, timer: 0 })
  const restartRef = useRef(onRestart)
  restartRef.current = onRestart
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  const box = useRef<HTMLDivElement>(null)
  const enc = useMemo(() => kbd().encode(text), [text])

  const summarize = (): Summary => {
    const s = st.current
    const secs = Math.min(total, Math.max((Date.now() - s.start) / 1000, 1))
    const mins = secs / 60
    const okN = s.entries.filter((e) => e.ok).length
    const wrongN = s.entries.length - okN
    const gross = Math.round(s.entries.length / 5 / mins)
    const net = Math.round(okN / 5 / mins)
    const misses = new Map<string, { exp: string; got: string; n: number }>()
    for (const e of s.entries) if (!e.ok) {
      const k = e.exp + '→' + e.typed
      const m = misses.get(k) ?? { exp: e.exp, got: e.typed, n: 0 }; m.n++; misses.set(k, m)
    }
    return {
      gross, net, typed: s.entries.length, wrong: wrongN, secs: Math.round(secs),
      accuracy: s.entries.length ? Math.round((okN / s.entries.length) * 100) : 0,
      keyAcc: s.keys ? Math.round(((s.keys - s.badKeys) / s.keys) * 100) : 0,
      misses: [...misses.values()].sort((a, b) => b.n - a.n).slice(0, 6),
      passed: net >= settings.target,
    }
  }

  useEffect(() => {
    const finish = () => { if (!st.current.done) { st.current.done = true; onFinish(summarize()) } }
    const iv = setInterval(() => {
      const s = st.current
      if (!s.start || s.done) return
      setNow(Date.now())
      if ((Date.now() - s.start) / 1000 >= total) finish()
    }, 100)
    const disarm = () => {
      if (!tabRef.current.armed) return
      clearTimeout(tabRef.current.timer)
      tabRef.current.armed = false
      setTabArmed(false)
    }
    const onKey = (e: KeyboardEvent) => {
      const s = st.current
      if (s.done) return
      if ((e.key === 'Tab' || e.code === 'Tab') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        e.stopPropagation()
        clearTimeout(tabRef.current.timer)
        tabRef.current.armed = true
        setTabArmed(true)
        tabRef.current.timer = window.setTimeout(disarm, 2500)
        return
      }
      if ((e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') && tabRef.current.armed) {
        e.preventDefault()
        e.stopPropagation()
        disarm()
        restartRef.current()
        return
      }
      disarm()
      if (e.key === 'Escape') { e.preventDefault(); cancelRef.current(); return }
      if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        if (!settings.exam) return
        const last = s.entries.pop()
        if (last) { s.cur = last.before; force((n) => n + 1) }
      }
    }
    const stop = listenTyping((ch, code) => {
      const s = st.current
      const exp = nextChar(enc, s.cur)
      if (s.done || exp === null) return
      if (!s.start) { s.start = Date.now(); setNow(s.start) }
      s.keys++
      const to = advance(enc, s.cur, ch)
      if (!to) {
        s.badKeys++; playKey(code)
        setWrong(code); setTimeout(() => setWrong(null), 200)
        if (!settings.exam) { force((n) => n + 1); return }
      } else playKey(code)
      s.entries.push({ before: s.cur, ok: !!to, exp, typed: ch })
      s.cur = to ?? advance(enc, s.cur, exp)!
      force((n) => n + 1)
      if (s.cur.ci >= enc.cl.length) finish()
    })
    window.addEventListener('keydown', onKey, true)
    return () => { clearInterval(iv); clearTimeout(tabRef.current.timer); stop(); window.removeEventListener('keydown', onKey, true) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = st.current
  const elapsed = s.start ? (now - s.start) / 1000 : 0
  const left = Math.max(0, Math.ceil(total - elapsed))
  const okN = s.entries.filter((e) => e.ok).length
  const liveNet = s.start && elapsed > 3 ? Math.round(okN / 5 / (elapsed / 60)) : 0
  const liveAcc = s.entries.length ? Math.round((okN / s.entries.length) * 100) : 100

  useScrollToCurrent(box, s.cur.ci)
  const bad = new Set(s.entries.filter((e) => !e.ok).map((e) => e.before.ci))
  const ch = nextChar(enc, s.cur)
  const target = ch === null ? null : strokeFor(ch)
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')
  const kbHidden = !(settings.hints && show)
  return (
    <div className={`lesson${kbHidden ? ' nokb' : ''}`}>
      <div className="lesson-top">
        <button className="ghost" onClick={onCancel}>← Quit <kbd>Esc</kbd></button>
        <div className="lesson-title"><small>{settings.exam ? 'Exam mode' : 'Strict practice'} · target {settings.target} WPM</small><h2>Typing Test ({course().name})</h2></div>
        <div className={`clock ${left <= 10 && s.start ? 'low' : ''}`}>{mm}:{ss}</div>
      </div>
      <div className="bar"><div style={{ width: `${((total - left) / total) * 100}%` }} /></div>
      <div className="stats">
        <div><b className={liveNet >= settings.target ? 'pass-t' : ''}>{liveNet}</b><span>Net WPM</span></div>
        <div><b>{liveAcc}%</b><span>Accuracy</span></div>
        <div><b>{s.entries.length - okN}</b><span>Wrong</span></div>
        <div><b>{settings.target}</b><span>Target</span></div>
      </div>
      <div className="test-body">
        <div className="with-coach">
          <div className="paper ne long" ref={box}>
            <Clusters enc={enc} ci={s.cur.ci} typed={s.cur.typed} bad={bad} keys={settings.hints} />
          </div>
          <Coach correct={s.keys - s.badKeys} errors={s.badKeys} wpm={liveNet} goal={settings.target} progress={elapsed / total} />
        </div>
        {!s.start && <p className="hint">The clock starts when you press your first key.</p>}
        {settings.hints && <NextKey target={target} />}
        {settings.hints && show && <Keyboard target={target} wrong={wrong} />}
        <div className="test-foot">
          <button type="button" className={`ghost${tabArmed ? ' armed' : ''}`} onClick={(e) => { e.currentTarget.blur(); onRestart() }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
            </svg>
            {tabArmed ? <>Press <kbd>Enter</kbd> to restart</> : <>Restart test <kbd>Tab</kbd> <kbd>Enter</kbd></>}
          </button>
        </div>
      </div>
    </div>
  )
}

const keyName = (ch: string, english: boolean) => (ch === ' ' ? 'space' : ch ? display(kbd().legend(ch)) + (english ? ` (${chLabel(ch)})` : '') : 'unknown Alt code')

/* ---------------- results ---------------- */
function Done({ s, store, onAgain, onSetup }: { s: Summary; store: Store; onAgain: () => void; onSetup: () => void }) {
  const { settings } = store
  const { english } = useKb()
  const gap = s.net - settings.target
  // this result is already the last one in the history
  const last = store.history.at(-1)
  const before = store.history.slice(0, -1).filter((r) => r.course === last?.course)
  const record = before.length > 0 && s.net > Math.max(...before.map((r) => r.net))
  return (
    <div className="ttest">
      <div className="card wide">
        <Habre mood={record ? 'record' : s.passed ? 'garland' : 'sad'} size={190} />
        <div className={`verdict ${s.passed ? 'pass-t' : 'fail-t'}`}>{s.passed ? '✔ Target reached' : '✘ Below target'}</div>
        <h3 className="ne">{record ? 'नयाँ रेकर्ड!' : s.passed ? 'शाबास!' : 'अझै अभ्यास गरौँ'}</h3>
        <p className="hint">{s.passed ? `${gap} WPM above your ${settings.target} WPM target.` : `${-gap} WPM short of your ${settings.target} WPM target.`}</p>
        <div className="res four">
          <div><b>{s.net}</b><span>Net WPM</span></div>
          <div><b>{s.gross}</b><span>Gross WPM</span></div>
          <div><b>{s.accuracy}%</b><span>Final accuracy</span></div>
          <div><b>{s.keyAcc}%</b><span>Keystroke accuracy</span></div>
          <div><b>{s.typed}</b><span>Keys typed</span></div>
          <div><b>{s.wrong}</b><span>Wrong at the end</span></div>
        </div>
        {s.misses.length > 0 && (
          <div className="misses">
            <h4>Most-missed keys</h4>
            {s.misses.map((m, i) => (
              <span key={i} className="miss ne">{keyName(m.exp, english)} <i>← typed</i> {keyName(m.got, english)} <b>×{m.n}</b></span>))}
            <p className="hint">Revisit the matching lessons in the Learn tab to fix these keys.</p>
          </div>
        )}
        <p className="hint">Net WPM counts only correct keystrokes (÷5) per minute. Gross counts everything typed.</p>
        <div className="actions">
          <button className="ghost" onClick={onSetup}>Change test</button>
          <button className="primary" onClick={onAgain} autoFocus>Try again ↵</button>
        </div>
      </div>
    </div>
  )
}
