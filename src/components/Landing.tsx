import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth'
import { BADGES } from '../badges'
import { kbd } from '../course'
import { COURSES } from '../curriculum'
import { KB_THEMES, motifPaths, type KbTheme } from '../kbthemes'
import { setKb, useKb } from '../kbsettings'
import { CHARS, chLabel } from '../layout'
import { advance, nextChar, START, type Cursor } from '../preeti'
import { playKey } from '../sound'
import { display } from '../text'
import { GoogleMark } from './AccountMenu'
import BadgeCap from './BadgeCap'
import CourseSwitch from './CourseSwitch'
import Habre, { type HabreMood } from './Habre'
import '../landing.css'

interface Props {
  authLoading: boolean
  onGuest: () => void
  onStartLesson: () => void
  onTest: () => void
  onKeyboard: () => void
}

const DEMO_WORDS = [
  { word: 'नेपाल', hint: 'Nepal · all unshifted keys' },
  { word: 'कमल', hint: 'Lotus · home row keys' },
  { word: 'हिमाल', hint: 'Himalaya · in Preeti, ि comes before ह' },
  { word: 'नमस्ते', hint: 'Namaste · includes a half-letter' },
]

const SHOWCASE_BADGE_IDS = ['step', 'topi', 'plane', 'tea', 'balloon', 'peak'] as const

function ThemeCard({ t, active, onPick }: { t: KbTheme; active: boolean; onPick: () => void }) {
  const motif = t.motif ? motifPaths(t.motif, 240, 22) : null
  return (
    <button className="l-theme" aria-pressed={active} onClick={onPick}>
      <div className="kswatch l-swatch" data-kb={t.id} style={t.vars}>
        <i className="m">⇧</i>
        <i>क</i>
        <i className="a">ख</i>
        <i>ग</i>
        <i>घ</i>
        {motif && (
          <svg className="l-motif" viewBox="0 0 240 22" preserveAspectRatio="none" aria-hidden>
            <path d={motif[0]} fill="var(--k-m1)" />
            <path d={motif[1]} fill="var(--k-m2)" />
            <path d={motif[2]} fill="var(--k-m3)" />
          </svg>
        )}
      </div>
      <div className="kname">
        <b>{t.en}</b>
        <small className="ne">{t.ne}</small>
      </div>
      <span className="dim">{t.note}</span>
    </button>
  )
}

