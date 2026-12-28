import { useSyncExternalStore } from 'react'
import { COURSES, type Course } from './curriculum'
import type { CourseId, Layout } from './preeti'
import { currentPath, onRoute } from './route'

// Which course is being learned. A lesson's address decides while it is open; everywhere else
// (typing test, keyboard page, profile) it is the course used last. New visitors start with Romanized.
const KEY = 'ntc.lastcourse'
let chosen: CourseId = localStorage.getItem(KEY) === 'preeti' ? 'preeti' : 'roman'
const subs = new Set<() => void>()

export function chooseCourse(id: CourseId) {
  if (id === chosen) return
  chosen = id
  localStorage.setItem(KEY, id)
  subs.forEach((f) => f())
}
/** /lesson/5 is a Preeti lesson, /roman/lesson/5 a Romanized one. */
export function lessonAt(path: string): { course: CourseId; id: number } | null {
  const m = path.match(/^(\/roman)?\/lesson\/(\d+)$/)
  return m && { course: m[1] ? 'roman' : 'preeti', id: Number(m[2]) }
}
export const lessonPath = (course: CourseId, id: number) => `${course === 'roman' ? '/roman' : ''}/lesson/${id}`

const now = (): CourseId => lessonAt(currentPath())?.course ?? chosen
export const course = (): Course => COURSES[now()]
/** The keyboard in use. Screens are rebuilt when the course changes, so it can be read anywhere. */
export const kbd = (): Layout => course().kb
export const useCourse = (): Course => COURSES[useSyncExternalStore((f) => {
  subs.add(f)
  const off = onRoute(f)
  return () => { subs.delete(f); off() }
}, now)]
