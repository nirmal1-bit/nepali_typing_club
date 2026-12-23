// Course checks: node scripts/check.ts
import { SECTIONS } from '../src/course/sections.ts'
import { EARLY_WORDS, GRADED, PATTERNS, RARE_WORDS, TIPS, TRICKY } from '../src/course/text/basic.ts'
import { LETTERS, NOTICES, REPORTS } from '../src/course/text/loksewa.ts'
import { LEVELS } from '../src/course/text/passages.ts'
import { LESSONS, STAGES } from '../src/curriculum.ts'
import { altCode, CHARS, fromAlt, GLYPH } from '../src/layout.ts'
import { advance, encode, needs, nextChar, START, toKeys, typeable, untypeable } from '../src/preeti.ts'
import { ADMIN_WORDS, OFFICE_SENTENCES, SENTENCES, WORDS } from '../src/words.ts'

let bad = 0
const fail = (...m: unknown[]) => { bad++; if (bad <= 60) console.log('FAIL', ...m) }

/* Independent decoder (Preeti -> Unicode), written from the font's glyphs rather than the encoder tables. */
function decode(k: string): string {
  let s = k
  for (const [a, b] of [['cf]', 'ओ'], ['cf}', 'औ'], ['cf', 'आ'], ['O{', 'ई'], ['P]', 'ऐ'], ['pm', 'ऊ'], ['k|m', 'फ्र'], ['km', 'फ'], ['em', 'झ'], ['Qm', 'क्त'], ['qm', 'क्र']]) s = s.replaceAll(a, b)
  s = [...s].map((c) => (c.charCodeAt(0) >= 0x900 && c.charCodeAt(0) < 0x980 ? c : c === 'l' ? '\u0001' : c === '{' ? '\u0002' : GLYPH[c])).join('')
  s = s.replace(/्ा/g, '') // half letter + bar = full letter
  const C = '(?:[क-ह]्\u200d?)*[क-ह]'
  s = s.replace(new RegExp(`\u0001(${C})`, 'g'), '$1ि')
  s = s.replace(new RegExp(`(${C}्?[ा-ौ]*)\u0002`, 'g'), 'र्$1')
  return s.replace(/ाे/g, 'ो').replace(/ाै/g, 'ौ')
}

/* 1. known spellings */
const KNOWN: Record<string, string> = { नेपाल: 'g]kfn', कि: 'ls', को: 'sf]', फ: 'km', ई: 'O{', ऋ: 'C', काठमाडौं: 'sf7df8f}+', गर्नु: "ug'{", प्रदेश: 'k|b]z', क्षेत्र: 'If]q', सङ्घ: ';‹', 'गर्\u200dयो': 'u¥of]' }
for (const [u, k] of Object.entries(KNOWN)) if (toKeys(u) !== k) fail('spelling', u, toKeys(u), 'expected', k)
for (const ch of Object.keys(GLYPH)) if (ch.charCodeAt(0) > 126 && fromAlt(altCode(ch)) !== ch) fail('alt code', ch)

/* 2. every source text is typeable; nothing is silently dropped */
const source = [...EARLY_WORDS, ...RARE_WORDS, ...WORDS, ...ADMIN_WORDS, ...GRADED, ...SENTENCES, ...OFFICE_SENTENCES, ...TIPS, ...PATTERNS.flat(2), ...TRICKY.flat().map((x) => x[1]),
  ...[...LETTERS, ...NOTICES, ...REPORTS, ...LEVELS.flatMap((l) => l.items)].map((x) => x.text)]
for (const t of source) {
  if (!typeable(t)) fail('untypeable', t, untypeable(t))
  else if (decode(toKeys(t)) !== t.replaceAll(':', 'ः')) fail('round trip', t, '->', decode(toKeys(t)))
}

/* 3. lessons */
const seen = new Set<string>(), used = new Set<string>(), keys = new Set<string>()
const kinds: Record<string, number> = {}
for (const l of LESSONS) {
  kinds[l.kind] = (kinds[l.kind] ?? 0) + 1
  if (keys.has(l.key)) fail('duplicate key', l.key); keys.add(l.key)
  for (const u of l.units ?? []) { seen.add(u); for (const c of u) seen.add(c) }
  const text = [l.text, ...(l.game?.items ?? [])].join(' ').trim()
  if (!text) { fail('empty', l.id, l.title); continue }
  if (!typeable(text)) { fail('lesson untypeable', l.id, untypeable(text)); continue }
  if (l.game && l.game.items.length < 8) fail('few game items', l.id, l.game.items.length)
  if (l.kind !== 'new' && !l.game && toKeys(l.text).length < 20) fail('too short', l.id, l.title, l.text)
  const early = [...needs(text)].filter((u) => !seen.has(u))
  if (early.length) fail('used before taught', l.id, l.title, early)
  if (['words', 'sentences', 'passage', 'pattern', 'tricky'].includes(l.kind)) for (const u of needs(l.text)) used.add(u)
  // type it through the real cursor
  const enc = encode(l.text); let c = START, n = 0
  while (c.ci < enc.cl.length && n++ < 5000) c = advance(enc, c, nextChar(enc, c)!)!
  if (n !== enc.total) fail('cursor', l.id, n, enc.total)
}
// ञ on its own does not occur in everyday words (they use ञ्), so it is only drilled
for (const u of seen) if (!used.has(u) && u !== '`') fail('taught but never in words or sentences', u)
for (const [a, b] of Object.values(CHARS)) for (const c of [a, b]) if (c !== ' ' && !seen.has(c)) fail('key never taught', c, GLYPH[c])
SECTIONS.forEach((s, i) => { if (STAGES[i].lessons.length !== s.count) fail('count', s.title, STAGES[i].lessons.length, 'planned', s.count) })
if (LESSONS.length < 600) fail('only', LESSONS.length, 'lessons')

console.log('lessons:', LESSONS.length, kinds)
if (process.argv.includes('-v')) for (const s of STAGES) { console.log(`\n${s.id} ${s.title}`); for (const l of s.lessons) console.log(' ', l.id, l.kind, '|', l.title, '|', l.goalWpm, '|', l.text.slice(0, 90)) }
console.log(bad ? `FAILED: ${bad} problems` : 'OK')
process.exit(bad ? 1 : 0)
