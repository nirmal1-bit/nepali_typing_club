// Mechanical keyboard sounds using real switch recordings from kbsim (kbs.im, MIT licensed,
// see public/sounds/kbsim/LICENSE.md). Each row of the keyboard has its own recording, the
// space bar has its own, and the release ("upstroke") plays when the key is actually lifted.
// A small synthesised fallback plays until the samples have loaded.

export type SoundMode = 'cream' | 'holypanda' | 'mxblue' | 'topre' | 'off'
export const SOUND_LABEL: Record<SoundMode, string> = {
  cream: 'cream (linear)', holypanda: 'holy panda (tactile)', mxblue: 'mx blue (clicky)', topre: 'topre', off: 'off',
}
const ORDER: SoundMode[] = ['cream', 'holypanda', 'mxblue', 'topre', 'off']
const KEY = 'ntc.sound'

let mode: SoundMode = (() => {
  const v = localStorage.getItem(KEY)
  if (v && (ORDER as string[]).includes(v)) return v as SoundMode
  if (v === 'clicky') return 'mxblue'
  return 'cream' // default; also migrates old 'on' / 'thock'
})()

export const getSoundMode = () => mode
export const nextSoundMode = (m: SoundMode): SoundMode => ORDER[(ORDER.indexOf(m) + 1) % ORDER.length]
export const setSoundMode = (m: SoundMode) => { mode = m; localStorage.setItem(KEY, m); if (m !== 'off') void loadPack(m) }
export const soundEnabled = () => mode !== 'off'

/* ---------------- audio graph ---------------- */
let ctx: AudioContext | null = null
let out: GainNode | null = null

function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.85
    out.connect(ctx.destination)
    window.addEventListener('keyup', onKeyUp)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return { ctx, out: out! }
}

/* ---------------- sample packs ---------------- */
type Pack = { press: Record<string, AudioBuffer>; release: Record<string, AudioBuffer> }
const packs: Partial<Record<SoundMode, Pack>> = {}
const loading: Partial<Record<SoundMode, Promise<void>>> = {}
const PRESS = ['GENERIC_R0', 'GENERIC_R1', 'GENERIC_R2', 'GENERIC_R3', 'GENERIC_R4', 'SPACE', 'ENTER', 'BACKSPACE']
const RELEASE = ['GENERIC', 'SPACE', 'ENTER', 'BACKSPACE']

function loadPack(m: SoundMode): Promise<void> {
  if (m === 'off') return Promise.resolve()
  if (loading[m]) return loading[m]!
  const { ctx } = audio()
  const base = `${import.meta.env.BASE_URL}sounds/kbsim/${m}`
  const pack: Pack = { press: {}, release: {} }
  const get = async (kind: 'press' | 'release', name: string) => {
    try {
      const res = await fetch(`${base}/${kind}/${name}.mp3`)
      if (!res.ok) return
      pack[kind][name] = await ctx.decodeAudioData(await res.arrayBuffer())
    } catch { /* missing sample: fall back to a generic one */ }
  }
  loading[m] = Promise.all([...PRESS.map((n) => get('press', n)), ...RELEASE.map((n) => get('release', n))])
    .then(() => { packs[m] = pack })
  return loading[m]!
}
/** Start decoding the chosen pack early so the first keystroke already sounds right. */
export const preloadSounds = () => { if (mode !== 'off') void loadPack(mode) }

const ROW: Record<string, number> = {}
;[
  'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal',
  'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash',
  'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote',
  'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash',
].forEach((r, i) => r.split(' ').forEach((c) => (ROW[c] = i)))

function pressName(code: string): string {
  if (code === 'Space') return 'SPACE'
  if (code === 'Enter') return 'ENTER'
  if (code === 'Backspace') return 'BACKSPACE'
  return `GENERIC_R${ROW[code] ?? 4}`
}

function play(buf: AudioBuffer, gain: number) {
  const { ctx, out } = audio()
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.06 // tiny pitch variation so it never sounds looped
  const g = ctx.createGain()
  g.gain.value = gain * (1 + (Math.random() - 0.5) * 0.2)
  src.connect(g); g.connect(out)
  src.start()
}

const down = new Set<string>()
function onKeyUp(e: KeyboardEvent) {
  if (!down.has(e.code)) return
  down.delete(e.code)
  const pack = packs[mode]
  if (!pack) return
  const name = e.code === 'Space' ? 'SPACE' : e.code === 'Enter' ? 'ENTER' : e.code === 'Backspace' ? 'BACKSPACE' : 'GENERIC'
  const buf = pack.release[name] ?? pack.release.GENERIC
  if (buf) play(buf, 0.7)
}

/* ---------------- synth helpers (fallback + feedback tones) ---------------- */
function tone(t: number, freq: number, gain: number, decay: number, type: OscillatorType = 'sine') {
  const { ctx, out } = audio()
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(freq * 0.7, t + decay)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  o.connect(g); g.connect(out)
  o.start(t); o.stop(t + decay + 0.02)
}
function fallbackClick() {
  const { ctx } = audio()
  tone(ctx.currentTime, 190, 0.2, 0.05, 'triangle')
}

/** Key sound. `code` is KeyboardEvent.code (picks the row / space-bar recording). */
export function playKey(ok: boolean, code = 'KeyF') {
  if (mode === 'off') return
  try {
    const pack = packs[mode]
    if (!pack) { void loadPack(mode); fallbackClick() }
    else {
      const buf = pack.press[pressName(code)] ?? pack.press.GENERIC_R4 ?? pack.press.GENERIC_R2
      if (buf) play(buf, ok ? 1 : 0.6)
      down.add(code)
    }
    if (!ok) {
      // a soft low "bonk" on top of the muted key so mistakes are noticeable
      const { ctx } = audio()
      tone(ctx.currentTime + 0.01, 120, 0.2, 0.16)
      tone(ctx.currentTime + 0.01, 92, 0.1, 0.18)
    }
  } catch { /* audio unavailable */ }
}

function chime(freqs: number[], step: number, gain = 0.06) {
  if (mode === 'off') return
  try {
    const { ctx } = audio()
    freqs.forEach((f, i) => tone(ctx.currentTime + i * step, f, gain, 0.35))
  } catch { /* audio unavailable */ }
}
export const playPop = () => { playKey(true, 'KeyF'); chime([1320], 0, 0.03) }
export const playLose = () => chime([330, 262], 0.14, 0.07)
export const playWin = () => chime([523, 659, 784, 1047], 0.11, 0.06)
