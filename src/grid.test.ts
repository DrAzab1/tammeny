import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { capOf } from './accounts'
import { typeOf } from './catalog'
import { slotsOf, daysFrom } from './citizen'
import { holder } from './flow'
import { mayAsk } from './duty'
import { POSTS } from './posts'
import { AFFAIRS, SERVICES5 } from './profile/main/doors'
import { LIVES, MISSING, MOMENTS, momentsOf, NEEDS10, STAGES } from './profile/main/grid'
import { initial, type Action, type State } from './state'
import { onLeave, scanDown, turnTick } from './turns'
import { dayText } from './values'
import { doesOf } from './work'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', DAY = 86_400_000, T0 = new Date().setHours(11, 0, 0, 0), BASE = initial('both', T0), go = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const real = (id: string, staff = false) => (id[0] === '#' ? (staff ? AFFAIRS : SERVICES5).some((x) => x.no === +id.slice(1)) : !!typeOf(id))
describe.runIf(MAIN)('nothing is left out without a reason', () => {
  it('every stage of life meets every need', () => {
    expect([STAGES.length, NEEDS10.length]).toEqual([12, 10])
    const bad = STAGES.flatMap((x) => [...(x.cells.length === 10 ? [] : [`${x.name.en}: ${x.cells.length} cells`]), ...x.cells.flatMap((c, i) => (c.why ? (c.why.ar && c.why.en ? [] : [`${x.name.en} ${i}: no reason`]) : c.ids.length ? c.ids.filter((id) => !real(id)).map((id) => `${x.name.en} ${i}: ${id}`) : [`${x.name.en} ${i}: empty`]))])
    expect(bad).toEqual([])
  })
  it('every post meets every moment of working life', () => {
    const bad = POSTS.flatMap((p) => { const xs = momentsOf(p.id, p.job, p.tier !== 'staff', doesOf(p.id)); return xs.length !== MOMENTS.length ? [p.id] : xs.flatMap((c, i) => (c.why ? [] : c.ids.length ? c.ids.filter((id) => !real(id, true)).map((id) => `${p.id} ${i}: ${id}`) : [`${p.id} ${i}: empty`])) })
    expect(bad).toEqual([])
  })
  it('every state has a service at its beginning and at its end', () => expect(LIVES.flatMap((x) => [x.from, x.to].flatMap((ids) => (ids.length ? ids.filter((id) => !typeOf(id)) : [x.name.en])))).toEqual([]))
  it('a missing service reaches a person and stays in the register', () => {
    for (const [by, type] of [['pt:g1', MISSING[0]], ['nurse@f:mal', MISSING[1]]]) {
      const s = go(BASE, { t: 'sign', id: by }, { t: 'txStart', type, p: { title: 'ناقص', ...(by === 'pt:g1' ? { pid: 'g1' } : {}), data: { need: 'خدمة تجريبية' } } } as Action); expect(s.stop?.msg.en ?? null, type).toBeNull(); expect(holder(s.tx[0]), type).toBeTruthy(); expect(s.tx[0].data?.need).toBe('خدمة تجريبية')
    }
    expect(mayAsk(capOf(BASE, 'nurse@f:mal'), typeOf(MISSING[1]))).toBe(true)
  })
})
describe('states that end what depends on them', () => {
  it('a diagnosis opens its programme and closes it', () => {
    expect(BASE.charts.h2.tags ?? []).not.toContain('asthma')
    const c = { id: 'cnx', code: 'J45', since: T0, by: 'x', ts: T0, v: 1 }, at = (conds: object[]) => ({ ...BASE, clin: { ...BASE.clin, h2: { ...BASE.clin.h2, conds: conds as never } } })
    const on = turnTick(BASE, at([c, ...BASE.clin.h2.conds]), T0); expect(on.charts.h2.tags).toContain('asthma'); expect(on.msgs.length).toBe(BASE.msgs.length + 1)
    const off = turnTick(on, { ...on, clin: { ...on.clin, h2: { ...on.clin.h2, conds: on.clin.h2.conds.map((x) => (x.id === 'cnx' ? { ...x, end: T0 } : x)) } } }, T0); expect(off.charts.h2.tags).not.toContain('asthma')
  })
  it('an account closes with the last day of service', () => {
    const x = BASE.tx.find((y) => holder(y) && y.owner)!, type = 'e35', open = { ...x, type }, a = { ...BASE, tx: BASE.tx.map((y) => (y === x ? open : y)) }, b = turnTick(a, { ...a, tx: a.tx.map((y) => (y === open ? { ...open, status: 'done' as const } : y)) }, T0)
    expect(b.ended.map((e) => e.id)).toEqual([x.owner]); expect(go(b, { t: 'sign', id: x.owner! }).stop?.control).toBe('access'); expect(go(b, { t: 'sign', id: x.owner! }).acct).toBe(BASE.acct)
  })
  it('nobody on leave signs, until the return is recorded', () => {
    const id = 'hhead@f:mal', leave = { ...BASE.tx[0], id: 'lv', type: 'leave', owner: id, status: 'done' as const, data: { from: dayText(T0 - DAY), to: dayText(T0 + DAY) } }, s = go({ ...BASE, tx: [leave, ...BASE.tx] }, { t: 'sign', id }), work = s.tx.find((y) => holder(y) === 'head' && y.owner !== id)!
    expect(onLeave(s, id, T0)?.id).toBe('lv'); expect(go(s, { t: 'txAct', id: work.id, op: 'ok', p: {} }).stop?.msg.en).toContain('on leave')
    expect(onLeave({ ...s, tx: [{ ...leave, id: 'bk', type: 'e38' }, ...s.tx] }, id, T0)).toBeUndefined()
  })
  it('a failed imaging machine closes its bookings', () => {
    const fac = BASE.devs.find((x) => x.place && ['ct', 'xray', 'mri'].includes(x.kind ?? ''))!.place, a = { ...BASE, appts: [...BASE.appts, { id: 'sc', no: 'A-9', pid: 'g1', fac, type: 'scan', at: T0 + DAY, st: 'on' as const }] }
    const b = turnTick(a, { ...a, devs: a.devs.map((x) => (x.place === fac ? { ...x, rows: [...x.rows, { ts: T0, k: 'fault' as const, at: fac }] } : x)) }, T0)
    expect([scanDown(a, fac), scanDown(b, fac)]).toEqual([false, true]); expect(b.appts.find((x) => x.id === 'sc')!.st).toBe('held'); expect(slotsOf(b, fac, 'scan', daysFrom(T0)[0], T0).some((x) => x.free)).toBe(false)
  })
})
describe('the right person', () => {
  const chart = BASE.charts.h2, order = { id: 'zz1', item: 'xray', from: 'ward', ts: T0, status: 'accepted' as const, checks: [] }, s0 = { ...BASE, charts: { ...BASE.charts, h2: { ...chart, orders: [...chart.orders, order] } } }, at: Action = { t: 'emr', pid: 'h2', tab: 'orders', view: 'file' } as Action
  it('the technician takes the image, and only the radiologist signs the report', () => {
    const read = (s: State, op = 'result') => go(s, { t: 'orderOp', id: 'zz1', op } as Action), tech = read(go(s0, { t: 'sign', id: 'radtech@f:mal' }, at)), st = (s: State) => s.charts.h2.orders.find((o) => o.id === 'zz1')!
    expect([tech.stop, st(tech).status, !!st(tech).draft]).toEqual([null, 'accepted', true]); expect(read(tech).stop?.control).toBe('sod')
    expect(read(go(s0, { t: 'sign', id: 'raddoc@f:mal' }, at)).stop?.control).toBe('checklist')
    const doc = read(go(tech, { t: 'sign', id: 'raddoc@f:mal' }, at)); expect([doc.stop, st(doc).status]).toEqual([null, 'done'])
  })
})
