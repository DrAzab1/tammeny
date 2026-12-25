import type { Ref } from './care2'
import { ITEMS } from './hospital'
import { trailOf, visitOf } from './links'
import { facOf } from './places'
import { l, type L } from './rules'
import { clock, day, N, T, useApp } from './ui'

// Where a record came from, one step under the other.
const Rung = ({ x, no, at, ts }: { x: L; no: string; at?: L; ts: number }) => <li><b><T x={x} /></b> <N>{no}</N>{at ? <> · <T x={at} /></> : null} · <N>{day(ts)} {clock(ts)}</N></li>
const VISIT: Record<'in' | 'out' | 'home', L> = { in: l('إقامة', 'Stay'), out: l('زيارة', 'Visit'), home: l('زيارة منزلية', 'Home visit') }
const VisitRung = ({ id, x }: { id?: string; x?: L }) => { const { s } = useApp(), v = visitOf(s, id); return v ? <Rung x={x ?? VISIT[v.kind]} no={v.id} at={facOf(s, v.fac)?.name} ts={v.ts} /> : null }
/** Result, sample, order and visit. */
export function Trail({ pid, oid }: { pid: string; oid: string }) {
  const { s } = useApp(), y = trailOf(s, pid, oid)
  if (!y) return null
  return <details className="trail small"><summary><T ar="مسار النتيجة" en="Where this came from" /></summary><ol>
    {y.sample ? <Rung x={l('العينة', 'Sample')} no={y.sample.id} at={facOf(s, y.sample.fac)?.name} ts={y.sample.steps[0].ts} /> : null}
    <Rung x={l('الطلب', 'Order')} no={y.order.id} at={ITEMS[y.order.item].name} ts={y.order.ts} /><VisitRung id={y.order.visit} /></ol></details>
}
/** The visit that sent the patient, and the visit that received them. */
export const RefTrail = ({ r }: { r: Ref }) => <details className="trail small"><summary><T ar="الزيارتان" en="Both visits" /></summary><ol><VisitRung id={r.sent} x={l('الزيارة المُحيلة', 'Sending visit')} />{r.seen ? <VisitRung id={r.seen} x={l('الزيارة المستقبلة', 'Receiving visit')} /> : <li className="muted"><T ar="الزيارة المستقبلة: عند الوصول" en="Receiving visit: on arrival" /></li>}</ol></details>
