import { describe, expect, it } from 'vitest'
import { alertsOf, unopened } from './alerts'
import { conSt } from './consult'
import { alarmsOf, clinOf, openDoses, workOf } from './emr'
import { judge } from './clinical'
import { reduce } from './engine'
import { access } from './hospital'
import { rvOf } from './review'
import { resolve, STORIES } from './profile/sample/stories'
import { initial, type Action, type State } from './state'

const T = Date.now(), MIN = 60_000, HR = 3_600_000, base = initial('ar', T), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T), s), later = (s: State, t: number, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T + t), s)
const as = (id: string, s: State = base) => reduce(s, { t: 'sign', id }, T), at = (pid: string): Action => ({ t: 'emr', pid })
const FINE = { sys: 120, dia: 80, hr: 80, rr: 16, ox: 98, temp: 37, pain: 0, awake: true, air: true }
const NURSE = 'nurse@f:mal', DOC = 'doctor@f:mal', CARD = 'consult@f:mal/cardio', high = run(as(NURSE), at('h2'), { t: 'vitals', v: { ...FINE, sys: 200, dia: 125 } })
const person = (id: string) => base.patients.find((p) => p.id === id)

describe('critical vital signs', () => {
  it('raises 200/125 in an adult whose other signs are normal', () => {
    expect(clinOf(high, 'h2').vit.at(-1)!.sys).toBe(200); expect(alarmsOf(high, 'h2')).toEqual(expect.arrayContaining(['sys', 'dia'])); expect(high.crits[0].st).toBe('check')
  })
  it('judges a pregnant woman at 160/110 by her own limits', () => {
    const v = { ...FINE, sys: 160, dia: 110 }
    expect(run(as('nurse@f:mal/obgyn'), at('p3'), { t: 'vitals', v }).crits[0]?.pid).toBe('p3')
    expect(run(as(NURSE), at('h2'), { t: 'vitals', v: { ...FINE, sys: 165, dia: 100 } }).crits).toEqual([])
  })
  it('says nothing about a number that is still being typed', () => {
    const p = person('h2'); expect([judge(p, 'sys', '1'), judge(p, 'sys', '12'), judge(p, 'sys', ''), judge(p, 'sys', '120'), judge(p, 'sys', '200')]).toEqual([null, null, null, 'ok', 'crit'])
  })
  it('keeps both readings when it is measured again', () => {
    const n = clinOf(base, 'h2').vit.length, ok = run(high, { t: 'vitals', v: FINE }), bad = run(high, { t: 'vitals', v: { ...FINE, sys: 198, dia: 122 } })
    expect([clinOf(ok, 'h2').vit.length - n, ok.crits[0].st, ok.crits[0].obs.length]).toEqual([2, 'clear', 2]); expect([bad.crits[0].st, bad.crits[0].sure, bad.crits.length]).toEqual(['sent', true, 1])
  })
  it('goes to the doctor, then to the head of department after 15 minutes', () => {
    const s = run(high, { t: 'critSure', id: '@' }), d = as(DOC, s)
    expect(s.crits[0].st).toBe('sent'); expect(workOf(d, T).some((j) => j.pid === 'h2' && j.tone === 'red')).toBe(true); expect(alertsOf(d, T).some((x) => x.tone === 'red')).toBe(true)
    const seen = run(d, { t: 'critSeen', id: '@' }); expect([seen.crits[0].st, seen.crits[0].seenBy]).toEqual(['seen', DOC]); expect(later(seen, 20 * MIN, { t: 'tick' }).crits[0].up).toBeUndefined()
    expect(later(s, 14 * MIN, { t: 'tick' }).crits[0].up).toBeUndefined(); expect(later(s, 16 * MIN, { t: 'tick' }).crits[0].up).toBe('ward@f:mal')
    expect(run(s, { t: 'critSeen', id: '@' }).crits[0].st).toBe('sent')
  })
  it('tells the doctor even when nobody pressed either button', () => { const s = later(high, 6 * MIN, { t: 'tick' }); expect([s.crits[0].st, s.crits[0].sure]).toEqual(['sent', undefined]) })
})

