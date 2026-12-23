import { describe, expect, it } from 'vitest'
import { may, opens } from './access'
import { capNow } from './accounts'
import { brief, csv, published } from './brief'
import { cardDays, stepsOf } from './cards'
import { decisions, lateComplaints, measures, progress, still, stopped, type DraftCard } from './decide'
import { reduce } from './engine'
import { near } from './near'
import { typeOf } from './catalog'
import { isSample } from './places'
import { initial, type Action, type State } from './state'
import { STORIES } from './profile/sample/stories'

const T0 = Date.now(), DAY = 86_400_000, fresh = () => initial('both', T0), at = (s: State, now: number, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, now), s), run = (s: State, ...xs: Action[]) => at(s, T0, ...xs)
const ID = fresh().ledger.find((b) => b.who?.ar.includes('نادية'))!.id
const card = (p: Partial<DraftCard> = {}): DraftCard => ({ problem: 'نقص', ind: 'strips', opts: [{ name: 'أ', cost: 4000 }, { name: 'ب', cost: 80_000 }], pick: 0, why: 'أسرع', post: 'dr-dma', line: 'ln1', target: 2, days: 30, ...p })
const ord = (c?: DraftCard, p: object = {}): Action => ({ t: 'ordNew', from: 'n6', text: 'توفير الشرائط', to: ['dr-dma'], card: c, ...p })
const fig = (s: State, id: string, now = T0) => brief(s, now).flatMap((b) => b.figs.map((f) => ({ ...f, k: `${b.id}:${f.id}` }))).find((f) => f.k === id)!

