import { makeLayout } from './preeti.ts'

// The Nepali Unicode Romanized keyboard, read from the official Windows layout (Roman.dll).
// Keys go by sound (k = क, K = ख) and type real Unicode in the order it is spoken:
//   कि = k i     क्ष = k / z     गर्नु = g r / n u
// The AltGr layer is left out: everything on it can be typed without it (ट्ट = q / q).

const GLYPH: Record<string, string> = {
  '`': '़', '1': '१', '2': '२', '3': '३', '4': '४', '5': '५', '6': '६', '7': '७', '8': '८', '9': '९', '0': '०', '-': '-', '=': '\u200d',
  '~': 'ऽ', '!': '!', '@': '@', '#': '#', '$': 'रु.', '%': '%', '^': '/', '&': '&', '*': '*', '(': '(', ')': ')', '_': '_', '+': '\u200c',
  q: 'ट', w: 'ौ', e: 'े', r: 'र', t: 'त', y: 'य', u: 'ु', i: 'ि', o: 'ो', p: 'प', '[': 'इ', ']': 'ए', '\\': '\\',
  Q: 'ठ', W: 'औ', E: 'ै', R: 'ृ', T: 'थ', Y: 'ञ', U: 'ू', I: 'ी', O: 'ओ', P: 'फ', '{': 'ई', '}': 'ऐ', '|': '|',
  a: 'ा', s: 'स', d: 'द', f: 'उ', g: 'ग', h: 'ह', j: 'ज', k: 'क', l: 'ल', ';': ';', "'": "'",
  A: 'आ', S: 'श', D: 'ध', F: 'ऊ', G: 'घ', H: 'अ', J: 'झ', K: 'ख', L: '॥', ':': 'ः', '"': '"',
  z: 'ष', x: 'ड', c: 'च', v: 'व', b: 'ब', n: 'न', m: 'म', ',': ',', '.': '।', '/': '्',
  Z: 'ऋ', X: 'ढ', C: 'छ', V: 'ँ', B: 'भ', N: 'ण', M: 'ं', '<': 'ङ', '>': '.', '?': '?', ' ': ' ',
}
const KEY_OF = Object.fromEntries(Object.entries(GLYPH).map(([k, g]) => [g, k]))
KEY_OF[':'] = ':' // the colon itself needs AltGr, so people type ः, which looks the same

/** Taught together because the halant joins them. */
const UNITS: Record<string, string> = {
  'r/=': 'र्\u200d', '/+': '्\u200c', 'r/': 'र्', '/r': '्र', 'k/z': 'क्ष', 't/r': 'त्र', 'j/Y': 'ज्ञ', 'S/r': 'श्र', 'd/y': 'द्य', 't/t': 'त्त', 'd/D': 'द्ध', 'd/v': 'द्व',
}

const C = '[\\u0915-\\u0939]\\u093C?'
const SYL = new RegExp(`रु\\.|(?:${C}\\u094D\\u200D?)*${C}(?:\\u094D\\u200C?)?[\\u093E-\\u094C]?[\\u0901-\\u0903]*|[\\u0905-\\u0914][\\u0901-\\u0903]*|[\\s\\S]`, 'gu')

export const ROMAN = makeLayout({
  id: 'roman', glyph: GLYPH, units: UNITS, syl: SYL,
  // these two are invisible: one keeps र् as an eyelash (गर्‍यो), the other stops letters joining
  legends: { '=': 'ZWJ', '+': 'ZWNJ' },
  options: ([s]) => {
    const keys = KEY_OF[s] ?? [...s].map((c) => KEY_OF[c] ?? '\0').join('')
    if (keys.includes('\0')) return null
    return s === 'रु.' ? [keys, 'ru>'] : [keys]
  },
})
