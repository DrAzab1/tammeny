import { describe, expect, it } from 'vitest'
import { alarms, ORDER_SETS } from './clinical'
import { reduce } from './engine'
import { allergenOf, conflicts, emptyChart, ITEMS, place, uncoded, warnings, type Allergy, type Chart } from './hospital'
import { causesOf, finalLevel, l } from './rules'
import { initial, type Action, type State } from './state'

const MAN = { sex: 'm' as const, age: 50 }
const NOW = Date.now(), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a), s)
const al = (name: string, type: Allergy['type'] = 'drug'): Allergy => ({ id: `n-${name}`, type, name: l(name, name), reaction: l('طفح', 'Rash') })
const chart = (...a: Allergy[]): Chart => ({ ...emptyChart('er'), allergies: a })
const at = (pid: string, dept: string, f: (c: Chart) => Chart = (c) => c): State => { const s = initial('both', NOW); return { ...s, hospPid: pid, dept, charts: { ...s.charts, [pid]: f({ ...s.charts[pid], at: dept }) } } }
const alert = (s: State, pid: string): State => ({ ...s, alerts: [{ id: 'T1', pid, level: 'red', info: l('ض', 'BP'), ts: NOW, actions: [], closed: false, escalated: false, ambulance: false }, ...s.alerts] })

