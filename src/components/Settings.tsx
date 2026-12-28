import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toggleCoach, useCoachOn } from '../coach'
import { useCourse } from '../course'
import { useGlyphs } from '../glyphs'
import { setKb, useKb } from '../kbsettings'
import { useShowKeys } from '../showkeys'
import { SOUND_LABEL, type SoundMode } from '../sound'
import type { Theme } from '../storage'

interface Props {
  theme: Theme
  onTheme: () => void
  sound: SoundMode
  onSound: (m: SoundMode) => void
  free: boolean
  onFree: () => void
  onKeyboard: () => void
  onReset: () => void
}

const Row = ({ title, note, children }: { title: string; note: string; children: ReactNode }) => (
  <div className="srow"><div><b>{title}</b><span>{note}</span></div>{children}</div>
)
export const Switch = ({ on, label, onFlip }: { on: boolean; label: string; onFlip: () => void }) => (
  <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={onFlip}><i /></button>
)
function Pick({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: () => void }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} aria-pressed={v === value} onClick={() => v !== value && onPick()}>{name}</button>)}
    </div>
  )
}

export default function Settings({ theme, onTheme, sound, onSound, free, onFree, onKeyboard, onReset }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null)
  const font = useGlyphs(), keys = useShowKeys(), coach = useCoachOn(), course = useCourse(), { english, show, hands } = useKb()

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    // while the panel is open, keys belong to it and not to the lesson behind
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); button.current?.focus() }
      e.stopImmediatePropagation()
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', onKey, true) }
  }, [open])

  return (
    <div className="settings" ref={box}>
      <button className="set-btn" ref={button} aria-expanded={open} onClick={(e) => { setOpen(!open); if (open) e.currentTarget.blur() }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" />
        </svg>
        Settings
      </button>
      {open && (
        <div className="set-panel" role="dialog" aria-label="Settings">
          <h2>Settings</h2>
          <Row title="Theme" note="Dark or light"><Pick label="Theme" value={theme} options={[['dark', 'Dark'], ['light', 'Light']]} onPick={onTheme} /></Row>
          {course.id === 'preeti' && <Row title="Nepali font" note={font.status === 'missing' ? 'Preeti file not found' : 'How letters look'}>
            <Pick label="Nepali font" value={font.mode} options={[['noto', 'Noto'], ['preeti', 'Preeti']]} onPick={font.toggle} />
          </Row>}
          <Row title="Nepali only" note={`Hide English letters in ${course.name}`}><Switch on={!english} label="Nepali only" onFlip={() => setKb({ english: !english })} /></Row>
          {english && <Row title="English keys" note="Shown under each word"><Switch on={keys.on} label="English keys" onFlip={keys.toggle} /></Row>}
          <Row title="Habre" note="Reacts while you type"><Switch on={coach} label="Habre" onFlip={toggleCoach} /></Row>
          <Row title="Keyboard" note="On-screen keyboard below text"><Switch on={show} label="On-screen keyboard" onFlip={() => setKb({ show: !show })} /></Row>
          {show && <Row title="Hands" note="Finger guide over the keys"><Switch on={hands} label="Hands" onFlip={() => setKb({ hands: !hands })} /></Row>}
          <Row title="Key sound" note="Real switch recordings">
            <select aria-label="Key sound" value={sound} onChange={(e) => onSound(e.target.value as SoundMode)}>
              {Object.entries(SOUND_LABEL).map(([v, name]) => <option key={v} value={v}>{name.replace(/ \(.*/, '').replace(/^./, (c) => c.toUpperCase())}</option>)}
            </select>
          </Row>
          <Row title="Unlock all lessons" note="Open any key, in any order"><Switch on={free} label="Unlock all lessons" onFlip={onFree} /></Row>
          <div className="set-foot">
            <button onClick={() => { setOpen(false); onKeyboard() }}>Keyboard look and size</button>
            <button className="quiet" onClick={() => confirm('Reset all progress? Your stars, speeds, badges, practice days and missed keys will be deleted.') && onReset()}>Reset progress</button>
          </div>
        </div>
      )}
    </div>
  )
}
