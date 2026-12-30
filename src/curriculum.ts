import { JOINS, ROMAN_SECTIONS, ROMAN_WORDS } from './course/roman.ts'
import { SECTIONS, type SectionDef } from './course/sections.ts'
import { EARLY_WORDS, GRADED, PATTERNS, RARE_WORDS, TIPS, TRICKY } from './course/text/basic.ts'
import { LETTERS, NOTICES, REPORTS } from './course/text/loksewa.ts'
import { LEVELS } from './course/text/passages.ts'
import { FINGER, isLeftHand, strokeFor } from './layout.ts'
import { weakKeys } from './misses.ts'
import { PREETI, type CourseId, type Layout } from './preeti.ts'
import { ROMAN } from './roman.ts'
import { display } from './text.ts'
import { ADMIN_WORDS, OFFICE_SENTENCES, SENTENCES, WORDS } from './words.ts'

export type Kind = 'new' | 'practice' | 'review' | 'words' | 'sentences' | 'test' | 'game'
  | 'travel' | 'anchor' | 'pattern' | 'tricky' | 'tip' | 'dynamic' | 'passage'
export type GameMode = 'fall' | 'balloon' | 'race'

export interface Lesson {
  course: CourseId
  /** position in the course (shown to the learner) */
  id: number
  /** permanent name, used to save results */
  key: string
  stage: number
  kind: Kind
  title: string
  desc: string
  text: string
  /** letters shown on the course map tile */
  keys: string[]
  goalWpm: number
  minAcc: number
  /** new-key lessons: the units being introduced */
  units?: string[]
  game?: { mode: GameMode; items: string[]; target: number; speed: number }
  /** the unit this lesson belongs to on the course map */
  group: Group
}
export interface Group { id: number; label: string; sub: string }
export interface Stage { id: number; title: string; ne: string; desc: string; keys: string[]; lessons: Lesson[] }

