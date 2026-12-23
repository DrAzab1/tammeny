import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { holder } from './flow'
import { amountsOf, buyLeft, chain, costOf, isCommitted, stockOf } from './money'
import { initial, type Action, type State } from './state'
import { STORIES } from './profile/sample/stories'

const T0 = 1_800_000_000_000, DAY = 86_400_000, fresh = () => initial('both', T0)
const run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const as = (role: State['role'], p: object = {}): Action[] => [{ t: 'hub', role }, { t: 'txAct', id: '@', op: 'ok', p }]
const ask = (p: object): Action[] => [{ t: 'hub', role: 'emp' }, { t: 'txStart', type: 'purchase', p: { title: 'دواء', amount: 8000, vendor: 'v', fac: 'tun', ...p } } as Action]
const PLANNED = { line: 'ln15', buy: 'b1', qty: 200 }, GOT = { file: { name: 'محضر', hash: 'h1' }, batch: 'L-1', expiry: T0 + 300 * DAY }

describe('the money thread', () => {
  it('runs from an approved line to a purchase, to stock, to a dispensed item, and the indicator moves', () => {
    const s = fresh(), at = (y: State) => amountsOf(y, 'ln15'), ind = (y: State) => y.acts.find((a) => a.id === 'ac11')!.ind.at
    expect(run(s, { t: 'rxGive', pid: 'p2', id: 'rxs4' }).charts.p2.orders.find((o) => o.id === 'rxs4')!.status).toBe('new')
    const asked = run(s, ...ask(PLANNED)); expect([at(asked).committed, at(asked).waiting]).toEqual([0, 8000])
    const ok = run(asked, ...as('head')); expect(isCommitted(ok.tx[0])).toBe(true); expect([at(ok).committed, at(ok).paid, at(ok).left]).toEqual([8000, 0, 11_992_000])
    const got = run(ok, ...as('budget'), ...as('tech', { coi: 'none' }), ...as('buy'), ...as('store', GOT)); expect([got.stop, stockOf(got, 'tun', 'metformin', T0)]).toEqual([null, 200])
    const paid = run(got, ...as('pay', { invoice: 'F1', invoiceAmount: 7500 })); expect([at(paid).committed, at(paid).paid, at(paid).left]).toEqual([0, 7500, 11_992_500]); expect(paid.tx[0].status).toBe('done')
    const given = run(paid, { t: 'rxGive', pid: 'p2', id: 'rxs4' }); expect([stockOf(given, 'tun', 'metformin', T0), ind(paid), ind(given)]).toEqual([199, 0, 1])
    expect(costOf(paid, 'ac11')).toBeNull(); expect(costOf(given, 'ac11')).toEqual({ used: 40, n: 1, each: 40 })
    for (const [k, id] of [['line', 'ln15'], ['tx', given.tx[0].id], ['act', 'ac11']] as const) expect(chain(given, k, id).filter((x) => x.miss).map((x) => x.id), k).toEqual([])
    expect(chain(paid, 'line', 'ln15').filter((x) => x.miss).map((x) => x.id)).toEqual(['service'])
  })
  it('stops a purchase with no line, one above the line, and one on an activity that is not approved', () => {
    const s = fresh(), n = s.tx.length
    for (const [p, control] of [[{ qty: 200 }, 'budget'], [{ ...PLANNED, amount: 13_000_000 }, 'budget'], [{ ...PLANNED, line: 'ln17' }, 'inplan'], [{ line: 'ln15', qty: 5 }, 'inplan'], [{ ...PLANNED, qty: 30_000 }, 'inplan']] as const) { const r = run(s, ...ask(p)); expect([r.stop?.control, r.tx.length], JSON.stringify(p)).toEqual([control, n]) }
    const w = run({ ...s, acts: s.acts.map((a) => (a.id === 'ac11' ? { ...a, st: 'lined' as const } : a)) }, ...ask(PLANNED)); expect(w.stop?.control).toBe('inplan')
  })
  it('sends an item outside the plan one level higher, with its reason in the trail', () => {
    const s = run(fresh(), ...ask({ line: 'ln17', qty: 1, why: 'عطل مفاجئ' })), x = s.tx[0]
    expect(x.steps.filter((y) => y.verb === 'approve').map((y) => y.role)).toEqual(['head', 'sector']); expect(x.trail.some((e) => e.what.ar.includes('عطل مفاجئ'))).toBe(true)
    expect(run(fresh(), ...ask(PLANNED)).tx[0].steps.filter((y) => y.verb === 'approve').map((y) => y.role)).toEqual(['head'])
  })
  it('reads the line again at the last approval', () => {
    const two = run(fresh(), ...ask({ ...PLANNED, amount: 7_000_000, title: 'أ' }), ...ask({ ...PLANNED, amount: 7_000_000, title: 'ب', vendor: 'w' })), [b, a] = two.tx, up = (s: State, id: string) => (['head', 'budget', 'sector', 'minister'] as const).reduce((y, role) => run(y, { t: 'hub', role }, { t: 'txAct', id, op: 'ok', p: {} }), s)
    const one = up(two, a.id); expect(isCommitted(one.tx.find((x) => x.id === a.id)!)).toBe(true)
    const r = up(one, b.id); expect([r.stop?.control, holder(r.tx.find((x) => x.id === b.id)!)]).toEqual(['budget', 'minister'])
  })
  it('receives only what was ordered, with a batch, in date', () => {
    const s = run(fresh(), ...ask(PLANNED), ...as('head'), ...as('budget'), ...as('tech', { coi: 'none' }), ...as('buy')), n = s.ledger.length
    for (const p of [{ ...GOT, qty: 201 }, { ...GOT, batch: '' }, { ...GOT, expiry: T0 - DAY }]) { const r = run(s, ...as('store', p)); expect([r.stop?.control, r.ledger.length, holder(r.tx[0])]).toEqual(['evidence', n, 'store']) }
  })
  it('turns a device into an asset with a place and a custodian', () => {
    const s = run(fresh(), ...ask({ title: 'جهاز', line: 'ln17', buy: 'b6', qty: 4 }), ...as('head'), ...as('budget'), ...as('tech', { coi: 'none' }), ...as('buy'), ...as('store', GOT))
    expect(s.assets.at(-1)).toMatchObject({ qty: 4, place: 'tun', state: 'ok', tx: s.tx[0].id }); expect(buyLeft(s.buys.find((b) => b.id === 'b6')!, s.tx)).toBe(200 - 50 - 4)
  })
})
describe('lines and stock', () => {
  it('moves money between two lines of one chapter with a reason, and records both sides', () => {
    const s = fresh(), go = (p: object) => run(s, { t: 'lineMove', from: 'ln16', to: 'ln15', amount: 1_000_000, why: 'نقص الدواء', ...p } as Action), y = go({})
    expect([amountsOf(y, 'ln16').approved, amountsOf(y, 'ln15').approved, y.shifts.length]).toEqual([29_000_000, 13_000_000, 1]); expect(y.shifts[0]).toMatchObject({ from: 'ln16', to: 'ln15' })
    expect([go({ why: ' ' }), go({ from: 'ln17' }), go({ from: 'ln3' }), go({ amount: 20_000_000 })].map((r) => [r.stop?.control, r.shifts.length])).toEqual([['reason', 0], ['budget', 0], ['purpose', 0], ['budget', 0]])
  })
  it('never gives an expired batch, and use needs a reason', () => {
    const s = fresh(), old = s.ledger.find((b) => b.expiry < T0)!; expect(stockOf(s, 'mal', 'heparin', T0)).toBe(12)
    expect(run(s, { t: 'stockUse', id: old.id, qty: 6, why: '' }).stop?.control).toBe('reason'); expect(run(s, { t: 'stockUse', id: old.id, qty: 6, why: 'انتهت الصلاحية' }).moves.at(-1)!.kind).toBe('out')
  })
  it('hands strips from the store to the visitor who asked', () => {
    const s = fresh(), v = s.ledger.find((b) => b.who && b.qty === 18)!, y = run(s, { t: 'reorder', id: v.id }, { t: 'stripSend', id: v.id }); expect([y.ledger.find((b) => b.id === v.id)!.qty, stockOf(y, 'tun', 'strip', T0)]).toEqual([118, 500])
  })
  it('counts an indicator from the records and refuses a typed one', () => expect(run(fresh(), { t: 'indSet', act: 'ac11', v: 900, as: 39 }).stop?.control).toBe('derived'))
  it('says who is missing when a link has no record', () => { const x = chain(fresh(), 'item', 'warfarin'); expect(x.find((y) => y.id === 'buy')!.miss?.ar).toBeTruthy() })
  it('tells the whole story', () => {
    const st = STORIES.find((x) => x.id === 'money')!; let s = run(fresh(), { t: 'story', id: 'money', step: 0 } as unknown as Action)
    for (const x of st.steps) for (const a of x.run) s = reduce(s, a, T0)
    expect(s.acts.find((a) => a.id === 'ac11')!.ind.at).toBe(1)
  })
})
