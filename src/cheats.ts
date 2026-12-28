import { EN_LABEL, strokeFor } from './layout.ts'
import { ROMAN } from './roman.ts'

// What the Romanized cheat sheet lists. The keys are worked out from the layout, so they cannot be wrong.
export interface Cheat { text: string; keys: string }
const list = (s: string): Cheat[] => s.split(' ').map((text) => ({ text, keys: ROMAN.toKeys(text) }))

export const CONSONANTS = list('क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह')
export const VOWELS = list('अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः')
/** The same vowels as signs, in the same order. */
export const SIGNS = list('क का कि की कु कू कृ के कै को कौ कं कः')
export const JOINED = list('क्ष त्र ज्ञ श्र त्त द्ध द्व द्य')
export const CHEAT_WORDS = list('नेपाल कृपया डाँडा कर्म प्रधान ब्रह्मा र्\u200dयाल श्रीमान्\u200cको')

/** Letters whose key says nothing about their sound, so they have to be memorised. */
export const ODD: ReadonlySet<string> = new Set('टठडढउऊइईएऐअऋषङ्')

/** "Shift + K" */
export const pressName = (ch: string) => {
  const { code, shift } = strokeFor(ch)
  return `${shift ? 'Shift + ' : ''}${EN_LABEL(code)}`
}
