import { useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../auth'
import { BADGES, type Learner } from '../badges'
import { kbd, useCourse } from '../course'
import { COURSES } from '../curriculum'
import { missedKeys } from '../misses'
import { useKb } from '../kbsettings'
import { chLabel } from '../layout'
import { dayKey, readCopy, restoreCopy, saveCopy, streak } from '../profile'
import type { SyncStatus } from '../sync'
import { display } from '../text'
import { GoogleMark } from './AccountMenu'
import BadgeCap, { howFar, Meter, shortDate } from './BadgeCap'
import Habre from './Habre'
import { lessonAccess } from './LessonKey'

interface Props {
  learner: Learner
  free: boolean
  syncStatus: SyncStatus
  syncError: string
  onSignedOut: () => void
  onRename: (name: string) => void
  onBadges: () => void
  onStart: (id: number) => void
}

const WEEK = [['आइत', 'Sunday'], ['सोम', 'Monday'], ['मंगल', 'Tuesday'], ['बुध', 'Wednesday'], ['बिही', 'Thursday'], ['शुक्र', 'Friday'], ['शनि', 'Saturday']]

function Calendar({ days }: { days: Record<string, number> }) {
  const now = new Date(), today = dayKey(now), run = streak({ days })
  const [back, setBack] = useState(0)
  const first = new Date(now.getFullYear(), now.getMonth() - back, 1)
  const name = first.toLocaleDateString('en-GB', { month: 'long', ...(first.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return (
    <section className="panel p-cal">
      <div className="p-head">
        <h2>{name}</h2>
        <span className="dim">{run ? <><b>{run} {run === 1 ? 'day' : 'days'}</b> in a row</> : 'Practise today to start a streak'}</span>
        <span className="p-step">
          <button aria-label="Earlier month" onClick={() => setBack(back + 1)}>‹</button>
          <button aria-label="Later month" disabled={!back} onClick={() => setBack(back - 1)}>›</button>
        </span>
      </div>
      <div className="cal">
        {WEEK.map(([ne, en]) => <span key={en} className="ne" title={en}>{ne}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = dayKey(new Date(first.getFullYear(), first.getMonth(), i + 1)), n = days[d] ?? 0, later = d > today
          const said = n ? `${n} ${n === 1 ? 'result' : 'results'}` : later ? 'still to come' : 'no practice'
          return (
            <span key={d} role="img" aria-label={`${i + 1} ${name}, ${said}`} title={later ? undefined : said}
              className={`day mono ${n ? 'on' : later ? 'later' : ''} ${d === today ? 'today' : ''}`} style={i ? undefined : { gridColumnStart: first.getDay() + 1 }}>{i + 1}</span>
          )
        })}
      </div>
    </section>
  )
}

export default function Profile({ learner, free, syncStatus, syncError, onSignedOut, onRename, onBadges, onStart }: Props) {
  const { english } = useKb()
  const auth = useAuth(), course = useCourse()
  const { progress, log } = learner
  const [draft, setDraft] = useState<string | null>(null)
  const [bad, setBad] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const results = Object.values(progress).filter((r) => r.stars > 0)
  const since = Object.keys(log.days).sort()[0]
  const has = BADGES.filter((b) => b.id in log.badges).sort((a, b) => log.badges[b.id].localeCompare(log.badges[a.id]))
  const near = BADGES.filter((b) => !(b.id in log.badges)).map((b) => ({ b, v: b.value(learner) }))
    .filter(({ v }) => v > 0).sort((x, y) => y.v / y.b.goal - x.v / x.b.goal).slice(0, 3)
  const missed = missedKeys(course.id, 4)
  const { state } = lessonAccess(course.lessons, progress, free)
  const weakLessons = course.lessons.filter((l) => l.kind === 'dynamic')
  const practice = weakLessons.filter((l) => state(l.id) !== 'lock').at(-1)

  const save = (e: FormEvent) => { e.preventDefault(); onRename((draft ?? '').trim()); setDraft(null) }
  const load = async (f?: File) => {
    if (!f) return
    const copy = readCopy(await f.text())
    if (file.current) file.current.value = ''
    if (!copy) { setBad('That file is not a saved copy from this app.'); return }
    setBad('')
    if (confirm(`Load the copy saved on ${copy.saved.toLocaleDateString('en-GB')}, with ${copy.lessons} lessons passed?\n\nIt replaces the progress in this browser (${results.length} lessons passed).`)) restoreCopy(copy.data)
  }

  return (
    <div className="profile">
      <section className="panel p-me">
        <Habre mood={results.length ? 'proud' : 'wave'} size={170} look />
        <div>
          {draft === null
            ? <div className="p-name"><h1 className="ne">{log.name || 'Your profile'}</h1><button className="lnk" onClick={() => setDraft(log.name)}>{log.name ? 'Change name' : 'Add your name'}</button></div>
            : <form className="p-name" onSubmit={save}>
                <label htmlFor="who">Your name, in Nepali or English</label>
                <input id="who" className="ne" value={draft} maxLength={24} autoFocus autoComplete="off" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setDraft(null)} />
                <button className="primary">Save</button>
              </form>}
          <span className="dim">{since ? `Practising since ${new Date(`${since}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Finish a lesson to start your record.'}</span>
          <div className="p-stats">
            {Object.values(COURSES).map((c) => {
              const n = c.lessons.filter((l) => progress[l.key]?.stars > 0).length
              return (n > 0 || c.id === course.id) && <div key={c.id}><b className="mono">{n}<small> / {c.lessons.length}</small></b><span>{c.name} lessons</span></div>
            })}
            <div><b className="mono">{results.reduce((a, r) => a + r.stars, 0)}</b><span>stars</span></div>
            <div><b className="mono">{results.reduce((a, r) => Math.max(a, r.wpm), 0)}<small> wpm</small></b><span>best speed</span></div>
            <div><b className="mono">{results.length ? Math.round(results.reduce((a, r) => a + r.accuracy, 0) / results.length) : 0}<small>%</small></b><span>average accuracy</span></div>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="p-head"><h2>Badges <small>{has.length} of {BADGES.length}</small></h2><button className="lnk" onClick={onBadges}>See all badges</button></div>
        {has.length
          ? <ul className="p-has">{has.slice(0, 7).map((b) => <li key={b.id}><BadgeCap badge={b} earned size={96} /><strong>{b.title}</strong><span className="dim">{log.badges[b.id] ? shortDate(log.badges[b.id]) : 'Earned'}</span></li>)}</ul>
          : <p className="dim">Pass your first lesson to earn your first badge.</p>}
        {near.length > 0 && <>
          <h3>Nearly yours</h3>
          <ul className="p-near">
            {near.map(({ b, v }) => (
              <li key={b.id}><BadgeCap badge={b} earned={false} size={76} /><span><strong>{b.title}</strong><span>{b.how}</span><Meter value={v} goal={b.goal} /><span className="dim">{howFar(b, v)}</span></span></li>
            ))}
          </ul>
        </>}
      </section>

      <div className="p-two">
        <Calendar days={log.days} />
        <section className="panel p-keys">
          <div className="p-head"><h2>Keys to practise <small>{course.name}</small></h2></div>
          {missed.length ? <>
            <ul>{missed.map(({ ch, n }) => (
              <li key={ch}>
                <span className="p-key">{english && <span className="mono">{chLabel(ch)}</span>}<span className="ne">{display(kbd().legend(ch))}</span></span>
                <span><span>Missed {n} {n === 1 ? 'time' : 'times'} lately</span><Meter value={n} goal={missed[0].n} /></span>
              </li>))}
            </ul>
            {practice
              ? <button className="primary" onClick={() => onStart(practice.id)}>Practise these keys</button>
              : <p className="dim">Lesson {weakLessons[0].id} is made from the keys you miss. Reach it to practise them.</p>}
          </> : <p className="dim">Keys you get wrong will show up here.</p>}
        </section>
      </div>

      <section className="panel p-safe">
        <div>
          <h2>{auth.user ? 'Synced with Google' : 'Keep your progress safe'}</h2>
          {auth.user
            ? <span className="dim">
                {auth.user.email || auth.user.displayName} · {syncStatus === 'loading' ? 'Loading cloud progress…' : syncStatus === 'saving' ? 'Syncing…' : syncStatus === 'error' ? 'Sync paused' : 'Synced across devices'}
              </span>
            : <span className="dim">
                {auth.enabled
                  ? 'Sign in with Google to sync your lessons, streaks, and badges across devices — or save a local backup file.'
                  : 'It is saved only in this browser. Save a copy to a file now and then.'}
              </span>}
          {(bad || auth.error || syncError) && <span className="fail-t" role="alert">{bad || auth.error || syncError}</span>}
        </div>
        <div className="p-safe-actions">
          {auth.enabled && (auth.user
            ? <button className="ghost" disabled={auth.busy} onClick={() => void auth.signOut().then(onSignedOut)}>Sign out</button>
            : <button className="primary google-cta" disabled={auth.busy} onClick={() => void auth.signIn()}><GoogleMark />{auth.busy ? 'Signing in…' : 'Sign in with Google'}</button>)}
          <button className="ghost" onClick={saveCopy}>Save a copy</button>
          <button className="ghost" onClick={() => file.current?.click()}>Load a copy</button>
        </div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => void load(e.target.files?.[0])} />
      </section>
    </div>
  )
}