function LiveTryCard({ onStartLesson }: { onStartLesson: () => void }) {
  const [idx, setIdx] = useState(0)
  const [cur, setCur] = useState<Cursor>(START)
  const [wrong, setWrong] = useState(false)
  const [completed, setCompleted] = useState(0)

  const item = DEMO_WORDS[idx]
  const enc = useMemo(() => kbd().encode(item.word), [item.word])
  const done = cur.ci >= enc.cl.length
  const next = done ? null : nextChar(enc, cur)

  const nextWord = useCallback(() => {
    setIdx((i) => (i + 1) % DEMO_WORDS.length)
    setCur(START)
    setWrong(false)
  }, [])

  const press = useCallback((ch: string, code = 'KeyF') => {
    if (done) return
    playKey(code)
    const after = advance(enc, cur, ch)
    if (after) {
      setCur(after)
      setWrong(false)
      if (after.ci >= enc.cl.length) setCompleted((n) => n + 1)
    } else {
      setWrong(true)
    }
  }, [cur, done, enc])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (done) {
        if (e.key === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); nextWord() }
        return
      }
      if ((e.key === ' ' || e.key === 'Enter') && tag === 'BUTTON') return
      const pair = CHARS[e.code]
      if (!pair) return
      e.preventDefault()
      press(pair[e.shiftKey ? 1 : 0], e.code)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [done, nextWord, press])

  const mood: HabreMood = done ? 'proud' : wrong ? 'surprised' : cur.ci > 0 || cur.typed ? 'type' : 'namaste'

  return (
    <div className="l-demo">
      <div className="l-demo-top">
        <span className="l-pill mono">Try it live</span>
        <span className="dim">{item.hint}</span>
      </div>

      <div className="l-demo-stage">
        <Habre mood={mood} size={136} look />
        <div className="l-demo-word ne" aria-label={`Type ${item.word}`}>
          {enc.cl.map((cl, i) => {
            const cls = i < cur.ci ? 'done' : i === cur.ci ? (wrong ? 'cur err' : 'cur') : ''
            return <span key={i} className={`l-ch ${cls}`}>{cl.s}</span>
          })}
        </div>
      </div>

      {done ? (
        <div className="l-demo-done">
          <span className="ne">शाबाश!</span>
          <span className="dim">{completed >= 2 ? 'You are ready for the course.' : 'Try another word or jump into Lesson 1.'}</span>
          <div className="l-demo-actions">
            <button className="ghost" onClick={nextWord}>Next word</button>
            <button className="primary" onClick={onStartLesson}>Start Lesson 1</button>
          </div>
        </div>
      ) : (
        <div className="l-demo-guide">
          <div className="l-seq" aria-hidden>
            {enc.cl.flatMap((cl, ci) =>
              [...cl.keys].map((ch, ki) => {
                const isDone = ci < cur.ci || (ci === cur.ci && ki < cur.typed.length)
                const isCur = ci === cur.ci && ki === cur.typed.length
                return (
                  <button
                    key={`${ci}-${ki}`}
                    type="button"
                    className={`l-cap ${isDone ? 'done' : isCur ? (wrong ? 'cur err' : 'cur') : ''}`}
                    onClick={() => isCur && next && press(next)}
                    tabIndex={isCur ? 0 : -1}
                    title={isCur ? `Press ${chLabel(ch)} or click` : undefined}
                  >
                    <span className="mono">{chLabel(ch)}</span>
                    <span className="ne">{display(kbd().legend(ch))}</span>
                  </button>
                )
              }),
            )}
          </div>
          <p className="dim">
            {next ? <>Press <kbd className="cap">{chLabel(next)}</kbd> on your keyboard — or click the lit key above.</> : null}
          </p>
        </div>
      )}
    </div>
  )
}

