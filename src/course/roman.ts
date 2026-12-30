import type { SectionDef, Step } from './sections.ts'

// The Romanized course, a few letters at a time. For each pair of letters (three where a nasal
// belongs with them): the letters, then every vowel sign on them, then every joined form they make
// with the letters learned so far, then words. Only then the next pair.

/** Every pair of joined letters that everyday Nepali uses, each inside a word. [first letters, words] */
export const JOINED_PAIRS: [letters: string, words: string][] = [
  ['क ख', 'सिक्का सुक्खा सक्छ भक्त सक्दा सिक्नु सक्यो चक्र एक्लो पक्ष अक्सिजन राख्छ अख्तियार राख्दा लेख्नु मुख्य बाख्रा'],
  ['ग घ ङ', 'लाग्छ लाग्दा पुग्नु भाग्य ग्रह अग्लो ऋग्वेद विघ्न घ्यू शीघ्र अङ्क शङ्ख रङ्ग सङ्घ मङ्सिर'],
  ['च छ ज झ ञ', 'बच्चा इच्छा नाच्नु ओछ्यान ज्ञान खोज्नु राज्य बुझ्छ बुझ्दै बुझ्नु झ्याल मञ्च सञ्जाल'],
  ['ट ठ', 'खुट्किलो छुट्छ पट्टी चिट्ठी भेट्नु छुट्याउनु ट्रक उठ्छ मठ्ठा उठ्नु'],
  ['ड ढ ण', 'उड्छ अड्डा हिँड्दै उड्नु पढ्छ पढ्दै पढ्नु बढ्यो घण्टा दण्ड'],
  ['त थ', 'भत्किनु सत्ता जित्दा पत्नी उत्पादन आत्मा सत्य पत्र नेतृत्व उत्सव तथ्य पृथ्वी'],
  ['द ध', 'उद्घाटन गद्दा युद्ध पद्म पद्य समुद्र द्वार ध्यान ध्रुव ध्वनि'],
  ['न', 'भन्छ इन्जिन इन्टरनेट झन्डा शान्त हुन्थे बन्द सन्धि अन्न जन्म न्याय समन्वय भान्सा'],
  ['प फ', 'रोप्छ हप्ता रोप्नु टिप्पणी प्याज प्रेम प्लास्टिक सफ्टवेयर मुफ्त आफ्नो फ्याउरो'],
  ['ब भ व', 'शब्द उपलब्ध सुब्बा ब्याज जिब्रो सभ्य भ्रम व्यक्ति व्रत'],
  ['म', 'चम्किनु चम्चा घुम्छ सम्झना कम्ती घुम्दा कम्पन कम्बल गम्भीर जम्मा म्याद हाम्रो जुम्ला सम्हाल्नु'],
  ['र', 'अर्को बर्खा मार्ग खर्च पर्छ दर्जन किबोर्ड निर्णय दर्ता अर्थ गर्दा प्रतिस्पर्धा गर्नु'],
  ['र', 'सर्प मार्फत कार्बन निर्भर धर्म सूर्य अन्तर्राष्ट्रिय दुर्लभ पर्व पारदर्शी वर्ष कुर्सी'],
  ['ल', 'शुल्क हाल्छ गल्ती खेल्दा बोल्नु कल्पना डल्फिन मूल्य जिल्ला ल्होसार'],
  ['श ष', 'पश्चिम प्रश्न श्याम आश्रम विश्व आविष्कार स्पष्ट पृष्ठ कृष्ण पुष्प भविष्य'],
  ['स ह', 'स्कुल बस्छ मास्टर कस्तो स्थान बस्नु अस्पताल तस्बिर स्याउ तेस्रो स्वाद चिह्न बाह्य गाह्रो आह्वान'],
]
export const JOINED_THREE: string[] = [
  'लक्ष्मी लक्ष्य पङ्क्ति सङ्क्षेप सङ्ख्या अङ्ग्रेज माछापुच्छ्रे तत्त्व कन्ट्रोल अन्त्य यन्त्र हुन्थ्यो केन्द्र द्वन्द्व',
  'पन्ध्र सम्झ्नु सम्झ्यो कम्प्युटर अर्घ्य सामर्थ्य आर्द्रता ईर्ष्या सुल्झ्यो राष्ट्र स्क्यान शास्त्री स्वास्थ्य स्प्रेडसिट',
]
/** The joins inside a word that start with one of `letters` and have at least `n` consonants. */
export const joinsIn = (word: string, letters = 'क-ह', n = 2) => word.match(new RegExp(`[${letters}](?:्[क-ह]){${n - 1},}`, 'g')) ?? []
/** Every joined pair with the word that shows it. */
export const JOINS: [pair: string, word: string][] = JOINED_PAIRS.flatMap(([letters, words]) =>
  words.split(' ').map((w): [string, string] => [joinsIn(w, letters.replaceAll(' ', ''))[0]!, w]))
