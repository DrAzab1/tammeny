import { describe, expect, it } from 'vitest'
import { capNow, capOf } from './accounts'
import { alertsOf } from './alerts'
import { reduce } from './engine'
import { mayWork, licence, nextEnd, pointsOf, pracOf, pracOfAcct, pracsFor, rotaOf } from './practice'
import { affiliationAt } from './places'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), DAY = 86_400_000, F = { file: { name: 'محضر', hash: 'h' }, coi: 'none' as const }
const run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s), fresh = () => initial('both', T0)
const ok = (id: string, p = {}): Action => ({ t: 'txAct', id, op: 'ok', p }), P = (s: State, id: string) => pracOf(s, id)!
const ask = (s: State, who: string, type: string, on: string, data = {}): [State, string] => { const r = run(s, who, { t: 'txStart', type, p: { title: `ط-${type}`, on: `prac:${on}`, data } }); return [r, r.tx.find((x) => x.title === `ط-${type}`)?.id ?? ''] }
/** The state as if a practitioner’s licence ended yesterday. */
const ended = (acct: string) => { const s = fresh(), p = pracOfAcct(s, acct)!; return { ...s, pracs: s.pracs.map((x) => (x.id === p.id ? { ...x, until: T0 - DAY } : x)) } }

describe('path B: a practitioner from the degree to the renewal', () => {
  it('licenses only after equivalence, the Council’s result and the fund certificate', () => {
    let s = fresh(), id: string; const at = () => s.tx.find((x) => x.id === id)!
    s = run(s, 'spec@n42', { t: 'txStart', type: 'practice', p: { title: 'ترخيص', on: 'prac:MP-10025' } }); id = s.tx.find((x) => x.title === 'ترخيص')!.id
    s = run(s, 'head@n42', ok(id)); s = run(s, 'head@n57', ok(id)); expect([at().at, s.stop?.control]).toEqual([1, 'qualify'])
    let q: string; [s, q] = ask(s, 'hroll@b:council', 'qualeq', 'MP-10025'); s = run(s, 'head@n42', ok(q)); expect(s.stop?.control).toBe('evidence')
    s = run(s, 'head@n42', ok(q, { data: { ref: 'ج-55' } }), 'hroll@b:council', ok(q), 'head@n4', ok(q)); expect([s.stop, P(s, 'MP-10025').eq]).toEqual([null, T0])
    s = run(s, 'head@n57', ok(id)); expect(s.stop?.control).toBe('qualify')
    let e: string; [s, e] = ask(s, 'hroll@b:council', 'exam', 'MP-10025'); s = run(s, 'hroll@b:council', ok(e), 'hexam@b:council', ok(e)); expect(s.stop?.control).toBe('evidence')
    s = run(s, 'hexam@b:council', ok(e, { data: { result: 'pass' } }), 'hroll@b:council', ok(e)); expect([s.stop, P(s, 'MP-10025').exam]).toEqual([null, T0])
    expect(licence(P(s, 'MP-10025'), T0)).toBe('none')
    s = run(s, 'head@n57', ok(id), 'head@n42', ok(id)); expect([s.stop, licence(P(s, 'MP-10025'), T0)]).toEqual([null, 'valid'])
    expect(new Date(P(s, 'MP-10025').until!).getUTCFullYear()).toBe(new Date(T0).getUTCFullYear() + 5)
  })
  it('renews from the registration date, with points and the certificate', () => {
    let s = fresh(), id: string; [s, id] = ask(s, 'spec@n42', 'renewprac', 'MP-10024'); s = run(s, 'head@n42', ok(id), 'head@n57', ok(id)); expect(s.stop?.control).toBe('qualify')
    for (const act of ['saf26', 'inf26', 'web26', 'cpr26']) { let p: string; [s, p] = ask({ ...s, tx: s.tx.filter((x) => x.title !== 'ط-points') }, 'hroll@b:council', 'points', 'MP-10024', { act }); s = run(s, 'hcpd@b:council', ok(p)); if (act === 'web26') expect(s.stop?.control).toBe('qualify'); else if (act === 'cpr26') expect(s.stop?.control).toBe('dup'); else { s = run(s, 'hroll@b:council', ok(p)); expect(s.stop, act).toBeNull() } }
    expect(pointsOf(P(s, 'MP-10024'), T0)).toBe(210)
    s = { ...s, pracs: s.pracs.map((p) => (p.id === 'MP-10024' ? { ...p, cpd: [...p.cpd, { act: 'x', n: 50, ts: T0 }] } : p)) }; const was = P(s, 'MP-10024'), want = nextEnd(was, T0)
    s = run(s, 'head@n57', ok(id), 'head@n42', ok(id)); expect([s.stop, P(s, 'MP-10024').until]).toEqual([null, want]); expect(want).toBeGreaterThan(was.until!)
    expect(new Date(want).getUTCMonth()).toBe(new Date(was.reg!).getUTCMonth())
  })
  it('asks no points of those licensed before 2021, and no renewal without the certificate', () => {
    let s = fresh(), id: string; s = { ...s, pracs: s.pracs.map((p) => (p.id === 'MP-10023' ? { ...p, cpd: [], fund: undefined } : p)) }; [s, id] = ask(s, 'spec@n42', 'renewprac', 'MP-10023')
    s = run(s, 'head@n42', ok(id), 'head@n57', ok(id)); expect(s.stop).toBeNull(); s = run(s, 'head@n42', ok(id)); expect(s.stop?.control).toBe('fund')
  })
})
describe('a suspension', () => {
  const stopped = () => { let s = fresh(), id: string; [s, id] = ask(s, 'sroll@b:synd', 'suspend', 'MP-10021'); return run(s, 'bodyhead@b:synd', ok(id)) }
  it('takes the practitioner off the shifts of facilities under different bodies, at once', () => {
    const a = fresh(), b = stopped(), body = (id: string) => affiliationAt(a.facs.find((f) => f.id === id)!, T0).body, on = (s: State, f: string) => rotaOf(s, f).find((r) => r.p.id === 'MP-10021')!
    expect(body('mal')).not.toBe(body('ax1'))
    for (const f of ['mal', 'ax1', 'pv1']) { expect(on(a, f).on, f).toBe(true); expect(on(b, f).on, f).toBe(false) }
    expect([on(b, 'mal').cover?.id, on(b, 'ax1').cover?.id]).toEqual(['MP-10022', 'MP-10022'])
  })
  it('blocks a new shift, and ends by itself on the date in the decision', () => {
    const s = run(stopped(), 'hhead@f:mal', { t: 'rotaSet', prac: 'MP-10021', place: 'mal', day: T0 + 6 * DAY }); expect(s.stop?.control).toBe('licvalid')
    let t = fresh(), id: string; [t, id] = ask(t, 'sroll@b:synd', 'suspend', 'MP-10021'); t = run(t, 'bodyhead@b:synd', ok(id, { data: { until: new Date(T0 + 30 * DAY).toISOString().slice(0, 10) } }))
    expect([mayWork(P(t, 'MP-10021'), T0), mayWork(P(t, 'MP-10021'), T0 + 31 * DAY)]).toEqual([false, true])
  })
})
describe('work with no valid licence', () => {
  const order: Action = { t: 'order', item: 'para', why: 'ألم' }
  it('stops the prescription, and lets an emergency through with a written reason', () => {
    let s = run(ended('ward@f:mal/obgyn'), 'ward@f:mal/obgyn', order); expect(s.stop?.control).toBe('licvalid')
    s = run(s, { t: 'pracWhy', why: 'لا' }); expect(s.stop?.control).toBe('reason')
    s = run(s, { t: 'pracWhy', why: 'نزيف حاد ولا يوجد بديل' }, order); expect(s.stop?.control).not.toBe('licvalid')
    expect(s.log.some((x) => x.what.ar.includes('نزيف حاد'))).toBe(true); expect(reduce(s, order, T0 + 25 * 3_600_000).stop?.control).toBe('licvalid')
    expect(run(fresh(), 'ward@f:mal/obgyn', order).stop?.control).not.toBe('licvalid')
  })
  it('allows a shift, blocks one with an expired licence, and marks an emergency one', () => {
    const set = (prac: string, why?: string) => run(fresh(), 'hhead@f:dei', { t: 'rotaSet', prac, place: 'dei', day: T0 + 6 * DAY, why })
    expect([set('MP-10024').stop, set('MP-10023').stop?.control, set('MP-10023', 'حادث كبير').rota.at(-1)!.why]).toEqual([null, 'licvalid', 'حادث كبير'])
  })
  it('names a facility manager who is licensed and manages no other facility', () => {
    const go = (site: string, who: string) => { let s = run(fresh(), `owner@p:${site}`, { t: 'txStart', type: 'pvmanager', p: { title: 'مدير', data: { who } } }); const id = s.tx.find((x) => x.title === 'مدير')!.id; s = run(s, 'sroll@b:synd', ok(id)); return s.stop?.control ?? null }
    expect([go('pv8', 'pr1'), go('pv8', 'MP-10023'), go('pv8', 'MP-10022'), go('pv2', 'pr1')]).toEqual(['dup', 'licvalid', null, null])
  })
  it('warns the practitioner and the manager at 180, 60 and 15 days', () => {
    const at = (left: number) => { const s = fresh(), p = pracOfAcct(s, 'ward@f:mal/obgyn')!, t = { ...s, acct: 'ward@f:mal/obgyn', pracs: s.pracs.map((x) => (x.id === p.id ? { ...x, until: T0 + left * DAY } : x)) }; return alertsOf(t, T0).filter((x) => x.id.includes('|lic-')).map((x) => x.id.split('|')[1]) }
    expect([at(200), at(170), at(50), at(10)]).toEqual([[], ['lic-180'], ['lic-60'], ['lic-15']])
    expect(alertsOf(run(fresh(), 'hhead@f:mal'), T0).some((x) => x.id.includes('staff-'))).toBe(true)
  })
})
describe('who reads which file', () => {
  it('gives each account its own field only', () => {
    const s = fresh(), n = (id: string) => pracsFor(s, capOf(s, id))
    expect(n('ward@f:mal/obgyn').length).toBe(1); expect(n('dreg@b:drug').every((p) => p.job === 'pharm')).toBe(true); expect(n('hhead@f:mal').every((p) => p.works.includes('mal'))).toBe(true); expect([n('pt:p1').length, n('pstore@b:proc').length, n('hroll@b:council').length]).toEqual([0, 0, s.pracs.length])
  })
  it('shows a difference between the two registers until it is matched', () => {
    let s = fresh(), id: string; expect(P(s, 'MP-10026').reg).not.toBe(P(s, 'MP-10026').roll); [s, id] = ask(s, 'hroll@b:council', 'regmatch', 'MP-10026')
    s = run(s, 'head@n42', ok(id), 'sroll@b:synd', ok(id), 'head@n42', ok(id)); expect([s.stop, P(s, 'MP-10026').roll]).toEqual([null, P(s, 'MP-10026').reg])
  })
  it('certifies in an approved place under a licensed supervisor', () => {
    const go = (place: string, sup: string) => { const [s, id] = ask(fresh(), 'hroll@b:council', 'board', 'MP-10024', { place, sup }); return run(s, 'hroll@b:council', ok(id)).stop?.control ?? null }
    expect([go('dei', 'MP-10022'), go('mal', 'MP-10023'), go('mal', 'MP-10022')]).toEqual(['qualify', 'licvalid', null]); expect(capNow(fresh())).toBeNull(); expect(F.coi).toBe('none')
  })
  it('registers in the system only a licensed practitioner, at a place of work', () => {
    const go = (who: string) => { let s = run(fresh(), 'hhead@f:mal', { t: 'txStart', type: 'accprac', p: { title: 'تسجيل', fac: 'mal', data: { who } } }); const id = s.tx.find((x) => x.title === 'تسجيل')!.id; s = run(s, 'areg@b:acc', ok(id)); return s.stop?.control ?? null }
    expect([go('MP-10025'), go('MP-10023'), go('MP-10022')]).toEqual(['licvalid', 'licvalid', null])
  })
})
