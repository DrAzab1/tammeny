import { capNow } from './accounts'
import { typeOf, typesOf } from './catalog'
import { isMine, mayAsk, nearMe } from './duty'
import { PAGE_WORK } from './profile/main/pages'
import { Btn, day, N, T, useApp } from './ui'

/** Under a page: what this person may start from here, and what is open and theirs to see. Nothing shows when there is neither. */
export function PageWork() {
  const { s, d } = useApp(), c = capNow(s), ids = PAGE_WORK[s.screen]
  if (!c || !ids || s.story) return null
  const start = typesOf(s).filter((x) => ids.includes(x.id) && mayAsk(c, x)), open = s.tx.filter((x) => ids.includes(x.type) && x.status === 'open' && (isMine(c, x) || nearMe(c, x) || x.owner === c.id))
  const go = (id: string) => { if (c.pid) { d({ t: 'door5', ask: id }); d({ t: 'nav', to: 'roles' }) } else { d({ t: 'hub', tab: 'new', sel: null, want: id }); d({ t: 'nav', to: 'hub' }) } }
  return start.length || open.length ? <section className="card"><h2><T ar="أعمال هذه الصفحة" en="Work on this page" /></h2>
    {open.slice(0, 10).map((x) => <div key={x.id} className="line small"><span><b><T x={typeOf(x.type).name} /></b> · <N>{x.no}</N> · <N>{day(x.ts)}</N></span><Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /></div>)}
    {start.length ? <div className="row">{start.map((x) => <Btn key={x.id} kind="sm" x={x.name} go={() => go(x.id)} />)}</div> : null}</section> : null
}
