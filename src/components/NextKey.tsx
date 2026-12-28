import { EN_LABEL, FINGER, FINGER_NAME, type KeyStroke } from '../layout'
import { kbd } from '../course'
import { useKb } from '../kbsettings'
import { display } from '../text'

/** "Press  Shift + K  →  प्  right middle finger" */
export default function NextKey({ target }: { target: KeyStroke | null }) {
  const { english } = useKb()
  if (!target) return null
  const out = kbd().legend(target.ch)
  return (
    <div className="nextkey">
      <span>Press</span>
      {target.shift && <><kbd className="cap">{english ? 'Shift' : '⇧'}</kbd><i>+</i></>}
      {target.alt
        ? <><kbd className="cap">Alt</kbd><i>+</i><kbd className="cap big">{target.alt}</kbd></>
        : english && <kbd className="cap big">{target.code === 'Space' ? 'Space' : EN_LABEL(target.code)}</kbd>}
      {(english || target.alt) && <i>→</i>}
      <b className="ne">{out.trim() ? display(out) : '␣'}</b>
      <small>{target.alt ? 'hold Alt, type the digits on the number pad, release Alt' : FINGER_NAME[FINGER[target.code]]}</small>
    </div>
  )
}
