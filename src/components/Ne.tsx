/**
 * Mixed English and Nepali text. A lone vowel sign on a dotted circle sits in its own
 * box: next to Latin text the browser would otherwise draw a second circle.
 */
export default function Ne({ children }: { children: string }) {
  return <>{children.split(/(\u25cc\S*)/).map((s, i) => (i % 2 ? <span key={i} className="sign ne">{s}</span> : s))}</>
}
