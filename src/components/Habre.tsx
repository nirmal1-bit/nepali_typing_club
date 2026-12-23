import { memo, useEffect, useRef } from 'react'
import '../habre.css'

/**
 * हाब्रे, the red panda mascot. The drawing is split into joints (tail, body, arm, paws, head,
 * face, ears, topi) that src/habre.css animates, so it stays sharp at any size.
 *
 *   <Habre mood="wave" size={180} look />
 *
 * idle: breathes, blinks, glances around · wave: says hello · namaste: joins its paws and bows
 * type: taps its key, tongue out · happy: hops · proud: starry eyes, lifts its key like a trophy
 * sad: droops, sheds a tear · surprised: drops its key · sleepy: nods off
 * good: thumbs up · cool: sunglasses · focus: grits its teeth · dizzy: too many mistakes
 * relief: wipes its brow · tea: a glass of chiya · garland: mala and tika · record: flag of Nepal
 * With `look`, the head turns toward the mouse.
 */
export type HabreMood = 'idle' | 'wave' | 'namaste' | 'type' | 'happy' | 'proud' | 'sad' | 'surprised' | 'sleepy' | 'good' | 'cool' | 'dizzy' | 'relief' | 'tea' | 'focus' | 'garland' | 'record'

const RED = '#c25a2c', DARK = '#4b2a22', EAR = '#e8d3b4', WHITE = '#fbf6ec', INK = '#1c1a1c', ARM = '#74402f', GOLD = '#efa914', PINK = '#ee8a76', SWEAT = '#6db7e8'

/** A diamond built from steps, as on Dhaka cloth. */
function diamond(cx: number, cy: number, u: number, n: number) {
  let d = ''
  for (let j = 1 - n; j < n; j++) {
    const w = (2 * (n - Math.abs(j)) - 1) * u
    d += `M${(cx - w / 2).toFixed(1)} ${(cy + (j - 0.5) * u).toFixed(1)}h${w.toFixed(1)}v${u.toFixed(1)}h${(-w).toFixed(1)}z`
  }
  return d
}
const TOPI = {
  white: [-32.5, 0, 32.5].map((x) => diamond(x, -26, 3.9, 4)).join(''),
  black: [-32.5, 0, 32.5].map((x) => diamond(x, -26, 3.9, 2)).join(''),
  gold: [[-45, -7.5], [-15, -7.5], [15, -7.5], [45, -7.5], [-15, -46], [15, -46]].map(([x, y]) => diamond(x, y, 3.1, 2)).join(''),
}

/** Four- or five-pointed star centred on 0,0. */
function star(points: number, r: number, inner: number) {
  return 'M' + Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2, d = i % 2 ? r * inner : r
    return `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`
  }).join('L') + 'Z'
}
const EYE_STAR = star(5, 21, 0.48), SPARK = star(4, 17, 0.3), SUN = star(12, 14, 0.62)

