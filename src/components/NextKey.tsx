import { EN_LABEL, FINGER, FINGER_NAME, GLYPH, type KeyStroke } from '../layout'
import { display } from '../text'

/** "Press  Shift + K  →  प्  right middle finger" */
export default function NextKey({ target }: { target: KeyStroke | null }) {
  if (!target) return null
  const out = GLYPH[target.ch] ?? ''
  return (
    <div className="nextkey">
      <span>Press</span>
      {target.shift && <><kbd className="cap">Shift</kbd><i>+</i></>}
      {target.alt
        ? <><kbd className="cap">Alt</kbd><i>+</i><kbd className="cap big">{target.alt}</kbd></>
        : <kbd className="cap big">{target.code === 'Space' ? 'Space' : EN_LABEL(target.code)}</kbd>}
      <i>→</i>
      <b className="ne">{out.trim() ? display(out) : '␣'}</b>
      <small>{target.alt ? 'hold Alt, type the digits on the number pad, release Alt' : FINGER_NAME[FINGER[target.code]]}</small>
    </div>
  )
}
