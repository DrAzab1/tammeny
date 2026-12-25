import { describe, expect, it } from 'vitest'
import { may, opens, userFor } from './access'
import { capOf } from './accounts'
import { facClaims } from './claims'
import { reduce } from './engine'
import { DAY } from './kit'
import { dealFor, left, owed, payerAt, payRowsOf, priceOn, toPlace, unplaced, visitsOf } from './payer'
import { affiliationAt, facOf } from './places'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), F = { file: { name: 'محضر', hash: 'h' }, coi: 'none' as const }, date = (n: number) => new Date(T0 + n * DAY).toISOString().slice(0, 10)
const run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s), fresh = () => initial('both', T0)
const ok = (id: string, p = {}): Action => ({ t: 'txAct', id, op: 'ok', p }), at = (s: State, id: string) => s.tx.find((x) => x.id === id)!
const ask = (s: State, who: string, type: string, data = {}, p = {}): [State, string] => { const r = run(s, who, { t: 'txStart', type, p: { title: `ط-${type}-${s.seq}`, data, ...p } }); return [r, r.tx.find((x) => x.title === `ط-${type}-${s.seq}`)?.id ?? ''] }
const hio = (s: State) => s.patients.find((p) => payerAt(s, p.id, T0) === 'hio')!.id
/** The account whose turn it is, found by the same rule the app uses. */
const turn = (s: State, id: string) => { const x = at(s, id), f = x.fac ?? 'mal', all = [userFor(s, ok(id)) ?? '', `desk@f:${f}`, `hhead@f:${f}`, `uhead@f:${f}`, `famdoc@f:${f}`, 'famdoc@f:tun', 'uhead@f:tun', ...['hroll', 'hcpd', 'hexam', 'bodyhead'].map((p) => `${p}@b:council`), 'spec@n57', 'head@n57', 'spec@n100']; const who = all.find((a) => { const c = a ? capOf(s, a) : null; return !!c && may(s, c, ok(id)) }); expect(who, `${x.type} ${x.at}`).toBeTruthy(); return who! }
/** No moment without a system, and none with two that both pay. */
const whole = (s: State, pid: string) => { const xs = payRowsOf(s, pid); for (let i = 1; i < xs.length; i++) expect(xs[i].from, pid).toBe(xs[i - 1].to); expect(xs.at(-1)!.to === undefined || xs.at(-1)!.to! > T0, pid).toBe(true) }

