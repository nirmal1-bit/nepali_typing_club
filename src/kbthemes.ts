import type { CSSProperties } from 'react'

export type KbThemeId = 'graphite' | 'dhaka' | 'lokta' | 'patasi' | 'brick' | 'himal' | 'tuki' | 'office'
type Motif = 'dhaka' | 'fibre' | 'hem' | 'lattice' | 'ridge'

export interface KbTheme {
  id: KbThemeId
  ne: string
  en: string
  note: string
  /** CSS custom properties; graphite has none, so it follows the app's light or dark theme */
  vars: CSSProperties
  motif?: Motif
  /** also draw the motif as a strip along the top of the case */
  trim?: boolean
}

type Colors = {
  /** hand outlines, the line around them, and the finger to use */
  hand: string; halo: string; fing: string
  case: string; plate: string; key: string; ink: string; dim: string; mod: string; modink: string; edge: string; lip: string
  acc: string; on: string; err: string; onerr: string; space?: string; m1?: string; m2?: string; m3?: string; hem?: string
}
const vars = (c: Colors) => Object.fromEntries(Object.entries(c).map(([k, v]) => [`--k-${k}`, v])) as CSSProperties

export const KB_THEMES: KbTheme[] = [
  { id: 'graphite', ne: 'साधारण', en: 'Plain', note: 'Follows the light or dark theme of the app.', vars: {} },
  { id: 'dhaka', ne: 'ढाका', en: 'Dhaka weave', note: 'Stepped diamonds from the Dhaka topi, woven across the space bar.', motif: 'dhaka', trim: true,
    vars: vars({ hand: '#1d1a1c', halo: '#f6f2ea', fing: '#b3162b', case: '#1d1a1c', plate: '#f6f2ea', key: '#f6f2ea', ink: '#1d1a1c', dim: '#6a5d5a', mod: '#a3182a', modink: '#ffffff', edge: '#d8cfc2', lip: '#8d8072', acc: '#efa914', on: '#1d1a1c', err: '#1d1a1c', onerr: '#ffffff', space: '#1d1a1c', m1: '#d3263a', m2: '#f6f2ea', m3: '#efa914' }) },
  { id: 'lokta', ne: 'लोक्ता', en: 'Lokta paper', note: 'Handmade paper with loose fibres. The next key is stamped in black ink.', motif: 'fibre',
    vars: vars({ hand: '#2a2118', halo: '#ead9b5', fing: '#a8231c', case: '#ab8c5b', plate: '#1f1810', key: '#ead9b5', ink: '#2a2118', dim: '#65513a', mod: '#d6be90', modink: '#443521', edge: '#c3a875', lip: '#7d6239', acc: '#241c15', on: '#f6ead0', err: '#a8231c', onerr: '#ffffff', space: '#ead9b5', m1: '#b8996a', m2: '#a8231c', m3: '#7d6239' }) },
  { id: 'patasi', ne: 'हाकु पटासी', en: 'Haku Patasi', note: 'The black Newar sari with its red border. Every key has a red hem.', motif: 'hem', trim: true,
    vars: vars({ hand: '#d8d0c7', halo: '#060505', fing: '#ff5a68', case: '#060505', plate: '#f4efe8', key: '#1b1717', ink: '#f4efe8', dim: '#b3aaa2', mod: '#100d0d', modink: '#b3aaa2', edge: '#332b2b', lip: '#000000', acc: '#f4efe8', on: '#141010', err: '#ff8a4c', onerr: '#141010', space: '#1b1717', m1: '#cc2233', m2: '#f4efe8', m3: '#cc2233', hem: '#cc2233' }) },
  { id: 'brick', ne: 'इँटा र झ्याल', en: 'Brick and window', note: 'Patan brick keys, dark timber around them, and a lattice window for the space bar.', motif: 'lattice',
    vars: vars({ hand: '#fff6ec', halo: '#2c1a13', fing: '#f3c34a', case: '#2c1a13', plate: '#fff6ec', key: '#a0472e', ink: '#fff6ec', dim: '#fbe3d2', mod: '#4b2d1f', modink: '#f1d9c3', edge: '#b9634a', lip: '#5f2616', acc: '#f3c34a', on: '#2a1710', err: '#fff6ec', onerr: '#8a1c10', space: '#2c1a13', m1: '#7d4f34', m2: '#c98d5c', m3: '#7d4f34' }) },
  { id: 'himal', ne: 'हिमाल', en: 'Himal', note: 'Snow-white keys on slate blue. The next key catches the morning sun.', motif: 'ridge',
    vars: vars({ hand: '#16293a', halo: '#f5f8fa', fing: '#b8470a', case: '#4f6a82', plate: '#ffffff', key: '#f5f8fa', ink: '#16293a', dim: '#4d6275', mod: '#d3dee7', modink: '#33475a', edge: '#c3d0da', lip: '#2e4356', acc: '#f08a3c', on: '#1d1208', err: '#a3202b', onerr: '#ffffff', space: '#9fbbd0', m1: '#6d8ca6', m2: '#ffffff', m3: '#3d576d' }) },
  { id: 'tuki', ne: 'लोडसेडिङ', en: 'Load-shedding', note: 'The power is out and a tuki lamp is lit. Light falls only around the next key.',
    vars: vars({ hand: '#a08d6d', halo: '#050403', fing: '#ffb648', case: '#050403', plate: '#d9b98a', key: '#110e0b', ink: '#93846c', dim: '#93846c', mod: '#0b0907', modink: '#8c7e67', edge: '#231d16', lip: '#000000', acc: '#ffb648', on: '#1a1005', err: '#d9573f', onerr: '#0b0604' }) },
  { id: 'office', ne: 'कार्यालय', en: 'Government office', note: 'A plain beige office keyboard, with nothing to distract you.',
    vars: vars({ hand: '#23231f', halo: '#ece8dc', fing: '#1f5fa8', case: '#bdb8aa', plate: '#23231f', key: '#ece8dc', ink: '#23231f', dim: '#5b584e', mod: '#a9a496', modink: '#23231f', edge: '#a39e90', lip: '#7f7a6c', acc: '#1f5fa8', on: '#ffffff', err: '#a3202b', onerr: '#ffffff' }) },
]
export const kbTheme = (id: KbThemeId) => KB_THEMES.find((t) => t.id === id)!

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`

/** Three layers of SVG path, drawn as woven or carved shapes to fit a w × h strip. */
export function motifPaths(kind: Motif, w: number, h: number): [string, string, string] {
  let a = '', b = '', c = ''
  const tall = h > 30
  if (kind === 'dhaka') {
    const p = tall ? 4 : 2, n = Math.floor(h / p / 2), m = h / 2
    const count = Math.round(w / (p * n * 2)), sx = w / count
    for (let i = 0; i <= count; i++) {
      const x = i * sx
      for (let j = -n; j < n; j++) {
        const reach = n - Math.abs(j + 0.5) - 0.5
        a += box(x - reach * p, m + j * p, reach * 2 * p, p)
        if (reach > n / 2) b += box(x - (reach - n / 2) * p, m + j * p, (reach - n / 2) * 2 * p, p)
      }
      c += box(x + sx / 2 - p, 0, p * 2, p * 1.5) + box(x + sx / 2 - p, h - p * 1.5, p * 2, p * 1.5)
    }
  } else if (kind === 'fibre') {
    for (let i = 0; i < 46; i++) {
      const l = 8 + (i * 7) % 18, d = ((i * 5) % 9) - 4
      const s = `M${(i * 83) % w} ${(i * 37) % h}q${l / 2} ${d} ${l} ${d / 2}l0 .9q${-l / 2} ${d / 2} ${-l} ${-d / 2 - 0.9}z`
      if (i % 9 === 0) b += s
      else if (i % 3) a += s
      else c += s
    }
  } else if (kind === 'hem') {
    a = tall ? box(0, h - 18, w, 11) : box(0, 0, w, h)
    b = tall ? box(0, h - 21, w, 1.5) + box(0, h - 5.5, w, 1.5) : box(0, 3, w, 1.5) + box(0, h - 4.5, w, 1.5)
  } else if (kind === 'lattice') {
    const s = w / 20
    for (let i = -4; i < 24; i++) {
      a += `M${i * s} 0h4l${h} ${h}h-4z`
      c += `M${i * s + h} 0h4l${-h} ${h}h-4z`
    }
    b = box(0, 0, w, 3) + box(0, h - 3, w, 3)
  } else {
    a = `M0 ${h}V30L38 16L62 27L104 8L140 26L176 13L214 28L250 10L292 27L322 15L${w} 25V${h}z`
    b = 'M104 8L88 15.3l8 2l6-4l7 6l6-3l8 1.2zM250 10L232 18l9 1l7-5l8 6l7-4l7 1.5zM176 13L163 18l8 0l5-2l7 4l5-1zM38 16L26 20.4l7 1l5-3l6 4l6-.5z'
    c = `M0 ${h}V44L50 34L96 45L150 36L206 46L262 35L310 44L${w} 37V${h}z`
  }
  return [a, b, c]
}
