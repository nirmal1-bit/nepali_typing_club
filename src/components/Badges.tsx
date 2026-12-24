import { BADGE_GROUPS, BADGES, type Learner } from '../badges'
import BadgeCap, { howFar, Meter, shortDate } from './BadgeCap'

export default function Badges({ learner, onBack }: { learner: Learner; onBack: () => void }) {
  const got = learner.log.badges, n = BADGES.filter((b) => b.id in got).length
  return (
    <div className="badges">
      <button className="lnk quiet" onClick={onBack}>← Profile</button>
      <header><h1>Badges</h1><Meter value={n} goal={BADGES.length} /><span className="dim"><b>{n}</b> of {BADGES.length} earned</span></header>
      {BADGE_GROUPS.map((g) => (
        <section key={g.id}>
          <div className="p-head"><h2>{g.title} <small>{g.note}</small></h2><span className="dim">{g.badges.filter((b) => b.id in got).length} of {g.badges.length}</span></div>
          <ul>
            {g.badges.map((b) => {
              const has = b.id in got, v = b.value(learner)
              return (
                <li key={b.id} className={has ? 'has' : ''}>
                  <BadgeCap badge={b} earned={has} />
                  <strong>{b.title}</strong>
                  <span className="ne">{b.ne}</span>
                  <span className="how">{b.how}</span>
                  {has ? <span className="when">Earned {got[b.id] && shortDate(got[b.id])}</span>
                    : <><Meter value={v} goal={b.goal} /><span className="dim">{howFar(b, v)}</span></>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
