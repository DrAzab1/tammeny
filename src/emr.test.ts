import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { capNow, DEMO_ALL } from './accounts'
import { opens } from './access'
import { ORDER_SETS, POSSIBLE, REGIMEN, SIGNS, warnScore, type Sign } from './clinical'
import { DX } from './dx'
import { clinOf, lookalikes, openDoses, unitLists, workOf, type EmrTab, type EmrView } from './emr'
import { INPATIENTS } from './profile/sample/emrSeed'
import { reduce } from './engine'
import { activeMeds, DEPTS, ITEMS, isOpenOrder } from './hospital'
import { DAY } from './kit'
import { bossOf } from './people'
import { Emr, Openings } from './screensEmr'
import { initial, type Action, type State } from './state'
import { clear, load, save, setStore } from './storage'
import { Ctx } from './ui'

const T = Date.now(), HR = 3_600_000, base = initial('ar', T), as = (id: string, s = base) => reduce(s, { t: 'sign', id }, T), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T), s)
const show = (s: State, x: () => unknown) => renderToString(createElement(Ctx.Provider, { value: { s, d: () => {}, play: () => {} } }, createElement(x as never)))
const nurse = (d: string) => as(`nurse@f:mal/${d}`), doc = (d: string) => as(d === 'ward' ? 'doctor@f:mal' : `doctor@f:mal/${d}`), at = (pid: string): Action => ({ t: 'emr', pid })
const TABS: EmrTab[] = ['sum', 'visits', 'conds', 'notes', 'vit', 'meds', 'labs', 'imgs', 'ops', 'nurse', 'docs', 'orders', 'prog', 'family', 'end'], VIEWS: EmrView[] = ['work', 'er', 'beds', 'file', 'queue', 'lists']

describe('the eight sample patients', () => {
  const eight = ['p2', 'p3', 'h1', 'h2', 'h3', 'h4', 'h5', 'u0']
  it('uses only orders, codes and medicines that exist', () => {
    for (const x of ORDER_SETS) for (const i of x.items) expect(ITEMS[i], `${x.id} ${i}`).toBeTruthy()
    for (const m of Object.keys(REGIMEN)) expect(ITEMS[m]?.kind, m).toBe('med')
    for (const [pid, k] of Object.entries(base.clin)) { for (const c of k.conds) expect(DX.some((d) => d.code === c.code), `${pid} ${c.code}`).toBe(true); for (const o of base.charts[pid].orders) expect(ITEMS[o.item], `${pid} ${o.item}`).toBeTruthy() }
  })
  it('keeps values, medicines and places in agreement', () => {
    for (const pid of eight) {
      const c = base.charts[pid], k = clinOf(base, pid)
      expect(k.notes.length && k.vit.length, pid).toBeTruthy()
      for (const v of k.vit) for (const x of Object.keys(SIGNS) as Sign[]) if (v[x] || !['sys', 'dia'].includes(x)) expect(v[x] >= POSSIBLE[x][0] && v[x] <= POSSIBLE[x][1], `${pid} ${x} ${v[x]}`).toBe(true)
      for (const d of k.doses) expect(c.meds.some((m) => m.id === d.med), `${pid} ${d.med}`).toBe(true)
      for (const m of activeMeds(c)) expect(c.allergies.some((a) => a.id === m.id || a.id === ITEMS[m.id]?.allergy), `${pid} ${m.id}`).toBe(false)
      if (k.bed) expect(base.beds.find((b) => b.id === k.bed)?.dept, pid).toBe(c.at)
      const cr = k.labs.filter((x) => x.val.cr).at(-1)?.val.cr; if (cr) expect(cr, pid).toBe(c.creatinine)
      expect(Math.max(...[...c.entries.map((e) => e.ts), ...k.notes.map((n) => n.at), ...k.vit.map((v) => v.at)]), pid).toBeLessThanOrEqual(T)
    }
    for (const pid of ['p2', 'p3', 'h1', 'h2', 'h3', 'h5']) expect(T - Math.min(...base.charts[pid].entries.map((e) => e.ts)), pid).toBeGreaterThanOrEqual(365 * DAY)
    for (const p of INPATIENTS) expect(['mal', 'tun'], p.id).toContain(p.fac)
  })
  it('knows when and why everyone in a department came', () => {
    for (const p of base.patients) if (base.charts[p.id]?.at) { const k = clinOf(base, p.id); expect(k.since, p.id).toBeGreaterThan(T - 60 * DAY); expect(k.since, p.id).toBeLessThanOrEqual(T); expect(k.why.en, p.id).not.toBe('Not recorded yet') }
  })
  it('fills a missing visit in an older save and keeps what was saved', () => {
    const m = new Map<string, string>(); setStore({ get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) })
    const { r4: _, ...clin } = base.clin; save({ ...base, clin: { ...clin, h1: { ...clin.h1, weight: 91 } } }); const s = load(); clear()
    expect([clinOf(s, 'r4').since > T - DAY, clinOf(s, 'h1').weight]).toEqual([true, 91])
  })
  it('warns about two similar names', () => { expect(lookalikes(base, 'h2').map((p) => p.id)).toEqual(['h3']); expect(lookalikes(base, 'h1')).toEqual([]) })
  it('moves with time: the newest reading and the score are for an adult only', () => { expect(warnScore({ sys: 98, dia: 60, hr: 112, rr: 26, ox: 90, temp: 37.4, pain: 5, awake: true, air: false }).level).toBe('red') })
})

