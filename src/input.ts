import { useSyncExternalStore } from 'react'
import { CHARS, fromAlt } from './layout'

// Keyboard events -> the English character of the key, including Windows-style Alt codes for Preeti:
// hold Alt, type the digits on the number pad, release Alt.

let buf = ''
const subs = new Set<() => void>()
const setBuf = (v: string) => { if (v !== buf) { buf = v; subs.forEach((f) => f()) } }
/** Digits typed so far while Alt is held (for the on-screen number pad). */
export const useAltBuffer = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => buf)

/** Calls `onChar` for each key typed. An unknown Alt code arrives as "" so it counts as wrong. */
export function listenTyping(onChar: (ch: string, code: string) => void): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.key === 'Alt') { e.preventDefault(); if (!e.repeat) setBuf(''); return }
    if (e.ctrlKey || e.metaKey) return
    if (e.altKey) {
      const d = e.code.match(/^Numpad(\d)$/)
      if (d) { e.preventDefault(); if (!e.repeat) setBuf((buf + d[1]).slice(-4)) }
      return
    }
    if (e.key === 'Tab') { e.preventDefault(); return }
    const pair = CHARS[e.code]
    if (!pair) return
    e.preventDefault()
    onChar(pair[e.shiftKey ? 1 : 0], e.code)
  }
  const up = (e: KeyboardEvent) => {
    if (e.key !== 'Alt' || !buf) return
    e.preventDefault()
    const ch = fromAlt(buf) ?? ''
    setBuf('')
    onChar(ch, 'Alt')
  }
  const blur = () => setBuf('')
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); setBuf('') }
}