describe('decision card', () => {
  it('goes out only when it is complete, and as information when it has no indicator', () => {
    const s = fresh(), c = run(s, ord(card())).orders[0]
    expect(c.card).toMatchObject({ was: 4, target: 2, review: T0 + 30 * DAY, line: 'ln1', post: 'dr-dma' })
    for (const [p, why] of [[{ ind: '' }, 'evidence'], [{ problem: ' ' }, 'reason'], [{ why: '' }, 'reason'], [{ opts: [{ name: 'أ', cost: 1 }] }, 'evidence'], [{ opts: [{ name: 'أ', cost: NaN }, { name: 'ب', cost: 1 }] }, 'evidence'], [{ post: 'dr-dmb' }, 'verify'], [{ line: 'zz' }, 'budget'], [{ opts: [{ name: 'أ', cost: 9e9 }, { name: 'ب', cost: 1 }] }, 'budget'], [{ target: 4 }, 'evidence'], [{ target: NaN }, 'evidence'], [{ days: 0 }, 'deadline']] as [Partial<DraftCard>, string][]) { const y = run(s, ord(card(p))); expect(y.stop?.control, JSON.stringify(p)).toBe(why); expect(y.orders).toHaveLength(s.orders.length) }
    const i = run(s, ord()), ok = run(i, { t: 'ordOp', id: '@', body: 'dr-dma', op: 'ack', as: 'dr-dma' })
    expect(i.orders[0].info).toBe(true); expect(ok.orders[0].rows[0].st).toBe('ok'); expect(run(i, { t: 'ordOp', id: '@', body: 'dr-dma', op: 'give', as: 'dr-dma' }).orders[0].rows).toHaveLength(1)
  })
  it('is reviewed on its date by whoever issued it, with a reason', () => {
    const s = run(fresh(), ord(card())), judge = (p: object = {}): Action => ({ t: 'ordJudge', id: '@', as: 'n6', say: 'go', why: 'سبب', ...p }) as Action, later = T0 + 31 * DAY
    expect(run(s, judge()).stop?.control).toBe('deadline'); expect(at(s, later, judge({ as: 'dr-dma' })).stop?.control).toBe('access'); expect(at(s, later, judge({ why: '' })).stop?.control).toBe('reason'); expect(at(s, later, judge({ say: 'amend' })).stop?.control).toBe('evidence')
    expect(at(s, later, judge()).orders[0].card).toMatchObject({ review: later + 30 * DAY, judged: [{ say: 'go', at: 4 }] }); expect(at(s, later, judge({ say: 'amend', target: 3 })).orders[0].card!.target).toBe(3)
    const end = at(s, later, judge({ say: 'stop' })); expect(at(end, later + DAY, judge()).orders[0].card!.judged).toHaveLength(1)
  })
  it('reads every indicator from the records', () => {
    const s = fresh()
    for (const m of measures(s)) expect(Number.isFinite(m.now(s, T0)), m.id).toBe(true)
    for (const o of decisions(s)) expect(measures(s).some((m) => m.id === o.card.ind), o.no).toBe(true)
    expect(decisions(s).filter((o) => still(s, o, T0)).map((o) => o.no)).toEqual(['D-19'])
    const y = run(s, ord(card()), { t: 'reorder', id: ID }, { t: 'stripSend', id: ID }), p = progress(y, y.orders[0].card!, T0); expect(p).toEqual({ at: 2, moved: true, met: true })
  })
  it('lets only the head of a facility stop a service there, and the search follows', () => {
    const s = fresh(), who = (id: string) => ({ ...s, acct: id }), x: Action = { t: 'svcStop', fac: 'tun', type: 'dental', why: 'عطل' }, first = (y: State) => near(y, 'p1', typeOf('dental'), T0)[0]?.fac.id
    expect(may(who('uhead@f:tun'), capNow(who('uhead@f:tun'))!, x)).toBe(true); expect(may(who('hhead@f:mal'), capNow(who('hhead@f:mal'))!, x)).toBe(false)
    expect(run(s, { ...x, why: '' } as Action).stop?.control).toBe('reason'); expect(first(s)).toBe('tun'); const y = run(s, x); expect(first(y)).not.toBe('tun'); expect(first(run(y, { t: 'svcBack', id: y.pauses[0].id }))).toBe('tun')
  })
})
describe('executive brief', () => {
  it('has four blocks in order, three figures at most, and each figure opens what it counted', () => {
    const s = fresh(), xs = brief(s, T0); expect(xs.map((b) => b.id)).toEqual(['patient', 'service', 'money', 'decision'])
    for (const b of xs) { expect(b.figs.length).toBeLessThan(4); for (const f of b.figs) { if (f.v && +f.v.en > 0) expect(f.rows.length, f.id).toBe(+f.v.en); for (const r of f.rows) expect(r.run?.length, f.id).toBeGreaterThan(0); if (f.red && f.id !== 'still') { expect(f.ask?.what.ar, f.id).toBeTruthy(); expect(f.ask!.who.ar, f.id).toBeTruthy(); expect(f.ask!.by, f.id).toBeGreaterThan(0) } } if (b.figs.some((f) => f.red)) expect(b.ask, b.id).not.toBeNull() }
  })
  it('says there is no data instead of a number, and hides small groups', () => {
    const s = { ...fresh(), stamps: [], tx: [] } as State
    expect(['patient:wait', 'patient:safety', 'patient:cmp', 'money:out'].map((k) => fig(s, k).v)).toEqual([null, null, null, null])
    const few = { ...fresh() }; few.stamps = few.stamps.filter((x) => +x.visit.slice(1) <= 12); expect(fig(few, 'patient:wait').rows).toEqual([])
  })
  it('names no patient, and no real facility', () => {
    const s = fresh(), text = JSON.stringify([brief(s, T0), published(s, T0)])
    for (const p of s.patients) expect(text.includes(p.name.ar), p.id).toBe(false)
    for (const f of s.facs.filter((x) => !isSample(x.gov))) expect(text.includes(f.name.ar), f.id).toBe(false)
  })
  it('moves when the records move', () => {
    const s = fresh(); expect(fig(s, 'service:short').v!.en).toBe('4'); expect(fig(run(s, { t: 'reorder', id: ID }, { t: 'stripSend', id: ID }), 'service:short').v!.en).toBe('2')
    expect(fig(s, 'patient:cmp').v!.en).toBe(String(lateComplaints(s, T0).length)); expect(fig(s, 'service:stops').v!.en).toBe(String(stopped(s).length)); expect(fig(s, 'decision:past').v!.en).toBe('1')
  })
  it('opens for the Minister, the aides and oversight, and for nobody else', () => { for (const [id, ok] of [['minister@top', true], ['aide@top', true], ['auditor@n28', true], ['hhead@f:mal', false], ['spec@n100', false], ['pt:g1', false]] as [string, boolean][]) { const s = { ...fresh(), acct: id }; expect(opens(capNow(s)!, 'brief'), id).toBe(ok); expect(opens(capNow(s)!, 'published'), id).toBe(true) } })
})
describe('public page', () => {
  it('publishes every table with matching columns, and as a file', () => {
    const s = fresh(), xs = published(s, T0); expect(xs.map((x) => x.id)).toEqual(['services', 'waits', 'money', 'buys', 'complaints', 'placement', 'decisions', 'controls'])
    for (const x of xs) { expect(x.rows.length, x.id).toBeGreaterThan(0); for (const r of x.rows) { expect(r, x.id).toHaveLength(x.heads.length); for (const c of r) expect(c.ar && c.en, x.id).toBeTruthy() } expect(csv(x, 'ar').split('\r\n')).toHaveLength(x.rows.length + 1) }
    expect(xs[4].rows[0][1].en).toBe('Fewer than 10'); expect(xs[0].rows[0][1].en).toContain(String(cardDays(stepsOf(s, 'clinic'))))
  })
  it('ends the story with the result', () => {
    const s = STORIES.find((x) => x.id === 'state')!.steps.flatMap((x) => x.run).reduce((y, a) => { const z = reduce(y, a, T0); expect(z.stop, JSON.stringify(a)).toBeNull(); return z }, fresh())
    expect(published(s, T0).find((x) => x.id === 'decisions')!.rows[0].map((c) => c.en).slice(2)).toEqual(['4', '2', '2', 'Target reached'])
  })
})