function Eyes({ mood }: { mood: HabreMood }) {
  if (mood === 'cool') return (
    <g className="hb-shades">
      <path d="M100 150L118 156M300 150L282 156M182 156Q200 148 218 156" fill="none" stroke={INK} strokeWidth={8} />
      <path d="M114 148H186V166Q184 190 154 190Q118 190 114 166ZM286 148H214V166Q216 190 246 190Q282 190 286 166Z" fill={INK} />
      <path className="hb-glint" d="M128 158L146 158L132 178ZM228 158L246 158L232 178Z" fill="#6c6a70" />
    </g>
  )
  if (mood === 'dizzy') return (
    <g>{[150, 250].map((x) => (
      <g key={x} transform={`translate(${x} 165)`}><circle r={21} fill={WHITE} stroke={INK} strokeWidth={4} />
        <path className="hb-spin" d="M0 0C4 -5 9 0 6 6C1 12 -10 8 -10 -1C-10 -12 6 -16 13 -6" fill="none" stroke={INK} strokeWidth={4} /></g>
    ))}</g>
  )
  if (mood === 'good') return (
    <>
      <path d="M135 172Q150 150 165 172" fill="none" stroke={INK} strokeWidth={6.5} />
      <ellipse cx={250} cy={166} rx={14.5} ry={16.5} fill={INK} /><circle cx={255} cy={160} r={5.4} fill={WHITE} />
    </>
  )
  if (mood === 'relief' || mood === 'tea') return <path d="M136 164Q150 178 164 164M236 164Q250 178 264 164" fill="none" stroke={INK} strokeWidth={6} />
  if (mood === 'happy' || mood === 'namaste' || mood === 'garland') return <path d="M135 172Q150 150 165 172M235 172Q250 150 265 172" fill="none" stroke={INK} strokeWidth={6.5} />
  if (mood === 'sleepy') return <path d="M136 166Q150 180 164 166M236 166Q250 180 264 166" fill="none" stroke={INK} strokeWidth={6} />
  if (mood === 'proud' || mood === 'record') return (
    <g>{[150, 250].map((x) => (
      <g key={x} transform={`translate(${x} 165)`}><path className="hb-star" d={EYE_STAR} fill="#ffd04a" stroke={INK} strokeWidth={5} /></g>
    ))}</g>
  )
  if (mood === 'surprised') return (
    <g>{[150, 250].map((x) => (
      <g key={x}><circle cx={x} cy={164} r={21} fill={WHITE} stroke={INK} strokeWidth={4} /><circle className="hb-pupil" cx={x} cy={164} r={8} fill={INK} /></g>
    ))}</g>
  )
  const sad = mood === 'sad'
  return (
    <g className="hb-eyes">
      {[150, 250].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={166} rx={14.5} ry={16.5} fill={INK} />
          <g className="hb-shine">
            <circle cx={x + 5} cy={160} r={5.4} fill={WHITE} />
            <circle cx={x - 5} cy={173} r={sad ? 4 : 2.6} fill={WHITE} />
          </g>
        </g>
      ))}
    </g>
  )
}

function Mouth({ mood }: { mood: HabreMood }) {
  const line = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth={5} />
  switch (mood) {
    case 'happy': case 'proud': case 'garland': case 'record':
      return <g className="hb-laugh"><path d="M179 207Q200 210 221 207Q218 236 200 236Q182 236 179 207Z" fill={INK} /><path d="M188 229Q200 217 212 229Q200 239 188 229Z" fill="#d2495a" /></g>
    case 'type':
      return <><path d="M203 214Q205 229 212 228Q219 226 216 212Z" fill="#e2606d" />{line('M186 212Q200 220 215 211')}</>
    case 'sad': return <g className="hb-quiver">{line('M187 221Q200 207 213 221')}</g>
    case 'cool': return line('M184 215Q204 226 220 208')
    case 'dizzy': return line('M178 219Q185 210 192 218T206 218T220 216')
    case 'good': return <path d="M183 210Q200 215 217 210Q214 229 200 229Q186 229 183 210Z" fill={INK} />
    case 'focus': return <><rect x={181} y={209} width={38} height={18} rx={7} fill="#fff" stroke={INK} strokeWidth={4.5} /><path d="M193.5 210V226M206.5 210V226M182 218H218" stroke={INK} strokeWidth={2.5} /></>
    case 'relief': return <ellipse className="hb-snore" cx={203} cy={218} rx={9} ry={7} fill={INK} />
    case 'surprised': return <ellipse className="hb-gasp" cx={200} cy={219} rx={10} ry={13} fill={INK} />
    case 'sleepy': return <ellipse className="hb-snore" cx={200} cy={217} rx={7} ry={6} fill={INK} />
    default: return line('M183 210Q191 221 200 211Q209 221 217 210')
  }
}

