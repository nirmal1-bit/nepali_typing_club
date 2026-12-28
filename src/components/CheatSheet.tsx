import { memo, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { CHEAT_WORDS, CONSONANTS, JOINED, ODD, pressName, SIGNS, VOWELS, type Cheat } from '../cheats'
import { KB_ROWS } from '../kbgeometry'
import { motifPaths } from '../kbthemes'
import { CHARS, EN_LABEL, strokeFor } from '../layout'
import { ROMAN } from '../roman'
import { display } from '../text'
import '../cheat.css'

const ROWS = KB_ROWS.slice(0, 4) // the space bar needs no explaining
const MOD: Record<string, string> = { Backspace: 'Back', Tab: 'Tab', CapsLock: 'Caps', Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift' }

const Weave = memo(function Weave() {
  return (
    <svg className="cs-weave" viewBox="0 0 1040 16" preserveAspectRatio="none" aria-hidden>
      {motifPaths('dhaka', 1040, 16).map((d, i) => <path key={i} d={d} fill={['#d2541a', '#fbfaf5', '#f2a93b'][i]} />)}
    </svg>
  )
})

function Letter({ ch, cls }: { ch: string; cls: string }) {
  const s = ROMAN.legend(ch)
  return <span className={`${cls} ${ODD.has(s) ? 'odd' : ''} ${s.startsWith('ZW') ? 'zw' : 'ne'}`}>{s === '़' ? `\u25cc${s}` : display(s)}</span>
}

/** The Romanized keyboard. The keys that type `keys` are lit, and numbered in the order they are pressed. */
const Board = memo(function Board({ keys = '' }: { keys?: string }) {
  const at: Record<string, number[]> = {}
  let shift = false
  ;[...keys].forEach((c, i) => {
    const k = strokeFor(c)
    ;(at[k.code] ??= []).push(i + 1)
    shift ||= k.shift
  })
  const many = keys.length > 1
  return (
    <div className="cs-board" aria-hidden>
      {ROWS.map((row, r) => (
        <div className="cs-row" key={r}>
          {row.map(({ code, w }) => {
            const mod = MOD[code]
            const on = mod === 'Shift' ? shift : !!at[code]
            return (
              <div key={code} className={`cs-key ${mod ? 'mod' : ''} ${on ? 'on' : ''} ${on && many && !mod ? 'num' : ''}`} style={{ '--w': w } as CSSProperties}>
                {mod ?? <>
                  <span className="en">{EN_LABEL(code)}</span>
                  <Letter ch={CHARS[code][1]} cls="s" />
                  <Letter ch={CHARS[code][0]} cls="n" />
                  {on && many && <span className="i">{at[code].join(' ')}</span>}
                </>}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
})

const pair = ({ text, keys }: Cheat) => <div key={text}><span className="ne">{text}</span><code>{keys}</code></div>
const cell = ({ text, keys }: Cheat, odd = true) => <td key={text}><span className={`ne ${odd && ODD.has(text) ? 'odd' : ''}`}>{text}</span><code>{keys}</code></td>

/** Everything on one A4 page. All sizes are multiples of --p, so it can be shown at any width. */
const Sheet = memo(function Sheet() {
  return (
    <div className="sheet">
      <Weave />
      <div className="sh-body">
        <div className="sh-head">
          <h1><span className="ne">रोमनाइज्ड नेपाली</span> cheat sheet</h1>
          <p>Bottom letter: press the key. Top right: hold Shift.<br /><b>Orange letters do not match their English key. Learn these first.</b></p>
        </div>
        <Board />
        <section>
          <h2><span className="ne">व्यञ्जन</span> Consonants</h2>
          <table className="sh-cons"><tbody><tr>{CONSONANTS.map((c) => cell(c))}</tr></tbody></table>
        </section>
        <section>
          <h2><span className="ne">स्वर</span> Vowels</h2>
          <table className="sh-vow"><tbody>
            <tr><th scope="row">Alone</th>{VOWELS.map((c) => cell(c))}</tr>
            <tr><th scope="row">After <span className="ne">क</span></th>{SIGNS.map((c) => cell(c, false))}</tr>
          </tbody></table>
        </section>
        <div className="sh-foot">
          <section><h2><span className="ne">संयुक्त</span> Joined letters</h2><div className="sh-pairs">{JOINED.map(pair)}</div></section>
          <section><h2><span className="ne">शब्द</span> Words</h2><div className="sh-pairs">{CHEAT_WORDS.map(pair)}</div></section>
          <section className="sh-rules">
            <h2><span className="ne">नियम</span> Rules</h2>
            <p><b>CAPITAL</b> means hold Shift.</p>
            <p><b>Say it, then type it:</b> <span className="ne">कि</span> is <code>ki</code>.</p>
            <p><b><code>/</code> joins letters:</b> <span className="ne">{`क + ${display('्')} + ष = क्ष`}</span></p>
            <p><code>/=</code> keeps <span className="ne">र्</span> in front: <span className="ne">{'र्\u200dय'}</span>. <code>/+</code> stops joining: <span className="ne">{'न्\u200cको'}</span>.</p>
          </section>
        </div>
      </div>
    </div>
  )
})

export default function CheatSheet() {
  const [now, setNow] = useState(JOINED[0])
  const tiles = (items: Cheat[], cls = '') => (
    <div className={`cs-tiles ${cls}`}>
      {items.map((c) => (
        <button key={c.text} aria-pressed={c.text === now.text} onClick={() => setNow(c)}>
          <span className={`ne ${ODD.has(c.text) ? 'odd' : ''}`}>{c.text}</span><code>{c.keys}</code>
        </button>
      ))}
    </div>
  )
  const print = <button className="primary" onClick={() => window.print()}>Print on one page</button>
  return (
    <div className="cs">
      <div className="cs-head">
        <div>
          <h1>Romanized cheat sheet</h1>
          <p className="sub">Click any letter or word to see its keys light up, in order.</p>
        </div>
        {print}
      </div>

      <div className="cs-now" aria-live="polite">
        <span className="ne">{now.text}</span>
        <div>{[...now.keys].map((c, i) => <kbd key={i}>{pressName(c)}</kbd>)}</div>
      </div>
      <div className="cs-scroll"><div className="cs-case"><Weave /><Board keys={now.keys} /></div></div>
      <p className="sub cs-note"><b>Orange letters do not match their English key.</b> Learn these first. The small letter in the corner needs Shift.</p>

      <div className="cs-cols">
        <section><h2>Consonants <span className="ne">व्यञ्जन</span></h2>{tiles(CONSONANTS, 'five')}</section>
        <div>
          <section><h2>Vowels <span className="ne">स्वर</span> <small>on their own</small></h2>{tiles(VOWELS)}</section>
          <section><h2>Vowel signs <span className="ne">मात्रा</span> <small>shown on <span className="ne">क</span></small></h2>{tiles(SIGNS)}</section>
          <section>
            <h2>Joined letters <span className="ne">संयुक्त</span></h2>{tiles(JOINED)}
            <p>The <code>/</code> key types <span className="ne sign">{display('्')}</span>, which joins the letters on each side of it.</p>
          </section>
        </div>
      </div>
      <section>
        <h2>Words <span className="ne">शब्द</span></h2>{tiles(CHEAT_WORDS, 'wide')}
        <p><code>/</code> then <code>=</code> keeps <span className="ne">र्</span> in front: <span className="ne">{'र्\u200dय'}</span>. <code>/</code> then <code>+</code> stops letters joining: <span className="ne">{'न्\u200cको'}</span>.</p>
      </section>

      <section className="cs-paper">
        <div className="cs-head"><h2>To print, on one A4 page</h2>{print}</div>
        <div className="cs-preview" role="img" aria-label="The printed sheet: the same keyboard, letters and words on one page"><Sheet /></div>
      </section>

      {/* only while this page is open: the printer gets the sheet and nothing else */}
      <style>{'@page { size: A4 landscape; margin: 0 } @media print { #root { display: none } }'}</style>
      {createPortal(<div className="cs-print" aria-hidden><Sheet /></div>, document.body)}
    </div>
  )
}
