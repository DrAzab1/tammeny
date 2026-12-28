import { afterAll } from 'vitest'
import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { DX } from './dx'
import { ITEMS, place, emptyChart, warnings } from './hospital'
import { DX_FIT, ITEM_FIT, SERVICE_FIT } from './profile/main/fit'
import { fieldsOf } from './fields'
import { startFields } from './fields'
import { TYPES, typeOf } from './catalog'
import { doneAt, headFor, isMine, ownerless } from './duty'
import { reduce } from './engine'
import { bodyOf, bornAt, fit } from './fit'
import { fits, dxFor } from './person'
import { ACTS } from './access'
import { bandOf, codeOf, FREE, NEED, shares } from './proof'
import { mayOpen, relatives } from './family'
import { daysFrom, slotsOf } from './citizen'
import { leaveOf, whoFor } from './testkit'
import { holder, type Tx } from './flow'
import { askPlace, near } from './near'
import { parse, peopleAt, placeOf } from './people'
import { SERVICES5 } from './profile/main/doors'
import { initial, type Action, type State } from './state'
import { stepAt, kgOf, tryData, WORKS, workOf } from './work'
import { cleaned, dayText, judgeValue, limitStop, numText, type Valued } from './values'

// The whole platform, used the way a person uses it: the place the screen suggests, the values it fills, and the person who really holds each step.
const T0 = new Date().setHours(11, 0, 0, 0), BASE = initial('both', T0), SEAL = JSON.stringify(BASE), fresh = () => BASE, go = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const MAIN = import.meta.env.VITE_PROFILE !== 'second'
const citizen = TYPES.filter((t) => t.side === 'patient')
/** Sends a request exactly as the request card does. */
export function send(s: State, pid: string, type: string): State {
  const y = go(s, { t: 'sign', id: `pt:${pid}` }), w = workOf(type), fac = askPlace(y, pid, typeOf(type), T0), fs = startFields(y, type)
  const data = Object.fromEntries(fs.map((f) => [f.k, w ? tryData(w.first, T0)[f.k] : f.opts?.[0]?.[0] ?? '1']))
  return go(y, { t: 'txStart', type, p: { title: `تجربة ${type}`, pid, unusual: 'سبب مكتوب', ...(fac ? { fac } : {}), ...(type === 'complaint' ? { fac: fac ?? 'tun', about: 'clinic' } : {}), ...(fs.length ? { data } : {}) } })
}
/** The real account that holds the step now. */
const keeper = (s: State, x: Tx): string | null => { const id = headFor(x); if (id) return id; const h = holder(x)!; return h === 'citizen' ? `pt:${x.pid}` : [doneAt(x) ?? '', 'f:mal', 'n2', 'n12', 'n28', 'n57', 'n100', 'n107', 'n102', 'b:uhia'].filter(Boolean).flatMap((p) => [...peopleAt(p), ...(p.startsWith('f:') && !placeOf(p.slice(2)).unit ? peopleAt(p, 'ward') : [])]).find((p) => isMine(capOf(s, p), x)) ?? null }
/** Every check starts from one state, and nothing may have changed it. */
afterAll(() => expect(JSON.stringify(BASE)).toBe(SEAL))
describe('every service of the citizen, from the screen to its end', () => {
  it('opens from the five doors with a place that gives it, or asks for none', () => {
    const bad = SERVICES5.filter((x) => x.way === 'ask' && TYPES.some((t) => t.id === x.to)).flatMap((x) => { const s = send(fresh(), 'p1', x.to), made = s.tx[0].title === `تجربة ${x.to}`; return made || (s.stop && ['fit', 'dup'].includes(s.stop.control)) ? [] : [`${x.no} ${x.to}: ${s.stop?.msg.ar}`] })
    expect(bad).toEqual([])
  })
  it('sends every step to a person who exists at the right kind of place', () => {
    const bad: string[] = []
    for (const type of citizen) for (const pid of ['p1', 'f1']) {
      const s = send(fresh(), pid, type.id), x = s.tx[0]
      if (x.title !== `تجربة ${type.id}`) { if (!['fit', 'dup', 'reason', 'evidence', 'access'].includes(s.stop?.control ?? '')) bad.push(`${type.id} ${pid}: ${s.stop?.msg.ar}`); continue }
      const gap = ownerless(x)
      if (gap) bad.push(`${type.id} ${pid}: step ${gap}`)
    }
    expect(bad).toEqual([])
  })
  it('ends when each holder does the step', () => {
    const bad: string[] = []
    for (const type of citizen) {
      let s = send(fresh(), type.id === 'state' ? 'g1' : whoFor(type.id) ?? 'p1', type.id)
      const id = s.tx[0].id
      if (s.tx[0].title !== `تجربة ${type.id}` || ['mederr'].includes(type.id)) continue
      for (let k = 0; k < 12; k++) {
        const x = s.tx.find((y) => y.id === id)!
        if (!holder(x)) break
        const who = keeper(s, x), at = stepAt(x)
        if (!who) { bad.push(`${type.id}: nobody holds step ${x.at} ${holder(x)}`); break }
        const data = at ? tryData(at.asks, T0, kgOf(s, x.pid)) : Object.fromEntries(fieldsOf(s, x).map((f) => [f.k, f.kind === 'date' ? dayText(T0 + 100 * 86_400_000) : f.opts?.[0]?.[0] ?? (f.kind === 'number' ? '100' : `${f.k}1`)]))
        s = go(s, { t: 'sign', id: who }, ...(at?.many ? [{ t: 'txRow', id, data } as Action] : []), { t: 'txAct', id, op: 'ok', p: { note: 'تم', coi: 'none', file: { name: 'محضر', hash: `${id}-${x.at}` }, invoice: `I-${id}`, ...(Object.keys(data).length ? { data } : {}) } })
        const z = s.tx.find((y) => y.id === id)!
        if (z.at === x.at && z.status === x.status) { bad.push(`${type.id} step ${x.at} by ${who}: ${s.stop?.msg.ar}`); break }
      }
      if (holder(s.tx.find((y) => y.id === id)!) && !bad.some((b) => b.startsWith(`${type.id}`))) bad.push(`${type.id}: never ended`)
    }
    expect(bad).toEqual([])
  })
})
describe('nobody decides for themselves', () => {
  it('moves the approval of a personal request to someone else', () => {
    const bad: string[] = []
    for (const id of ['pcare@gov:dma', 'head@n57', 'head@n109', 'spec@n109', 'payspec@n109', 'hhead@f:mal', 'uhead@f:tun', 'desk@f:mal', 'spec@n100'].filter((x) => MAIN || !/n109|n57/.test(x))) for (const type of ['leave', 'train', ...TYPES.filter((t) => /^e\d/.test(t.id)).map((t) => t.id)]) {
      const s = go(fresh(), { t: 'sign', id }), w = workOf(type), y = go(s, { t: 'txStart', type, p: { title: 'طلب يخصني', ...(w?.first.length ? { data: tryData(w.first, T0) } : type === 'leave' ? { data: leaveOf(3, T0) } : {}) } }), x = y.tx.find((z) => z.title === 'طلب يخصني')
      if (!x) continue
      x.steps.forEach((st, at) => { const z = { ...x, at }; if (['check', 'approve', 'decide', 'pay'].includes(st.verb) && isMine(capOf(y, id), z)) bad.push(`${id} ${type} ${at}`); if (headFor(z) === id && ['check', 'approve', 'decide', 'pay'].includes(st.verb)) bad.push(`${id} ${type} ${at} head`) })
      const p = headFor(x); if (p && p !== id && !p.startsWith('pt:') && !isMine(capOf(y, p), x)) bad.push(`${id} ${type}: ${p} cannot act`)
    }
    expect(bad).toEqual([])
  })
})
describe('time', () => {
  it('opens arrival two hours before on the same day only, and never two appointments at once', () => {
    const s = go(fresh(), { t: 'sign', id: 'pt:g1' }), a = s.appts.find((x) => x.pid === 'g1')!, here = (at: number) => reduce(s, { t: 'apHere', id: a.id, code: codeOf(`f:${a.fac}`, at) }, at)
    expect(here(a.at - 3 * 3_600_000).stop).not.toBeNull(); expect(here(a.at - 86_400_000).stop).not.toBeNull(); expect(here(a.at + 86_400_000).stop).not.toBeNull()
    expect(here(a.at - 3_600_000).appts.find((x) => x.id === a.id)!.st).toBe('here')
    expect(go(s, { t: 'apBook', type: 'dental', fac: 'tun', at: a.at }).stop?.control).toBe('dup')
  })
  it('never offers an appointment that has passed as the next one', () => {
    const s = go(initial('both', T0), { t: 'sign', id: 'pt:g1' }), late = T0 + 6 * 3_600_000
    expect(near(s, 'g1', typeOf('clinic'), T0).length).toBeGreaterThan(0)
    expect(parse('desk@f:mal').post.id).toBe('desk')
    expect(s.appts.filter((a) => a.pid === 'g1').length).toBe(1)
    return import('./citizen').then(({ nextAppt }) => { const a = nextAppt(s, 'g1', late); expect(!a || a.at > late).toBe(true) })
  })
})
describe('what suits whom', () => {
  const s = fresh(), v = (pid: string, x: Parameters<typeof fits>[2]) => fits({ ...s, user: pid, me: pid, acct: `pt:${pid}` }, pid, x, T0).v
  it('names only services, items and diagnoses that exist', () => {
    expect(Object.keys(ITEM_FIT).filter((k) => !ITEMS[k])).toEqual([]); expect(Object.keys(DX_FIT).filter((k) => !DX.some((d) => d.code === k))).toEqual([])
    if (MAIN) expect(Object.keys(SERVICE_FIT).filter((k) => !typeOf(k))).toEqual([])
  })
  it('leaves every citizen service open to somebody in the sample', () => expect(citizen.filter((t) => !whoFor(t.id)).map((t) => t.id)).toEqual([]))
  it('refuses the impossible for each person, whoever sends it', () => {
    const no: [string, Parameters<typeof fits>[2]][] = [['p1', { svc: 'pregnancy' }], ['p1', { item: 'anc' }], ['p4', { item: 'birth' }], ['k1', { item: 'birth' }], ['p2', { item: 'semen' }], ['h4', { svc: 'donate' }], ['p3', { svc: 'donate' }], ['p1', { dx: 'O80' }], ['p1', { dx: 'O13' }], ['g1', { svc: 'childvacc' }], ['k1', { svc: 'm15' }], ['p1', { svc: 'newborn' }], ['p5', { svc: 'm50' }], ['p5', { item: 'chemo' }], ['g1', { art: 'food3' }], ['p1', { svc: 'm76' }], ['p1', { svc: 'death' }], ['p4', { svc: 'oplist' }]]
    expect(no.filter(([p, x]) => v(p, x) !== 'no')).toEqual([])
    for (const svc of ['pregnancy', 'newborn', 'm50']) { const y = go(s, { t: 'sign', id: 'pt:p1' }, { t: 'txStart', type: svc, p: { title: 'محاولة', pid: 'p1', unusual: 'سبب' } }); expect(y.stop?.control, svc).toBe('fit'); expect(y.tx.length).toBe(s.tx.length) }
  })
  it('asks for a reason when it is unusual, and accepts it', () => {
    expect([v('p1', { item: 'mammo' }), v('g1', { item: 'kPed' }), v('p1', { item: 'kGer' }), v('p1', { dx: 'K02', at: 'cCardio' }), v('p1', { dx: 'C50' })]).toEqual(['ask', 'ask', 'ok', 'ask', 'ok'])
    const at = (unusual?: string) => go(s, { t: 'sign', id: 'pt:p1' }, { t: 'txStart', type: 'palliative', p: { title: 'محاولة', pid: 'p1', fac: 'tun', unusual } }).stop?.control
    expect([at(), at('ألم متقدم')]).toEqual(['fit', undefined])
  })
  it('never gives a child an adult dose, or a woman who may be pregnant radiation without asking', () => {
    const kid = bodyOf(s.patients.find((p) => p.id === 'k1'), T0), c = emptyChart('er')
    for (const [k, x] of Object.entries(ITEMS)) if (x.kind === 'med') expect('control' in place(c, k, 'er', 'مهم', kid, 'x', T0), k).toBe(true)
    const w = { sex: 'f' as const, age: 30 }; expect(['xray', 'ct', 'mammo', 'pet'].map((k) => warnings(k, c, w, T0).some((y) => !y.hard && y.control === 'fit'))).toEqual([true, true, true, true])
    expect(warnings('ct', c, { sex: 'unknown', age: 40, guess: true }, T0).filter((y) => y.hard)).toEqual([])
  })
  it('works the age out from the birth date, and shows the person’s own diagnoses first', () => {
    expect(s.patients.filter((p) => !p.id.startsWith('u') && p.age !== bodyOf(p, T0).age).map((p) => p.id)).toEqual([]); expect(bodyOf({ id: 'x', sex: 'm', born: bornAt(17, T0) }, T0 + 366 * 86_400_000).age).toBe(18)
    expect(dxFor(s, 'p1', 'cCardio', '', T0)[0].code).toBe('I10'); expect(dxFor(s, 'p1', undefined, '', T0).some((d) => ['O13', 'Z34', 'O80'].includes(d.code))).toBe(false)
  })
  it('has no sample request that does not suit its person', () => {
    const bad = s.tx.filter((x) => x.pid && fit({ ...bodyOf(s.patients.find((p) => p.id === x.pid), T0), has: () => true }, { svc: x.type }).v === 'no').map((x) => `${x.type} ${x.pid}`)
    expect(bad).toEqual([])
  })
})
describe('what a value may be', () => {
  const asks: Valued[] = WORKS.flatMap((w) => [...w.first, ...w.at.flatMap((x) => x.asks)]), say = (f: Valued, x: string, all: Record<string, string> = {}, more = {}) => judgeValue(f, x, (k) => ({ ...all, [f.k]: x })[k] ?? '', { now: T0, ...more })?.v
  const extra = TYPES.flatMap((t) => startFields(fresh(), t.id)), row = (id: string, k: string) => { const w = workOf(id)!; return [...w.first, ...w.at.flatMap((x) => x.asks)].find((f) => f.k === k)! }
  it('gives every number and date a limit', () => expect([...asks, ...extra].filter((f) => f.kind !== 'text' && !f.lim).map((f) => f.name.en)).toEqual([]))
  it('refuses a negative, a huge, a word, and dates in 1990 and 2090, in every field', () => {
    const bad: string[] = []
    for (const f of [...asks, ...extra]) if (f.kind === 'number') { for (const x of ['99999999999', 'abc', String((f.lim!.lo < 0 ? f.lim!.lo : 0) - 1)]) if (say(f, x) !== 'no') bad.push(`${f.name.en} ${x}`); if (f.lim!.lo > 0 && say(f, '0') !== 'no') bad.push(`${f.name.en} 0`) }
      else if (f.kind === 'date') for (const x of ['1990-01-01', '2090-01-01', '2026-13-45']) if (say(f, x, {}, { body: { sex: 'm', age: 20, born: T0 - 20 * 365 * 86_400_000 } }) !== 'no') bad.push(`${f.name.en} ${x}`)
    expect(bad).toEqual([])
  })
  it('accepts the example of every step without asking anything', () => {
    const bad: string[] = []
    for (const w of WORKS) { let all: Record<string, string> = {}; for (const xs of [w.first, ...w.at.map((x) => x.asks)]) { all = { ...all, ...tryData(xs, T0) }; const r = limitStop(xs, all, { now: T0 }); if (r) bad.push(`${w.id}: ${r.msg.en}`) } }
    expect(bad).toEqual([])
  })
  it('knows the difference between impossible and unusual', () => {
    if (!MAIN) return
    const beat = row('ob1', 'beat'), kg = row('m51', 'now'), grams = row('nic1', 'wt')
    expect(['99999', '140', '170', '30'].map((x) => say(beat, x))).toEqual(['no', undefined, 'ask', 'no']); expect(['400', '210', '30', '86', '10'].map((x) => say(kg, x))).toEqual(['no', 'ask', 'ask', undefined, 'no'])
    expect(['1200', '1850', '8000'].map((x) => say(grams, x))).toEqual(['ask', undefined, 'no'])
    expect([say(kg, '86', {}, { kg: { v: 100, ts: T0 - 5 * 86_400_000 } }), say(kg, '96', {}, { kg: { v: 100, ts: T0 - 5 * 86_400_000 } }), say(kg, '86', {}, { kg: { v: 100, ts: T0 - 90 * 86_400_000 } })]).toEqual(['ask', undefined, undefined])
    expect([say(row('ob1', 'open'), '3', {}, { rows: [{ open: '5' }] }), say(row('ob1', 'open'), '6', {}, { rows: [{ open: '5' }] })]).toEqual(['ask', undefined])
    expect([say(row('w84_1', 'refer'), '700', { seen: '598' }), say(row('w84_1', 'refer'), '44', { seen: '598' })]).toEqual(['no', undefined])
    expect([limitStop([beat], { beat: '170' }, { now: T0 })?.control, limitStop([beat], { beat: '170' }, { now: T0 }, 'حرارة الأم'), limitStop([beat], { beat: '99999' }, { now: T0 }, 'سبب')?.control]).toEqual(['reason', null, 'evidence'])
  })
  it('reads Arabic digits and commas', () => {
    expect(['٨٦', '٣٧٫٥', '1,250', '37,5', '١٬٢٥٠', ' 12 '].map(numText)).toEqual(['86', '37.5', '1250', '37.5', '1250', '12'])
    expect(cleaned([{ k: 'a', kind: 'number', name: { ar: '', en: '' } }], { a: '٥', b: '٥' })).toEqual({ a: '5', b: '٥' })
  })
  it('gives leave a start, an end and a balance', () => {
    const s = go(fresh(), { t: 'sign', id: 'nurse@f:mal' }), ask = (y: State, data?: Record<string, string>) => go(y, { t: 'txStart', type: 'leave', p: { title: 'إجازة', data } }), ok = ask(s, leaveOf(5, T0))
    expect(ok.stop).toBeNull(); expect([ask(s).stop?.control, ask(s, { from: leaveOf(5, T0).to, to: leaveOf(5, T0).from }).stop?.control, ask(s, leaveOf(40, T0)).stop?.control, ask(ok, leaveOf(2, T0)).stop?.control]).toEqual(['reason', 'evidence', 'evidence', 'dup'])
    expect(dayText(T0)).toMatch(/^2\d{3}-\d\d-\d\d$/)
  })
})
describe('when a life changes', () => {
  const DAYS = 86_400_000, sign = (s: State, id: string) => go(s, { t: 'sign', id })
  /** Takes a request to its end, each step by whoever holds it. */
  const finish = (s0: State, id: string, given: Record<string, string> = {}, stop = 12) => {
    let s = s0
    for (let k = 0; k < stop; k++) {
      const x = s.tx.find((y) => y.id === id)!; if (!holder(x)) break
      const at = stepAt(x), data = { ...(at ? tryData(at.asks, T0, kgOf(s, x.pid)) : {}), ...given }
      s = go(sign(s, keeper(s, x)!), ...(at?.many ? [{ t: 'txRow', id, data } as Action] : []), { t: 'txAct', id, op: 'ok', p: { note: 'تم', coi: 'none', data } }); expect(s.stop?.msg.en ?? null).toBeNull()
    }
    return s
  }
  const start = (s: State, by: string, type: string, pid: string) => { const y = go(sign(s, by), { t: 'txStart', type, p: { title: `حدث ${type}`, pid, unusual: 'سبب مكتوب', data: tryData(workOf(type)?.first ?? [], T0) } }); expect(y.stop?.msg.en ?? null).toBeNull(); return { s: y, id: y.tx.find((x) => x.title === `حدث ${type}`)!.id } }
  it('a death stops appointments, medicines, messages, insurance and requests, and the record stays', () => {
    const s0 = fresh(), pid = 'p1', kid = relatives(s0, pid)[0].pid
    let { s, id } = start({ ...s0, me: pid, whom: 'parent' }, `pt:${kid}`, 'death', pid); expect(s.patients.find((p) => p.id === pid)!.died).toBeUndefined()
    s = { ...s, appts: [...s.appts, { id: 'zz', no: 'A-1', pid, fac: 'tun', type: 'unitvisit', at: T0 + 3 * DAYS, st: 'on' }] }
    s = finish(s, id); const me = s.patients.find((p) => p.id === pid)!
    expect(me.died).toBeTruthy(); expect(s.appts.filter((a) => a.pid === pid && !['off', 'done'].includes(a.st))).toEqual([]); expect(s.charts[pid].meds.filter((m) => !m.stopped)).toEqual([])
    expect(s.payRows.filter((r) => r.pid === pid && (r.to === undefined || r.to > T0))).toEqual([]); expect(s.tx.filter((x) => x.pid === pid && holder(x) && !['mederr', 'complaint'].includes(x.type)).map((x) => x.type)).toEqual([])
    expect(s.charts[pid].entries.length).toBeGreaterThan(s0.charts[pid].entries.length); expect(s.msgs.some((m) => m.pid === kid && m.id.startsWith('gone-'))).toBe(true)
    const later = go(s, { t: 'remind' }); expect(later.msgs.filter((m) => m.pid === pid).length).toBe(s.msgs.filter((m) => m.pid === pid).length)
    for (const type of ['donate', 'clinic', 'refill', 'screen']) if (typeOf(type)) expect(go(sign(s, `pt:${pid}`), { t: 'txStart', type, p: { title: 'بعد الوفاة', pid, unusual: 'سبب' } }).stop?.control, type).toBe('fit')
    expect(go(sign(s, `pt:${pid}`), { t: 'apBook', type: 'clinic', fac: 'mal', at: slotsOf(s, 'mal', 'clinic', daysFrom(T0)[0], T0).find((x) => x.free)!.at }).stop?.control).toBe('fit')
  })
  it.runIf(MAIN)('a birth opens the child’s record and closes the pregnancy', () => {
    const s0 = fresh(), open = start(s0, 'midwife@f:mal/obgyn', 'ob1', 'r8'), s = finish(open.s, open.id, { sex: 'f', wt: '3300' }), b = s.charts.r8.births!.at(-1)!, kid = s.patients.find((p) => p.id === b.kid)!
    expect([kid.sex, kid.age, s.clin[kid.id].weight, s.clin[kid.id].vit.length]).toEqual(['f', 0, 3.3, 0]); expect(s.patients.find((p) => p.id === 'r8')!.pregnant).toBeFalsy(); expect(relatives(s, 'r8', 'child').map((x) => x.pid)).toContain(kid.id)
    expect(fits(s, kid.id, { svc: 'newborn' }, T0).v).toBe('ok'); expect(fits(s, 'r8', { svc: 'pregnancy' }, T0).v).not.toBe('ok'); expect(s.tx.filter((x) => x.pid === 'r8' && ['pregnancy', 'm17'].includes(x.type) && holder(x))).toEqual([])
    expect(s.charts.r8.births!.length).toBe((s0.charts.r8.births?.length ?? 0) + 1)
  })
  it.runIf(MAIN)('the loss of a pregnancy stops every message about it', () => {
    const s0 = fresh(), open = start({ ...s0, msgs: [...s0.msgs, { id: 'q', pid: 'p3', kind: 'sms', ts: T0, text: { ar: 'حان موعد متابعة الحمل', en: 'Antenatal visit' } }] }, 'midwife@f:mal/obgyn', 'ob4', 'p3'), s = finish(open.s, open.id, {}, 1)
    expect(s.patients.find((p) => p.id === 'p3')!.pregnant).toBeFalsy(); expect(s.msgs.filter((m) => m.pid === 'p3' && /حمل|مولود/.test(m.text.ar))).toEqual([]); expect(s.tx.filter((x) => x.pid === 'p3' && ['pregnancy', 'm17'].includes(x.type) && holder(x))).toEqual([])
    expect(fits(s, 'p3', { svc: 'm17' }, T0).v).not.toBe('ok'); expect(fits(s, 'r11', { svc: 'm18' }, T0).v).not.toBe('ok'); expect(go(s, { t: 'remind' }).msgs.filter((m) => m.pid === 'p3' && /حمل|الجنين/.test(m.text.ar))).toEqual([])
  })
  it('a stay in hospital puts outside appointments on hold and refuses home services', () => {
    const s0 = fresh(), pid = 'g1', a = s0.appts.find((x) => x.pid === pid && x.st === 'on')!, inn = go(sign(s0, 'erdoc@f:mal'), { t: 'arriveHosp', pid, to: 'er' }), was = inn.appts.find((x) => x.id === a.id)!
    if (inn.stop) throw new Error(inn.stop.msg.en)
    expect([inn.charts[pid].at, was.st]).toEqual(['er', 'held'])
    const old = s0.patients.find((p) => p.id === 'p2')!.id, at = { ...s0, charts: { ...s0.charts, [old]: { ...s0.charts[old], at: 'ward' } } }; expect(go(sign(at, `pt:${old}`), { t: 'txStart', type: 'deliver', p: { title: 'توصيل', pid: old, unusual: 'سبب' } }).stop?.control).toBe('evidence')
    const moved = go(sign(inn, `pt:${pid}`), { t: 'apMove', id: a.id, at: slotsOf(inn, a.fac, a.type, daysFrom(T0)[1], T0).find((x) => x.free)!.at }); expect(moved.appts.find((x) => x.id === a.id)!.st).toBe('on')
  })
  it('at 18 the record passes to its owner', () => {
    const s0 = fresh(), teen = 'r10', born = T0 - 18 * 365.25 * DAYS + 10 * DAYS, s = { ...s0, kin: [...s0.kin, { a: 'p5', b: teen, rel: 'child' as const }], patients: s0.patients.map((p) => (p.id === teen ? { ...p, born, age: 17 } : p)) }
    const near = reduce(s, { t: 'remind' }, T0); expect(near.msgs.some((m) => m.id === `near18-${teen}-p5`)).toBe(true); expect(mayOpen(near, 'p5', teen)).toBe(true)
    const own = reduce(near, { t: 'remind' }, T0 + 11 * DAYS); expect([own.patients.find((p) => p.id === teen)!.age, mayOpen(own, 'p5', teen), mayOpen(own, teen, teen)]).toEqual([18, false, true]); expect(own.msgs.some((m) => m.id === `own18-${teen}-p5`)).toBe(true)
    expect(mayOpen({ ...own, agents: { ...own.agents, [teen]: ['p5'] } }, 'p5', teen)).toBe(true)
  })
})
describe('how we know it happened', () => {
  const sign = (s: State, id: string) => go(s, { t: 'sign', id }), appt = (s: State) => s.appts.find((x) => x.pid === 'g1')!
  it('gives every action a grade, or says it needs none', () => { const all = Object.keys(ACTS); expect(all.filter((t) => (t in NEED) === FREE.includes(t))).toEqual([]); expect([...Object.keys(NEED), ...FREE].filter((t) => !all.includes(t))).toEqual([]) })
  it('records arrival only with the code of this half minute', () => {
    const s = sign(fresh(), 'pt:g1'), a = appt(s), at = a.at - 600_000, here = (code?: string) => reduce(s, { t: 'apHere', id: a.id, code }, at)
    expect([here().stop?.control, here(codeOf(`f:${a.fac}`, at - 60_000)).stop?.control, here(codeOf('f:tun', at)).stop?.control]).toEqual(['evidence', 'evidence', 'evidence']); expect(here(codeOf(`f:${a.fac}`, at)).appts.find((x) => x.id === a.id)!.st).toBe('here')
  })
  it('lets the desk record it with two facts, or the entrance machine with the booking number', () => {
    const s = sign(fresh(), 'desk@f:mal'), a = appt(s), p = s.patients.find((x) => x.id === 'g1')!, at = a.at - 600_000, go1 = (x: object) => reduce(s, { t: 'apHere', id: a.id, ...x } as Action, at)
    for (const x of [{}, { full: p.name.ar }, { full: 'اسم آخر', born: dayText(p.born) }, { full: p.name.ar, born: '1990-01-01' }, { no: 'A-9' }]) expect(go1(x).stop?.control, JSON.stringify(x)).toBe('evidence')
    for (const x of [{ full: p.name.ar, born: dayText(p.born) }, { no: a.no }]) expect(go1(x).appts.find((y) => y.id === a.id)!.st).toBe('here')
  })
  it('opens a visit by scanning the patient, ends it with a result, and the patient confirms', () => {
    const s0 = sign(fresh(), 'pt:g1'), a = appt(s0), at = a.at, one = (s: State) => s.appts.find((x) => x.id === a.id)!, act = (s: State, x: object, ts = at) => reduce(s, { id: a.id, ...x } as Action, ts)
    const doc = sign(act(s0, { t: 'apHere', code: codeOf(`f:${a.fac}`, at) }), 'doctor@f:mal')
    expect(act(doc, { t: 'apDone', dx: 'سليم', next: 'لا شيء' }).stop?.control).toBe('evidence'); expect(act(doc, { t: 'apOpen', code: '000' }).stop?.control).toBe('evidence')
    const open = act(doc, { t: 'apOpen', code: codeOf('pt:g1', at) }); expect(one(open).seen).toBe(at); expect(act(open, { t: 'apDone', dx: '', next: '' }).stop?.control).toBe('checklist')
    const end = act(open, { t: 'apDone', dx: 'سليم', next: 'متابعة بعد شهر' }); expect(one(end).st).toBe('done'); expect(end.msgs.some((m) => m.pid === 'g1' && m.text.ar.includes('متابعة بعد شهر'))).toBe(true)
    expect(one(act(sign(end, 'pt:g1'), { t: 'apSure' })).sure).toBe(at)
  })
  it('keeps a late person in the queue, and gives a missed place to the next', () => {
    const s = sign({ ...fresh(), appts: fresh().appts.map((x) => (x.pid === 'g1' ? { ...x, at: T0 } : x.pid === 'p5' ? { ...x, at: T0 + 60_000 } : x)) }, 'desk@f:mal'), a = appt(s)
    expect(reduce(s, { t: 'apGone', id: a.id }, T0 + 60_000).stop?.control).toBe('evidence')
    const y = reduce(s, { t: 'apGone', id: a.id }, T0 + 1_860_000); expect([y.appts.find((x) => x.id === a.id)!.st, y.appts.find((x) => x.pid === 'p5')!.st]).toEqual(['gone', 'on'])
    const d = sign(fresh(), 'desk@f:tun'), q = d.appts.find((x) => x.q === 1)!; expect(go(d, { t: 'apLate', id: q.id }).appts.find((x) => x.id === q.id)!.q).toBe(3)
  })
  it('keeps a newborn whose bracelet does not match the mother, and tells security', () => {
    const s0 = sign(fresh(), 'doctor@f:mal/obgyn'), s = { ...s0, hospPid: 'h4', dept: 'obgyn' }, out = (band?: string) => go(s, { t: 'leaveHosp', p: { dx: 'مولود سليم', meds: true, follow: true, band } })
    expect([out().stop?.control, out().alarms.length]).toEqual(['evidence', 0]); const bad = out('B-1'); expect([bad.stop?.control, bad.alarms.length, bad.charts.h4.at]).toEqual(['evidence', 1, 'obgyn'])
    expect(bandOf(s, 'h4')).toBe(bandOf(s, 'k3')); expect(out(bandOf(s, 'k3')).charts.h4.at).toBeNull()
  })
  it('goes on when the scanner is down, with a lower grade and the reason', () => {
    const s = sign(fresh(), 'nurse@f:mal'), row = (y: State) => go(y, { t: 'hosp', pid: 'h2', dept: 'ward' } as unknown as Action, { t: 'bedOut', bed: y.beds.find((b) => b.pid)!.id, days: 2 }).proofs.at(-1)!
    expect(row(s).got).toBeGreaterThanOrEqual(2); const low = row(go(s, { t: 'scanner', on: false })); expect([low.got, !!low.why]).toEqual([1, true]); expect(shares(s)[0].place).toBe('f:tun')
  })
})
