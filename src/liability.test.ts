import { describe, expect, it } from 'vitest'
import { userFor } from './access'
import { capOf } from './accounts'
import { reduce } from './engine'
import { fieldsOf, startFields } from './fields'
import { fundAt } from './facility'
import { DAY } from './kit'
import { disputeFile, errAt, errVisits, namedOf, nearCar, reportBy } from './liability'
import { pracOf } from './practice'
import { CARS, PANELS } from './profile/main/liability'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), F = { file: { name: 'محضر', hash: 'h' }, coi: 'none' as const }
const run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s), fresh = () => initial('both', T0)
const ok = (id: string, p = {}): Action => ({ t: 'txAct', id, op: 'ok', p }), at = (s: State, id: string) => s.tx.find((x) => x.id === id)!
const ask = (s: State, who: string, type: string, data = {}, p = {}): [State, string] => { const r = run(s, who, { t: 'txStart', type, p: { title: `ط-${type}-${s.seq}`, data, ...p } }); return [r, r.tx.find((x) => x.title === `ط-${type}-${s.seq}`)?.id ?? ''] }
const NAMED = 'MP-10022', REPORT = { note: 'تقرير مسبب', data: { result: 'error', cause: 'late' } }
/** A complaint from the patient's own visit, about a named practitioner. */
const opened = (): [State, string] => { const s = run(fresh(), 'pt:p1'), v = errVisits(s, 'p1')[0], r = run(s, { t: 'errNew', visit: v.id, named: NAMED, text: 'تأخر التشخيص' }); return [r, r.tx.find((x) => !s.tx.some((y) => y.id === x.id))!.id] }
const reported = (): [State, string] => { let [s, id] = opened(); s = run(s, 'ldesk@b:liab', ok(id, { data: { panel: 'c3' } }), 'lsub@b:liab', ok(id, REPORT), 'bodyhead@b:liab', ok(id), 'ldesk@b:liab', ok(id)); expect([s.stop, at(s, id).status]).toEqual([null, 'done']); return [s, id] }

