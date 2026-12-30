// Course checks: node scripts/check.ts
import { CHEAT_WORDS, CONSONANTS, JOINED, SIGNS, VOWELS } from '../src/cheats.ts'
import { JOINED_THREE, JOINS, joinsIn, ROMAN_SECTIONS, ROMAN_WORDS } from '../src/course/roman.ts'
import { SECTIONS } from '../src/course/sections.ts'
import { EARLY_WORDS, GRADED, PATTERNS, RARE_WORDS, TIPS, TRICKY } from '../src/course/text/basic.ts'
import { LETTERS, NOTICES, REPORTS } from '../src/course/text/loksewa.ts'
import { LEVELS } from '../src/course/text/passages.ts'
import { COURSES } from '../src/curriculum.ts'
import { altCode, CHARS, fromAlt, GLYPH } from '../src/layout.ts'
import { advance, nextChar, PREETI, START } from '../src/preeti.ts'
import { ROMAN } from '../src/roman.ts'
import { ADMIN_WORDS, OFFICE_SENTENCES, SENTENCES, WORDS } from '../src/words.ts'

const { toKeys, typeable, untypeable } = PREETI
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

/* Romanized: spellings given in the layout's own guide, and every text typed key by key gives itself back */
const GUIDE: Record<string, string> = { कृपया: 'kRpya', 'र्\u200dयाल': 'r/=yal', 'श्रीमान्\u200cको': 'S/rIman/+ko', प्रधान: 'p/rDan', कर्म: 'kr/m', ब्रह्मा: 'b/rh/ma', डाँडा: 'xaVxa',
  क्ष: 'k/z', त्र: 't/r', ज्ञ: 'j/Y', त्त: 't/t', द्ध: 'd/D', द्व: 'd/v', श्र: 'S/r', द्य: 'd/y', अं: 'HM', अः: 'H:', कौ: 'kw', 'रु.': '$' }
for (const [u, k] of Object.entries(GUIDE)) if (ROMAN.toKeys(u) !== k) fail('roman spelling', u, ROMAN.toKeys(u), 'expected', k)
for (const t of [...source, ...ROMAN_WORDS]) {
  if (!ROMAN.typeable(t)) { fail('roman untypeable', t, ROMAN.untypeable(t)); continue }
  const back = [...ROMAN.toKeys(t)].map((k) => ROMAN.glyph[k]).join('')
  if (back !== t.replaceAll(':', 'ः')) fail('roman round trip', t, '->', back)
}