describe('doses', () => {
  const ob = as('nurse@f:mal/obgyn')
  it('reminds the ward nurse once for doses due together, until the work is done', () => {
    const xs = alertsOf(ob, T); expect(xs.length).toBeGreaterThan(0); expect(xs.every((x) => x.id.startsWith('nurse@'))).toBe(true)
    const y = run(ob, { t: 'alertOpen', id: xs[0].id }); expect(unopened(y, T).length).toBe(xs.length - 1); expect(alertsOf(y, T).length).toBe(xs.length)
    expect(alertsOf(as('nurse@f:mal/icu'), T).every((x) => !x.x.en.includes(person('p3')!.name.en))).toBe(true)
  })
  it('shows a late dose to the nursing supervisor, and nothing before that', () => {
    const c = as('charge@f:mal/obgyn'); expect(alertsOf(c, T)).toEqual([]); expect(alertsOf(c, T + 2 * HR).length).toBeGreaterThan(0)
  })
  it('never unticks a recorded dose', () => {
    const s = run(ob, at('p3')), d = openDoses(clinOf(s, 'p3'), s.charts.p3).sort((a, b) => a.due - b.due)[0], g = run(s, { t: 'dose', id: d.id, five: 5, how: 'give' }), one = (y: State) => clinOf(y, 'p3').doses.find((x) => x.id === d.id)!
    expect([g.stop, one(g).st]).toEqual([null, 'given']); expect(one(run(g, { t: 'dose', id: d.id, five: 0, how: 'refused', why: 'x' }))).toEqual(one(g))
    expect(run(g, { t: 'doseFix', id: d.id, st: 'held', why: ' ' }).stop?.control).toBe('reason')
    const f = one(run(g, { t: 'doseFix', id: d.id, st: 'held', why: 'سُجلت بالخطأ' })); expect([f.st, f.fixes!.length, f.fixes![0].was]).toEqual(['given', 1, 'given'])
  })
})

describe('review by the clinical pharmacist', () => {
  const wrote = run(as(DOC), at('h2'), { t: 'order', item: 'amlodipine', why: 'ضغط مرتفع' }), o = wrote.charts.h2.orders.at(-1)!, id = o.id, pid = 'h2', state = (s: State) => rvOf(s, pid, s.charts.h2.orders.find((x) => x.id === id)!, T), status = (s: State) => s.charts.h2.orders.find((x) => x.id === id)!.status
  it('blocks preparation on every path until it is approved', () => {
    const p = as('pharm@f:mal', wrote); expect(state(p)?.st).toBe('wait')
    for (const a of [{ t: 'rxGive', pid, id }, { t: 'rxMake', pid, id }] as Action[]) expect(run(p, a).stop?.control).toBe('clinpharm')
    expect(run(p, { t: 'hosp', dept: 'pharm', pid }, { t: 'orderOp', id, op: 'accept' }).stop?.control).toBe('clinpharm'); expect(run(p, { t: 'rvOp', pid, id, op: 'ok', text: '' }).stop?.control).toBe('access')
  })
  it('approves, then someone else prepares and dispenses', () => {
    const ok = run(as('cpharm@f:mal', wrote), { t: 'rvOp', pid, id, op: 'ok', text: '' }); expect(state(ok)?.st).toBe('ok'); expect(run(ok, { t: 'rxMake', pid, id }).stop?.control).toBe('clinpharm')
    const p = as('pharm@f:mal', ok); expect(run(p, { t: 'rxGive', pid, id }).stop?.control).toBe('clinpharm'); const made = run(p, { t: 'rxMake', pid, id }); expect(status(made)).toBe('accepted'); expect(status(run(made, { t: 'rxGive', pid, id }))).toBe('done')
  })
  it('asks the doctor in the same thread, and never changes the order', () => {
    const q = run(as('cpharm@f:mal', wrote), { t: 'rvOp', pid, id, op: 'ask', text: 'هل تكفي 5 مجم؟' }); expect([state(q)?.st, q.charts.h2.orders.find((x) => x.id === id)]).toEqual(['ask', o])
    const a = run(as(DOC, q), at('h2'), { t: 'rvAnswer', pid, id, text: 'نعم' }); expect([state(a)?.st, state(a)?.lines.map((x) => x.k)]).toEqual(['wait', ['ask', 'answer']])
  })
  it('a refused prescription is never prepared', () => {
    const c = as('cpharm@f:mal', wrote); expect(run(c, { t: 'rvOp', pid, id, op: 'no', text: '' }).stop?.control).toBe('reason')
    const r = run(c, { t: 'rvOp', pid, id, op: 'no', text: 'جرعة غير مناسبة' }); expect(status(r)).toBe('rejected'); expect(status(run(as('pharm@f:mal', r), { t: 'rxMake', pid, id }))).toBe('rejected')
  })
  it('lets an urgent medicine go first with a reason, then asks for the review', () => {
    const d = run(as(DOC, wrote), at('h2')); expect(run(d, { t: 'rvUrgent', pid, id, text: '' }).stop?.control).toBe('reason')
    const u = run(d, { t: 'rvUrgent', pid, id, text: 'ضغط 200/125' }), g = run(as('pharm@f:mal', u), { t: 'rxMake', pid, id }, { t: 'rxGive', pid, id }); expect([status(g), state(g)?.st]).toEqual(['done', 'wait'])
    expect(alertsOf(as('hpharm@f:mal', g), T)).toEqual([]); expect(alertsOf(as('hpharm@f:mal', g), T + 5 * HR).filter((x) => x.id.includes(pid)).length).toBe(1)
  })
  it('outside the wards, reviews only risky medicines unless the head pharmacist says otherwise', () => {
    const o2 = base.charts.g1.orders.find((x) => x.status === 'new' && x.item === 'para')!; expect(rvOf(base, 'g1', o2, T)).toBeNull()
    expect(rvOf(run(as('hpharm@f:mal'), { t: 'rvSet', all: true }), 'g1', o2, T)?.st).toBe('wait'); expect(run(as('cpharm@f:mal'), { t: 'rvSet', all: true }).rvAll).toBe(false)
  })
})