const three = (words: string, i: number): Step =>
  ['text', 'pattern', `Three letters joined ${i + 1}`, 'The same rule once more: two ् in a row.', words.split(' ').map((w) => `${joinsIn(w, undefined, 3)[0]} ${w}`).join(' '), [i ? 'ष्ट्र' : 'न्त्र']]

const LETTERS = 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह'
const VOWELS = 'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ'
const SIGNS = ['', 'ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै', 'ो', 'ौ', 'ं', 'ः']
/** Everything about a few letters, start to finish. `look` are the joined forms with a new look. */
const letters = (all: string, keys: string[], sub: string, look: string[] = [], ...first: string[][]): Step[] => {
  const each = all.split(' ')
  return [
    ['unit', all, sub], ['learn', keys], ['mix'],
    ['text', 'pattern', `${all} with every sign`, 'The letter, then all its signs.', each.map((l) => SIGNS.map((s) => l + s).join(' ')).join(' '), each.map((l) => `${l}ा`)],
    ...first.flatMap((u): Step[] => [['learn', u], ['mix']]), ['joins', all, look],
    ['words', `Words with ${all}`], ['words', `More words with ${all}`], ['words', 'Review all words'],
  ]
}
const FINISH: Step[] = [['unit', 'Finish', 'section check'], ['words', 'Section word review'], ['weak'], ['test'], ['game']]
const CHECK: Step[] = [['unit', 'Finish', 'section check'], ['words', 'Section word review'], ['weak'], ['test'], ['game']]

/** The first letters allow few words, so these fill their lessons. */
const EARLY = 'काका काकी काख काखी खाका खोकी खै कोको काकाको काकीको काखको के को कि की कोख कोखा खोका खाकी काँख खोकीको खाकाको काकाका काकीका काग कागको कागका खग खगको गङ्गा गङ्गाको गङ्गाका घोङ्गी घोङ्गीको घोका उखु उखुको घाउ घाउको गाईको आगोको आँखाको अङ्कको गाउँको गाउँका घिउको काँचो चोखो कच्चा छेउ छेउको चाख चोखोको काँचोको चाखको कच्चाको'.split(' ')

