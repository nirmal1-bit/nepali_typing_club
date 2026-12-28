import { memo, type CSSProperties } from 'react'
import { kbd } from '../course'
import { useGlyphs } from '../glyphs'
import { useAltBuffer } from '../input'
import { KB_ROWS, KEY_CENTER } from '../kbgeometry'
import { useKb } from '../kbsettings'
import { kbTheme, motifPaths, type KbTheme } from '../kbthemes'
import { CHARS, EN_LABEL, FINGER, isLeftHand, type KeyStroke } from '../layout'
import { display } from '../text'
import Hands from './Hands'

interface Props { target: KeyStroke | null; wrong: string | null; onKey?: (code: string) => void; /** print only these characters on the keys */ known?: ReadonlySet<string>; /** always draw the hands, and only the one in use */ oneHand?: boolean }
/** Symbols for the special keys when English is hidden; the rest are left blank. */
const SYMBOL: Record<string, string> = { Backspace: '⌫', Tab: '⇥', CapsLock: '⇪', Enter: '↵', ShiftLeft: '⇧', ShiftRight: '⇧', Space: '␣' }
const PAD = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0']

/** Lamp light on a key, 1 at the next key and 0 beyond 270px. Used by the load-shedding theme. */
const glow = (code: string, target: string) => {
  const [a, b] = [KEY_CENTER[code], KEY_CENTER[target]]
  return b ? Math.max(0, 1 - Math.hypot(a.x - b.x, a.y - b.y) / 270) : 0
}

const Pattern = memo(function Pattern({ theme, w, h }: { theme: KbTheme; w: number; h: number }) {
  return (
    <svg className="k-motif" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {motifPaths(theme.motif!, w, h).map((d, i) => <path key={i} d={d} fill={`var(--k-m${i + 1})`} />)}
    </svg>
  )
})

const Legend = memo(function Legend({ ch, cls }: { ch: string; cls: string }) {
  const { mode } = useGlyphs()
  return mode === 'preeti' ? <span className={`${cls} preeti`}>{ch}</span> : <span className={`${cls} ${/^[A-Z]{3}/.test(kbd().legend(ch)) ? 'wide' : ''}`}>{display(kbd().legend(ch))}</span>
})

/** Number pad for Alt codes: the next digit is lit while Alt is held. */
function NumPad({ code }: { code: string }) {
  const buf = useAltBuffer()
  const ok = code.startsWith(buf)
  const next = ok ? code[buf.length] : undefined
  return (
    <div className="numpad">
      <div className="np-code mono">Alt + {[...code].map((d, i) => <b key={i} className={ok && i < buf.length ? 'on' : ''}>{d}</b>)}</div>
      <div className="np-keys">
        {PAD.map((d) => <div key={d} className={`key ${d === '0' ? 'zero' : ''} ${d === next ? 'target' : ''}`}>{d}</div>)}
      </div>
      <p>{!ok ? 'Wrong digit. Release Alt and try again.' : next ? 'Hold Alt and use the number pad. Num Lock on.' : 'Now release Alt.'}</p>
    </div>
  )
}

export default memo(function Keyboard({ target, wrong, onKey, known, oneHand }: Props) {
  const kb = useKb()
  const hands = kb.hands || oneHand
  const theme = kbTheme(kb.theme)
  const pattern = kb.pattern && !!theme.motif
  // the Shift to press is the one on the opposite hand
  const shiftKey = target?.shift ? (isLeftHand(target.code) ? 'ShiftRight' : 'ShiftLeft') : null
  const finger = kb.zone && target && target.code !== 'Space' ? FINGER[target.code] : undefined
  return (
    <div className="kb" onClick={onKey && ((e) => {
      const code = (e.target as Element).closest<HTMLElement>('[data-code]')?.dataset.code
      if (code) onKey(code)
    })}>
      <div className={`kb-wrap ${kb.english ? `lg-${kb.legend}` : 'noen'} nx-${kb.next} sh-${kb.shape} ${kb.shift ? '' : 'noshift'} ${hands ? 'withhands' : ''} ${onKey ? 'live' : ''}`} data-kb={kb.theme} aria-hidden
        style={{ ...theme.vars, '--size': kb.size === 's' ? 0.82 : 1 } as CSSProperties}>
        {pattern && theme.trim && <div className="k-trim"><Pattern theme={theme} w={834} h={16} /></div>}
        <div className="kb-keys">
        {KB_ROWS.map((row, r) => (
          <div className="kb-row" key={r}>
            {row.map(({ code, w, label }) => {
              const lit = target?.code === code || code === shiftKey
              const cls = `key ${label ? 'mod' : ''} ${code === 'Space' ? 'space' : ''} ${lit ? 'target' : ''} ${wrong === code ? 'wrong' : ''} ${finger && FINGER[code] === finger ? 'zone' : ''} ${code === 'KeyF' || code === 'KeyJ' ? 'home' : ''}`
              const style = { '--w': w, ...(kb.theme === 'tuki' && target ? { '--g': glow(code, target.code).toFixed(2) } : null) } as CSSProperties
              return (
                <div key={code} className={cls} data-code={code} style={style}>
                  {label
                    ? <>{code === 'Space' && pattern && <Pattern theme={theme} w={344} h={52} />}{(!known || lit) && <span className="k-label">{kb.english ? label : SYMBOL[code] ?? (lit ? label : '')}</span>}</>
                    : <>
                      {kb.english && (!known || CHARS[code].some((c) => known.has(c))) && <span className="en">{EN_LABEL(code)}</span>}
                      {(!known || known.has(CHARS[code][0])) && <Legend ch={CHARS[code][0]} cls="n" />}
                      {(!known || known.has(CHARS[code][1])) && <Legend ch={CHARS[code][1]} cls="s" />}
                    </>}
                </div>
              )
            })}
          </div>
        ))}
        {hands && <Hands target={target} oneHand={oneHand} />}
        </div>
        {target?.alt && <NumPad code={target.alt} />}
      </div>
    </div>
  )
})
