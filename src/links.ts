import { capNow } from './accounts'
import type { Ref, Sample } from './care2'
import type { Claim } from './claims'
import { preState } from './cover'
import { ITEMS, type Chart, type Order } from './hospital'
import { DAY } from './kit'
import { parse } from './people'
import type { L } from './rules'
import type { State } from './state'

// Every record points to the ones it came from: a result to its sample, the sample to its order, the order to its visit.
// One pure function fills whatever is missing, so new work, sample data and an older save all end in the same shape.
export type VisitKind = 'in' | 'out' | 'home'
export interface Visit { id: string; pid: string; fac: string; ts: number; end?: number; kind: VisitKind }
/** The insurer's answer before a service, kept as a record of its own. */
export interface PreRule { id: string; pid: string; item: string; ok: boolean; why: L; ts: number; until?: number }
export interface LinkState { visits: Visit[]; pres: PreRule[] }
export const seedLinks = (): LinkState => ({ visits: [], pres: [] })

/** How long an approval stays open, and how often a device is checked. Proposed settings. */
export const PRE_DAYS = 30, CHECK_EVERY = 180 * DAY
const day = (ts: number) => Math.floor(ts / DAY)
const isLab = (o: Order) => ITEMS[o.item]?.kind === 'lab'

/** Whether anything that carries a link was touched. */
const moved = (a: State, b: State) => a.charts !== b.charts || a.refs !== b.refs || a.samples !== b.samples || a.readings !== b.readings || a.alerts !== b.alerts || a.claims !== b.claims || a.tx !== b.tx || a.assets !== b.assets
export const linkTick = (prev: State, next: State, now: number): State => (moved(prev, next) ? linkAll(next, now) : next)