/** Marks around the figure: sparkles, sleep letters, a startle. */
function Marks({ mood }: { mood: HabreMood }) {
  if (mood === 'cool') return (
    <path className="hb-rush" d="M52 122H10M44 176H-14M60 232H22M66 286H-6" fill="none" stroke={GOLD} strokeWidth={8} />
  )
  if (mood === 'dizzy') return (
    <g fill="#ffd04a">{[[88, 34], [312, 34], [200, 0]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(.72)`}><path className="hb-spin" d={EYE_STAR} /></g>
    ))}<path className="hb-drip" d="M334 108C341 122 347 129 347 137A13 13 0 0 1 321 137C321 129 327 122 334 108Z" fill={SWEAT} /></g>
  )
  if (mood === 'relief') return <path className="hb-drip" d="M52 108C58 119 63 125 63 132A11 11 0 0 1 41 132C41 125 46 119 52 108ZM36 164C40 172 44 177 44 182A8 8 0 0 1 28 182C28 177 32 172 36 164Z" fill={SWEAT} />
  if (mood === 'tea') return <path className="hb-steam" d="M186 266Q178 254 186 244T186 222M204 262Q196 250 204 240T204 218" fill="none" stroke="#fff" strokeWidth={6} opacity={0.75} />
  if (mood === 'garland') return (
    <g>{[[26, 70], [70, 24], [330, 30], [374, 84], [18, 176], [384, 170], [120, 4], [280, 0]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${i * 47})`}><ellipse className="hb-petal" style={{ animationDelay: `${i * -0.31}s` }} rx={10} ry={6} fill={i % 3 === 0 ? '#e23c4e' : i % 3 === 1 ? '#f5a51c' : '#ffd04a'} /></g>
    ))}</g>
  )
  if (mood === 'proud' || mood === 'happy' || mood === 'record') return (
    <g fill="#ffd04a">{[[30, 130, 1], [352, 92, 1.1], [386, 176, 0.7], [118, 22, 0.7], [300, 18, 0.8]].slice(mood === 'record' ? 1 : 0, mood === 'happy' ? 3 : 5).map(([x, y, s], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path className="hb-spark" style={{ animationDelay: `${i * -0.37}s` }} d={SPARK} /></g>
    ))}</g>
  )
  if (mood === 'sleepy') return (
    <g fill="none" stroke="#7fa3c7" strokeWidth={6}>{[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${312 + i * 24} ${92 - i * 32}) scale(${0.7 + i * 0.25})`}><path className="hb-z" style={{ animationDelay: `${i * 0.5}s` }} d="M-10 -10H10L-10 10H10" /></g>
    ))}</g>
  )
  if (mood === 'surprised') return <path className="hb-startle" d="M66 92L42 72M52 126L22 120M334 92L358 72M348 126L378 120" fill="none" stroke={GOLD} strokeWidth={8} />
  return null
}

/** Marigold garland, drawn over the chest and tucked under the chin. */
const GARLAND = Array.from({ length: 13 }, (_, i) => {
  const k = i / 12, q = 1 - k
  return [q * q * 128 + 2 * q * k * 200 + k * k * 272, q * q * 248 + 2 * q * k * 400 + k * k * 248] as const
})

const Key = () => (
  <g className="hb-key">
    <rect x={162} y={288} width={76} height={62} rx={12} fill="#f2a93b" />
    <text x={200} y={334} textAnchor="middle" fontSize={44} fontWeight={700} fill={INK} fontFamily="'Noto Sans Devanagari', sans-serif">क</text>
  </g>
)

const Ear = ({ side }: { side: 'l' | 'r' }) => (
  <g className={`hb-ear-${side}`}>
    <g transform={side === 'r' ? 'matrix(-1 0 0 1 400 0)' : undefined}>
      <path d="M118 128C84 104 76 66 92 52C120 50 150 74 162 100Z" fill={EAR} />
      <path d="M120 116C100 100 94 80 100 70C116 72 132 84 142 100Z" fill={DARK} />
    </g>
  </g>
)

export default memo(function Habre({ mood = 'idle', size = 160, look = false }: { mood?: HabreMood; size?: number; look?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!look || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const turn = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      const near = (d: number) => Math.max(-1, Math.min(1, d / 420)).toFixed(3)
      el.style.setProperty('--lx', near(e.clientX - b.left - b.width / 2))
      el.style.setProperty('--ly', near(e.clientY - b.top - b.height * 0.42))
    }
    window.addEventListener('pointermove', turn, { passive: true })
    return () => window.removeEventListener('pointermove', turn)
  }, [look])

  const armUp = ['wave', 'happy', 'proud', 'good', 'garland', 'record'].includes(mood)
  const trophy = mood === 'proud' || mood === 'garland'
  const lapKey = mood === 'namaste' || mood === 'surprised' || mood === 'tea' // both paws are busy, so the key sits on its lap
  return (
    <svg ref={ref} className={`habre hb-${mood}`} width={size} height={size} viewBox="0 0 400 400" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <ellipse className="hb-shadow" cx={200} cy={376} rx={104} ry={9} fill="#000" opacity={0.18} />
      <g className="hb-all">
        <g className="hb-tail">
          <path d="M286 330C352 338 372 288 346 236" fill="none" stroke={RED} strokeWidth={46} />
          <path d="M326 314L340 338M340 290L366 298M336 258L362 252" fill="none" stroke="#f0c08c" strokeWidth={11} />
        </g>
        <g className="hb-body">
          <path d="M126 366C112 300 138 236 200 236C262 236 288 300 274 366Z" fill={RED} />
          <path d="M156 366C150 306 168 262 200 262C232 262 250 306 244 366Z" fill={DARK} />
        </g>
        <ellipse cx={142} cy={362} rx={32} ry={15} fill={DARK} />
        <ellipse cx={258} cy={362} rx={32} ry={15} fill={DARK} />
        {armUp && <g className="hb-arm"><g transform={mood === 'good' ? 'rotate(-24 146 294)' : undefined}><path d="M146 294Q104 290 84 250" fill="none" stroke={ARM} strokeWidth={30} /><circle cx={82} cy={242} r={19} fill={ARM} />
          {mood === 'good' && <rect x={74} y={198} width={18} height={40} rx={9} fill={ARM} transform="rotate(26 82 236)" />}
          {mood === 'record' && (
            <g className="hb-flag">
              <path d="M70 300V20" stroke="#c9a36a" strokeWidth={8} />
              <path d="M66 26L-18 92H34L-18 156H66Z" fill="#c8102e" stroke="#1d3f94" strokeWidth={7} />
              <path d="M28 70A13 13 0 0 0 54 70A15 15 0 0 1 28 70Z" fill="#fff" /><path transform="translate(42 130)" d={SUN} fill="#fff" />
            </g>
          )}
          {trophy && <g transform="translate(-92 -52) rotate(-8 162 320) scale(.86)"><rect x={162} y={298} width={76} height={62} rx={12} fill="#b87614" /><Key /></g>}
        </g></g>}

        {mood === 'garland' && (
          <g className="hb-arm-r"><path d="M254 294Q296 290 316 250" fill="none" stroke={ARM} strokeWidth={30} /><circle cx={318} cy={242} r={19} fill={ARM} /></g>
        )}
        {mood === 'garland' && (
          <g className="hb-mala">{GARLAND.map(([x, y], i) => (
            <g key={i}><circle cx={x} cy={y} r={14} fill={i % 2 ? '#ffc233' : '#f08a12'} /><circle cx={x} cy={y} r={6} fill={i % 2 ? '#f08a12' : '#c95f08'} /></g>
          ))}</g>
        )}

        <g className="hb-head">
          <g className="hb-far"><Ear side="l" /><Ear side="r" /></g>
          <path d="M92 168C92 108 140 84 200 84C260 84 308 108 308 168C308 222 262 252 200 252C138 252 92 222 92 168Z" fill={RED} />
          <g className="hb-near">
            <path d="M98 184C112 160 140 166 150 190C158 214 140 236 126 232C108 220 98 204 98 184Z" fill={WHITE} />
            <path d="M302 184C288 160 260 166 250 190C242 214 260 236 274 232C292 220 302 204 302 184Z" fill={WHITE} />
            {mood !== 'sad' && mood !== 'dizzy' && <g className="hb-blush" fill={PINK}><ellipse cx={122} cy={203} rx={15} ry={9} /><ellipse cx={278} cy={203} rx={15} ry={9} /></g>}
            <g className="hb-brow-l"><ellipse cx={152} cy={134} rx={18} ry={10} fill={WHITE} transform="rotate(-14 152 134)" /></g>
            <g className="hb-brow-r"><ellipse cx={248} cy={134} rx={18} ry={10} fill={WHITE} transform="rotate(14 248 134)" /></g>
            {(mood === 'garland') && <ellipse cx={200} cy={130} rx={9} ry={14} fill="#d4152f" />}
            <Eyes mood={mood} />
            {mood === 'sad' && <path className="hb-tear" d="M136 182C142 194 147 200 147 206A11 11 0 0 1 125 206C125 200 130 194 136 182Z" fill="#6db7e8" stroke="#3f8fc6" strokeWidth={2} />}
          </g>
          <g className="hb-nose">
            <ellipse cx={200} cy={206} rx={46} ry={38} fill={WHITE} />
            <path d="M184 186Q200 178 216 186Q214 200 200 204Q186 200 184 186Z" fill={INK} />
            <Mouth mood={mood} />
          </g>
          <g className="hb-topi">
            <g transform="translate(200 100) rotate(-5)">
              <path d="M-56 0L-48.2 -44.6Q-44.8 -55.8 -28 -57L29.1 -67Q47 -68.2 49.3 -53.3L56 0Q0 9.9 -56 0Z" fill="#b3162b" />
              <path d={TOPI.white} fill={WHITE} /><path d={TOPI.black} fill={INK} /><path d={TOPI.gold} fill={GOLD} />
            </g>
          </g>
        </g>

        {mood !== 'tea' && !trophy && (
          <g className="hb-hold">
            <rect x={162} y={298} width={76} height={62} rx={12} fill="#b87614" />
            <Key />
          </g>
        )}
        {!armUp && !lapKey && mood !== 'relief' && <g className="hb-paw-l"><ellipse cx={158} cy={316} rx={17} ry={22} fill={DARK} transform="rotate(18 158 316)" /></g>}
        {!lapKey && mood !== 'garland' && <g className="hb-paw-r"><ellipse cx={242} cy={316} rx={17} ry={22} fill={DARK} transform="rotate(-18 242 316)" /></g>}
        {mood === 'relief' && <g className="hb-wipe"><path d="M142 306Q66 292 84 206Q92 166 118 138" fill="none" stroke={ARM} strokeWidth={26} /><circle cx={126} cy={130} r={19} fill={ARM} /></g>}
        {mood === 'tea' && (
          <g>
            <g transform="translate(-76 128) scale(.68)"><rect x={162} y={298} width={76} height={62} rx={12} fill="#b87614" /><Key /></g>
            <path d="M174 284H226L219 346Q218 350 214 350H186Q182 350 181 346Z" fill="#e9eef0" />
            <path d="M178 294H222L216.500 343Q216 345 214 345H186Q184 345 183.500 343Z" fill="#b4642a" /><path d="M178 294H222L221 302H179Z" fill="#d38a4a" />
            <ellipse cx={168} cy={318} rx={16} ry={21} fill={DARK} transform="rotate(14 168 318)" /><ellipse cx={232} cy={318} rx={16} ry={21} fill={DARK} transform="rotate(-14 232 318)" />
          </g>
        )}
        {mood === 'namaste' && (
          <g className="hb-join">
            <path d="M140 306Q160 312 186 288M260 306Q240 312 214 288" fill="none" stroke={ARM} strokeWidth={26} />
            <ellipse cx={190} cy={270} rx={12} ry={27} fill={ARM} transform="rotate(7 190 270)" />
            <ellipse cx={210} cy={270} rx={12} ry={27} fill={ARM} transform="rotate(-7 210 270)" />
            <path d="M200 250V290" stroke={DARK} strokeWidth={3} />
          </g>
        )}
        {mood === 'surprised' && (
          <g className="hb-cheeks">
            <path d="M138 300Q96 288 106 240M262 300Q304 288 294 240" fill="none" stroke={ARM} strokeWidth={26} />
            <circle cx={106} cy={234} r={18} fill={ARM} /><circle cx={294} cy={234} r={18} fill={ARM} />
          </g>
        )}
      </g>
      <Marks mood={mood} />
    </svg>
  )
})