/* 3. lessons */
const keys = new Set<string>()
function check(id: 'preeti' | 'roman', sections: typeof SECTIONS, notTaught: string, onlyDrilled: string) {
  const { kb: { encode, needs, toKeys, typeable, untypeable, glyph }, lessons, stages } = COURSES[id]
  const seen = new Set<string>(), used = new Set<string>()
  const kinds: Record<string, number> = {}
  for (const l of lessons) {
    kinds[l.kind] = (kinds[l.kind] ?? 0) + 1
    if (keys.has(l.key)) fail('duplicate key', l.key); keys.add(l.key)
    for (const u of l.units ?? []) { seen.add(u); for (const c of u) seen.add(c) }
    const text = [l.text, ...(l.game?.items ?? [])].join(' ').trim()
    if (!text) { fail('empty', l.id, l.title); continue }
    if (!typeable(text)) { fail('lesson untypeable', l.id, untypeable(text)); continue }
    if (l.game && l.game.items.length < 8) fail('few game items', l.id, l.game.items.length)
    if (l.kind !== 'new' && !l.game && toKeys(l.text).length < 20) fail('too short', l.id, l.title, l.text)
    const early = [...needs(text)].filter((u) => !seen.has(u))
    if (early.length) fail(id, 'used before taught', l.id, l.title, early)
    if (['words', 'sentences', 'passage', 'pattern', 'tricky'].includes(l.kind)) for (const u of needs(l.text)) used.add(u)
    // type it through the real cursor
    const enc = encode(l.text); let c = START, n = 0
    while (c.ci < enc.cl.length && n++ < 5000) c = advance(enc, c, nextChar(enc, c)!)!
    if (n !== enc.total) fail('cursor', l.id, n, enc.total)
  }
  // ञ on its own does not occur in everyday words (they use ञ्), so it is only drilled
  for (const u of seen) if (!used.has(u) && !onlyDrilled.includes(u)) fail(id, 'taught but never in words or sentences', u)
  for (const [a, b] of Object.values(CHARS)) for (const c of [a, b]) if (c !== ' ' && !seen.has(c) && !notTaught.includes(c)) fail('key never taught', c, glyph[c])
  sections.forEach((s, i) => { if (stages[i].lessons.length !== s.count) fail('count', s.title, stages[i].lessons.length, 'planned', s.count) })
  console.log(id, lessons.length, 'lessons', kinds)
  if (process.argv.includes('-v')) for (const s of stages) { console.log(`\n${s.id} ${s.title}`); for (const l of s.lessons) console.log(' ', l.id, l.kind, '|', l.title, '|', l.goalWpm, '|', l.text.slice(0, 90)) }
}
check('preeti', SECTIONS, '', '`')
// left out: nukta, ऽ, ॥ and signs that Nepali text hardly uses, and ; which is the same as in English
check('roman', ROMAN_SECTIONS, '`~@#&*_\\|L;', '')
/* Romanized teaches every joined pair that occurs anywhere in the app's text, and nothing twice */
{
  const taught = JOINS.map((x) => x[0])
  const three = JOINED_THREE.flatMap((ws) => ws.split(' ').map((w) => joinsIn(w, undefined, 3)[0]))
  for (const list of [taught, three]) list.forEach((p, i) => { if (!p || list.indexOf(p) !== i) fail('join listed twice or missing', p, i) })
  const known = new Set([...taught, ...three, 'द्क', 'द्ल']) // these two only occur where an ending meets a word: परिषद्को
  const missing = new Set(source.flatMap((t) => joinsIn(t)).filter((p) => !known.has(p)))
  if (missing.size) fail('joined letters never taught', [...missing])
  // every joined form is met before the next letters come, and its word follows later
  const met = new Set<string>(), letters = new Set<string>(), typed = new Set<string>()
  let allowThree = false
  for (const l of COURSES.roman.lessons) {
    if (l.title.startsWith('Three letters joined')) allowThree = true
    const fresh = (l.units ?? []).map((u) => ROMAN.glyph[u]).filter((g) => /^[क-ह]$/.test(g))
    if (l.kind === 'new' && fresh.length) {
      for (const p of taught) if (!met.has(p) && p.split('्').every((c) => letters.has(c))) fail('joined form not met before the next letters', p, l.id)
      for (const c of fresh) letters.add(c)
    }
    const allText = [l.text, ...(l.game?.items ?? [])].join(' ')
    if (l.kind === 'pattern' || l.kind === 'new') for (const w of l.text.split(' ')) { typed.add(w); for (const p of joinsIn(w)) met.add(p) }
    else {
      for (const p of joinsIn(allText)) if (!met.has(p)) fail('roman join used before taught', l.id, l.kind, l.title, p)
      if (!allowThree) for (const p of joinsIn(allText, undefined, 3)) fail('roman 3-letter join used before taught', l.id, l.kind, l.title, p)
    }
  }
  if (letters.size !== 33) fail('letters taught', letters.size)
  for (const [p, w] of JOINS) if (!met.has(p) || !typed.has(w)) fail('joined form or its word never typed', p, w)
  console.log('joined letters:', taught.length, 'pairs,', three.length, 'of three')
}
if (COURSES.preeti.lessons.length < 600) fail('only', COURSES.preeti.lessons.length, 'lessons')

for (const { text, keys } of [...CONSONANTS, ...VOWELS, ...SIGNS, ...JOINED, ...CHEAT_WORDS]) {
  const typed = [...keys].map((k) => ROMAN.glyph[k]).join('')
  if (typed !== text) fail('cheat sheet', text, keys, typed)
}
console.log(bad ? `FAILED: ${bad} problems` : 'OK')
process.exit(bad ? 1 : 0)
