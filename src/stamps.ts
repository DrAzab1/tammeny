import { capNow } from './accounts'
import { ITEMS } from './hospital'
import { sampleDay, type Ev, type Stamp } from './kpi'
import { parse } from './people'
import type { State } from './state'

// Service times are written by the work itself: each step in a visit leaves one stamp, and the indicators read nothing else.
export interface StampState { stamps: Stamp[] }
/** An invented day at three sample facilities, so the indicators have a history before anyone works here. */
export const seedStamps = (now: number): StampState => ({ stamps: sampleDay(now - 86_400_000) })
export const LIVE = 'n-'
const LINE: Ev[] = ['arrive', 'triage', 'dx', 'dispensed']

/** The visit still open for this person, if one was opened here. */
const visitOf = (xs: Stamp[], pid: string) => { const v = xs.filter((x) => x.visit.startsWith(`${LIVE}${pid}-`)).at(-1)?.visit; return v && !xs.some((x) => x.visit === v && x.ev === 'exit') ? v : null }
export function stampTick(prev: State, next: State, now: number): State {
  if (prev.charts === next.charts && prev.clin === next.clin && prev.line === next.line) return next
  let xs = next.stamps
  const c = capNow(next), place = c && !c.pid ? parse(c.id).place : '', here = place.startsWith('f:') ? place.slice(2).split('/')[0] : null
  const open = (pid: string) => { if (!visitOf(xs, pid)) xs = [...xs, { visit: `${LIVE}${pid}-${xs.filter((x) => x.ev === 'arrive' && x.visit.startsWith(`${LIVE}${pid}-`)).length + 1}`, ev: 'arrive', ts: now, unit: here ?? next.patients.find((p) => p.id === pid)?.fac ?? 'mal' }] }
  const put = (pid: string, ev: Ev) => { const visit = visitOf(xs, pid), first = xs.find((x) => x.visit === visit); if (visit && !xs.some((x) => x.visit === visit && x.ev === ev)) xs = [...xs, { visit, ev, ts: now, unit: first!.unit }] }
  for (const q of next.line) {
    const old = prev.line.find((y) => y.pid === q.pid)
    if (!old) open(q.pid)
    for (let i = Math.max(1, old?.ts.length ?? 1); i < q.ts.length; i++) if (LINE[i]) put(q.pid, LINE[i])
    if (q.done && !old?.done) put(q.pid, 'exit')
  }
  for (const [pid, ch] of Object.entries(next.charts)) {
    const old = prev.charts[pid], k = next.clin[pid], was = prev.clin[pid]
    if (old === ch && k === was) continue
    if (ch.at && !old?.at) open(pid)
    if (k && ((k.vit.length > (was?.vit.length ?? 0)) || (k.triage && k.triage !== was?.triage))) put(pid, 'triage')
    if (k && k.conds.length > (was?.conds.length ?? 0)) put(pid, 'dx')
    for (const o of ch.orders) {
      const before = old?.orders.find((y) => y.id === o.id)?.status, kind = ITEMS[o.item].kind
      if (before === o.status) continue
      if (!before && o.dx) put(pid, 'dx')
      if (kind === 'lab' && o.status !== 'new') put(pid, o.status === 'done' ? 'labOut' : 'labIn')
      if (kind === 'med') put(pid, o.status === 'done' ? 'dispensed' : 'pharmIn')
    }
    if (!ch.at && old?.at) put(pid, 'exit')
  }
  return xs === next.stamps ? next : { ...next, stamps: xs }
}
