import { ROWS } from './layout'

// Shape of the on-screen keyboard: 60 × 62 keys with 6 between them, every row 984 wide.
// The stylesheet multiplies these by --u, which shrinks the whole keyboard to fit the page.
export const KB_W = 984
const ROW = 68
export interface Key { code: string; w: number; label?: string }

const mod = (code: string, label: string, w = 76.5): Key => ({ code, label, w })
const letters = (r: number): Key[] => ROWS[r].map((code) => ({ code, w: code === 'Backslash' ? 93 : 60 }))
export const KB_ROWS: Key[][] = [
  [...letters(0), mod('Backspace', 'back', 126)],
  [mod('Tab', 'tab', 93), ...letters(1)],
  [mod('CapsLock', 'caps', 109.5), ...letters(2), mod('Enter', 'enter', 142.5)],
  [mod('ShiftLeft', 'shift', 142.5), ...letters(3), mod('ShiftRight', 'shift', 175.5)],
  [mod('ControlLeft', 'ctrl'), mod('MetaLeft', 'win'), mod('Alt', 'alt'), mod('Space', 'space', 406.5), mod('AltRight', 'alt'), mod('Fn', 'fn'), mod('ContextMenu', 'menu'), mod('ControlRight', 'ctrl')],
]

/** Centre of each key. */
export const KEY_CENTER: Record<string, { x: number; y: number }> = {}
KB_ROWS.forEach((row, r) => { let x = 0; for (const k of row) { KEY_CENTER[k.code] = { x: x + k.w / 2, y: r * ROW + 31 }; x += k.w + 6 } })
