import { GLYPH, strokeFor, type KeyStroke } from './layout.ts'

// Unicode Nepali -> Preeti key sequences.
//   ि is typed before its consonant(s):   कि  = l s
//   र् (reph) is typed after the syllable: गर्नु = u g ' {
//   some letters take several keys:       को  = s f ]    फ = k m    ण = 0 f

const FULL: Record<string, string> = {
  क: 's', ख: 'v', ग: 'u', घ: '3', ङ: 'ª', च: 'r', छ: '5', ज: 'h', झ: 'em', ञ: '`', ट: '6', ठ: '7', ड: '8', ढ: '9', ण: '0f',
  त: 't', थ: 'y', द: 'b', ध: 'w', न: 'g', प: 'k', फ: 'km', ब: 'a', भ: 'e', म: 'd', य: 'o', र: '/', ल: 'n', व: 'j', श: 'z', ष: 'if', स: ';', ह: 'x',
  क्ष: 'If', ज्ञ: '1', त्र: 'q', त्त: 'Q', द्द: '2', द्ध: '4', द्य: 'B', श्र: '>', क्त: 'Qm', क्र: 'qm', फ्र: 'k|m',
  द्व: 'å', द्र: '›', द्म: 'ß', ट्ट: '§', ठ्ठ: '¶', ट्ठ: 'Ý', ड्ड: '•', ङ्ग: 'Ë', ङ्क: 'Í', ङ्ख: 'Î', ङ्घ: '‹',
  ट्र: '6«', ठ्र: '7«', ड्र: '8«', ढ्र: '9«',
}
const HALF: Record<string, string> = {
  क: 'S', ख: 'V', ग: 'U', घ: '£', च: 'R', ज: 'H', झ: '‰', ञ: '~', ण: '0', त: 'T', थ: 'Y', ध: 'W', न: 'G', प: 'K', फ: 'ˆ',
  ब: 'A', भ: 'E', म: 'D', ल: 'N', व: 'J', श: 'Z', ष: 'i', स: ':', ह: 'X', क्ष: 'I', ज्ञ: '¡',
}
/** Other ways of typing the same thing that are also accepted. */
const ALSO: [string, string][] = [
  ['em', '´'], ['Gg', 'Ì'], ['§', '6\\6'], ['¶', '7\\7'], ['Ý', '6\\7'], ['•', '8\\8'], ['å', 'b\\j'], ['›', 'b|'], ['ß', 'b\\d'],
  ['«', '|'], ['Ë', 'ª\\u'], ['Í', 'ª\\s'], ['Î', 'ª\\v'], ['‹', 'ª\\3'], ['\\o', 'Ø'], ['?', "/'"], ['¿', '/"'], ['Å', 'x['], ['k|m', 'km|'],
]
const MATRA: Record<string, string> = { 'ा': 'f', 'ी': 'L', 'ु': "'", 'ू': '"', 'ृ': '[', 'े': ']', 'ै': '}', 'ो': 'f]', 'ौ': 'f}' }
const SIGN: Record<string, string> = { 'ँ': 'F', 'ं': '+', 'ः': 'M' }
const VOWEL: Record<string, string> = { अ: 'c', आ: 'cf', इ: 'O', ई: 'O{', उ: 'p', ऊ: 'pm', ऋ: 'C', ए: 'P', ऐ: 'P]', ओ: 'cf]', औ: 'cf}' }
const OTHER: Record<string, string> = {
  ' ': ' ', '।': '.', ',': ',', '?': '<', '.': '=', '(': '-', ')': '_', ';': 'Ù', '!': 'Û', '%': 'Ü', '/': '÷', '=': 'Ö', '“': 'æ', '”': 'Æ', '‘': '…', '’': 'Ú',
  ':': 'M', '-': '–', // the font draws ः and the colon with the same key
  '०': ')', '१': '!', '२': '@', '३': '#', '४': '$', '५': '%', '६': '^', '७': '&', '८': '*', '९': '(',
}