export default function Landing({ authLoading, onGuest, onStartLesson, onTest, onKeyboard }: Props) {
  const auth = useAuth()
  const { theme: activeKb } = useKb()
  const showcaseBadges = useMemo(
    () => SHOWCASE_BADGE_IDS.map((id) => BADGES.find((b) => b.id === id)!).filter(Boolean),
    [],
  )

  return (
    <div className="landing">
      <section className="l-hero">
        <div className="l-copy">
          <span className="l-tag">Free · Romanized and Preeti · Works offline</span>
          <h1>
            <span className="ne l-h1-ne">नेपाली टाइपिङ,</span>
            <span>learned key by key.</span>
          </h1>
          <p className="l-lead">
            Build real Nepali touch-typing muscle memory — from the home row to Lok Sewa exam speed — with guided hand placement, real mechanical switch sounds, and Habre cheering you on.
          </p>
          <CourseSwitch lessons />
          <div className="l-cta">
            {auth.enabled && !auth.user && !authLoading ? (
              <>
                <button className="primary google-cta" disabled={auth.busy} onClick={() => void auth.signIn()}>
                  <GoogleMark />
                  <span>{auth.busy ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>
                <button className="ghost" onClick={onGuest}>Continue as guest</button>
              </>
            ) : (
              <>
                <button className="primary" onClick={onGuest}>Go to Learn</button>
                <button className="ghost" onClick={onStartLesson}>Start Lesson 1</button>
              </>
            )}
            <button className="ghost" onClick={onTest}>Typing test</button>
          </div>
          {auth.error && <p className="fail-t" role="alert" style={{ marginTop: 10 }}>{auth.error}</p>}
          <div className="l-stats">
            <div><b className="mono">{Object.values(COURSES).reduce((n, c) => n + c.lessons.length, 0)}</b><span>guided lessons</span></div>
            <div><b className="mono">{Object.keys(COURSES).length}</b><span>courses: Romanized, Preeti</span></div>
            <div><b className="mono">{KB_THEMES.length}</b><span>Nepali themes</span></div>
            <div><b className="mono">{BADGES.length}</b><span>collectible badges</span></div>
          </div>
        </div>
        <LiveTryCard onStartLesson={onStartLesson} />
      </section>

      <section className="l-sec">
        <div className="l-sec-head">
          <h2>From your first key to exam speed</h2>
          <p className="dim">Two courses: Romanized for Unicode typed by sound, and Preeti for the old typewriter keys. Both broken into calm, focused steps.</p>
        </div>
        <div className="l-grid">
          <article className="panel l-feat">
            <span className="l-step mono">01</span>
            <h3>On-screen hands &amp; finger zones</h3>
            <p className="dim">See exactly which finger reaches every key. Toggle English labels off whenever you are ready to read pure Devanagari.</p>
          </article>
          <article className="panel l-feat">
            <span className="l-step mono">02</span>
            <h3>Real Preeti combos, not guesswork</h3>
            <p className="dim">Learn why <span className="ne">कि</span> types <span className="mono">ि</span> before <span className="mono">क</span>, how half-letters join, and practise the exact keys you miss most.</p>
          </article>
          <article className="panel l-feat">
            <span className="l-step mono">03</span>
            <h3>Three Nepali typing games</h3>
            <p className="dim">Break up drills with Kite Fight (<span className="ne">चङ्गा चेट</span>), Orange Picking (<span className="ne">भरिएको डोको</span>), and Road Race (<span className="ne">दौड विजेता</span>).</p>
          </article>
          <article className="panel l-feat">
            <span className="l-step mono">04</span>
            <h3>Lok Sewa timed tests</h3>
            <p className="dim">Practise with real Nepali letters, notices, reports, and constitution passages — tracking net WPM, accuracy, and weak keys.</p>
          </article>
        </div>
      </section>

      <section className="l-sec">
        <div className="l-sec-head l-sec-row">
          <div>
            <h2>Keyboards crafted for Nepal</h2>
            <p className="dim">Click any theme to preview and apply it across your lessons — paired with real Cream, Holy Panda, MX Blue, and Topre switch audio.</p>
          </div>
          <button className="lnk" onClick={onKeyboard}>Customise keyboard →</button>
        </div>
        <div className="l-themes">
          {KB_THEMES.map((t) => (
            <ThemeCard key={t.id} t={t} active={activeKb === t.id} onPick={() => { setKb({ theme: t.id }); playKey() }} />
          ))}
        </div>
      </section>

      <section className="panel l-badges">
        <div className="l-badges-copy">
          <h2>Earn keycap badges &amp; keep your streak</h2>
          <p className="dim">
            Track daily streaks, accuracy milestones, and speed goals from <em>Rickshaw</em> (10 WPM) to <em>Aeroplane</em> (45 WPM). Everything saves automatically in your browser — and signs in with Google whenever you want cloud sync.
          </p>
        </div>
        <ul className="l-caps">
          {showcaseBadges.map((b) => (
            <li key={b.id}>
              <BadgeCap badge={b} earned size={82} />
              <strong>{b.title}</strong>
              <span className="ne dim">{b.ne}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel l-final">
        <Habre mood="wave" size={132} look />
        <div>
          <h2>Ready to type your first Nepali sentence?</h2>
          <p className="dim">Sign in with Google to sync across devices, or continue as a guest in this browser.</p>
        </div>
        <div className="l-cta">
          {auth.enabled && !auth.user
            ? <>
                <button className="primary google-cta" disabled={auth.busy} onClick={() => void auth.signIn()}>
                  <GoogleMark />
                  <span>{auth.busy ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>
                <button className="ghost" onClick={onGuest}>Continue as guest</button>
              </>
            : <button className="primary" onClick={onGuest}>Go to Learn</button>}
        </div>
      </section>
    </div>
  )
}
