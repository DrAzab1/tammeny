import { beforeAll, describe, expect, it } from 'vitest'
import { capOf, playerOf } from './accounts'
import { may, userFor } from './access'
import { typeOf } from './catalog'
import { reduce } from './engine'
import { ITEMS } from './hospital'
import { linkAll, trailOf, visitOf } from './links'
import { bossOf, chainOf, teamOf } from './people'
import { load, save, setStore } from './storage'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), fresh = () => initial('both', T0), run = (s: State, ...xs: Action[]) => xs.reduce((x, a) => reduce(x, a, T0), s)
let mem: Record<string, string> = {}
beforeAll(() => setStore({ get: (k) => mem[k] ?? null, set: (k, v) => { mem[k] = v }, remove: (k) => { delete mem[k] } }))
/** Every laboratory result reaches its sample, order and visit; every record names its visit. */
function whole(s: State) {
  for (const [pid, c] of Object.entries(s.charts)) for (const o of c.orders) {
    const y = trailOf(s, pid, o.id)!
    expect(y.visit?.pid, `${pid} ${o.id}`).toBe(pid)
    if (o.status === 'done' && ITEMS[o.item].kind === 'lab') expect(y.sample?.order, `${pid} ${o.id}`).toBe(o.id)
  }
  for (const y of s.samples) { expect(s.charts[y.pid].orders.some((o) => o.id === y.order), y.id).toBe(true); expect(visitOf(s, y.visit), y.id).toBeDefined() }
  for (const r of s.refs) { expect(visitOf(s, r.sent)?.fac, r.id).toBe(r.from); if (r.status === 'arrived') expect(visitOf(s, r.seen)?.fac, r.id).toBe(r.fac) }
  for (const a of s.alerts) expect(visitOf(s, a.visit), a.id).toBeDefined()
  for (const k of s.claims) if (k.kind === 'facility') expect(visitOf(s, k.visit)?.pid, k.id).toBe(k.pid)
  for (const [pid, c] of Object.entries(s.charts)) for (const d of c.docs) expect(!!d.tx || visitOf(s, d.visit)?.pid === pid, d.code).toBe(true)
  for (const a of s.assets) expect(a.reg && a.line && a.check, a.id).toBeTruthy()
  expect(new Set(s.visits.map((v) => v.id)).size).toBe(s.visits.length)
}

describe('linked records', () => {
  it('links the sample data', () => whole(fresh()))
  it('follows a new result back to its sample, order and visit', () => {
    let s = run(fresh(), { t: 'smTake', pid: 'p1', item: 'lipids', fac: 'tun' })
    const y = s.samples[0]; expect(s.charts.p1.orders.find((o) => o.id === y.order)?.status).toBe('accepted')
    s = run(s, { t: 'smStep', id: y.id, k: 'sent' }, { t: 'smStep', id: y.id, k: 'received' }, { t: 'smStep', id: y.id, k: 'result' }); whole(s)
    const x = trailOf(s, 'p1', y.order!)!; expect([x.order.status, x.sample?.id, x.visit?.fac]).toEqual(['done', y.id, 'tun'])
    expect(s.charts.p1.orders.filter((o) => o.item === 'lipids' && o.ts === T0)).toHaveLength(1)
  })
  it('keeps one order when a broken sample is taken again', () => {
    let s = run(fresh(), { t: 'smTake', pid: 'p1', item: 'lipids', fac: 'tun' }); const first = s.samples[0]
    s = run(s, { t: 'smAgain', id: first.id }); expect([s.samples[0].order, s.samples[0].id === first.id]).toEqual([first.order, false]); whole(s)
  })
  it('reaches both visits from a referral', () => {
    let s = run(fresh(), { t: 'refBook', pid: 'p1', slot: 'k2', dx: 'I10', why: 'ضغط غير منضبط' }); const id = s.refs[0].id
    expect([visitOf(s, s.refs[0].sent)?.fac, s.refs[0].seen]).toEqual(['tun', undefined])
    s = run(s, { t: 'refArrive', id }); const r = s.refs.find((x) => x.id === id)!; expect([visitOf(s, r.sent)?.fac, visitOf(s, r.seen)?.fac]).toEqual(['tun', 'mal']); whole(s)
  })
  it('changes nothing the second time', () => { const s = fresh(), y = linkAll(s, T0); expect([y.visits, y.samples, y.charts, y.refs, y.claims, y.assets].every((x, i) => x === [s.visits, s.samples, s.charts, s.refs, s.claims, s.assets][i])).toBe(true) })
  it('opens a save made before the links existed, and links it', () => {
    const strip = (x: unknown): unknown => (Array.isArray(x) ? x.map(strip) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !['visit', 'sent', 'seen', 'visits', 'pres', 'reg'].includes(k)).map(([k, v]) => [k, strip(v)])) : x)
    const old = strip(fresh()) as State; old.samples = old.samples.filter((y) => !y.inside).map(({ order: _, ...y }) => y); mem = {}; save(old)
    const s = load(); whole(s); expect(s.charts.p1.entries.length).toBe(old.charts.p1.entries.length)
  })
})

describe('licensing', () => {
  it('leaves the facility licence to the governor, after examination and inspection', () => {
    for (const id of ['facility', 'renew']) { const st = typeOf(id).steps; expect(st.map((x) => `${x.role}.${x.verb}`), id).toEqual(['pcare.check', 'pcare.visit', 'governor.decide', 'license.issue']) }
    expect(typeOf('renewprac').steps.map((x) => x.role)).toEqual(['license', 'council', 'license'])
  })
  it('puts the governor outside the line of the Ministry', () => { expect(bossOf('governor@gov:dma')).toBeNull(); expect(teamOf('minister@top')).not.toContain('governor@gov:dma'); expect(chainOf('inspector@gov:dma')).toEqual(['pcare@gov:dma', 'under@gov:dma', 'minister@top']) })
  it('refuses the decision of anyone but the governor, and accepts the governor’s', () => {
    let s = run(fresh(), { t: 'sign', id: 'spec@n100' }, { t: 'txStart', type: 'facility', p: { title: 'عيادة توضيحية', fac: 'mal' } }); s = run(run(s, { t: 'signOut' }), { t: 'txStart', type: 'facility', p: { title: 'عيادة توضيحية', fac: 'mal' } })
    const id = s.tx[0].id, step = (st: State, p = {}): State => { const a = { t: 'txAct', id, op: 'ok', p } as Action, u = userFor(st, a)!; return run(st, { t: 'sign', id: u, quiet: true }, a) }
    expect(userFor(s, { t: 'txAct', id, op: 'ok', p: {} })).toBe('examiner@gov:dma'); s = step(s)
    expect(userFor(s, { t: 'txAct', id, op: 'ok', p: {} })).toBe('inspector@gov:dma'); s = step(s, { file: { name: 'محضر.pdf', hash: 'x' } })
    const a: Action = { t: 'txAct', id, op: 'ok', p: { note: 'مستوفٍ' } }
    for (const u of ['head@n1', 'minister@top', 'under@gov:dma', 'inspector@gov:dma', 'governor@gov:dmb']) expect(may(s, capOf(s, u), a), u).toBe(false)
    expect(run(run(s, { t: 'sign', id: 'under@gov:dma', quiet: true }), a).stop?.control).toBe('access')
    const y = run(run(s, { t: 'sign', id: playerOf('governor'), quiet: true }), a); expect(y.stop).toBeNull(); expect(y.tx.find((x) => x.id === id)!.at).toBe(3)
  })
})
