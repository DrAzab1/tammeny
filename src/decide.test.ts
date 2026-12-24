import { describe, expect, it } from 'vitest'
import { may, opens } from './access'
import { capNow } from './accounts'
import { brief, csv, published, reaches } from './brief'
import { cardDays, CARDS, REPEAT, stepsOf } from './cards'
import { CONTROLS } from './controls'
import { holder } from './flow'
import { amountsOf, isCommitted, total } from './money'
import { limitOf } from './people'
import { firstTest } from './profile/sample/probes'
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
describe('public money and the right level', () => {
  const T = ['due', 'committed', 'paid', 'left'] as const
  it('adds up: approved is what has not arrived, what is committed, what is paid and what is left', () => {
    const s = fresh(); expect(T.reduce((n, k) => n + total(s, k), 0)).toBe(total(s, 'approved')); expect(total(s, 'due')).toBeGreaterThan(0)
    for (const y of s.lines) { const a = amountsOf(s, y.id); expect(a.due + a.committed + a.paid + a.left, y.id).toBe(a.approved) }
    expect(fig(s, 'money:lines').parts!.map((p) => p.name.en)).toEqual(['Approved', 'Not yet received', 'Committed', 'Paid', 'Left']); expect(published(s, T0)[2].heads.map((h) => h.ar)).toContain('لم يُستلم بعد')
    const n = (x: string) => parseFloat(x); for (const r of published(s, T0)[2].rows) expect(Math.abs(n(r[1].en) - r.slice(2).reduce((k, x) => k + n(x.en), 0)), r[0].en).toBeLessThan(0.15)
    const ps = fig(s, 'money:lines').parts!.map((p) => n(p.v.en)); expect(ps[0]).toBeCloseTo(ps[1] + ps[2] + ps[3] + ps[4], 5)
  })
  it('starts with two approved purchases that are not paid', () => { const xs = fresh().tx.filter(isCommitted); expect(xs).toHaveLength(2); expect(xs.every((x) => x.type === 'purchase' && x.buy)).toBe(true) })
  it('asks the reader for what the reader decides, and otherwise says what to follow up', () => {
    const s = fresh(), asks = (acct: string) => brief({ ...s, acct }, T0).map((b) => b.ask), leader = asks('minister@top')
    expect(leader[3]).toMatchObject({ mine: true }); expect(leader[0]!.mine).toBeFalsy(); for (const a of asks('aide@top')) expect(a?.mine).toBeFalsy()
    const x = s.tx.find((y) => holder(y) === 'minister')!, only = { ...s, acct: 'minister@top', orders: [] }; expect(brief(only, T0)[3].ask!.what.en).toContain('Decide on a waiting request'); expect(x.no).toBeTruthy()
  })
  it('leaves a small purchase with its owner until it is late or above the owner’s limit', () => {
    const s = fresh(), x = s.tx.find((y) => y.type === 'purchase' && !y.buy)!, top = limitOf('hhead@f:min'); expect(top).toBeGreaterThan(0)
    expect(reaches({ ...x, amount: top }, T0)).toBe(false); expect(reaches({ ...x, amount: top + 1 }, T0)).toBe(true); expect(reaches({ ...x, amount: 1 }, x.due + 1)).toBe(true)
    const small = { ...s, tx: s.tx.map((y) => (y === x ? { ...y, amount: top } : y)) }; expect(fig(small, 'money:out')).toMatchObject({ red: false, rows: [] }); expect(brief(small, T0)[2].ask).toBeNull()
    expect(fig(small, 'money:out', x.due + 1).rows).toHaveLength(1)
  })
})
describe('public page', () => {
  it('publishes every table with matching columns, and as a file', () => {
    const s = fresh(), xs = published(s, T0); expect(xs.map((x) => x.id)).toEqual(['services', 'waits', 'money', 'buys', 'complaints', 'placement', 'decisions', 'controls'])
    for (const x of xs) { expect(x.rows.length, x.id).toBeGreaterThan(0); for (const r of x.rows) { expect(r, x.id).toHaveLength(x.heads.length); for (const c of r) expect(c.ar && c.en, x.id).toBeTruthy() } expect(csv(x, 'ar').split('\r\n')).toHaveLength(x.rows.length + 1) }
    expect(xs[0].rows[0][1].en).toContain(String(cardDays(stepsOf(s, 'clinic'))))
  })
  it('lists the services a citizen asks for, with proposed times', () => {
    const xs = published(fresh(), T0), t = xs[0], names = t.rows.map((r) => r[0].en)
    expect(t.heads[1]).toEqual({ ar: 'المدة المقترحة', en: 'Proposed time' }); expect(xs[4].rows.at(-1)![0]).toEqual({ ar: 'المهلة المقترحة للرد', en: 'Proposed time to answer' })
    for (const id of Object.keys(CARDS)) expect(names.includes(typeOf(id).name.en), id).toBe(typeOf(id).side === 'patient')
    for (const id of ['purchase', 'grievance']) { expect(CARDS[id]).toBeDefined(); expect(names).not.toContain(typeOf(id).name.en) }
    expect(JSON.stringify(xs)).not.toMatch(/المعلنة/)
  })
  it('gives each district one row, with the middle wait of all its visits', () => {
    const s = fresh(), t = published(s, T0)[1], names = t.rows.map((r) => r[0].en); expect(new Set(names).size).toBe(names.length)
    const by = new Map<string, number[]>()
    for (const x of s.stamps.filter((y) => y.ev === 'arrive')) { const dx = s.stamps.find((y) => y.visit === x.visit && y.ev === 'dx'), f = s.facs.find((y) => y.id === x.unit)!; if (dx) by.set(f.district, [...(by.get(f.district) ?? []), (dx.ts - x.ts) / 60_000]) }
    expect(t.rows).toHaveLength(by.size); expect(s.stamps.map((x) => x.unit).filter((x, i, xs) => xs.indexOf(x) === i).length).toBeGreaterThan(by.size)
    expect(t.rows.map((r) => `${parseInt(r[1].en)}/${r[2].en}`).sort()).toEqual([...by.values()].map((v) => `${Math.round([...v].sort((a, b) => a - b)[Math.ceil(v.length / 2) - 1])}/${v.length}`).sort())
  })
  it('shows the complaint counts from invented complaints, and still hides a small one', () => {
    const s = fresh(), cs = s.tx.filter((x) => x.type === 'complaint'), rows = (y: State) => published(y, T0)[4].rows.map((r) => r[1].en)
    expect(cs.length).toBeGreaterThanOrEqual(40); expect(rows(s).slice(0, 3)).toEqual([cs.length, cs.filter((x) => x.status === 'done').length, cs.filter((x) => x.solved).length].map(String)); expect(rows(s)).not.toContain('Fewer than 10')
    for (const x of cs) { expect(isSample(s.facs.find((f) => f.id === x.fac)!.gov), x.no).toBe(true); expect(typeOf(x.about!).side, x.no).toBe('patient'); expect(cs.filter((y) => y.fac === x.fac && y.about === x.about).length, x.no).toBeLessThan(REPEAT.times) }
    expect(lateComplaints(s, T0)).toHaveLength(1); const few = { ...s, tx: s.tx.map((x) => ({ ...x, solved: undefined })) }; expect(rows(few)[2]).toBe('Fewer than 10'); expect(rows(few)[0]).toBe(String(cs.length))
  })
  it('tests every control once when the table is first opened, and shows a failure as a failure', async () => {
    const s = fresh(), before = JSON.stringify(s), got = await firstTest(() => true), t = (y: State) => published(y, T0)[7].rows
    expect(JSON.stringify(s)).toBe(before); expect(Object.keys(got).sort()).toEqual(CONTROLS.map((c) => c.id).sort()); expect(Object.values(got).every(Boolean)).toBe(true)
    const y = run(s, { t: 'ctlRun', got: { ...got, [CONTROLS[0].id]: false } }); expect(t(y)[0][3].en).toBe('Failed'); expect(t(y).slice(1).every((r) => r[3].en === 'Passed' && /^\d{4}-/.test(r[2].en))).toBe(true)
    expect(t(run(y, { t: 'ctlRun', got }))[0][3].en).toBe('Failed')
  })
  it('ends the story with the result', () => {
    const s = STORIES.find((x) => x.id === 'state')!.steps.flatMap((x) => x.run).reduce((y, a) => { const z = reduce(y, a, T0); expect(z.stop, JSON.stringify(a)).toBeNull(); return z }, fresh())
    expect(published(s, T0).find((x) => x.id === 'decisions')!.rows[0].map((c) => c.en).slice(2)).toEqual(['4', '2', '2', 'Target reached'])
  })
})