describe('path F: a medical error complaint', () => {
  it('starts from a visit in the patient’s own file', () => { const s = run(fresh(), 'pt:p1'); expect(run(s, { t: 'errNew', visit: 'zz', text: 'x' }).stop?.control).toBe('evidence'); const [r, id] = opened(); expect([at(r, id).pid, at(r, id).fac, r.errs[id].visit]).toEqual(['p1', errVisits(s, 'p1')[0].fac, errVisits(s, 'p1')[0].id]) })
  it('tells the complainant where it stands and when its period ends', () => {
    let [s, id] = opened(); expect(errAt(s, at(s, id))).toMatchObject({ until: reportBy(at(s, id)) }); const first = errAt(s, at(s, id)).where.en
    s = run(s, 'ldesk@b:liab', ok(id)); const now = errAt(s, at(s, id)); expect(now.where.en).not.toBe(first); expect(now.until).toBe(at(s, id).ts + 30 * DAY); expect(at(s, id).due).toBe(at(s, id).ts + 30 * DAY)
  })
  it('hides the practitioner’s name from everyone who is not competent', () => {
    const [s, id] = opened(), name = pracOf(s, NAMED)!.name.ar; for (const w of ['hhead@f:mal', 'minister@top', 'reviewer@b:uhia', 'bodyhead@b:acc', 'famdoc@f:tun', 'pt:p2', 'desk@f:mal']) expect(namedOf(s, capOf(s, w), id), w).toBeNull()
    for (const w of ['lsub@b:liab', 'pt:p1']) expect(namedOf(s, capOf(s, w), id)?.ar, w).toContain(name.split(' ')[1]); const old = fresh(), seen = (y: State) => [...y.tx, ...y.log].filter((x) => JSON.stringify(x).includes(NAMED)).length; expect(seen(s)).toBe(seen(old)); expect(JSON.stringify(at(s, id))).not.toContain(name)
  })
  it('keeps linked members out, by default and by refusal', () => {
    let [s, id] = opened(); const fac = at(s, id).fac!; s = { ...s, tx: s.tx.map((x) => (x.id === id ? { ...x, fac: 'mal' } : x)) }; expect(run(s, 'ldesk@b:liab', ok(id, { data: { panel: 'c1' } })).stop?.control).toBe('coi')
    s = run(s, 'ldesk@b:liab', ok(id)); expect(PANELS.find((p) => p.id === s.errs[id].panel)!.tied).not.toContain('mal'); expect(fac).toBeTruthy()
  })
  it('needs a reasoned report, and passes the lesson on with no name and no place', () => {
    let [s, id] = opened(); s = run(s, 'ldesk@b:liab', ok(id), 'lsub@b:liab', ok(id, { note: 'x' })); expect(s.stop?.control).toBe('reason'); const [r, k] = reported(), y = r.lessons.at(-1)!; expect(y.cause).toBe('late'); expect(Object.keys(y).sort()).toEqual(['cause', 'id', 'kind', 'ts']); expect(JSON.stringify(y)).not.toMatch(/p1|MP-|mal|tun/); expect(at(r, k).data?.cause).toBeUndefined()
  })
  it('lets the complainant appeal once, and keeps the writer of the report away', () => {
    let [s, id] = reported(); expect(run(s, 'pt:p2', { t: 'errAppeal', id, why: 'x' }).stop?.control).toBe('access'); s = run(s, 'pt:p1', { t: 'errAppeal', id, why: 'لم يُسمع كلامي' }); expect(s.stop).toBeNull(); const ap = s.errs[id].appeal!; expect(at(s, ap).type).toBe('liabappeal'); expect(errAt(s, at(s, id)).until).toBe(at(s, ap).due)
    expect(run(s, { t: 'errAppeal', id, why: 'x' }).stop?.control).toBe('dup'); const t = { ...s, errs: { ...s.errs, [id]: { ...s.errs[id], by: 'lappeal@b:liab' } } }; expect(run(t, 'lappeal@b:liab', ok(ap)).stop?.control).toBe('sod'); expect(run(s, 'lappeal@b:liab', ok(ap)).stop).toBeNull()
  })
  it('settles only with both written consents, then the fund pays', () => {
    let [s, id] = reported(), z: string; [s, z] = ask(s, 'lsub@b:liab', 'settle2', { case: id }); s = run(s, 'lsettle@b:liab', ok(z, { data: { yes1: 'yes', amount: 30000 } })); expect(s.stop?.control).toBe('consent')
    s = run(s, ok(z, { data: { yes1: 'yes', yes2: 'yes', amount: 30000 } }), 'bodyhead@b:liab', ok(z)); const gone = { ...s, pracs: s.pracs.map((p) => (p.id === NAMED ? { ...p, fund: undefined } : p)) }; expect(run(gone, 'lfund@b:liab', ok(z)).stop?.control).toBe('fund')
    s = run(s, 'lfund@b:liab', ok(z)); expect([s.stop, s.errs[id].paid]).toEqual([null, 30000]); expect(run(s, 'pt:p1', { t: 'errAppeal', id, why: 'x' }).stop).toBeNull()
    const w = { ...s, errs: { ...s.errs, [id]: { ...s.errs[id], waived: true } } }; expect(run(w, 'pt:p1', { t: 'errAppeal', id, why: 'x' }).stop?.control).toBe('checklist')
  })
  it('shows the fund certificate in the practitioner’s and the facility’s file', () => { const s = fresh(); expect(pracOf(s, NAMED)!.fund).toBeGreaterThan(T0); expect(fundAt(s, 'pv1', T0).st).not.toBe('none') })
  it('gives both sides of a dispute the same papers', () => { let s = fresh(), id: string; [s, id] = ask(s, 'hhead@f:mal', 'insdispute', {}, { on: 'site:mal' }); const xs = disputeFile(s, at(s, id), T0); expect(xs).toHaveLength(4); expect(xs[0].v.ar).toMatch(/^\d{4}-/); expect(at(s, id).due).toBeGreaterThan(T0) })
})
describe('an ambulance call', () => {
  const called = (where = 'a2'): [State, string] => { let s = fresh(), id: string; [s, id] = ask(s, 'bcall@b:amb', 'ambcall', { where }); s = run(s, 'bcall@b:amb', ok(id)); expect(s.stop).toBeNull(); return [s, id] }
  it('sends the nearest free car, and never a busy one', () => { const [s, id] = called(), t = s.trips.find((x) => x.tx === id)!; expect(CARS.find((c) => c.id === t.car)!.dist).toBe('a2'); expect(nearCar(s, 'a2')).not.toBe(t.car); expect(nearCar({ ...s, trips: CARS.map((c) => ({ ...t, car: c.id })) }, 'a2')).toBeNull() })
  it('asks nothing about insurance, at any step', () => { let [s, id] = called(); const names = [...startFields(s, 'ambcall'), ...[0, 1, 2].flatMap((n) => fieldsOf(s, { ...at(s, id), at: n }))].map((f) => `${f.k} ${f.name.en}`).join(' '); expect(names).not.toMatch(/insur|pay|cover|member/i) })
  it('hands over with two signatures and their times', () => {
    let [s, id] = called(); s = run(s, 'bcrew@b:amb', ok(id)); expect(s.stop?.control).toBe('evidence'); s = run(s, ok(id, { note: 'واعٍ، ألم بالصدر' })); expect([s.stop, s.trips.at(-1)!.took]).toEqual([null, undefined]); s = run(s, userFor(s, ok(id, F)) ?? 'desk@f:mal', ok(id, F)); const t = s.trips.at(-1)!; expect([at(s, id).status, t.gave?.ts, t.took?.ts]).toEqual(['done', T0, T0]); expect(t.gave!.by).toBe('bcrew@b:amb'); expect(t.took!.by).toMatch(/@f:/)
  })
})
describe('a complaint sent from the requests page', () => {
  it('also needs one of the patient’s own visits, and is tied to it', () => {
    let s = fresh(), id: string; [s, id] = ask(s, 'pt:p1', 'mederr'); expect([s.stop?.control, id]).toEqual(['evidence', '']); expect(startFields(run(fresh(), 'pt:p1'), 'mederr')[0].opts!.length).toBeGreaterThan(0)
    const v = errVisits(fresh(), 'p1')[0], other = errVisits(fresh(), 'p2')[0]; [s, id] = ask(fresh(), 'pt:p1', 'mederr', { visit: v.id }); expect([s.stop, at(s, id).fac, s.errs[id].visit]).toEqual([null, v.fac, v.id]); if (other) { [s, id] = ask(fresh(), 'pt:p1', 'mederr', { visit: other.id }); expect(s.stop?.control).toBe('evidence') }
  })
})