/* ---------- helpers ---------- */
type Rng = () => number
function rngFor(seed: number): Rng {
  let a = seed * 2654435761 + 12345
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T,>(r: Rng, a: T[]): T => a[Math.floor(r() * a.length)]
const shuffle = <T,>(r: Rng, a: T[]): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const uniq = <T,>(a: T[]) => [...new Set(a)]
const chunk = <T,>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
const within = (n: Set<string>, learned: Set<string>) => { for (const x of n) if (!learned.has(x)) return false; return true }
const TWO_JOIN = /[क-ह]्[क-ह]/g
const THREE_JOIN = /[क-ह](?:्\u200d?[क-ह]){2,}/

type Cls = 'cons' | 'half' | 'matra' | 'joiner' | 'halant' | 'reph' | 'vowel' | 'digit' | 'other'
interface Entry { w: string; n: Set<string> }

const GAMES: GameMode[] = ['balloon', 'fall', 'race']
const GAME_NAME: Record<GameMode, string> = { fall: 'Orange Picking', balloon: 'Kite Fight', race: 'Road Race' }

export interface Course {
  id: CourseId
  name: string
  /** one line for the course switch */
  about: string
  kb: Layout
  stages: Stage[]
  lessons: Lesson[]
  /** The text to type. "Your weak keys" lessons are rebuilt from the learner's own mistakes each time. */
  text: (l: Lesson) => string
}
interface CourseDef {
  id: CourseId
  name: string
  about: string
  kb: Layout
  /** start of every lesson key, so results of the two courses never mix */
  slug: string
  /** letter that signs are shown on first */
  carrier?: string
  sections: SectionDef[]
  /** words only this course has */
  words: string[]
  /** joined pairs, each with the word that shows it */
  joins: [pair: string, word: string][]
  /** letters that made-up words are padded with once enough have been learned */
  easy: Set<string>
  /** the unit for the र् that stays in front of य (गर्\u200dयो) */
  eyelash: string
  /** units that make no sense in made-up words */
  realOnly: Set<string>
  /** keys that mean nothing alone, and the unit that practises them */
  whole: Record<string, string>
}

function makeCourse(D: CourseDef): Course {
  const { needs, toKeys, typeable, unitText } = D.kb
  const clsCache = new Map<string, Cls>()
  function cls(u: string): Cls {
    let c = clsCache.get(u)
    if (!c) clsCache.set(u, (c = classify(u)))
    return c
  }
  function classify(u: string): Cls {
    const o = unitText(u)
    if (o === 'रु.') return 'other'
    if (u === '{' && D.id === 'preeti') return 'reph'
    if (u === D.eyelash) return 'half'
    if (o === '्') return 'halant'
    if (o.startsWith('्')) return 'joiner'
    if (/^[\u093E-\u094C\u0901-\u0903]/.test(o)) return 'matra'
    if (/^[\u0915-\u0939]/.test(o)) return o.endsWith('्') ? 'half' : 'cons'
    if (/^[\u0904-\u0914]/.test(o)) return 'vowel'
    return /[\u0966-\u096F]/.test(o) ? 'digit' : 'other'
  }

  const entries = (list: string[]): Entry[] => uniq(list).filter(typeable).map((w) => ({ w, n: needs(w) }))
  const DICT = entries([...EARLY_WORDS, ...RARE_WORDS, ...WORDS, ...ADMIN_WORDS, ...D.words])
  const BY_UNIT = new Map<string, Entry[]>()
  for (const e of DICT) for (const u of e.n) { const l = BY_UNIT.get(u); if (l) l.push(e); else BY_UNIT.set(u, [e]) }
  // `learned` only grows, so its size + join counts identify it: cache which dictionary words it allows
  const KNOWN = new Map<string, Entry[]>()
  const joinsOk = (w: string, allowThree: boolean, metJoins: Set<string> | null) => {
    if (!allowThree && THREE_JOIN.test(w)) return false
    if (!metJoins) return true
    const m = w.match(TWO_JOIN)
    return !m || m.every((p) => metJoins.has(p))
  }
  function known(learned: Set<string>, allowThree = true, metJoins: Set<string> | null = null): Entry[] {
    const key = `${learned.size}:${+allowThree}:${metJoins?.size ?? -1}`
    let k = KNOWN.get(key)
    if (!k) KNOWN.set(key, (k = DICT.filter((e) => within(e.n, learned) && joinsOk(e.w, allowThree, metJoins))))
    return k
  }
  const SENT = entries([...GRADED, ...SENTENCES])

  /** Text for `units` that uses nothing outside `learned`. Real words first, made-up ones to fill. */
  class Drill {
    private r: Rng
    private learned: Set<string>
    private allowThree: boolean
    private metJoins: Set<string> | null
    constructor(r: Rng, learned: Set<string>, allowThree = true, metJoins: Set<string> | null = null) {
      this.r = r; this.learned = learned; this.allowThree = allowThree; this.metJoins = metJoins
    }
    private ok(w: string) { return typeable(w) && within(needs(w), this.learned) && joinsOk(w, this.allowThree, this.metJoins) }
    private of(c: Cls, pool: Iterable<string> = this.learned) { return [...pool].filter((u) => cls(u) === c).map(unitText) }

    /** The unit on a carrier letter, so it can be typed on its own. */
    token(u: string): string | null {
      const o = unitText(u), c = cls(u)
      if (c === 'digit' || c === 'other' || c === 'cons' || c === 'vowel') return o
      const cons = [...(u === D.eyelash ? ['य'] : D.carrier ? [D.carrier] : []), 'म', 'प', 'क', 'न', ...this.of('cons')]
      const make = { matra: (x: string) => x + o, halant: (x: string) => x + '्', joiner: (x: string) => x + o, reph: (x: string) => 'र्' + x, half: (x: string) => o + x }[c]
      return cons.map(make).find((w) => typeable(w) && within(needs(w), this.learned) && needs(w).has(u)) ?? null
    }
    /** Made-up but typeable word containing `u`, using only letters from `pool`. */
    word(u: string, pool: Iterable<string> = this.learned): string | null {
      const c = cls(u), o = unitText(u), p = [...pool].filter((x) => this.learned.size < 24 || pool !== this.learned || D.easy.has(x) || cls(x) === 'digit')
      if (c === 'digit') { const d = this.of('digit', p); return [o, ...Array.from({ length: 1 + Math.floor(this.r() * 3) }, () => pick(this.r, d))].join('') }
      let cons = this.of('cons', p), matra = this.of('matra', p).filter((m) => !/[ँंः]/.test(m))
      if (!cons.length) cons = this.of('cons')
      if (u === D.eyelash) cons = ['य']
      if (c === 'other') {
        const num = () => pick(this.r, this.of('digit')) + (this.r() < 0.6 ? pick(this.r, this.of('digit')) : '')
        const canType = (x: string) => [...this.learned].some((l) => unitText(l) === x)
        if (o === '.') return D.id === 'preeti' && this.r() < 0.4 ? 'रु.' + num() : `${num()}.${num()}`
        if (o === 'रु.') return o + num()
        if (o === '%') return num() + '%'
        if (o === '/' || o === '=') return num() + o + num()
        const w = pick(this.r, known(this.learned, this.allowThree, this.metJoins)).w.replace('?', '')
        for (const [a, b] of ['()', '“”', '‘’', '""', "''"]) if ((o === a || o === b) && canType(a) && canType(b)) return a + w + b
        if (o === '-') return `${w}-${w}`
        return w + o
      }
      if (matra.length === 0) matra = ['']
      for (let i = 0; i < 30; i++) {
        const syl = () => pick(this.r, cons) + (this.r() < 0.5 ? pick(this.r, matra) : '')
        const own = c === 'cons' ? o + (this.r() < 0.4 ? pick(this.r, matra) : '') : c === 'vowel' ? o : c === 'matra' ? pick(this.r, cons) + o
          : c === 'half' ? o + pick(this.r, cons) : c === 'reph' ? 'र्' + pick(this.r, cons) : pick(this.r, cons) + o
        const w = c === 'halant' ? syl() + own : c === 'vowel' ? own + syl() : this.r() < 0.5 && c !== 'reph' && c !== 'half' ? own + syl() : syl() + own + (this.r() < 0.4 ? syl() : '')
        if (this.ok(w) && needs(w).has(u)) return w
      }
      return this.token(u)
    }
    /** `n` words that practise `units`; `real` is the share taken from the dictionary. */
    text(units: string[], n: number, real: number): string {
      const dict = new Map(units.map((u) => [u, shuffle(this.r, (BY_UNIT.get(u) ?? []).filter((e) => within(e.n, this.learned) && joinsOk(e.w, this.allowThree, this.metJoins)).map((e) => e.w))]))
      const out: string[] = []
      for (let i = 0; i < n * 3 && out.length < n; i++) {
        const u = units[i % units.length]
        const w = (this.r() < real || D.realOnly.has(u) ? dict.get(u)!.pop() : undefined) ?? this.word(u)
        if (w && w !== out[out.length - 1]) out.push(w)
      }
      return shuffle(this.r, out).join(' ')
    }
    /** Real words only. */
    words(units: string[] | null, n: number): string[] {
      const c = known(this.learned, this.allowThree, this.metJoins).filter((e) => !units || units.some((u) => e.n.has(u)))
      return shuffle(this.r, c).slice(0, n).map((e) => e.w)
    }
  }

  const shown = (us: string[]) => us.map((u) => display(unitText(u))).join(' ')

  /** Everything taught before each "Your weak keys" lesson, for building its text later. */
  const learnedAt = new Map<string, Set<string>>()

  function build(): Stage[] {
    const stages: Stage[] = []
    const learned = new Set<string>()
    let id = 0, groupId = 0, gameNo = 0
    let group: Group = { id: 0, label: '', sub: '' }
    const usedSentences = new Set<string>()
    // joined pairs not met yet, and pairs whose word still needs a letter that comes later
    /** units of the Romanized course that have not been in a real word yet */
    let recent: string[] = []
    let toJoin = D.joins, waiting: [string, string][] = []
    let allowThree = D.id !== 'roman'
    const metJoins = D.id === 'roman' ? new Set<string>() : null

    D.sections.forEach((def: SectionDef, si) => {
      const stage = si + 1, slug = `${D.slug}${stage}`
      const lessons: Lesson[] = []
      const newGroup = (label: string, sub: string) => { group = { id: ++groupId, label, sub } }
      const counts: Record<string, number> = {}
      const add = (kind: Kind, title: string, desc: string, text: string, more: Partial<Lesson> = {}) => {
        if (!text.trim() && !more.game) return
        if (metJoins && (kind === 'new' || kind === 'pattern')) {
          for (const p of text.match(TWO_JOIN) ?? []) metJoins.add(p)
        }
        // key = section + kind + running number, so other sections can change without moving it
        const n = (counts[kind] = (counts[kind] ?? 0) + 1)
        lessons.push({ course: D.id, id: ++id, key: `${slug}.${kind}.${more.units ? more.units.map((u) => [...u].map((c) => c.charCodeAt(0).toString(16)).join('')).join('_') : n}`,
          stage, kind, title, desc, text, keys: [], goalWpm: 5, minAcc: 80, group, ...more })
      }
      const drill = () => new Drill(rngFor((id + 1) * 7), learned, allowThree, metJoins)
      const r = rngFor(1000 + stage)

      const game = (units: string[] | null) => {
        const mode = GAMES[gameNo++ % 3], d = drill()
        const words = uniq([...(units ? d.words(units, 20) : []), ...d.words(null, 14)])
        const items = mode === 'balloon' && units ? uniq([...units.map((u) => d.token(u)).filter((x) => x !== null), ...words.filter((w) => toKeys(w).length <= 6).slice(0, 10)]) : words
        add('game', GAME_NAME[mode], mode === 'fall' ? 'Type the word on each orange to catch it before it hits the ground.'
          : mode === 'balloon' ? 'Type the word on each kite to cut its string before it flies away.' : 'Type fast to reach the Kathmandu gate first.',
        mode === 'race' ? words.slice(0, 14).join(' ') : '', { game: { mode, items, target: mode === 'race' ? 0 : 14, speed: 7 } })
      }
      const dynamic = () => {
        const d = drill()
        add('dynamic', 'Your weak keys', 'Built from the keys you miss most.', d.words(null, 12).join(' '))
        learnedAt.set(lessons[lessons.length - 1].key, new Set(learned))
      }
      const sentences = (n: number, wants?: (e: Entry) => boolean) => {
        const pool = SENT.filter((e) => within(e.n, learned) && joinsOk(e.w, allowThree, metJoins) && !usedSentences.has(e.w) && (!wants || wants(e)))
        const got = shuffle(r, pool).slice(0, n)
        got.forEach((e) => usedSentences.add(e.w))
        return got.map((e) => e.w)
      }

      if (def.type === 'keys') {
        const all: string[] = []
        const label = def.title === 'Numbers' ? 'Numbers' : 'Words'
        const tail = 3 // weak keys, test, game
        const extras: (() => void)[] = []
        const fixed = def.pairs.length * 2 + Math.floor(def.pairs.length / 2) * 2
        def.pairs.forEach((pair, pi) => {
          if (pi % 2 === 0) newGroup(`Unit ${pi / 2 + 1}`, `learn ${shown(def.pairs.slice(pi, pi + 2).flat())}`)
          for (const u of pair) { learned.add(u); for (const c of u) learned.add(c) }
          all.push(...pair)
          const d = drill()
          const [a, b] = pair.map((u) => d.token(u))
          const seq = a && b ? [a, a, a, b, b, b, a, b, a, b, a, a, b, b] : [a, a, a, a, a, a, a, a]
          add('new', `Learn ${shown(pair)}`, 'Meet the new keys.', seq.filter(Boolean).join(' '), { units: pair, keys: pair.map(unitText) })
          add('practice', `Practice ${shown(pair)}`, 'Just the keys you learned, mixed up.', d.text(pair, 12, 0.35), { keys: pair.map(unitText) })
          if (pi % 2 === 1) {
            const four = [...def.pairs[pi - 1], ...pair]
            add('review', `Review ${shown(four)}`, 'No new keys. All of them together.', drill().text(four, 14, 0.5), { keys: four.map(unitText) })
            const w = drill().words(four, 12)
            add('words', `${label} with ${shown(four)}`, `${label} using these keys.`, w.length >= 6 && four.every((u) => w.some((x) => needs(x).has(u))) ? w.join(' ') : drill().text(four, 12, 1), { keys: four.map(unitText) })
          }
        })
        if (def.travel) def.travel.forEach((cols, i) => extras.push(() => {
          const us = [...cols].filter((u) => learned.has(u))
          add('travel', `Travel ${i + 1}: ${us.map((u) => strokeFor(u).code.replace(/Key|Digit/, '')).filter((x) => x.length === 1).join(' ')}`, 'One finger up and down its column, always back to the home row.', drill().text(us, 12, 0.2))
        }))
        if (def.hands) for (const left of [true, false]) extras.push(() => {
          const mine = [...learned].filter((u) => [...u].every((c) => { const s = strokeFor(c); return !s.alt && !s.shift && isLeftHand(s.code) === left && FINGER[s.code] }))
          const pool = new Set(mine), d = drill()
          const real = DICT.filter((e) => within(e.n, pool)).map((e) => e.w)
          const words = uniq([...shuffle(r, real).slice(0, 8), ...mine.map((u) => d.word(u, pool)).filter((w): w is string => !!w && within(needs(w), pool))]).slice(0, 14)
          if (words.length >= 5) add('anchor', `${left ? 'Left' : 'Right'} hand only`, `Rest your ${left ? 'right index finger on J' : 'left index finger on F'} without pressing it. The other hand does all the typing.`, words.join(' '))
        })
        def.tips?.forEach((t) => extras.push(() => { if (within(needs(TIPS[t]), learned)) add('tip', `Typing tip ${t + 1}`, 'Read it while you type it.', TIPS[t]) }))
        newGroup('Build speed', 'words, columns and one-hand practice')
        const want = def.count - tail
        for (const x of extras.slice(0, Math.max(0, want - fixed))) x()
        for (let k = 0; lessons.length < want; k++) {
          const us = def.pairs.length > 1 ? [...def.pairs[k % def.pairs.length], ...def.pairs[(k + 2) % def.pairs.length]] : all
          const lines = k % 2 ? sentences(3, (e) => all.some((u) => e.n.has(u))) : []
          if (lines.length >= 2) add('sentences', 'Sentences', 'Type real sentences.', lines.join(' '))
          else if (k % 3 === 2) add('review', `Review all ${all.length}`, 'Everything in this section.', drill().text(shuffle(r, all), 16, 0.6), { keys: all.map(unitText) })
          else {
            const w = drill().words(us, 14)
            add('words', `${label} with ${shown(us)}`, `${label} using these keys.`, w.length >= 8 ? w.join(' ') : drill().text(us, 14, 0.8), { keys: us.map(unitText) })
          }
        }
        newGroup('Finish', 'section check')
        dynamic()
        add('test', `${def.title} test`, '95% accuracy at the goal speed earns three stars.', drill().text(all.length > 18 ? shuffle(r, all).slice(0, 18) : all, 18, 0.8), { minAcc: 85 })
        game(all)
        stages.push({ id: stage, title: def.title, ne: def.ne, desc: def.desc, keys: uniq(all.map(unitText)), lessons })
      } else if (def.type === 'plan') {
        const all: string[] = []
        let fresh: string[] = [], words = 0
        const show = (us: string[]) => us.map(unitText)
        // joined letters are practised in real words only; made-up joins cannot be read
        const real = (us: string[], share: number) => (us.some((u) => ['halant', 'joiner', 'half'].includes(cls(u))) ? 1 : share)
        for (const s of def.plan) {
          const d = drill()
          if (s[0] === 'unit') newGroup(s[1], s[2])
          else if (s[0] === 'learn') {
            const units = s[1]
            for (const u of units) { learned.add(u); for (const c of u) learned.add(c) }
            all.push(...units); fresh.push(...units); recent.push(...units)
            const one = units.map((u) => d.token(u)!)
            // a sign is the same on every letter, so show it on many
            const signs = units.every((u) => cls(u) === 'matra')
            const n = Math.ceil(9 / units.length)
            const letters = signs ? shuffle(r, [...learned].filter((u) => cls(u) === 'cons' && u.length === 1 && !'<YNQXz'.includes(u))) : []
            const mixed = signs ? Array.from({ length: n * units.length }, (_, k) => unitText(letters[(k + Math.floor(k / units.length)) % letters.length]) + unitText(units[k % units.length]))
              : Array.from({ length: n }, () => shuffle(r, one)).flat()
            add('new', `Learn ${shown(units)}`, 'Meet the new keys.', s[2] ?? [...one.flatMap((x) => Array.from({ length: units.length > 1 ? 2 : 4 }, () => x)), ...mixed].join(' '), { units, keys: show(units) })
          } else if (s[0] === 'mix') {
            add('practice', `Practice ${shown(fresh)}`, 'Just the keys you learned, mixed up.', d.text(shuffle(r, fresh), Math.max(14, fresh.length + 2), real(fresh, 0.5)), { keys: show(fresh) })
            fresh = []
          } else if (s[0] === 'text') {
            if (s[2].startsWith('Three letters joined')) allowThree = true
            add(s[1], s[2], s[3], s[4], { keys: s[5] })
          }
          else if (s[0] === 'words') {
            // a word for each thing learned since the last words, then any others
            const reviewAll = /^(Review|Section|Everyday)/.test(s[1] ?? '')
            const each = reviewAll ? [] : shuffle(r, recent).flatMap((u) => d.words([u], 1)[0] ?? (['digit', 'other'].includes(cls(u)) ? d.word(u) ?? [] : []))
            const want = reviewAll ? 16 : 14
            const list = shuffle(r, uniq([...each, ...d.words(!reviewAll && all.length ? all : null, want)]).slice(0, Math.max(want, each.length)))
            add('words', s[1] ?? `Words ${++words}`, reviewAll ? 'Real Nepali words from everything you have learned so far.' : 'Real words with the letters you know.', list.join(' '))
            // what no word could use yet waits for the next words
            recent = recent.filter((u) => !list.some((w) => needs(w).has(u)))
          }
          else if (s[0] === 'joins') {
            for (const u of s[2]) learned.add(u)
            const ready = (w: string) => within(needs(w), learned)
            const now = toJoin.filter(([p]) => ready(p)), later = waiting.filter(([, w]) => ready(w))
            toJoin = toJoin.filter((x) => !now.includes(x))
            waiting = [...waiting.filter((x) => !later.includes(x)), ...now.filter(([, w]) => !ready(w))]
            // a pair whose word has to wait is typed alone and with a sign; its word follows as soon as it can
            const look = now.filter(([p]) => s[2].includes(toKeys(p)))
            const parts = [...look, ...now.filter((x) => !look.includes(x)), ...later], size = Math.ceil(parts.length / Math.max(1, Math.round(parts.length / 13)))
            const joinDesc = (c: [string, string][]) => {
              const ps = c.map(([p]) => p)
              if (s[1] === 'ग घ ङ' && ps.some((p) => p.startsWith('ङ्'))) return 'ङ has no half-form, so the next letter stacks below it: ङ्क is ङ + / + क, ङ्ग is ङ + / + ग.'
              if (s[1] === 'ट ठ' && ps.some((p) => /^[टठ]्/.test(p))) return 'ट and ठ stack the next letter below them: ट्ट is ट + / + ट, ट्ठ is ट + / + ठ.'
              if (s[1] === 'ड ढ ण' && ps.some((p) => /^[डढ]्/.test(p))) return 'ड and ढ stack the next letter below them: ड्ड is ड + / + ड.'
              if (s[1] === 'द ध न' && ps.some((p) => p.startsWith('द्'))) return 'द tucks the next letter below it in shapes like द्ध (द + / + ध) and द्द (द + / + द).'
              if (s[1] === 'स ह' && ps.some((p) => p.startsWith('ह्'))) return 'ह tucks the next letter inside or below it: ह्न (ह + / + न), ह्य (ह + / + य), ह्र (ह + / + र).'
              if (ps.includes('ज्ञ') && s[1] === 'ज झ ञ') return 'ज + / + ञ makes the special shape ज्ञ. Type the first letter, then /, then the second.'
              if (s[1] === 'श ष' && (ps.includes('क्ष') || ps.includes('श्र'))) return 'क + / + ष makes क्ष and श + / + र makes श्र. Joined letters, then a word that uses them.'
              if (s[1] === 'ल व' && ps.includes('द्व')) return 'द + / + व makes द्व, with व tucked under द. Joined letters, then a word that uses them.'
              return c.some(([, w]) => ready(w)) ? 'Joined letters, then a word that uses them.' : 'Type the first letter, then /, then the second letter to join them.'
            }
            chunk(parts, size).forEach((c, i, l) => add('pattern', `Join ${s[1]}${l.length > 1 ? ` ${i + 1}` : ''}`, joinDesc(c),
              c.map(([p, w], k) => (ready(w) ? `${p} ${w}` : `${p} ${p}${'ािोे'[k % 4]}`)).join(' '), { keys: uniq([...(i ? [] : show(s[2])), ...c.map((x) => x[0])]).slice(0, 2), ...(!i && s[2].length ? { units: s[2] } : {}) }))
          }
          else if (s[0] === 'sentences') add('sentences', 'Sentences', 'Type real sentences.', sentences(s[1]).join(' '))
          else if (s[0] === 'pattern') PATTERNS[s[1]].slice(0, s[2]).forEach(([p, text]) => add('pattern', p, 'Type the ending in one movement.', `${text} ${text}`, { keys: [p] }))
          else if (s[0] === 'tricky') TRICKY[s[1]].slice(0, s[2]).forEach(([f, text]) => add('tricky', f, 'Words that are easy to mix up.', `${text} ${shuffle(r, text.split(' ')).join(' ')}`, { keys: [f], minAcc: 85 }))
          else if (s[0] === 'tip') add('tip', `Typing tip ${s[1] + 1}`, 'Read it while you type it.', TIPS[s[1]])
          else if (s[0] === 'weak') dynamic()
          else {
            // a section that adds no letters or digits is checked with everything learned
            const own = all.some((u) => ['cons', 'vowel', 'digit'].includes(cls(u))) ? all : null
            if (s[0] === 'test') {
              const realWords = own && !own.some((u) => cls(u) === 'digit')
                ? uniq([...d.words(own, 16), ...d.words(null, 22)]).slice(0, 22)
                : []
              const testText = realWords.length >= 12 ? shuffle(r, realWords).join(' ') : own ? d.text(shuffle(r, own).slice(0, 22), 22, real(own, 0.8)) : d.words(null, 24).join(' ')
              add('test', `${def.title} test`, '95% accuracy at the goal speed earns three stars.', testText, { minAcc: 85 })
            } else game(own)
          }
        }
        stages.push({ id: stage, title: def.title, ne: def.ne, desc: def.desc, keys: show(all), lessons })
      } else {
        if (def.type === 'level') {
          const body = def.count - 3
          const isNew = (e: Entry) => def.n !== 3 || [...e.n].some((u) => cls(u) === 'digit')
          for (let i = 0; i < body; i++) {
            if (i % 8 === 0) newGroup(`Set ${i / 8 + 1}`, 'words, then sentences')
            const lines = i % 4 === 0 ? [] : sentences(def.n === 1 ? 2 : 3, isNew)
            if (lines.length >= 2) add('sentences', 'Sentences', 'Type real sentences.', lines.join(' '))
            else if (i % 4 === 2) add('test', `Speed check ${Math.floor(i / 4) + 1}`, 'Go a little faster, stay accurate.', drill().words(null, 18).join(' '), { minAcc: 85 })
            else add('words', 'Words', 'Common Nepali words.', drill().words(null, 14).join(' '))
          }
          newGroup('Finish', 'section check')
          dynamic()
          add('test', `${def.title} test`, '95% accuracy at the goal speed earns three stars.', drill().words(null, 24).join(' '), { minAcc: 85 })
          game(null)
        } else if (def.type === 'pattern') {
          newGroup('Patterns', 'the same endings until they are automatic')
          PATTERNS[def.n].slice(0, def.count).forEach(([p, text]) => add('pattern', p, 'Type the ending in one movement.', `${text} ${text}`, { keys: [p] }))
        } else if (def.type === 'tricky') {
          newGroup('Tricky words', 'look carefully before each word')
          TRICKY[def.n].slice(0, def.count).forEach(([f, text]) => add('tricky', f, 'Words that are easy to mix up.', `${text} ${shuffle(r, text.split(' ')).join(' ')}`, { keys: [f], minAcc: 85 }))
        } else if (def.type === 'passages') {
          LEVELS.forEach((lv, li) => {
            newGroup(`Level ${li + 1}`, lv.title)
            lv.items.slice(0, def.take).forEach((p) => add('passage', p.title, lv.title, p.text, { minAcc: 85 }))
          })
        } else {
          newGroup('Vocabulary', 'office words')
          chunk(shuffle(r, uniq(ADMIN_WORDS).filter(typeable)), 20).slice(0, def.take ? 5 : 8).forEach((ws, i) => add('words', `Office words ${i + 1}`, 'Government and administration vocabulary.', ws.join(' ')))
          for (const [name, sub, list] of [['Letters', 'निवेदन र पत्र', LETTERS], ['Notices', 'सूचना', NOTICES], ['Reports', 'प्रतिवेदन', REPORTS]] as const) {
            newGroup(name, sub)
            list.slice(0, def.take).forEach((p) => add('passage', p.title, 'Office document.', p.text, { minAcc: 88 }))
          }
          newGroup('Mock tests', 'about five minutes at 25 wpm')
          const pool = [...OFFICE_SENTENCES.filter(typeable), ...LETTERS.map((x) => x.text), ...NOTICES.map((x) => x.text)]
          for (let i = 0; lessons.length < def.count; i++) {
            const t: string[] = []
            for (const x of shuffle(r, pool)) { if (toKeys(t.join(' ')).length >= 625) break; t.push(x) }
            add('test', `Mock test ${i + 1}`, 'Exam-length official text. For a timed run with a clock, use the Typing test tab.', t.join(' '), { minAcc: 92 })
          }
        }
        stages.push({ id: stage, title: def.title, ne: def.ne, desc: def.desc, keys: [], lessons })
      }

      // goals rise through each section; new keys start slowly again
      const [lo, hi] = def.goal
      lessons.forEach((l, i) => {
        l.goalWpm = l.kind === 'new' ? 3 : Math.round(lo + ((hi - lo) * i) / Math.max(1, lessons.length - 1))
        if (l.game) l.game.speed = Math.round((6 + (9 * si) / D.sections.length) * 10) / 10
      })
    })
    return stages
  }

  const stages = build()
  const text = (l: Lesson): string => {
    const learned = learnedAt.get(l.key)
    if (l.kind !== 'dynamic' || !learned) return l.text
    const weak = uniq(weakKeys(D.id, learned).map((k) => D.whole[k] ?? k))
    return (weak.length && new Drill(rngFor(Math.floor(Math.random() * 1e6)), learned).text(weak, 14, 0.7)) || l.text
  }
  return { id: D.id, name: D.name, about: D.about, kb: D.kb, stages, lessons: stages.flatMap((s) => s.lessons), text }
}

export const COURSES: Record<CourseId, Course> = {
  roman: makeCourse({
    id: 'roman', name: 'Romanized', about: 'Unicode, typed by sound', kb: ROMAN, slug: 'v', sections: ROMAN_SECTIONS, words: ROMAN_WORDS, joins: JOINS, eyelash: 'r/=', carrier: 'क', realOnly: new Set(['/', 'r/=', '/+']), whole: { '=': 'r/=', '+': '/+' },
    easy: new Set(['k', 'g', 'm', 'r', 't', 's', 'n', 'p', 'b', 'j', 'l', 'a', 'i', 'e', 'I', 'u', 'o']),
  }),
  preeti: makeCourse({
    id: 'preeti', name: 'Preeti', about: 'The old typewriter keys', kb: PREETI, slug: 's', sections: SECTIONS, words: [], joins: [], eyelash: '¥', realOnly: new Set(), whole: {},
    easy: new Set(['s', 'g', 'd', '/', 't', ';', 'n', 'k', 'a', 'h', 'f', 'l', ']', 'L', "'"]),
  }),
}
export const nextLesson = (l: Lesson): Lesson | undefined => COURSES[l.course].lessons[l.id]
