import { COURSES } from './curriculum.ts'
import { streak, type Log } from './profile.ts'
import type { Progress } from './storage.ts'
import type { TestRecord } from './testing.ts'

export interface Learner { progress: Progress; tests: TestRecord[]; log: Log }
export interface Badge {
  id: string
  title: string
  ne: string
  /** how to earn it */
  how: string
  /** said when it is earned */
  won: string
  goal: number
  unit: string
  value: (l: Learner) => number
}
export interface BadgeGroup { id: string; title: string; note: string; badges: Badge[] }

const passed = (l: Learner, keys: string[]) => keys.filter((k) => l.progress[k]?.stars > 0).length
const { stages: STAGES, lessons: LESSONS } = COURSES.preeti, ROMAN = COURSES.roman
const keysOf = (...sections: number[]) => sections.flatMap((n) => STAGES[n - 1].lessons.map((x) => x.key))
const ALL = LESSONS.map((l) => l.key)
const ROMAN_ALL = ROMAN.lessons.map((l) => l.key)
const MOCK = [...STAGES[20].lessons, ...ROMAN.stages[ROMAN.stages.length - 1].lessons].filter((l) => l.kind === 'test').map((l) => l.key)
const wpm = (l: Learner) => Object.values(l.progress).reduce((a, r) => Math.max(a, r.wpm), 0)
const three = (l: Learner) => Object.values(l.progress).filter((r) => r.stars === 3).length
const won = (mode: string) => {
  const keys = [...LESSONS, ...ROMAN.lessons].filter((x) => x.game?.mode === mode).map((x) => x.key)
  return (l: Learner) => +keys.some((k) => l.progress[k]?.stars === 3)
}
const b = (id: string, title: string, ne: string, how: string, wonText: string, goal: number, unit: string, value: Badge['value']): Badge =>
  ({ id, title, ne, how, won: wonText, goal, unit, value })
const course = (id: string, title: string, ne: string, how: string, wonText: string, keys: string[], goal = keys.length) =>
  b(id, title, ne, how, wonText, goal, 'lessons', (l) => passed(l, keys))
const speed = (id: string, title: string, ne: string, n: number) => b(id, title, ne, `Type at ${n} wpm`, `You typed at ${n} wpm.`, n, 'wpm', wpm)
const days = (id: string, title: string, ne: string, n: number) => b(id, title, ne, `Practise ${n} days in a row`, `You practised ${n} days in a row.`, n, 'days', (l) => streak(l.log))

export const BADGE_GROUPS: BadgeGroup[] = [
  { id: 'course', title: 'Course', note: 'Lessons you have passed', badges: [
    course('step', 'First step', 'पहिलो पाइला', 'Pass your first lesson', 'You passed your first lesson.', [...ALL, ...ROMAN_ALL], 1),
    course('home', 'Home row', 'घर', 'Finish the Home row section', 'You finished the Home row section.', keysOf(1)),
    course('rows', 'Three rows', 'तीन लाइन', 'Finish the first three sections', 'You know all three letter rows.', keysOf(1, 2, 3)),
    course('shift', 'Shift master', 'सिफ्ट', 'Finish the Shift key section', 'You finished the Shift key section.', keysOf(8)),
    course('half', 'Halfway', 'आधा बाटो', `Pass ${Math.ceil(ALL.length / 2)} Preeti lessons`, 'You are halfway through the Preeti course.', ALL, Math.ceil(ALL.length / 2)),
    course('peak', 'Sagarmatha', 'सगरमाथा', `Pass all ${ALL.length} Preeti lessons`, 'You passed every lesson in the Preeti course.', ALL),
    course('sound', 'By ear', 'आवाज', 'Finish the first four Romanized sections', 'You know every Romanized letter.', ROMAN.stages.slice(0, 4).flatMap((s) => s.lessons.map((l) => l.key))),
    course('fish', 'Machhapuchhre', 'माछापुच्छ्रे', `Pass all ${ROMAN_ALL.length} Romanized lessons`, 'You passed every lesson in the Romanized course.', ROMAN_ALL),
  ] },
  { id: 'speed', title: 'Speed', note: 'Best speed in any lesson', badges: [
    speed('rick', 'Rickshaw', 'रिक्सा', 10), speed('tempo', 'Tempo', 'टेम्पो', 20), speed('bus', 'Microbus', 'माइक्रोबस', 30), speed('plane', 'Aeroplane', 'हवाईजहाज', 45),
  ] },
  { id: 'accuracy', title: 'Accuracy', note: 'Careful, clean typing', badges: [
    b('target', 'Perfect', 'शतप्रतिशत', 'Pass a lesson with no mistakes', 'You passed a lesson with no mistakes.', 1, 'lessons', (l) => l.log.clean.length),
    b('topi', 'Dhaka weave', 'ढाका', 'Pass 10 lessons with no mistakes', 'You passed 10 lessons with no mistakes.', 10, 'lessons', (l) => l.log.clean.length),
    b('stars', 'Star catcher', 'तीन तारा', 'Get 3 stars in 50 lessons', 'You have 3 stars in 50 lessons.', 50, 'lessons', three),
    b('mala', 'Marigold mala', 'सयपत्री माला', 'Get 3 stars in 200 lessons', 'You have 3 stars in 200 lessons.', 200, 'lessons', three),
  ] },
  { id: 'habit', title: 'Practice habit', note: 'Coming back matters most', badges: [
    days('tea3', 'Three in a row', 'लगातार तीन दिन', 3), days('week', 'Full week', 'पूरा हप्ता', 7), days('month', 'Full moon', 'पूरा महिना', 30),
    b('tea', 'Morning tea', 'बिहानी चिया', 'Practise before 7 in the morning', 'You practised before 7 in the morning.', 1, 'mornings', (l) => +l.log.early),
  ] },
  { id: 'tests', title: 'Tests and games', note: 'Lok Sewa practice and the three games', badges: [
    b('paper', 'First test', 'पहिलो परीक्षा', 'Finish a typing test', 'You finished your first typing test.', 1, 'tests', (l) => l.tests.length),
    b('passed', 'Exam ready', 'परीक्षा तयार', 'Reach 25 wpm in a 5-minute test', 'You reached 25 wpm in a full 5-minute test.', 25, 'wpm', (l) => l.tests.reduce((a, t) => (t.minutes >= 5 ? Math.max(a, t.net) : a), 0)),
    b('stamp', 'Office stamp', 'कार्यालय छाप', 'Pass 5 Lok Sewa mock tests', 'You passed 5 Lok Sewa mock tests.', 5, 'tests', (l) => passed(l, MOCK)),
    b('balloon', 'Kite cutter', 'चङ्गा चेट', 'Win Kite Fight without losing a life', 'You won Kite Fight without losing a life.', 1, 'wins', won('balloon')),
    b('falling', 'Full doko', 'भरिएको डोको', 'Win Orange Picking without losing a life', 'You won Orange Picking without losing a life.', 1, 'wins', won('fall')),
    b('race', 'Race winner', 'दौड विजेता', 'Come first in a Road Race', 'You came first in the Road Race.', 1, 'wins', won('race')),
  ] },
]
export const BADGES = BADGE_GROUPS.flatMap((g) => g.badges)
export const groupOf = (b: Badge) => BADGE_GROUPS.find((g) => g.badges.includes(b))!
/** Badges whose goal is met but which have not been handed out yet. */
export const newlyWon = (l: Learner) => BADGES.filter((x) => !(x.id in l.log.badges) && x.value(l) >= x.goal)
