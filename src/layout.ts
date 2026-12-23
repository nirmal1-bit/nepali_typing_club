// The Preeti keyboard. Preeti is an 8-bit font: pressing a key stores an ordinary character
// ("s") that the font draws as a Nepali glyph (क). Everything in the app is therefore
// expressed in Preeti characters; src/preeti.ts converts Unicode Nepali to key sequences.
// Keys are matched by physical `KeyboardEvent.code`, so no Nepali keyboard is needed.

/** Physical key -> Preeti character [normal, shift] (the US keyboard characters). */
export const CHARS: Record<string, [string, string]> = {
  Backquote: ['`', '~'], Digit1: ['1', '!'], Digit2: ['2', '@'], Digit3: ['3', '#'], Digit4: ['4', '$'],
  Digit5: ['5', '%'], Digit6: ['6', '^'], Digit7: ['7', '&'], Digit8: ['8', '*'], Digit9: ['9', '('],
  Digit0: ['0', ')'], Minus: ['-', '_'], Equal: ['=', '+'],
  BracketLeft: ['[', '{'], BracketRight: [']', '}'], Backslash: ['\\', '|'],
  Semicolon: [';', ':'], Quote: ["'", '"'], Comma: [',', '<'], Period: ['.', '>'], Slash: ['/', '?'],
  Space: [' ', ' '],
}
for (const c of 'abcdefghijklmnopqrstuvwxyz') CHARS['Key' + c.toUpperCase()] = [c, c.toUpperCase()]

/** What the Preeti font draws for each character, as Unicode. */
export const GLYPH: Record<string, string> = {
  '`': 'ञ', '1': 'ज्ञ', '2': 'द्द', '3': 'घ', '4': 'द्ध', '5': 'छ', '6': 'ट', '7': 'ठ', '8': 'ड', '9': 'ढ', '0': 'ण्', '-': '(', '=': '.',
  '~': 'ञ्', '!': '१', '@': '२', '#': '३', '$': '४', '%': '५', '^': '६', '&': '७', '*': '८', '(': '९', ')': '०', '_': ')', '+': 'ं',
  q: 'त्र', w: 'ध', e: 'भ', r: 'च', t: 'त', y: 'थ', u: 'ग', i: 'ष्', o: 'य', p: 'उ', '[': 'ृ', ']': 'े', '\\': '्',
  Q: 'त्त', W: 'ध्', E: 'भ्', R: 'च्', T: 'त्', Y: 'थ्', U: 'ग्', I: 'क्ष्', O: 'इ', P: 'ए', '{': 'र्', '}': 'ै', '|': '्र',
  a: 'ब', s: 'क', d: 'म', f: 'ा', g: 'न', h: 'ज', j: 'व', k: 'प', l: 'ि', ';': 'स', "'": 'ु',
  A: 'ब्', S: 'क्', D: 'म्', F: 'ँ', G: 'न्', H: 'ज्', J: 'व्', K: 'प्', L: 'ी', ':': 'स्', '"': 'ू',
  z: 'श', x: 'ह', c: 'अ', v: 'ख', b: 'द', n: 'ल', m: 'फ', ',': ',', '.': '।', '/': 'र',
  Z: 'श्', X: 'ह्', C: 'ऋ', V: 'ख्', B: 'द्य', N: 'ल्', M: 'ः', '<': '?', '>': 'श्र', '?': 'रु', ' ': ' ',
  // typed with Alt + number pad
  'ª': 'ङ', 'Ë': 'ङ्ग', 'Í': 'ङ्क', 'Î': 'ङ्ख', '‹': 'ङ्घ', '§': 'ट्ट', '¶': 'ठ्ठ', 'Ý': 'ट्ठ', '•': 'ड्ड', 'å': 'द्व', '›': 'द्र',
  'ß': 'द्म', '«': '्र', '¿': 'रू', 'Å': 'हृ', 'Ì': 'न्न', '´': 'झ', '‰': 'झ्', 'ˆ': 'फ्', '£': 'घ्', '¡': 'ज्ञ्', 'Ø': '्य', '¥': 'र्\u200d', '–': '-',
  'Ù': ';', 'Û': '!', 'Ü': '%', '÷': '/', 'Ö': '=', 'æ': '“', 'Æ': '”', '…': '‘', 'Ú': '’',
}

