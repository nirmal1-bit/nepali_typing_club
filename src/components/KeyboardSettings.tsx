import { useState, type KeyboardEvent } from 'react'
import { course, kbd } from '../course'
import { setKb, useKb, useKeyName, type KbSettings } from '../kbsettings'
import { KB_THEMES, kbTheme } from '../kbthemes'
import { CHARS, strokeFor } from '../layout'
import { playKey, SOUND_LABEL, type SoundMode } from '../sound'
import Keyboard from './Keyboard'

const WORDS = ['नेपाल', 'गर्नु', 'हिमाल', 'शिक्षा', 'कार्यालय']

function Row<T extends string | boolean>({ title, note, value, options, onPick }: { title: string; note?: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="kset" role="group" aria-label={title}>
      <div><b>{title}</b>{note && <span>{note}</span>}</div>
      <div className="kopts">{options.map(([v, label]) => <button key={label} aria-pressed={v === value} onClick={() => onPick(v)}>{label}</button>)}</div>
    </div>
  )
}

export default function KeyboardSettings({ sound, onSound }: { sound: SoundMode; onSound: (m: SoundMode) => void }) {
  const kb = useKb(), keyName = useKeyName()
  const theme = kbTheme(kb.theme)
  const [at, setAt] = useState({ w: 0, i: 0 })
  const [wrong, setWrong] = useState<string | null>(null)
  const word = WORDS[at.w]
  const keys = [...kbd().toKeys(word)]
  const target = strokeFor(keys[at.i])

  const answer = (ok: boolean, code: string) => {
    playKey(code)
    setWrong(ok ? null : code)
    if (ok) setAt(at.i + 1 < keys.length ? { ...at, i: at.i + 1 } : { w: (at.w + 1) % WORDS.length, i: 0 })
  }
  const press = (e: KeyboardEvent) => {
    const pair = CHARS[e.code]
    if (!pair || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    if (!e.repeat) answer(pair[e.shiftKey ? 1 : 0] === target.ch, e.code)
  }
  // Shift can't be held with the mouse, so clicking the right key is enough.
  const click = (code: string) => { if (CHARS[code]) answer(code === target.code, code) }
  const row = <K extends keyof KbSettings>(k: K, title: string, options: [KbSettings[K], string][], note?: string) =>
    <Row title={title} note={note} value={kb[k]} options={options} onPick={(v) => setKb({ [k]: v })} />

  return (
    <div className="kpage">
      <div className="khead">
        <div>
          <h1>{theme.ne} <span>{theme.en}</span></h1>
          <p className="sub">{theme.note}</p>
        </div>
        <div className="ktry">
          <b className="ne">{word}</b>
          <span className="kseq">{keys.map((c, i) => <kbd key={i} className={i === at.i ? 'cur' : i < at.i ? 'done' : ''}>{keyName(c)}</kbd>)}</span>
          <input aria-label="Try the keyboard: type the word shown" placeholder="Click, then type" value="" onChange={() => {}} onKeyDown={press} />
        </div>
      </div>
      <Keyboard target={target} wrong={wrong} onKey={click} />
      <section>
        <h2>Theme</h2>
        <div className="kthemes">
          {KB_THEMES.map((t) => (
            <button key={t.id} aria-pressed={t.id === kb.theme} onClick={() => setKb({ theme: t.id })}>
              <span className="kswatch" data-kb={t.id} style={t.vars} aria-hidden><i className="m" /><i>क</i><i className="a">न</i><i>प</i></span>
              <span className="kname"><b>{t.ne}</b><small>{t.en}</small></span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Keys</h2>
        {row('show', 'On-screen keyboard', [[true, 'Show'], [false, 'Hide']], 'Show the keyboard below lessons and typing tests.')}
        {row('english', 'English letters', [[true, 'Show'], [false, 'Hide']], `For the ${course().name} course. Hide them to learn from Nepali letters only.`)}
        {kb.english && row('legend', 'Big letter on each key', [['ne', 'Nepali'], ['eq', 'Nepali, larger English'], ['en', 'English']], 'Nepali and English are both shown.')}
        {row('shift', 'Shift letters', [[true, 'Show'], [false, 'Hide']], 'The small letter in the top right corner.')}
        {row('next', 'Next key', [['fill', 'Filled'], ['ring', 'Outlined']], 'How the key to press is marked.')}
        {row('hands', 'Hands', [[true, 'Show'], [false, 'Hide']], 'Show which finger presses the next key.')}
        {row('zone', 'Finger zone', [[true, 'Show'], [false, 'Hide']], 'Outlines every key that belongs to the same finger.')}
        {row('shape', 'Key shape', [['raised', 'Raised'], ['flat', 'Flat'], ['square', 'Square']])}
        {row('size', 'Size', [['s', 'Small'], ['m', 'Normal']])}
        {theme.motif && row('pattern', 'Pattern', [[true, 'On'], [false, 'Off']], 'The drawing on the space bar.')}
        <Row title="Key sound" note="Recordings of real switches." value={sound} options={Object.entries(SOUND_LABEL) as [SoundMode, string][]} onPick={onSound} />
      </section>
    </div>
  )
}
