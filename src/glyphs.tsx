import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { course, kbd } from './course'

// Nepali text can be shown in Noto (Unicode) or in the real Preeti font. Preeti is not
// bundled because its licence is unclear: put your copy at public/fonts/preeti.ttf.
type Mode = 'noto' | 'preeti'
interface G { mode: Mode; status: 'loading' | 'ready' | 'missing'; toggle: () => void }
const Ctx = createContext<G>({ mode: 'noto', status: 'missing', toggle: () => {} })
/** Preeti's font only makes sense with Preeti's keys: the Romanized course always shows Unicode. */
export function useGlyphs(): G {
  const g = useContext(Ctx)
  return course().id === 'roman' ? { ...g, mode: 'noto' } : g
}
const KEY = 'ntc.font'

export function GlyphProvider({ children }: { children: ReactNode }) {
  const [want, setWant] = useState<Mode>(() => (localStorage.getItem(KEY) === 'preeti' ? 'preeti' : 'noto'))
  const [status, setStatus] = useState<G['status']>('loading')
  useEffect(() => {
    let live = true
    new FontFace('PreetiUser', 'url(/fonts/preeti.ttf)').load()
      .then((f) => { document.fonts.add(f); if (live) setStatus('ready') })
      .catch(() => { if (live) setStatus('missing') })
    return () => { live = false }
  }, [])
  const toggle = () => {
    if (status !== 'ready') { alert('Preeti font not found.\n\nCopy your preeti.ttf file to public/fonts/preeti.ttf in the project folder, then reload this page.'); return }
    const n: Mode = want === 'preeti' ? 'noto' : 'preeti'
    localStorage.setItem(KEY, n); setWant(n)
  }
  return <Ctx.Provider value={{ mode: status === 'ready' ? want : 'noto', status, toggle }}>{children}</Ctx.Provider>
}

/** Clip-path revealing only the already-typed part of a multi-key Devanagari syllable. */
function partialClip(typed: string, opt: string): string {
  const rem = opt.slice(typed.length)
  const p = Math.max(0.15, Math.min(0.85, typed.length / Math.max(opt.length, 1)))
  if (kbd().id === 'roman') {
    if (rem === 'i') return 'inset(24% 0 0 28%)'
    if (rem === 'a' || rem === 'I') return 'inset(22% 28% 0 0)'
    if (rem === 'o' || rem === 'w') return 'inset(24% 28% 0 0)'
    if (rem === 'e' || rem === 'E' || rem === 'M' || rem === 'V') return 'inset(26% 0 0 0)'
    if (rem === 'u' || rem === 'U' || rem === 'R') return 'inset(0 0 26% 0)'
    return `inset(0 ${Math.round((1 - p) * 100)}% 0 0)`
  }
  if (typed === 'l') return 'inset(0 68% 0 0)'
  if (rem === 'f' || rem === 'L') return 'inset(22% 28% 0 0)'
  if (rem === 'f]' || rem === 'f}') return 'inset(24% 28% 0 0)'
  if (rem === ']' || rem === '}' || rem === '+' || rem === 'F' || rem === '{') return 'inset(26% 0 0 0)'
  if (rem === "'" || rem === '"' || rem === '[') return 'inset(0 0 26% 0)'
  return `inset(0 ${Math.round((1 - p) * 100)}% 0 0)`
}

/** One syllable in the chosen font. When `typed` is non-empty, highlights only the typed portion. */
export function Glyph({ s, keys, typed, opt }: { s: string; keys: string; typed?: string; opt?: string }) {
  const { mode } = useGlyphs()
  if (s === ' ') return <span className="g">{'\u00a0'}</span>
  const text = mode === 'preeti' ? keys : s
  const cls = mode === 'preeti' ? 'g preeti' : 'g'
  if (typed && opt && typed.length < opt.length) {
    return (
      <span className={`${cls} g-split`}>
        <span className="g-base">{text}</span>
        <span className="g-part" style={{ clipPath: partialClip(typed, opt) } as CSSProperties} aria-hidden>{text}</span>
      </span>
    )
  }
  return <span className={cls}>{text}</span>
}
