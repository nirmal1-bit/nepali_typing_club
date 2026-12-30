import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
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

const PREETI_PAIRS: [string, string][] = [
  ['cf]', 'ओ'], ['cf}', 'औ'], ['cf', 'आ'], ['f]', 'ो'], ['f}', 'ौ'], ['0f', 'ण'],
  ['if', 'ष'], ['If', 'क्ष'], ['km', 'फ'], ['em', 'झ'], ['pm', 'ऊ'], ['qm', 'क्र'],
  ['Qm', 'क्त'], ['O{', 'ई'], ['P]', 'ऐ'],
]

/** Renders the partial keystrokes already typed inside a multi-key syllable as readable Nepali. */
function partialUnicode(typed: string): string {
  const layout = kbd()
  if (layout.id === 'roman') return [...typed].map((ch) => layout.glyph[ch] ?? ch).join('')
  let rest = typed, out = ''
  while (rest) {
    const hit = PREETI_PAIRS.find(([k]) => rest.startsWith(k))
    if (hit) { out += hit[1]; rest = rest.slice(hit[0].length); continue }
    out += layout.glyph[rest[0]] ?? rest[0]
    rest = rest.slice(1)
  }
  return out
}

/** One syllable in the chosen font. When `typed` is non-empty, shows the live partial glyph in place. */
export function Glyph({ s, keys, typed }: { s: string; keys: string; typed?: string }) {
  const { mode } = useGlyphs()
  if (s === ' ') return <span className="g">{'\u00a0'}</span>
  if (typed) {
    const preeti = mode === 'preeti'
    const full = preeti ? keys : s
    const live = preeti ? typed : partialUnicode(typed)
    return (
      <>
        <span className={`g-tgt ${preeti ? 'preeti' : ''}`} aria-hidden>{full}</span>
        <span className={`g ${preeti ? 'preeti' : ''}`}>
          <span className="g-ghost" aria-hidden>{full}</span>
          <span className="g-live">{live}</span>
        </span>
      </>
    )
  }
  return mode === 'preeti' ? <span className="g preeti">{keys}</span> : <span className="g">{s}</span>
}