const C = '[\\u0915-\\u0939]'
const SYL = new RegExp(`((?:${C}\\u094D\\u200D?)*${C}\\u094D?)([\\u093E-\\u094C]?)([\\u0901-\\u0903]*)|([\\u0905-\\u0914])([\\u0901-\\u0903]*)|([\\s\\S])`, 'gu')

export interface Cluster {
  /** Unicode text shown on screen */
  s: string
  /** the normal key sequence, as Preeti characters */
  keys: string
  /** every accepted sequence; opts[0] === keys */
  opts: string[]
  /** stroke offsets in the whole text */
  from: number
  to: number
}
export interface Encoded { text: string; cl: Cluster[]; total: number }

function body(cons: string): string | null {
  // whole thing (or its last part) as a full letter; everything before it as half letters
  let out = '', rest = cons
  while (rest) {
    if (FULL[rest]) return out + FULL[rest]
    if (rest.startsWith('र्\u200d')) { out += '¥'; rest = rest.slice(3); continue } // गर्‍यो
    if (rest.endsWith('्र') && FULL[rest.slice(0, -2)]) return out + FULL[rest.slice(0, -2)] + '|'
    const lig = rest.slice(0, 3)
    if (HALF[lig] && rest[3] === '्') { out += HALF[lig]; rest = rest.slice(4); continue }
    if (rest[1] !== '्') return null
    out += HALF[rest[0]] ?? FULL[rest[0]] + '\\'
    rest = rest.slice(2)
  }
  return null
}

function variants(keys: string): string[] {
  let set = [keys]
  for (const [a, b] of ALSO) set = set.concat(set.filter((k) => k.includes(a)).map((k) => k.replace(a, b)))
  return set
}

function syllable(cons: string, matra: string, signs: string): string[] | null {
  const halant = cons.endsWith('्')
  if (halant) cons = cons.slice(0, -1)
  let reph = ''
  if (cons.length > 2 && cons.startsWith('र्') && cons[2] !== '\u200d') { reph = '{'; cons = cons.slice(2) }
  let b = body(cons)
  if (b === null) return null
  let m = matra
  if (cons === 'र' && m === 'ु') { b = '?'; m = '' }
  else if (cons === 'र' && m === 'ू') { b = '¿'; m = '' }
  else if (cons === 'ह' && m === 'ृ') { b = 'Å'; m = '' }
  const pre = m === 'ि' ? 'l' : ''
  const mk = pre ? '' : m ? MATRA[m] : ''
  if (mk === undefined) return null
  const end = [...signs].map((x) => SIGN[x]).join('')
  if (halant) b += '\\'
  const out = [pre + b + mk + reph + end]
  if (reph && mk) out.push(pre + b + reph + mk + end)
  if (end && reph) out.push(pre + b + mk + end + reph)
  if (end && mk) out.push(pre + b + end + mk + reph)
  return [...new Set(out.flatMap(variants))]
}

/** Accepted key sequences for one syllable or symbol, or null if Preeti can't type it. */
function options(m: RegExpMatchArray): string[] | null {
  if (m[1]) return syllable(m[1], m[2], m[3])
  if (m[4]) return VOWEL[m[4]] ? [VOWEL[m[4]] + [...m[5]].map((x) => SIGN[x]).join('')] : null
  return OTHER[m[6]] ? [OTHER[m[6]]] : null
}

/** Letters made of several keys, which are taught as units of their own, and what they type. */
const UNITS: Record<string, string> = {
  'cf]': 'ओ', 'cf}': 'औ', 'f]': 'ो', 'f}': 'ौ', 'cf': 'आ', '0f': 'ण', 'if': 'ष', 'If': 'क्ष', km: 'फ', em: 'झ', pm: 'ऊ', qm: 'क्र', Qm: 'क्त', 'O{': 'ई', 'P]': 'ऐ',
}