// Windows-1252 characters whose Alt number is not their Unicode number.
const CP1252: Record<string, number> = { '…': 133, 'ˆ': 136, '‰': 137, '‹': 139, '•': 149, '›': 155, '–': 150 }
export const altCode = (ch: string) => '0' + (CP1252[ch] ?? ch.charCodeAt(0))
const FROM_ALT = new Map(Object.keys(GLYPH).filter((c) => c.charCodeAt(0) > 126).map((c) => [altCode(c), c]))
/** "0170" -> "ª" */
export const fromAlt = (digits: string): string | null => FROM_ALT.get(digits) ?? null

export type Finger =
  | 'lp' | 'lr' | 'lm' | 'li'
  | 'ri' | 'rm' | 'rr' | 'rp'
  | 'th'

export const FINGER: Record<string, Finger> = {}
const assign = (f: Finger, codes: string) =>
  codes.split(' ').forEach((c) => (FINGER[c] = f))
assign('lp', 'Backquote Digit1 KeyQ KeyA KeyZ')
assign('lr', 'Digit2 KeyW KeyS KeyX')
assign('lm', 'Digit3 KeyE KeyD KeyC')
assign('li', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB')
assign('ri', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM')
assign('rm', 'Digit8 KeyI KeyK Comma')
assign('rr', 'Digit9 KeyO KeyL Period')
assign('rp', 'Digit0 Minus Equal KeyP BracketLeft BracketRight Backslash Semicolon Quote Slash')
assign('th', 'Space')

const LEFT = new Set(['lp', 'lr', 'lm', 'li'])
export const isLeftHand = (code: string) => LEFT.has(FINGER[code] ?? '')

/** Rows drawn on the on-screen keyboard. */
export const ROWS: string[][] = [
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
]

export interface KeyStroke {
  /** the Preeti character this stroke types */
  ch: string
  code: string
  shift: boolean
  /** number-pad digits to type while holding Alt, e.g. "0170" */
  alt?: string
}

const BY_CHAR = new Map<string, KeyStroke>()
for (const [code, [n, s]] of Object.entries(CHARS)) {
  if (!BY_CHAR.has(n)) BY_CHAR.set(n, { ch: n, code, shift: false })
  if (!BY_CHAR.has(s)) BY_CHAR.set(s, { ch: s, code, shift: true })
}
export function strokeFor(ch: string): KeyStroke {
  let k = BY_CHAR.get(ch)
  if (!k) BY_CHAR.set(ch, (k = { ch, code: 'Alt', shift: false, alt: altCode(ch) }))
  return k
}

/** The English key printed on the physical keycap. */
export const EN_LABEL = (code: string): string => {
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  const m: Record<string, string> = {
    Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
    Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: 'Space',
  }
  return m[code] ?? code
}

export const FINGER_NAME: Record<Finger, string> = {
  lp: 'left pinky', lr: 'left ring finger', lm: 'left middle finger', li: 'left index finger',
  ri: 'right index finger', rm: 'right middle finger', rr: 'right ring finger', rp: 'right pinky', th: 'thumb',
}

/** One Preeti character as an English key label: "K", "⇧K", "Alt0170". */
export function chLabel(ch: string): string {
  const k = strokeFor(ch)
  if (k.alt) return 'Alt' + k.alt
  return k.code === 'Space' ? '␣' : (k.shift ? '⇧' : '') + EN_LABEL(k.code)
}
export const keysLabel = (keys: string) => [...keys].map(chLabel).join(' ')
