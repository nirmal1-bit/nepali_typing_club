// The course outline, following TypingClub's "Typing Jungle": rows first, then levels of
// real text broken up by common patterns and tricky words, numbers, symbols and passages.
// A unit is the Preeti characters typed for one new key ("s"), letter ("km" = फ) or Alt code ("ª" = ङ).

interface Base { title: string; ne: string; desc: string; count: number; goal: [number, number]; /** use only this many of each set of passages or documents */ take?: number }
export type SectionDef = Base & (
  | { type: 'keys'; pairs: string[][]; hands?: boolean; travel?: string[]; tips?: number[] }
  | { type: 'level' | 'pattern' | 'tricky'; n: number }
  | { type: 'passages' | 'loksewa' }
  | { type: 'plan'; plan: Step[] }
)
/** One lesson, or several, of a section that is written out by hand (the Romanized course). */
export type Step =
  | [kind: 'unit', label: string, sub: string]
  /** meet new units, on their own or in the given text */
  | [kind: 'learn', units: string[], text?: string]
  /** practise everything learned since the last mix */
  | [kind: 'mix']
  | [kind: 'text', as: 'pattern' | 'review', title: string, desc: string, text: string, keys: string[]]
  /** every joined form these letters make with the letters learned so far; `units` are the ones with a new look */
  | [kind: 'joins', letters: string, units: string[]]
  | [kind: 'words', title?: string]
  | [kind: 'sentences', n: number]
  | [kind: 'pattern' | 'tricky', list: number, n: number]
  | [kind: 'tip', n: number]
  | [kind: 'weak' | 'test' | 'game']