describe('at the bedside', () => {
  it('stops impossible readings and flags a bad one for the doctor', () => {
    const v = { sys: 120, dia: 80, hr: 80, rr: 16, ox: 98, temp: 37, pain: 0, awake: true, air: true }, s = run(nurse('icu'), at('h1'))
    expect(reduce(s, { t: 'vitals', v: { ...v, sys: 500 } }, T).stop?.control).toBe('evidence')
    const bad = reduce(s, { t: 'vitals', v: { ...v, sys: 88, hr: 132, ox: 90 } }, T); expect(clinOf(bad, 'h1').vit.at(-1)!.sys).toBe(88); expect(workOf(as('doctor@f:mal/icu', bad), T).some((j) => j.pid === 'h1' && j.tab === 'vit' && j.tone === 'red')).toBe(true)
  })
  it('locks a signed note and only adds to it', () => {
    const s = run(doc('icu'), at('h1')), y = run(s, { t: 'noteNew', kind: 'prog', f: ['أ', 'ب', 'ج', 'د'] }), id = clinOf(y, 'h1').notes[0].id, z = run(y, { t: 'noteAdd', id, text: 'تصحيح' }), n = clinOf(z, 'h1').notes[0]
    expect([n.f, n.adds.length, n.v, n.adds[0].by]).toEqual([['أ', 'ب', 'ج', 'د'], 1, 2, 'doctor@f:mal/icu'])
    expect(run(s, { t: 'noteNew', kind: 'prog', f: ['أ', '', '', ''] }).stop?.control).toBe('reason')
  })
  it('gives a dose only after the five checks, on time, and with a second person when needed', () => {
    let s = run(nurse('icu'), at('h1')); const d = openDoses(clinOf(s, 'h1'), s.charts.h1).find((x) => x.due < T)!, give = (p: object): Action => ({ t: 'dose', id: d.id, five: 5, how: 'give', ...p })
    expect(run(s, give({ five: 4 })).stop?.control).toBe('checklist')
    const far = openDoses(clinOf(s, 'h1'), s.charts.h1).find((x) => x.due > T + 2 * HR)!; expect(run(s, { t: 'dose', id: far.id, five: 5, how: 'give' }).stop?.control).toBe('checklist')
    expect(run(s, { t: 'dose', id: d.id, five: 0, how: 'refused' }).stop?.control).toBe('reason')
    s = run(s, give({ why: 'كان في الأشعة' })); expect(['given', 'late']).toContain(clinOf(s, 'h1').doses.find((x) => x.id === d.id)!.st)
    const h = openDoses(clinOf(s, 'h1'), s.charts.h1).find((x) => x.med === 'heparin')!, y = { ...s }, t = h.due; expect(reduce(y, { t: 'dose', id: h.id, five: 5, how: 'give', second: s.acct! }, t).stop?.control).toBe('twoperson'); expect(reduce(y, { t: 'dose', id: h.id, five: 5, how: 'give', second: 'nurse@f:mal/icu#2' }, t).stop).toBeNull()
  })
  it('turns a finished test into numbers, and a new medicine into hours', () => {
    const o = base.charts.h1.orders.find((x) => x.item === 'kidney')!, before = clinOf(base, 'h1').labs.length; let s = run(as('chemist@f:mal'), at('h1'), { t: 'orderOp', id: o.id, op: 'accept' }, { t: 'orderOp', id: o.id, op: 'result' }); expect(s.stop).toBeNull(); expect(clinOf(s, 'h1').labs.length).toBe(before)
    expect(run(s, { t: 'orderOp', id: o.id, op: 'result' }).stop?.control).toBe('sod'); s = run(s, { t: 'sign', id: 'labdoc@f:mal' }, at('h1'), { t: 'orderOp', id: o.id, op: 'result' }); expect(s.stop).toBeNull(); expect(clinOf(s, 'h1').labs.length).toBe(before + 1)
    s = run(doc('ward'), at('h2'), { t: 'stopMed', id: 'para' }); expect(openDoses(clinOf(s, 'h2'), s.charts.h2).some((x) => x.med === 'para')).toBe(false)
  })
  it('checks every order of a ready set', () => {
    const s = run(doc('dialysis'), at('h3')); expect(run(s, { t: 'orderSet', items: [{ id: 'ibuprofen', why: '' }], dx: '', why: '' }).stop?.control).toBe('kidney')
    const p = run(as('ward@f:mal/obgyn'), at('p3')); expect(run(p, { t: 'orderSet', items: [{ id: 'atorvastatin', why: 'x' }], dx: '', why: 'x' }).stop?.control).toBe('pregnancy')
    const er = run(doc('er'), at('u0'), { t: 'orderSet', items: [{ id: 'crp', why: '' }, { id: 'kidney', why: '' }], dx: '', why: '' }); expect([er.stop, er.charts.u0.orders.filter(isOpenOrder).length]).toEqual([null, base.charts.u0.orders.filter(isOpenOrder).length + 2])
  })
  it('moves beds with the patient, cleans the old one, and refuses a taken one', () => {
    const s = as('desk@f:mal'), y = run(s, { t: 'bedMove', pid: 'u0', bed: 'icu-2' }); expect([y.stop, y.charts.u0.at, y.beds.find((b) => b.id === 'er-1')!.st, y.beds.find((b) => b.id === 'icu-2')!.pid]).toEqual([null, 'icu', 'clean', 'u0'])
    expect(run(s, { t: 'bedMove', pid: 'u0', bed: 'icu-1' }).stop?.control).toBe('dup')
    const out = run(doc('ward'), at('h2'), { t: 'leaveHosp', p: { dx: 'تحسن', meds: true, follow: true } }); expect([out.charts.h2.at, out.beds.find((b) => b.id === 'ward-1')!.st, out.ups[0].pid]).toEqual([null, 'clean', 'h2']); expect(unitLists(out, T).ups.some((x) => x.pid === 'h2')).toBe(true)
  })
  it('keeps each profession to its own work', () => {
    expect(run(nurse('icu'), at('h1'), { t: 'condAdd', code: 'I50' }).stop?.control).toBe('access'); expect(run(doc('icu'), at('h1'), { t: 'taskDone', id: 'tk-h1' }).stop?.control).toBe('access')
    expect(run(doc('icu'), at('h2'), { t: 'condAdd', code: 'I50' }).stop?.control).toBe('access')
  })
  it('moves the unit queue and gives a due vaccine', () => {
    const u = as('famdoc@f:tun'); expect(run(u, { t: 'lineNext', pid: 'h5' }).line.find((q) => q.pid === 'h5')!.at).toBe(2)
    expect(unitLists(base, T).vacc.some((x) => x.pid === 'h5')).toBe(true); const v = run(u, at('h5'), { t: 'vaccGive', id: 'v12', note: 'روجعت الموانع' }); expect(run(u, at('h5'), { t: 'vaccGive', id: 'v12' }).stop?.control).toBe('allergy'); expect(v.stop).toBeNull(); expect(unitLists(v, T).vacc.some((x) => x.pid === 'h5')).toBe(false); expect(run(u, at('h5'), { t: 'vaccGive', id: 'v18' }).stop?.control).toBe('checklist')
  })
})