/** One way of typing Nepali on the English keys. A key press is named by its English character. */
export interface Layout {
  id: CourseId
  /** what each key types */
  glyph: Record<string, string>
  /** what is printed on the key: the same, except for keys that type something invisible or partial */
  legend: (ch: string) => string
  /** what a key, or several keys taught together, types */
  unitText: (u: string) => string
  encode: (text: string) => Encoded
  toKeys: (text: string) => string
  /** Parts of `text` that have no keys (empty when everything can be typed). */
  untypeable: (text: string) => string[]
  typeable: (text: string) => boolean
  /** Every key and key combination needed to type `text`. */
  needs: (text: string) => Set<string>
}
export type CourseId = 'preeti' | 'roman'

interface Rules {
  id: CourseId
  glyph: Record<string, string>
  legends: Record<string, string>
  /** units of several keys -> what they type */
  units: Record<string, string>
  /** splits text into syllables and symbols */
  syl: RegExp
  options: (m: RegExpMatchArray) => string[] | null
}
export function makeLayout({ id, glyph, legends, units, syl, options }: Rules): Layout {
  const cache = new Map<string, string[] | null>()
  const opts = (m: RegExpMatchArray) => {
    let r = cache.get(m[0])
    if (r === undefined) cache.set(m[0], (r = options(m)))
    return r
  }
  const untypeable = (text: string) => [...text.matchAll(syl)].filter((m) => !opts(m)).map((m) => m[0])
  const encode = (text: string): Encoded => {
    const cl: Cluster[] = []
    let n = 0
    for (const m of text.matchAll(syl)) {
      const o = opts(m)
      if (!o) throw new Error(`No ${id} keys for "${m[0]}" in "${text}"`)
      cl.push({ s: m[0], keys: o[0], opts: o, from: n, to: n + o[0].length })
      n += o[0].length
    }
    return { text, cl, total: n }
  }
  const combos = Object.keys(units)
  return {
    id, glyph, encode, untypeable,
    legend: (ch) => legends[ch] ?? glyph[ch] ?? ch,
    unitText: (u) => units[u] ?? (id === 'preeti' && u === '«' ? 'ट्र' : glyph[u] ?? u),
    toKeys: (text) => encode(text).cl.map((c) => c.keys).join(''),
    typeable: (text) => untypeable(text).length === 0,
    needs: (text) => {
      const out = new Set<string>()
      for (const { keys } of encode(text).cl) {
        for (const ch of keys) if (ch !== ' ') out.add(ch)
        for (const c of combos) if (keys.includes(c)) out.add(c)
      }
      return out
    },
  }
}
// the font draws only the tail of फ on the M key
export const PREETI = makeLayout({ id: 'preeti', glyph: GLYPH, legends: { m: '+फ' }, units: UNITS, syl: SYL, options })

/* ---------------- typing cursor ---------------- */
export interface Cursor { ci: number; typed: string }
export const START: Cursor = { ci: 0, typed: '' }

/** The cursor after typing `ch`, or null if that key is wrong here. */
export function advance(enc: Encoded, c: Cursor, ch: string): Cursor | null {
  const cl = enc.cl[c.ci]
  if (!cl) return null
  const typed = c.typed + ch
  if (cl.opts.includes(typed)) return { ci: c.ci + 1, typed: '' }
  return cl.opts.some((o) => o.startsWith(typed)) ? { ci: c.ci, typed } : null
}
export function nextChar(enc: Encoded, c: Cursor): string | null {
  const o = enc.cl[c.ci]?.opts.find((x) => x.startsWith(c.typed))
  return o ? o[c.typed.length] : null
}
export function nextStroke(enc: Encoded, c: Cursor): KeyStroke | null {
  const ch = nextChar(enc, c)
  return ch === null ? null : strokeFor(ch)
}
/** Strokes completed so far, for progress bars and scrolling. */
export function strokesDone(enc: Encoded, c: Cursor): number {
  const cl = enc.cl[c.ci]
  return cl ? Math.min(cl.from + c.typed.length, cl.to - (c.typed ? 1 : 0)) : enc.total
}