export const SECTIONS: SectionDef[] = [
  { type: 'keys', title: 'Home row', ne: 'बीचको लाइन', count: 26, goal: [3, 10], hands: true, desc: 'Rest your fingers on A S D F and J K L ; and learn the letters under them.',
    pairs: [['f', 'j'], ['k', 'd'], ['s', 'l'], ['a', ';'], ['g', 'h'], ["'"]] },
  { type: 'keys', title: 'Top row', ne: 'माथिल्लो लाइन', count: 34, goal: [3, 10], hands: true, desc: 'Reach up from the home row, then come back.',
    travel: ['frj', 'deki', 'swlo', 'aq;p', 'gthy', "'[]"],
    pairs: [['r', 'u'], ['e', 'i'], ['w', 'o'], ['q', 'y'], ['p', 't'], ['[', ']'], ['f]', '\\']] },
  { type: 'keys', title: 'Bottom row', ne: 'तल्लो लाइन', count: 36, goal: [3, 10], hands: true, desc: 'Curl your fingers down to the bottom row. फ is typed with K then M.',
    travel: ['frv', 'dec', 'swx', 'aqz', 'gtb', 'hyn', 'ju', ';p/'],
    pairs: [['v', 'km'], ['c', ','], ['z', '/'], ['b', 'n'], ['x', '.']] },
  { type: 'keys', title: 'Number-row letters', ne: 'नम्बर लाइनका अक्षर', count: 28, goal: [4, 11], desc: 'छ घ ट ठ ड ढ ज्ञ द्द द्ध ञ and half ण् live on the number row.',
    travel: ['3de', '5fr', '6yh', '8ik', '9ol'],
    pairs: [['5', '3'], ['6', '7'], ['8', '9'], ['0', '`'], ['1', '4'], ['2']] },
  { type: 'keys', title: 'Letters made of 2 or 3 keys', ne: 'जोडेर बन्ने अक्षर', count: 24, goal: [5, 12], desc: 'आ = C then F, ण = 0 then F, झ = E then M, and others.',
    pairs: [['cf', '0f'], ['if', 'em'], ['pm', 'cf]']] },
  { type: 'level', title: 'Basic level 1', ne: 'सरल वाक्य', count: 36, goal: [8, 14], n: 1, desc: 'Simple words and sentences without Shift.' },
  { type: 'tricky', title: 'Tricky words 1', ne: 'अलमलिने शब्द १', count: 10, goal: [10, 14], n: 0, desc: 'ि before its letter, न and ण, श ष स.' },
  { type: 'keys', title: 'Shift key', ne: 'सिफ्ट', count: 56, goal: [5, 14], desc: 'Hold Shift with the opposite hand for half letters, long vowels and signs.', tips: [0, 1, 2, 3],
    pairs: [['L', '"'], ['}', 'F'], ['+', 'f}'], ['G', 'D'], ['S', 'K'], ['T', 'H'], [':', 'N'], ['A', 'J'], ['R', 'E'], ['W', 'U'], ['Y', 'V'], ['Z', 'X'],
      ['O', 'P'], ['C', 'M'], ['P]', 'cf}'], ['~', '<']] },
  { type: 'keys', title: 'Conjuncts and र forms', ne: 'संयुक्त अक्षर', count: 24, goal: [6, 15], desc: 'र् over a letter, ्र under it, रु श्र क्ष क्त क्र त्त द्य.',
    pairs: [['{', '|'], ['O{', '?'], ['If', 'I'], ['Qm', 'qm'], ['Q', 'B'], ['>']] },
  { type: 'pattern', title: 'Common patterns 1', ne: 'बारम्बार आउने अंश १', count: 12, goal: [11, 17], n: 0, desc: 'Endings that appear in almost every sentence: को मा ले लाई बाट.' },
  { type: 'level', title: 'Basic level 2', ne: 'पूरा वाक्य', count: 32, goal: [12, 20], n: 2, desc: 'Full sentences with every letter so far.' },
  { type: 'tricky', title: 'Tricky words 2', ne: 'अलमलिने शब्द २', count: 10, goal: [14, 20], n: 1, desc: 'Short and long vowels: ि ी, ु ू, े ै, ो ौ.' },
  { type: 'keys', title: 'Numbers', ne: 'अङ्क', count: 28, goal: [5, 16], desc: 'Shift + number row gives १ to ०. Dates, amounts and section numbers.',
    pairs: [['$', '&'], ['#', '*'], ['@', '('], ['!', ')'], ['%', '^'], ['=']] },
  { type: 'pattern', title: 'Common patterns 2', ne: 'बारम्बार आउने अंश २', count: 12, goal: [15, 21], n: 1, desc: 'Verb endings: नुहुन्छ नुभयो एको नुपर्छ.' },
  { type: 'level', title: 'Basic level 3', ne: 'अङ्कसहितका वाक्य', count: 30, goal: [16, 24], n: 3, desc: 'Sentences with numbers, dates and money.' },
  { type: 'keys', title: 'Alt codes', ne: 'अल्ट कोड', count: 33, goal: [5, 15], desc: 'Hold Alt and type four digits on the number pad: ङ ङ्ग ङ्क ट्ट द्व द्र रू.',
    pairs: [['ª', 'Ë'], ['Í', 'Î'], ['‹', '›'], ['«', '¿'], ['å', '§'], ['¶', 'Ý'], ['•', 'ß'], ['Å', '£'], ['‰', 'ˆ'], ['¥']] },
  { type: 'keys', title: 'Symbols', ne: 'चिह्न', count: 21, goal: [6, 15], desc: 'Brackets on the - key, and Alt codes for ; ! % / = - and quotation marks.',
    pairs: [['-', '_'], ['Ù', 'Û'], ['Ü', '÷'], ['æ', 'Æ'], ['…', 'Ú'], ['Ö', '–']] },
  { type: 'pattern', title: 'Common patterns 3', ne: 'कार्यालयका वाक्यांश', count: 12, goal: [18, 25], n: 2, desc: 'Phrases used in office letters.' },
  { type: 'tricky', title: 'Tricky words 3', ne: 'अलमलिने शब्द ३', count: 10, goal: [18, 25], n: 2, desc: 'Office words that are often misspelled.' },
  { type: 'passages', title: 'Advanced levels 1 to 8', ne: 'अनुच्छेद', count: 160, goal: [24, 45], desc: 'Short passages: daily life, geography, culture, history, science, computers, government, economy.' },
  { type: 'loksewa', title: 'Lok Sewa practice', ne: 'लोक सेवा अभ्यास', count: 40, goal: [25, 30], desc: 'Office vocabulary, letters, notices, reports and five-minute mock tests.' },
]