describe('consultations', () => {
  const ask: Action = { t: 'conNew', kind: 'other', dept: 'cardio', q: 'ما العلاج؟', sum: '', urg: 'now' }, sent = run(as(DOC), at('h2'), ask), c = sent.cons[0]
  it('needs a question, and is one order in the record', () => { expect(run(as(DOC), at('h2'), { ...ask, q: ' ' } as Action).stop?.control).toBe('reason'); expect(sent.charts.h2.orders.find((o) => o.id === c.id)?.cons).toBe(true); expect(run(sent, ask).stop?.control).toBe('dup') })
  it('goes from sent to closed, and the advice orders nothing by itself', () => {
    expect(conSt(c)).toBe('sent'); expect(access(sent.charts.h2, 'cardio')).toBe('full')
    const t = run(as(CARD, sent), { t: 'conTake', id: c.id }); expect(conSt(t.cons[0])).toBe('accepted')
    const n = t.charts.h2.orders.length, a = run(t, { t: 'conAnswer', id: c.id, op: 'رأي', adv: ['دواء', 'قياس'], keep: false }); expect([conSt(a.cons[0]), a.charts.h2.orders.length, clinOf(a, 'h2').notes[0].kind]).toEqual(['answered', n, 'cons'])
    expect(access(a.charts.h2, 'cardio')).not.toBe('full'); expect(access(run(t, { t: 'conAnswer', id: c.id, op: 'رأي', adv: ['دواء'], keep: true }).charts.h2, 'cardio')).toBe('full')
    const d = as(DOC, a); expect(run(d, { t: 'conDid', id: c.id, i: 0, ok: false, why: '' }).stop?.control).toBe('reason')
    expect(conSt(run(d, { t: 'conDid', id: c.id, i: 0, ok: true, why: '' }, { t: 'conDid', id: c.id, i: 1, ok: false, why: 'يخرج اليوم' }).cons[0])).toBe('closed')
  })
  it('sends the same specialty to the consultant, and nobody answers their own request', () => {
    const s = run(as(DOC), at('h2'), { t: 'conNew', kind: 'same', dept: '', q: 'أوافق على الخروج؟', sum: '', urg: 'today' }); expect(s.cons[0].to).toBe('consult@f:mal')
    expect(run(s, { t: 'conTake', id: '@' }).stop?.control).toBe('twoperson'); expect(conSt(run(as('consult@f:mal', s), { t: 'conTake', id: '@' }).cons[0])).toBe('accepted')
  })
  it('a late one reaches the head of the consulted department', () => { const h = as('ward@f:mal/cardio', sent); expect(alertsOf(h, T).length).toBe(0); expect(alertsOf(h, T + 2 * HR).some((x) => x.x.en.includes('late'))).toBe(true) })
})

it('tells the whole story without one stop', () => {
  const st = STORIES.find((x) => x.id === 'critical')!; let s = run(initial('ar', T), { t: 'story', id: 'critical', step: 0 })
  for (const x of st.steps) for (const a of x.run) { s = run(s, resolve(a, s)); expect(s.stop, JSON.stringify(a)).toBeNull() }
  expect(clinOf(s, 'h2').doses.find((d) => d.med === 'amlodipine' && d.st)?.st).toBe('given'); expect(s.crits[0].st).toBe('seen'); expect(s.charts.h2.meds.some((m) => m.id === 'amlodipine')).toBe(true)
})