export function linkAll(s: State, now: number): State {
  let visits = s.visits ?? [], samples = s.samples
  const c = capNow(s), here = c && !c.pid && c.place.startsWith('f:') ? parse(c.id).place.slice(2) : null
  const home = (pid: string) => s.patients.find((p) => p.id === pid)?.fac ?? 'mal'
  const put = (v: Omit<Visit, 'id'>): string => { const id = `V-${1001 + visits.length}`; visits = [...visits, { ...v, id }]; return id }
  /** One visit for each person, place and day. A stay in hospital is one visit from admission to discharge. */
  const visit = (pid: string, fac: string, ts: number, kind: VisitKind = 'out'): string =>
    (visits.find((v) => v.pid === pid && v.fac === fac && (v.kind === 'in' ? v.ts <= ts && (v.end ?? Infinity) >= ts : v.kind === kind && day(v.ts) === day(ts))) ?? { id: put({ pid, fac, ts, kind }) }).id

  // Stays first, because orders fall inside them.
  for (const [pid, ch] of Object.entries(s.charts)) {
    const open = visits.find((v) => v.pid === pid && v.kind === 'in' && !v.end)
    if (ch.at && !open) put({ pid, fac: here && now - (ch.orders.at(-1)?.ts ?? 0) < DAY ? here : 'mal', kind: 'in', ts: s.visits?.length ? now : Math.min(now, ...ch.orders.filter((o) => o.from !== 'unit' && now - o.ts < 30 * DAY).map((o) => o.ts)) })
    else if (!ch.at && open) visits = visits.map((v) => (v === open ? { ...v, end: now } : v))
  }
  const charts: Record<string, Chart> = {}
  let touched = false
  for (const [pid, ch] of Object.entries(s.charts)) {
    const facFor = (o: Order) => (o.from === 'unit' ? home(pid) : here && now - o.ts < 60_000 ? here : 'mal')
    let orders = ch.orders
    // A sample taken without a written order gets one: nothing is tested without being asked for.
    for (const y of samples) if (y.pid === pid && !y.order) {
      const free = orders.find((o) => o.item === y.item && (o.status === 'new' || o.status === 'accepted') && !samples.some((z) => z.order === o.id && z.status === 'open'))
      const id = free?.id ?? `sm${y.id}`, at = y.steps[0].ts
      if (!free && !orders.some((o) => o.id === id)) orders = [...orders, { id, item: y.item, from: 'unit', ts: at, status: y.status === 'done' ? 'done' : 'accepted', checks: [], ...(y.status === 'done' ? { result: ITEMS[y.item].ok } : {}) }]
      else if (free?.status === 'new') orders = orders.map((o) => (o === free ? { ...o, status: 'accepted' } : o))
      samples = samples.map((z) => (z === y ? { ...z, order: id } : z))
    }
    if (orders.some((o) => !o.visit)) orders = orders.map((o) => (o.visit ? o : { ...o, visit: visit(pid, facFor(o), o.ts) }))
    // A test done inside the hospital has a sample too, recorded when the laboratory accepts and answers.
    for (const o of orders) if (isLab(o) && (o.status === 'accepted' || o.status === 'done')) {
      const y = samples.find((z) => z.order === o.id && z.status !== 'void')
      if (!y) { const at = s.visits?.length ? now : o.ts; samples = [...samples, { id: `S-${o.id}`, pid, item: o.item, fac: visits.find((v) => v.id === o.visit)!.fac, order: o.id, inside: true, steps: (o.status === 'done' ? ['taken', 'received', 'result'] as const : ['taken', 'received'] as const).map((k) => ({ k, ts: at })), status: o.status === 'done' ? 'done' : 'open' }] }
      else if (y.inside && o.status === 'done' && y.status === 'open') samples = samples.map((z) => (z === y ? { ...z, status: 'done', steps: [...z.steps, { k: 'result', ts: now }] } : z))
    }
    const docs = ch.docs.some((d) => !d.visit && !d.tx) ? ch.docs.map((d) => (d.visit || d.tx ? d : { ...d, ...(s.tx.find((x) => x.pid === pid && x.type === d.id && x.status === 'done') ? { tx: s.tx.find((x) => x.pid === pid && x.type === d.id && x.status === 'done')!.id } : { visit: visits.filter((v) => v.pid === pid && v.ts <= d.ts).at(-1)?.id ?? visit(pid, here ?? home(pid), d.ts) }) })) : ch.docs
    charts[pid] = orders === ch.orders && docs === ch.docs ? ch : (touched = true, { ...ch, orders, docs })
  }
  if (samples.some((y) => !y.visit)) samples = samples.map((y) => (y.visit ? y : { ...y, visit: charts[y.pid]?.orders.find((o) => o.id === y.order)?.visit ?? visit(y.pid, y.fac, y.steps[0].ts) }))
  const refs = s.refs.map((r): Ref => {
    const sent = r.sent ?? visit(r.pid, r.from, r.ts), seen = r.seen ?? (r.status === 'arrived' ? visit(r.pid, r.fac, r.arrived ?? Math.min(now, r.at)) : undefined)
    return sent === r.sent && seen === r.seen ? r : { ...r, sent, ...(seen ? { seen } : {}) }
  })
  const readings = s.readings.map((r) => (r.visit ? r : { ...r, visit: visit(r.pid, home(r.pid), r.ts, 'home') }))
  const alerts = s.alerts.map((a) => (a.visit ? a : { ...a, visit: readings.find((r) => r.id === a.rid)?.visit ?? visit(a.pid, home(a.pid), a.ts) }))
  const pres = [...(s.pres ?? [])]
  for (const x of s.tx) if (x.type === 'approval' && x.item && x.pid) {
    const st = preState(x)
    if ((st === 'ok' || st === 'refused') && !pres.some((p) => p.id === x.id)) { const e = x.trail.at(-1)!; pres.push({ id: x.id, pid: x.pid, item: x.item, ok: st === 'ok', why: e.what, ts: e.ts, ...(st === 'ok' ? { until: e.ts + PRE_DAYS * DAY } : {}) }) }
  }
  const claims = s.claims.map((k): Claim => {
    if (k.visit) return k
    if (k.kind === 'home') { const r = readings.find((y) => y.id === k.rid); return r?.visit ? { ...k, visit: r.visit, plan: s.covers[r.pid]?.plan } : k }
    return { ...k, visit: charts[k.pid]?.orders.find((o) => o.id === k.oid)?.visit ?? visit(k.pid, k.fac ?? 'mal', k.ts), plan: s.covers[k.pid]?.plan }
  })
  const assets = s.assets.map((a, i) => (a.reg ? a : { ...a, reg: `MD-${String(20_001 + i)}`, line: s.tx.find((x) => x.id === a.tx)?.line ?? 'ln15', check: a.ts + CHECK_EVERY }))
  const same = <X,>(a: X[], b: X[]) => (a.length === b.length && a.every((x, i) => x === b[i]) ? a : b)
  return { ...s, visits, samples, pres: same(s.pres ?? [], pres), charts: touched ? charts : s.charts, refs: same(s.refs, refs), readings: same(s.readings, readings), alerts: same(s.alerts, alerts), claims: same(s.claims, claims), assets: same(s.assets, assets) }
}

export const visitOf = (s: State, id?: string): Visit | undefined => s.visits.find((v) => v.id === id)
/** From a result back to where it began. */
export function trailOf(s: State, pid: string, oid: string): { order: Order; sample?: Sample; visit?: Visit } | null {
  const order = s.charts[pid]?.orders.find((o) => o.id === oid)
  return order ? { order, sample: s.samples.filter((y) => y.order === oid).sort((a, b) => Number(a.status === 'void') - Number(b.status === 'void'))[0], visit: visitOf(s, order.visit) } : null
}