describe('emergency opening', () => {
  const s = run(doc('er'), at('h2'), { t: 'glass', why: 'نزيف مفاجئ' }), e = s.ends[0]
  it('is timed, told to the patient, and sent to an independent reviewer', () => {
    expect([s.stop, e.until - e.at, e.due - e.at, e.to]).toEqual([null, 4 * HR, 48 * HR, 'privacy@f:mal']); expect(e.to).not.toBe(bossOf(e.by)); expect(s.msgs.some((m) => m.pid === 'h2' && m.id === e.id)).toBe(true); expect(s.views.at(-1)!.why).toBe('نزيف مفاجئ')
    const later = reduce(s, { t: 'nav', to: 'hospital' }, e.until + 1); expect(later.charts.h2.glass).not.toContain('er')
  })
  it('goes up when late, and never to the opener or their manager', () => { const x = reduce(s, { t: 'nav', to: 'hospital' }, e.due + 1).ends[0]; expect(x.up).toBe(true); expect([x.by, bossOf(x.by), e.to]).not.toContain(x.to) })
  it('is closed by the reviewer only, with a written outcome, and the patient is told', () => {
    const p = as('privacy@f:mal', s); expect(run(p, { t: 'endRule', id: e.id, ok: true, note: '' }).stop?.control).toBe('reason'); expect(run(as('hhead@f:mal', s), { t: 'endRule', id: e.id, ok: true, note: 'x' }).stop).toBeTruthy()
    const z = run(p, { t: 'endRule', id: e.id, ok: false, note: 'لا صلة بالحالة' }); expect([z.ends[0].st, z.msgs.at(-1)!.pid]).toEqual(['bad', 'h2']); expect(show(z, Openings)).not.toContain('محمود')
  })
  it('hides mental health from other teams, with a note that something is hidden', () => { const y = run(doc('icu'), at('h1'), { t: 'emr', tab: 'conds' }), html = show(y, Emr); expect(html).toContain('قيود سرية مخفية'); expect(html).not.toContain('جلسة متابعة نفسية') })
})

it('draws every board and every tab for every person who opens the hospital screen', { timeout: 300_000 }, () => {
  for (const id of [...DEMO_ALL, 'nurse@f:mal/icu', 'nurse@f:mal', 'unurse@f:tun', 'doctor@f:mal/icu', 'doctor@f:mal/dialysis']) {
    const s = as(id), c = capNow(s); if (!opens(c, 'hospital')) continue
    for (const view of VIEWS) expect(show({ ...s, screen: 'hospital', emr: { ...s.emr, view } }, Emr).length, `${id} ${view}`).toBeGreaterThan(200)
    for (const p of base.patients.filter((x) => base.charts[x.id] && (base.charts[x.id].at === s.dept || x.id === 'p1'))) for (const tab of TABS) expect(show({ ...s, screen: 'hospital', hospPid: p.id, emr: { view: 'file', tab } }, Emr).length, `${id} ${p.id} ${tab}`).toBeGreaterThan(200)
  }
  expect(Object.keys(DEPTS).length).toBeGreaterThan(10)
})