export const ROMAN_SECTIONS: SectionDef[] = [
  { type: 'plan', title: 'क ख ग घ ङ', ne: 'क वर्ग', count: 31, goal: [5, 12], desc: 'क and ख first, with every sign and every joined form. Then ग घ ङ the same way.', plan: [
    ['unit', 'क ख', 'the letters and their signs'],
    ['learn', ['k', 'K']], ['mix'], ['learn', ['a']], ['mix'], ['learn', ['i', 'I']], ['mix'], ['learn', ['u', 'U']], ['mix'],
    ['learn', ['R', 'e', 'E']], ['mix'], ['learn', ['o', 'w']], ['mix'], ['learn', ['M', ':', 'V']], ['mix'],
    ['text', 'pattern', 'क ख with every sign', 'The letter, then all its signs.', ['क', 'ख'].map((l) => SIGNS.map((x) => l + x).join(' ')).join(' '), ['का', 'खा']],
    ['learn', ['/'], 'क्क क्क क्क क्ख क्ख क्ख क्क क्ख क्का क्खा क्कि क्खु क्को क्खे'], ['mix'],
    ['words', 'Words with क ख'], ['words', 'More words with क ख'], ['words', 'Review क ख words'],
    ...letters('ग घ ङ', ['g', 'G', '<'], 'signs, joined forms, words'), ...CHECK] },
  { type: 'plan', title: 'Vowels', ne: 'स्वर', count: 17, goal: [6, 13], desc: 'Vowels that stand alone. Most do not match their English key, so take your time: अ is Shift + H, उ is F.', plan: [
    ['unit', 'अ to ऊ', 'अ आ इ ई उ ऊ'], ['learn', ['H', 'A']], ['mix'], ['learn', ['[', '{']], ['mix'], ['learn', ['f', 'F']], ['mix'],
    ['unit', 'ऋ to औ', 'ऋ ए ऐ ओ औ'], ['learn', [']', '}']], ['mix'], ['learn', ['O', 'W', 'Z']], ['mix'],
    ['text', 'review', 'All vowels in order', 'अ to औ.', `${VOWELS} ${VOWELS} ${VOWELS} ${VOWELS}`, ['अ', 'औ']],
    ['words', 'Words with vowels'], ['words', 'More words with vowels'], ['words', 'Review all words'], ['weak'], ['test'], ['game']] },
  { type: 'plan', title: 'च छ ज झ ञ', ne: 'च वर्ग', count: 18, goal: [6, 14], desc: 'च and छ, then ज झ ञ. ज and ञ join to make ज्ञ.', plan: [
    ...letters('च छ', ['c', 'C'], 'signs, joined forms, words'), ...letters('ज झ ञ', ['j', 'J', 'Y'], 'signs, ज्ञ, joined forms, words', ['j/Y']), ...CHECK] },
  { type: 'plan', title: 'ट ठ ड ढ ण', ne: 'ट वर्ग', count: 18, goal: [7, 15], desc: 'ट is Q and ड is X, so these need a little more care.', plan: [
    ...letters('ट ठ', ['q', 'Q'], 'signs, joined forms, words'), ...letters('ड ढ ण', ['x', 'X', 'N'], 'signs, joined forms, words'), ...CHECK] },
  { type: 'plan', title: 'त थ द ध न', ne: 'त वर्ग', count: 20, goal: [7, 15], desc: 'त and थ, then द ध न. New shapes: त्त and द्ध.', plan: [
    ...letters('त थ', ['t', 'T'], 'signs, त्त, joined forms, words', ['t/t']), ...letters('द ध न', ['d', 'D', 'n'], 'signs, द्ध, joined forms, words', ['d/D']), ...CHECK] },
  { type: 'plan', title: 'प फ ब भ म', ne: 'प वर्ग', count: 19, goal: [8, 16], desc: 'प and फ, then ब भ म.', plan: [
    ...letters('प फ', ['p', 'P'], 'signs, joined forms, words'), ...letters('ब भ म', ['b', 'B', 'm'], 'signs, joined forms, words'), ...CHECK] },
  { type: 'plan', title: 'य र ल व', ne: 'य र ल व', count: 27, goal: [8, 17], desc: 'These four join with almost every letter: र् on top, ्र below, and त्र द्य द्व.', plan: [
    ...letters('य र', ['y', 'r'], 'signs, र् and ्र, त्र, joined forms, words', [], ['r/', '/r'], ['t/r', 'd/y']), ...letters('ल व', ['l', 'v'], 'signs, द्व, joined forms, words', ['d/v']), ...CHECK] },
  { type: 'plan', title: 'श ष स ह', ne: 'श ष स ह', count: 22, goal: [9, 18], desc: 'The last four letters, with क्ष and श्र.', plan: [
    ...letters('श ष', ['S', 'z'], 'signs, क्ष and श्र, joined forms, words', ['k/z', 'S/r']), ...letters('स ह', ['s', 'h'], 'signs, joined forms, words'), ...CHECK] },
  { type: 'plan', title: 'All letters together', ne: 'सबै अक्षर', count: 21, goal: [10, 19], desc: 'क to ह in one go, joins of three letters, and your first sentences.', plan: [
    ['unit', 'All 33 letters', 'क to ह'], ['text', 'review', 'All letters in order', 'क to ह, the way you learned it at school.', `${LETTERS} ${LETTERS}`, ['क', 'ह']],
    ['words', 'Words with every letter'], ['words', 'Everyday words 1'], ['words', 'Everyday words 2'], ['words', 'Everyday words 3'],
    ['unit', 'Longer joins', 'three letters, and the two joiner keys'], ...JOINED_THREE.map(three), ['learn', ['r/=', '/+']], ['mix'], ['words', 'Words with joiners'],
    ['unit', 'First sentences', '। , and ?'], ['learn', ['.', ',', '?']], ['mix'], ['sentences', 3], ['sentences', 3], ['sentences', 3], ['sentences', 3], ['sentences', 3], ...FINISH] },
  { type: 'plan', title: 'Words and sentences', ne: 'शब्द र वाक्य', count: 32, goal: [13, 24], desc: 'Common endings, real sentences and the words people mix up.', plan: [
    ['unit', 'Common endings', 'को मा ले लाई बाट'], ['pattern', 0, 5], ['words', 'Everyday words 4'], ['words', 'Everyday words 5'], ['sentences', 3], ['sentences', 3], ['sentences', 3], ['sentences', 3],
    ['unit', 'Verb endings', 'नुहुन्छ नुभयो एको'], ['pattern', 1, 5], ['words', 'Everyday words 6'], ['words', 'Everyday words 7'], ['sentences', 3], ['sentences', 3], ['sentences', 3], ['sentences', 3],
    ['unit', 'Easy to mix up', 'look carefully before each word'], ['tricky', 1, 3], ['tricky', 2, 2], ['tip', 0], ...CHECK] },
  { type: 'plan', title: 'Numbers and symbols', ne: 'अङ्क र चिह्न', count: 21, goal: [10, 22], desc: 'The number keys type १ to ० without Shift. Shift + 4 types रु. in one press.', plan: [
    ['unit', 'Numbers', '१ to ०'], ['learn', ['1', '2', '3']], ['mix'], ['learn', ['4', '5', '6']], ['mix'], ['learn', ['7', '8', '9', '0']], ['mix'],
    ['unit', 'Symbols', 'mostly the same as English'], ['learn', ['$', '>', '%']], ['mix'], ['learn', ['-', '^', '!']], ['mix'], ['learn', ['(', ')']], ['mix'], ['learn', ['"', "'"]], ['mix'], ['words'], ['words', 'Review all words'], ['words', 'Everyday words 8'], ...FINISH] },
  { type: 'passages', title: 'Passages', ne: 'अनुच्छेद', count: 16, take: 2, goal: [22, 32], desc: 'Short passages: daily life, geography, culture, history, science, government.' },
  { type: 'loksewa', title: 'Lok Sewa practice', ne: 'लोक सेवा अभ्यास', count: 19, take: 2, goal: [25, 30], desc: 'Office vocabulary, letters, notices, reports and five-minute mock tests.' },
]

/** Words only this course has. The last ones need the two joiner keys: ZWNJ (\u200c) keeps the ् showing instead of joining. */
export const ROMAN_WORDS = [
  ...EARLY, ...JOINS.map((x) => x[1]),
  'गर्\u200dयो', 'पर्\u200dयो', 'भर्\u200dयो', 'मार्\u200dयो', 'सार्\u200dयो', 'छर्\u200dयो', 'झर्\u200dयो', 'गराउनुपर्\u200dयो',
  'श्रीमान्\u200cको', 'श्रीमान्\u200cले', 'श्रीमान्\u200cलाई', 'भगवान्\u200cको', 'भगवान्\u200cले', 'विद्वान्\u200cको', 'विद्वान्\u200cले', 'जगत्\u200cमा', 'संसद्\u200cमा', 'परिषद्\u200cको', 'परिषद्\u200cले',
]
