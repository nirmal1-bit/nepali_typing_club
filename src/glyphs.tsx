import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { course } from './course'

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

/** One syllable in the chosen font. */
export function Glyph({ s, keys }: { s: string; keys: string }) {
  const { mode } = useGlyphs()
  if (s === ' ') return <span className="g">{'\u00a0'}</span>
  return mode === 'preeti' ? <span className="g preeti">{keys}</span> : <span className="g">{s}</span>
}
