import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { capNow } from './accounts'
import { aboutChild, bundle, fair, falseShare, hear, paper, plansOf, readyOf, results, SAYINGS, shareOf, todayOf, tryIt, warnsOf } from './ahead'
import { typeOf } from './catalog'
import { daysFrom, midnight, slotsOf } from './citizen'
import { SAMPLE_GOVS } from './places'
import { CALENDAR } from './profile/words'
import { initial, type Action, type State } from './state'
import { isOff } from './values'

const T0 = new Date().setHours(11, 0, 0, 0), DAY = 86_400_000, BASE = initial('both', T0), go = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s), as = (id: string, s = BASE) => go(s, { t: 'sign', id })
describe('the service starts from the event', () => {
  it('offers a plan, and starts nothing before the person agrees', () => {
    const s = as('pt:p3'), p = plansOf(s, 'p3', T0).find((x) => x.id.endsWith(':preg'))!; expect(p.take.length).toBeGreaterThan(0); expect(p.said).toBeUndefined()
    const y = go(s, { t: 'fwPlan', id: p.id, take: [p.take[0], 'nothing'] }); expect(y.plans[p.id]).toEqual([p.take[0]]); expect(y.tx.length).toBe(s.tx.length)
    expect(plansOf(s, 'k1', T0).some((x) => x.id.endsWith(':preg'))).toBe(false)
  })
  it('gives every suggestion a reason and a source, and hides one called wrong', () => {
    const s = as('pt:p2'), all = [...plansOf(s, 'p2', T0), todayOf(s, 'p2', T0)!, ...readyOf(s, 'p2', T0)]; expect(all.length).toBeGreaterThan(3)
    for (const x of all) { expect([x.why.ar, x.why.en, x.src.ar, x.src.en].every(Boolean), x.id).toBe(true) }
    const y = go(s, { t: 'fwWrong', id: todayOf(s, 'p2', T0)!.id }); expect(todayOf(y, 'p2', T0)?.id).not.toBe(todayOf(s, 'p2', T0)!.id); expect(y.wrong.length).toBe(1)
  })
})
describe('words instead of lists', () => {
  it('opens emergency care at once for a danger sign', () => { for (const x of ['مش قادر أتنفس', 'ألم في الصدر', 'أبويا فقد الوعي', 'عنده تشنج', 'chest pain', 'heavy bleeding', 'I want to kill myself']) expect(hear(x), x).toEqual({ red: true }) })
  it('asks about safety, then names the right service', () => {
    for (const [x, id] of [['ابني عنده حرارة', 'fever'], ['ضرسي بيوجعني', 'tooth'], ['عايز تحليل', 'lab'], ['my tooth hurts', 'tooth'], ['I need a refill', 'med']]) { const r = hear(x); expect(r && !r.red ? r.said.id : null, x).toBe(id) }
    expect(aboutChild('ابني عنده حرارة')).toBe(true); expect(hear('كلام غير مفهوم')).toBeNull(); for (const x of SAYINGS) expect(typeOf(x.svc), x.svc).toBeTruthy()
  })
})
describe('a warning before the problem', () => {
  it('reaches those who can act, hides the person from leaders above, and counts false alarms', () => {
    const s = as('pharm@f:mal'), ids = ['pharm@f:mal', 'doctor@f:mal', 'exec@f:mal'].flatMap((id) => { const y = as(id); return warnsOf(y, capNow(y), T0) }); expect(ids.length).toBeGreaterThan(0)
    for (const x of ids) expect(x.why.ar && x.src.ar).toBeTruthy()
    for (const [id, not] of [['pharm@f:mal', ['late', 'dev', 'busy']], ['doctor@f:mal', ['dev', 'busy']]] as const) { const y = as(id); expect(warnsOf(y, capNow(y), T0).filter((x) => (not as readonly string[]).includes(x.kind)), id).toEqual([]) }
    const top = go(BASE, { t: 'sign', id: 'minister@top' }), up = { ...capNow(s)!, place: 'n1', lead: true }; expect(warnsOf(top, up, T0).every((x) => !x.pid)).toBe(true)
    const was = falseShare(s), y = go(s, { t: 'fwWarn', id: ids[0].id, ok: false }); expect(falseShare(y)).toMatchObject({ n: was.n + 1, bad: was.bad + 1 }); expect(go(y, { t: 'fwWarn', id: ids[0].id, ok: true }).calls.length).toBe(y.calls.length)
  })
})
describe('trying a decision', () => {
  it('changes nothing until numbers change, and never raises the wait', () => {
    const a = tryIt(BASE, 0, 0), b = tryIt(BASE, 10, 2); expect([a.then, a.cost, a.hours]).toEqual([a.wait, 0, 0]); expect(a.wait).toBeGreaterThan(0); expect(b.then).toBeLessThan(a.wait); expect(b.cost).toBeGreaterThan(0)
  })
})
describe('home readings and the record that travels', () => {
  it('sends nothing without consent, refuses the impossible, and stops when asked', () => {
    const s = as('pt:p2'), read = (y: State, sys = 128, dia = 82) => go(y, { t: 'fwRead', sys, dia }); expect(read(s).stop?.control).toBe('consent')
    const on = go(s, { t: 'fwHome', on: true }), got = read(on); expect(got.sent.length).toBe(1); expect(readyOf(got, 'p2', T0).some((x) => x.x.en.includes('128/82'))).toBe(true)
    for (const [a, b] of [[99999, 80], [-1, 5], [80, 120], [NaN, 80]]) expect(read(on, a, b).stop?.msg.en).toContain('Measure again'); expect(read(go(got, { t: 'fwHome', on: false })).stop?.control).toBe('consent')
  })
  it('needs consent, ends after a day or when stopped, and holds only the owner', () => {
    const s = as('pt:p2'); expect(go(s, { t: 'fwShare', agree: false }).stop?.control).toBe('consent')
    const y = go(s, { t: 'fwShare', agree: true }), c = y.shared[0].code; expect(shareOf(y, c, T0)).toBeTruthy(); expect(shareOf(y, c, T0 + DAY + 1)).toBeUndefined(); expect(shareOf(go(y, { t: 'fwShareEnd', code: c }), c, T0 + 1)).toBeUndefined()
    const b = bundle(y, 'p2', T0); expect(b.resourceType).toBe('Bundle'); expect(b.entry.map((e) => (e.resource as { resourceType: string }).resourceType)).toEqual(expect.arrayContaining(['Patient', 'AllergyIntolerance', 'Condition', 'MedicationStatement'])); expect(JSON.stringify(b)).not.toMatch(/Patient\/(?!p2")/)
  })
})
describe('work without a network', () => {
  const at = 'tun'
  it('loses nothing, and leaves a conflict to a person', () => {
    const s = as(`pharm@f:${at}`), x = paper(s, at).find((y) => { const r = go(s, { t: 'rxGive', pid: y.pid, id: y.order } as Action); return !r.stop && r.charts[y.pid].orders.find((o) => o.id === y.order)!.status === 'done' })!, give = (n: 1 | 2): Action => ({ t: 'fwGive', pid: x.pid, order: x.order, at: n })
    expect(go(s, give(1)).stop?.control).toBe('access')
    const off = go(s, { t: 'fwCut', on: true }, give(1), give(2)); expect(off.cut!.q.length).toBe(2); expect(off.charts[x.pid]).toBe(s.charts[x.pid])
    const on = go(off, { t: 'fwCut', on: false }); expect(on.cut).toBeNull(); expect(on.charts[x.pid].orders.find((o) => o.id === x.order)!.status).toBe('done'); expect(on.clash.map((y) => y.at)).toEqual([2]); expect(go(on, { t: 'fwFix', id: on.clash[0].id, keep: false }).clash).toEqual([])
  })
})
describe('what the leader sees first', () => {
  it('shows eight results, each counted from records', () => {
    const xs = results(BASE); expect(xs.map((x) => x.id)).toEqual(['control', 'began', 'deaths', 'way', 'saved', 'proof', 'gap', 'miss'])
    const y = results({ ...BASE, paths: BASE.paths.map((x) => (x.found ? { ...x, began: x.found } : x)), areas: BASE.areas.map((x) => ({ ...x, ok: x.seen })) }); expect([y[0].v.en, y[1].v.en, y[6].v.en]).toEqual(['100%', '100%', '0 points']); expect(xs[0].v.en).not.toBe('100%')
  })
  it('never shows a group under ten', () => {
    const f = fair(BASE, SAMPLE_GOVS); expect(f.flatMap((g) => g.xs).every((x) => (x.days === null) === (x.n < 10))).toBe(true); expect(f.flatMap((g) => g.xs).some((x) => x.days === null)).toBe(true); expect(f.flatMap((g) => g.xs).some((x) => x.days !== null)).toBe(true)
  })
})
describe('every kind of day', () => {
  const at = (m: number, d: number, h = 11) => new Date(2027, m - 1, d, h, 0, 0, 0).getTime()
  it('offers no appointment on the weekly day off or a public holiday, from any day of the year', () => {
    for (let i = 0; i < 365; i += 3) { const xs = daysFrom(at(1, 1) + i * DAY); expect(xs.every((x) => !isOff(x) && midnight(x) === x)).toBe(true); expect(new Set(xs).size).toBe(xs.length) }
    for (const k of CALENDAR.off) { const [m, d] = k.split('-').map(Number); expect(isOff(at(m, d))).toBe(true); expect(daysFrom(at(m, d) - DAY).includes(midnight(at(m, d)))).toBe(false) }
  })
  it('keeps the clinic hour when the clock changes, and at midnight offers nothing in the past', () => {
    for (let i = 0; i < 365; i++) { const day = new Date(2027, 0, 1 + i).getTime(), xs = slotsOf(BASE, 'mal', 'clinic', day, day); expect(new Date(xs[0].at).getHours()).toBe(new Date(slotsOf(BASE, 'mal', 'clinic', at(1, 4, 0), 0)[0].at).getHours()); expect(midnight(xs.at(-1)!.at)).toBe(day) }
    const late = at(3, 3, 23) + 59 * 60_000; expect(daysFrom(late).every((x) => x > late)).toBe(true); expect(slotsOf(BASE, 'mal', 'clinic', midnight(late), late).some((x) => x.free)).toBe(false)
  })
})