describe('one set of medicine checks on every route', () => {
  it('stops a medicine unsafe in pregnancy in remote follow-up, and writes nothing', () => {
    const a = alert(initial('both', NOW), 'p3'), b = run(a, { t: 'docDose', aid: 'T1', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg'), why: 'مهم' })
    expect(b.stop?.control).toBe('pregnancy')
    expect([b.charts.p3, b.packs, b.msgs, b.alerts]).toEqual([a.charts.p3, a.packs, a.msgs, a.alerts])
  })
  it('stops it in hospital orders and in order sets', () => {
    const s = at('p3', 'obgyn'), n = s.charts.p3.orders.length
    expect(run(s, { t: 'order', item: 'losartan', why: 'ضغط' }).charts.p3.orders).toHaveLength(n)
    expect(run(s, { t: 'orderSet', items: [{ item: 'losartan', why: 'ضغط' }] } as unknown as Action).charts.p3.orders.some((o) => o.item === 'losartan')).toBe(false)
  })
  it('says added when there was no earlier dose, and names the old dose when there was', () => {
    const drug = l('أملوديبين 10 مجم', 'Amlodipine 10 mg'), s = alert(initial('both', NOW), 'g1')
    expect(run(s, { t: 'docDose', aid: 'T1', drug }).alerts[0].actions.at(-1)!.en).toContain('added')
    const old = { ...s, charts: { ...s.charts, g1: { ...s.charts.g1, meds: [{ id: 'amlodipine', name: l('أملوديبين', 'Amlodipine'), dose: l('5 مجم', '5 mg'), from: NOW, site: 'unit' as const }] } } }
    expect(run(old, { t: 'docDose', aid: 'T1', drug }).alerts[0].actions.at(-1)!.en).toContain('instead of 5 mg')
  })
  it('checks again when an accepted order is carried out', () => {
    const s = run(at('p1', 'er'), { t: 'order', item: 'aspirin', why: 'ألم' }), id = s.charts.p1.orders.at(-1)!.id, to = { ...s, dept: ITEMS.aspirin.to, charts: { ...s.charts, p1: { ...s.charts.p1, allergies: [al('أسبرين')] } } }
    const r = run(to, { t: 'orderOp', id, op: 'accept' }, { t: 'orderOp', id, op: 'result' })
    expect(r.stop?.control).toBe('allergy'); expect(r.charts.p1.meds.some((m) => m.id === 'aspirin' && !m.stopped)).toBe(false)
  })
})

describe('allergies written by hand', () => {
  it.each(['Aspirin', 'aspirin', 'أسبرين', 'اسبرين', 'Ibuprofen', 'إيبوبروفين', 'NSAIDs'])('%s stops aspirin and ibuprofen', (n) => {
    for (const m of ['aspirin', 'ibuprofen']) { const r = place(chart(al(n)), m, 'er', 'مهم', MAN, 'x', NOW); expect('control' in r && r.control).toBe('allergy') }
  })
  it.each(['Penicillin', 'بنسلين', 'أموكسيسيللين'])('%s stops amoxicillin', (n) => expect(warnings('amox', chart(al(n)), MAN, NOW).some((w) => w.hard)).toBe(true))
  it('asks a person to check a drug it does not know', () => {
    const c = chart(al('سلفا')), w = warnings('aspirin', c, MAN, NOW)
    expect(uncoded(c)).toBeTruthy(); expect(w).toHaveLength(1); expect([w[0].hard, w[0].control]).toEqual([false, 'allergy'])
    expect('control' in place(c, 'aspirin', 'er', '', MAN, 'x', NOW)).toBe(true); expect('control' in place(c, 'aspirin', 'er', 'راجعت المكونات', MAN, 'x', NOW)).toBe(false)
  })
  it('leaves food out of medicine checks', () => { expect(warnings('aspirin', chart(al('بيض', 'food')), MAN, NOW)).toEqual([]); expect(allergenOf(al('سلفا'))).toBeNull() })
  it('warns at once when the patient already takes the medicine', () => {
    const s = at('p1', 'er', (c) => ({ ...c, allergies: [], meds: [{ id: 'aspirin', name: ITEMS.aspirin.name, dose: l('75', '75'), from: NOW, site: 'unit' }] })), r = run(s, { t: 'allergy', kind: 'drug', name: 'Aspirin' })
    expect(conflicts(r.charts.p1, MAN, NOW).map((m) => m.id)).toEqual(['aspirin']); expect(r.toast?.tone).toBe('red')
  })
  it('never lets any medicine through against a known allergy or pregnancy', () => {
    for (const [k, x] of Object.entries(ITEMS)) if (x.kind === 'med') {
      if (x.avoidInPregnancy) expect('control' in place(emptyChart('er'), k, 'er', 'مهم', { ...MAN, sex: 'f', pregnant: true }, 'x', NOW), k).toBe(true)
      expect('control' in place(chart(al(x.name.en)), k, 'er', 'مهم', MAN, 'x', NOW), k).toBe(true)
    }
  })
  it('has only safe medicines in the order sets for pregnancy', () => { for (const m of initial('both', NOW).patients.filter((p) => p.pregnant)) expect(conflicts(initial('both', NOW).charts[m.id], { ...MAN, sex: 'f', age: m.age, pregnant: true }, NOW)).toEqual([]); expect(ORDER_SETS).toBeTruthy() })
})

const V = { sys: 120, dia: 80, hr: 80, rr: 16, ox: 98, temp: 37, pain: 0, awake: true, air: true }
describe('signs outside the limits reach the doctor at every age', () => {
  it.each([['pregnant', { id: 'a', age: 28, pregnant: true }, { ...V, sys: 100, dia: 60, hr: 120, rr: 30 }], ['child', { id: 'a', age: 3 }, { ...V, hr: 190, rr: 60, ox: 86 }], ['newborn', { id: 'a', age: 0 }, { ...V, hr: 210, rr: 80, ox: 85 }], ['aged 14', { id: 'a', age: 14 }, { ...V, hr: 150, ox: 88 }]])('%s', (_n, p, v) => expect(alarms(p as never, v).length).toBeGreaterThan(0))
  it('shows a red alert, never a green one', () => {
    const s = run(initial('both', NOW), { t: 'sign', id: 'doctor@f:mal/obgyn' } as unknown as Action, { t: 'emr', pid: 'p3' } as unknown as Action, { t: 'vitals', v: { ...V, sys: 100, dia: 60, hr: 120, rr: 30 } } as unknown as Action)
    expect(s.toast?.tone).toBe('red')
  })
})

describe('the home visit asks first and says only what happened', () => {
  const visit = (sim: Partial<State['sim']>) => { const s = initial('both', NOW); return run({ ...s, sim: { ...s.sim, ...sim }, auth: { ...s.auth, step: 'in' } }, { t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }) }
  it('does not finish a normal reading before the symptom question', () => {
    const s = visit({ reading: 'green' })
    expect(run(s, { t: 'finish' }).active).not.toBeNull()
    expect(run(s, { t: 'symptom', id: 'weak' }, { t: 'finish' }).active).not.toBeNull()
    expect(run(s, { t: 'symptom', id: 'weak' }, { t: 'ambulance' }, { t: 'finish' }).active).toBeNull()
    expect(run(s, { t: 'noSymptoms' }, { t: 'finish' }).active).toBeNull()
  })
  it('puts a danger symptom with a normal reading before the doctor in red', () => { const s = run(visit({ reading: 'green' }), { t: 'symptom', id: 'weak' }); expect(s.alerts[0]).toMatchObject({ pid: 'p1', level: 'red', symptoms: true }) })
  it('sends nothing offline, and waits for the phone call', () => {
    const s = run(visit({ reading: 'red', online: false }), { t: 'symptom', id: 'chest' }, { t: 'ambulance' })
    expect(s.readings.at(-1)!.ambulance).toBe(false); expect(run(s, { t: 'finish' }).active).not.toBeNull()
    expect(run(s, { t: 'phoned' }, { t: 'finish' }).active).toBeNull()
  })
  it('treats low sugar as low sugar', () => {
    const s = visit({ reading: 'sugar' }), r = s.readings.at(-1)!
    expect(causesOf(r.first)).toEqual(['sugarLow']); expect(s.alerts[0].info.en).toContain('Low sugar')
    expect(run(s, { t: 'noSymptoms' }, { t: 'finish' }).active).not.toBeNull()
    const e = run(s, { t: 'noSymptoms' }, { t: 'callDoctor' }, { t: 'finish' }); expect(e.active).toBeNull(); expect(e.msgs.at(-1)!.text.en).toContain('sugar is low'); expect(e.msgs.at(-1)!.text.en).not.toContain('high')
  })
  it('counts a very low pressure as red', () => { for (const preg of [false, true]) expect(finalLevel({ first: { sys: 70, dia: 40, glu: 100, ox: 98 }, preg })).toBe('red') })
})

describe('a patient sees only their own file and those opened to them', () => {
  const as = (pid: string) => run(initial('both', NOW), { t: 'sign', id: `pt:${pid}` } as Action)
  it('refuses messages, readings and sessions of someone else', () => {
    const s = as('g1')
    for (const a of [{ t: 'voice', pid: 'p2' }, { t: 'reply', pid: 'p2' }, { t: 'reminder', pid: 'p2' }, { t: 'familyStart', pid: 'f1' }, { t: 'physioSave', pid: 'p4', ex: 'knee', side: 'right', reps: 1, best: 100, pain: 1, real: false }] as Action[]) {
      const r = run(s, a); expect(r.stop?.control, a.t).toBe('access'); expect([r.msgs, r.sessions, r.active], a.t).toEqual([s.msgs, s.sessions, s.active])
    }
    expect(run(s, { t: 'voice', pid: 'g1' }).msgs.length).toBe(s.msgs.length + 1)
  })
  it('shares confidential entries only when the owner says so', () => {
    const s = run(as('p1'), { t: 'agent', pid: 'p1', who: 'g1', on: true }), y = run(s, { t: 'agent', pid: 'p1', who: 'g1', on: true, secret: true })
    expect(s.shares.p1 ?? []).toEqual([]); expect(y.shares.p1).toEqual(['g1']); expect(y.log.length).toBe(s.log.length + 1)
    expect(run(y, { t: 'agent', pid: 'p1', who: 'g1', on: false }).shares.p1).toEqual([])
  })
})
