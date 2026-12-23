import { strokeFor, type KeyStroke } from './layout.ts'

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

const cache = new Map<string, string[] | null>()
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
  const hit = cache.get(m[0])
  if (hit !== undefined) return hit
  let r: string[] | null
  if (m[1]) r = syllable(m[1], m[2], m[3])
  else if (m[4]) r = VOWEL[m[4]] ? [VOWEL[m[4]] + [...m[5]].map((x) => SIGN[x]).join('')] : null
  else r = OTHER[m[6]] ? [OTHER[m[6]]] : null
  cache.set(m[0], r)
  return r
}

/** Parts of `text` that have no Preeti keys (empty when everything can be typed). */
export const untypeable = (text: string): string[] => [...text.matchAll(SYL)].filter((m) => !options(m)).map((m) => m[0])
export const typeable = (text: string) => untypeable(text).length === 0

export function encode(text: string): Encoded {
  const cl: Cluster[] = []
  let n = 0
  for (const m of text.matchAll(SYL)) {
    const opts = options(m)
    if (!opts) throw new Error(`No Preeti keys for "${m[0]}" in "${text}"`)
    cl.push({ s: m[0], keys: opts[0], opts, from: n, to: n + opts[0].length })
    n += opts[0].length
  }
  return { text, cl, total: n }
}
export const toKeys = (text: string) => encode(text).cl.map((c) => c.keys).join('')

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

/* ---------------- what a text requires ---------------- */
/** Letters made of several keys, which are taught as units of their own. */
export const COMBOS = ['cf]', 'cf}', 'f]', 'f}', 'cf', '0f', 'if', 'If', 'km', 'em', 'pm', 'qm', 'Qm', 'O{', 'P]']
/** Every key and key combination needed to type `text`. */
export function needs(text: string): Set<string> {
  const out = new Set<string>()
  for (const { keys } of encode(text).cl) {
    for (const ch of keys) if (ch !== ' ') out.add(ch)
    for (const c of COMBOS) if (keys.includes(c)) out.add(c)
  }
  return out
}
