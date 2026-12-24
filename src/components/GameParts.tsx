import { memo, type ReactNode } from 'react'

/** A picture from scenes.ts. */
export const Art = memo(function Art({ svg, className }: { svg: string; className: string }) {
  return <div className={className} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
})

export function GameTop({ no, name, onExit, children }: { no: number; name: string; onExit: () => void; children: ReactNode }) {
  return (
    <header className="game-top">
      <button className="ghost" onClick={onExit}>Leave</button>
      <h2><small>Lesson {no}</small> <span className="ne">{name}</span></h2>
      {children}
    </header>
  )
}

export function Lives({ left }: { left: number }) {
  return (
    <span className="lives" role="img" aria-label={`${left} of 3 lives left`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} className={i < left ? 'on' : ''} width="26" height="26" viewBox="0 0 24 24">
          <path d="M12 21C4 14.5 2 11 2 7.8A5.3 5.3 0 0 1 12 5.5A5.3 5.3 0 0 1 22 7.8C22 11 20 14.5 12 21Z" strokeWidth="1.5" />
        </svg>
      ))}
    </span>
  )
}

export function StartPanel({ name, title, onStart, children }: { name: string; title: string; onStart: () => void; children: ReactNode }) {
  return (
    <div className="start-panel">
      <h3 className="ne">{name}</h3>
      <small>{title}</small>
      <p>{children}</p>
      <button className="primary" onClick={onStart} autoFocus>Start</button>
    </div>
  )
}