describe('one system for each citizen on each date', () => {
  it('gives everybody one system today, with no gap and no overlap', () => { const s = fresh(); for (const p of s.patients) { expect(payRowsOf(s, p.id).length, p.id).toBeGreaterThan(0); whole(s, p.id) } })
  it('refuses a second system, and moves the person instead', () => {
    const s = run(fresh(), 'imembers@b:hio'), pid = hio(s), r = run(s, { t: 'payAdd', pid, sys: 'uhi', from: T0 }); expect(r.stop?.control).toBe('onesys'); expect(r.payRows).toBe(s.payRows)
    const m = run(s, { t: 'payMove', pid, sys: 'uhi', from: T0 + 5 * DAY, why: 'انتقال' }); expect(m.stop).toBeNull(); expect([payerAt(m, pid, T0), payerAt(m, pid, T0 + 6 * DAY)]).toEqual(['hio', 'uhi']); whole(m, pid)
    expect(run(s, { t: 'payAdd', pid: 'g1', sys: 'hio', from: T0 }).stop).toBeNull(); expect(run(s, { t: 'payMove', pid, sys: 'uhi', from: T0, why: ' ' }).stop?.control).toBe('reason')
  })
  it('moves a member to the new system with the monthly treatment untouched', () => {
    let s = fresh(), id: string; const pid = hio(s), chart = s.charts[pid]; [s, id] = ask(s, 'imembers@b:hio', 'hiomove', { who: pid }); expect(at(s, id).pid).toBe(pid)
    s = run(s, 'imembers@b:hio', ok(id)); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { data: { until: date(20) } }), 'ibranch@b:hio', ok(id), 'ubranch@b:uhia', ok(id, F)); expect([s.stop, at(s, id).status]).toEqual([null, 'done'])
    expect([payerAt(s, pid, T0 + 19 * DAY), payerAt(s, pid, T0 + 21 * DAY)]).toEqual(['hio', 'uhi']); whole(s, pid); expect(s.charts[pid].meds).toEqual(chart.meds); expect(s.charts[pid].orders.map((o) => o.id)).toEqual(chart.orders.map((o) => o.id))
  })
})
describe('path D: one file across three bodies', () => {
  const trip = () => {
    let s = fresh(), id: string; const pid = hio(s)
    ;[s, id] = ask(s, 'irefer@b:hio', 'hioref', {}, { pid }); s = run(s, 'irefer@b:hio', ok(id), 'ireview@b:hio', ok(id)); expect(s.stop?.control).toBe('evidence')
    s = run(s, ok(id, { data: { ceiling: 20000, until: date(30) } }), 'cmed@b:cco', ok(id)); expect(s.stop).toBeNull(); const one = id
    ;[s, id] = ask(s, 'irefer@b:hio', 'refteach', {}, { pid }); s = run(s, 'grefer@b:gothi', ok(id)); expect(s.stop?.control).toBe('evidence')
    s = run(s, ok(id, { data: { bed: '12' } }), 'gcare@b:gothi', ok(id), 'grefer@b:gothi', ok(id)); expect(s.stop).toBeNull(); const two = id
    ;[s, id] = ask(s, 'grefer@b:gothi', 'refuniv', {}, { pid }); s = run(s, 'vbeds@b:univ', ok(id, { data: { bed: '7' } }), 'vmanage@b:univ', ok(id), 'vbeds@b:univ', ok(id)); expect(s.stop).toBeNull()
    return { s, pid, ids: [one, two, id] }
  }
  it('keeps one file, knows the bed and the payer before moving, and gives both visit numbers', () => {
    const { s, pid } = trip(), v = visitsOf(s, pid); expect(v.map((x) => x.at)).toEqual(['cco', 'gothi', 'univ']); expect(new Set(v.map((x) => x.pid)).size).toBe(1); expect(v.every((x) => x.payer === 'hio')).toBe(true)
    expect(v[1].sentNo).toBe(v[0].no); expect(v[2].sentNo).toBe(v[1].no); expect([v[1].bed, v[2].bed]).toEqual(['12', '7']); expect(new Set(v.map((x) => x.no)).size).toBe(3)
  })
  it('tells each body what it owes or is owed, from the visits themselves', () => {
    const { s } = trip(), xs = owed(s, { payer: 'hio' }); expect(xs.map((x) => x.at).sort()).toEqual(['cco', 'gothi', 'univ']); expect(xs.reduce((n, x) => n + x.sum, 0)).toBe(s.tripVisits.reduce((n, v) => n + v.cost, 0)); expect(owed(s, { at: 'univ' })).toHaveLength(1)
  })
  it('ends with the family doctor, who gets a written plan', () => {
    const { s, ids } = trip(), step = (p = {}) => run(s, turn(s, ids[2]), ok(ids[2], p)); expect(step().stop?.control).toBe('reason'); const r = step({ note: 'متابعة كل شهر' }); expect(r.stop).toBeNull(); expect(r.tripVisits.at(-1)!.back).toBe(T0); expect(r.tripVisits.at(-1)!.plan).toContain('متابعة كل شهر')
  })
})
describe('path E: a governorate joins', () => {
  it('writes every destiny before moving, keeps health offices, and moves members with no gap', () => {
    let s = fresh(), id: string; const gov = 'dma', count = toPlace(s, gov, T0).length; [s, id] = ask(s, 'eexec@b:eha', 'govjoin', { gov }); expect(id).not.toBe('')
    s = run(s, 'ejoin@b:eha', ok(id), 'areg@b:acc', ok(id), 'eexec@b:eha', ok(id, F)); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { ...F, data: { until: date(40) } }), 'ebranch@b:eha', ok(id, F)); expect(s.stop?.control).toBe('checklist')
    expect(run(s, { t: 'fateSet', place: 'mlo', k: 'assets', v: 'move' }).stop?.control).toBe('checklist')
    for (const { place, k } of unplaced(s, gov, T0)) s = run(s, { t: 'fateSet', place, k, v: facOf(s, place)!.type === 'office' ? 'stay' : 'move' })
    expect(unplaced(s, gov, T0)).toEqual([]); s = run(s, ok(id, F)); expect(s.stop).toBeNull()
    expect([affiliationAt(facOf(s, 'mal')!, T0).body, affiliationAt(facOf(s, 'mal')!, T0 + 41 * DAY).body, affiliationAt(facOf(s, 'mlo')!, T0 + 41 * DAY).body]).toEqual(['curative', 'eha', 'preventive'])
    const was = s.patients.filter((p) => facOf(s, p.fac)?.gov === gov && payerAt(s, p.id, T0) === 'hio').map((p) => p.id); expect(was.length).toBeGreaterThan(0)
    s = run(s, 'imembers@b:hio', ok(id), 'ubranch@b:uhia', ok(id), 'eregion@b:eha', ok(id)); expect([s.stop, at(s, id).status]).toEqual([null, 'done'])
    for (const p of was) { expect([payerAt(s, p, T0 + 39 * DAY), payerAt(s, p, T0 + 41 * DAY)], p).toEqual(['hio', 'uhi']); whole(s, p) }
    expect(s.frozen.at(-1)!.rows.map((r) => r.v)).toEqual([count - 1, was.length])
  })
})
describe('path H: a citizen with no insurance', () => {
  const decided = () => { let s = fresh(), id: string; [s, id] = ask(s, 'pt:g1', 'state', {}, { pid: 'g1' }); s = run(s, turn(s, id), ok(id)); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { data: { d1: 'أ', d2: 'أ', d3: 'ب' } })); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { data: { d1: 'أ', d2: 'ب', d3: 'ج' } })); s = run(s, turn(s, id), ok(id)); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { data: { amount: 5000 } })); s = reduce({ ...s, acct: null, role: 'fund' }, ok(id), T0); return { s, id } }
  it('goes from a committee of three to a decision with a visible balance', () => {
    const { s, id } = decided(); expect([s.stop, at(s, id).status]).toEqual([null, 'done']); const g = s.stateDecs[0]; expect([g.pid, g.amount, payerAt(s, 'g1', T0)]).toEqual(['g1', 5000, 'state']); whole(s, 'g1')
    const r = run(s, `desk@f:${g.place}`, { t: 'grantUse', id: g.id, n: 1200, what: 'أشعة' }); expect([r.stop, left(r.stateDecs[0])]).toEqual([null, 3800]); expect(run(r, { t: 'grantUse', id: g.id, n: 3801, what: 'أشعة' }).stop?.control).toBe('budget')
    expect(run(s, g.place === 'min' ? 'desk@f:dei' : 'desk@f:min', { t: 'grantUse', id: g.id, n: 10, what: 'أشعة' }).stateDecs[0].used).toEqual([])
  })
  it('is refused to a person another system covers', () => { let s = fresh(), id: string; [s, id] = ask(s, 'pt:p1', 'state', {}, { pid: 'p1' }); expect(run(s, turn(s, id), ok(id, { data: { d1: 'أ', d2: 'ب', d3: 'ج' } })).stop?.control).toBe('onesys') })
})
describe('contracts, reports, prices and training places', () => {
  it('names an alternative before a provider is excluded, and lets current treatment go on', () => {
    let s = fresh(), id: string; const site = 'psu', b = facClaims(s).find((x) => x.fac === site)!; s = { ...s, siteEvs: [...s.siteEvs, { id: 'z1', site, k: 'deal', ts: T0 - 90 * DAY, to: T0 + 90 * DAY }] }; expect(dealFor(s, site, 'p5', T0)).toBe('ok')
    ;[s, id] = ask(s, 'ucontract@b:uhia', 'exclude', {}, { on: `site:${site}` }); s = { ...s, tx: s.tx.map((x) => (x.id === id ? { ...x, at: 2 } : x)) }; s = run(s, 'uexec@b:uhia', ok(id)); expect(s.stop?.control).toBe('accfirst')
    const alt = 'pss'; s = { ...s, siteEvs: [...s.siteEvs, { id: 'z2', site: alt, k: 'acc', ts: T0 - DAY, to: T0 + 300 * DAY }, { id: 'z3', site: alt, k: 'deal', ts: T0 - DAY, to: T0 + 300 * DAY }] }; s = run(s, ok(id, { data: { alt } })); expect([s.stop, s.alts[site]]).toEqual([null, alt])
    expect([dealFor(s, site, b.pid, T0), dealFor(s, site, 'p5', T0)]).toEqual(['old', 'no'])
  })
  it('freezes an approved report and opens each number on its source', () => {
    let s = fresh(), id: string; [s, id] = ask(s, 'uactuary@b:uhia', 'insreport'); s = run(s, 'uactuary@b:uhia', ok(id), 'uexec@b:uhia', ok(id), 'bodyhead@b:uhia', ok(id)); expect([s.stop, at(s, id).status]).toEqual([null, 'done']); const r = s.frozen.at(-1)!; expect(r.rows.every((x) => x.to)).toBe(true); expect(r.rows[0].v).toBe(s.patients.filter((p) => payerAt(s, p.id, T0) === 'uhi').length)
    const m = run(s, 'imembers@b:hio', { t: 'payMove', pid: hio(s), sys: 'uhi', from: T0, why: 'نقل' }); expect(m.frozen.at(-1)).toEqual(r)
  })
  it('counts the performance report from the work, and takes no typed number', () => { let s = fresh(), id: string; [s, id] = ask(s, 'eregion@b:eha', 'perfreport', { v: 999 }); s = run(s, 'eregion@b:eha', ok(id), 'eexec@b:eha', ok(id), 'bodyhead@b:eha', ok(id)); expect(s.stop).toBeNull(); expect(s.frozen.at(-1)!.rows[0].v).toBe(s.facs.filter((f) => affiliationAt(f, T0).body === 'eha').length); expect(s.frozen.at(-1)!.rows.some((r) => r.v === 999)).toBe(false) })
  it('uses the price of the day of the service', () => {
    let s = fresh(), id: string; const old = priceOn(s, 'dialysis', T0); expect(priceOn(s, 'dialysis', T0 - 100 * DAY)).not.toBe(old); [s, id] = ask(s, 'cprice@b:cco', 'ccoprice', { item: 'dialysis', price: 1100, until: date(10) }); s = run(s, 'cprice@b:cco', ok(id), 'bodyhead@b:cco', ok(id), 'minister@top', ok(id)); expect([s.stop, at(s, id).status]).toEqual([null, 'done']); expect([priceOn(s, 'dialysis', T0), priceOn(s, 'dialysis', T0 + 11 * DAY)]).toEqual([old, 1100])
  })
  it('takes no more trainees than the approved capacity', () => {
    let s = fresh(), id: string; s = { ...s, caps: { ...s.caps, mal: 0 } }; [s, id] = ask(s, 'hroll@b:council', 'board', { place: 'mal', sup: 'MP-10022' }, { on: 'prac:MP-10024' }); expect(run(s, turn(s, id), ok(id)).stop?.control).toBe('qualify')
  })
  it('opens no claim for a vaccination or an ambulance call', () => {
    const s = fresh(), n = facClaims(s).length, [r] = ask(s, 'bcall@b:amb', 'ambcall'); expect(facClaims(r).length).toBe(n); expect(facClaims(run(s, 'desk@f:mal', { t: 'vaccGive', id: 'penta1' } as Action)).length).toBe(n)
  })
  it('closes the page to bodies that pay and receive nothing', () => { const s = fresh(); expect(['hroll@b:council', 'bodyhead@b:drug', 'bodyhead@b:synd'].map((w) => opens(capOf(s, w), 'payer'))).toEqual([false, false, false]); expect(['imembers@b:hio', 'pt:p1', 'desk@f:mal'].map((w) => opens(capOf(s, w), 'payer'))).toEqual([true, true, true]) })
})
