import { describe, expect, it } from 'vitest'
import { capOf, DEMO_ALL } from './accounts'
import { control } from './areas'
import { KPIS, measure } from './kpi'
import { NODES } from './org'
import { reduce } from './engine'
import { opens } from './access'
import { measureOf, MEASURES } from './profile/main/measures'
import { historyOf } from './profile/sample/history'
import { REPORT_STORIES } from './profile/sample/stories3'
import { answer, calc, changes, fromKey, hush, LAST, linkOf, newQuery, placesFor, rowsOf, scopeOf, total, understand, type By, type Part, type Query } from './report'
import { csvOf, xlsx } from './sheet'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), base = initial('both', T0), MAIN = import.meta.env.VITE_PROFILE !== 'second', as = (id: string, s = base) => reduce(s, { t: 'sign', id }, T0), on = (s: State, a: Action) => reduce(s, a, T0)
describe('the dictionary of measures', () => {
  it('defines each of the 53 once, with its owner, its pair and both languages', () => {
    expect(new Set(MEASURES.map((m) => Math.floor(+m.id))).size).toBe(53); expect(new Set(MEASURES.map((m) => m.id)).size).toBe(MEASURES.length)
    for (const m of MEASURES) { for (const x of [m.name, m.ask, m.num, m.den, m.pair, m.src, m.not, m.act]) expect(x.ar && x.en, m.id).toBeTruthy(); expect(Number.isFinite(m.target), m.id).toBe(true); if (MAIN) expect(NODES.some((n) => n.n === m.owner), m.id).toBe(true) }
  })
  it('counts twenty records by hand and by code alike', () => {
    for (const m of MEASURES.filter((x) => x.size)) { const xs = historyOf(m.id).slice(0, 20), n = xs.reduce((t, r) => t + r.n, 0), k = xs.reduce((t, r) => t + r.k, 0), v = calc(m, xs).v!, all = xs.flatMap((r) => r.v ?? []).sort((a, b) => a - b); const hand = m.unit === 'p' ? (100 * k) / n : m.unit === 'k' ? (1000 * k) / n : m.unit === 'avg' ? k / n : all[Math.ceil(all.length / 2) - 1]; expect(Math.abs(v - hand), m.id).toBeLessThanOrEqual(hand < 10 ? 0.051 : 0.51) }
  })
  it('never counts more than there are, and the parts add up to the whole', () => {
    for (const m of MEASURES.filter((x) => x.size)) { const xs = rowsOf(base, m.id); if (['p', 'k'].includes(m.unit)) for (const r of xs) expect(r.k, m.id).toBeLessThanOrEqual(r.n)
      for (const by of ['p', 'a', 'x', 'c', 'dep'] as const) { const now = xs.filter((r) => r.m === LAST), keys = [...new Set(now.map((r) => r[by]))]; expect(keys.reduce<number>((t, k) => t + calc(m, now.filter((r) => r[by] === k)).n, 0), m.id).toBe(calc(m, now).n) } }
  })
  it('shows one value for one fact on every page', () => {
    expect(answer(base, newQuery('1')).f.v).toBe(control(base))
    for (const [id, k] of [['9', 'door2doc'], ['9.1', 'triage'], ['9.2', 'lab'], ['9.3', 'pharm'], ['9.4', 'stay']]) expect(answer(base, newQuery(id)).f.v, id).toBe(measure(base.stamps, KPIS.find((x) => x.id === k)!).median)
    expect(answer(base, newQuery('5')).f.k).toBe(base.deaths.filter((x) => x.avoid).length)
  })
  it('makes the same history on every visit', () => expect(JSON.stringify(historyOf('16').slice(0, 50))).toBe(JSON.stringify(historyOf('16').slice(0, 50))))
})
describe('an answer', () => {
  it('hides every group under ten, and one more when it could be worked out', () => {
    const f = (n: number) => ({ v: 1, n, k: 1, miss: 0, gaps: 0 }), ps = (xs: number[]): Part[] => xs.map((n, i) => ({ id: `${i}`, name: { ar: '', en: '' }, f: f(n) }))
    expect(hush(ps([4, 20, 50])).map((p) => !!p.hid)).toEqual([true, true, false]); expect(hush(ps([4, 5, 50])).map((p) => !!p.hid)).toEqual([true, true, false]); expect(hush(ps([12, 20])).some((p) => p.hid)).toBe(false)
  })
  it('has no cell under ten in any report any account can build', () => {
    const scopes = [...new Set(DEMO_ALL.map((id) => scopeOf(capOf(base, id))))].filter((x) => x !== 'none')
    for (const where of new Set(scopes.flatMap((x) => placesFor(base, x).map((p) => p.id)))) for (const m of MEASURES) for (const by of ['place', 'age', 'dep', 'cover'] as By[]) for (const p of answer(base, { ...newQuery(m.id, where), by }).parts) if (p.f) { expect(p.f.n, `${m.id} ${where} ${by}`).toBeGreaterThanOrEqual(10); if (p.f.k > 0 && p.f.k < 10 && p.f.k <= p.f.n) expect(total(p.f).en).toContain('about') }
  }, 300_000)
  it('raises few alarms, and finds the planted one', () => { const xs = changes(base); expect(xs.length).toBeLessThan(14); expect(xs.some((x) => x.a.m.id === '2' && x.a.grey)).toBe(true) })
  it('asks which of four meanings of a missed dose is meant', () => {
    const h = understand(base, 'كم مريض ضغط فوّت جرعته الشهر الماضي؟', 'all')!; expect(h.pick).toHaveLength(4); expect(h.q).toMatchObject({ ill: 'htn', from: LAST - 1, to: LAST - 1, as: 'count' })
    expect(understand(base, 'كم مريضًا اشتكى؟', 'all')!.q.m).toBe('29'); expect(understand(base, 'how many people complained?', 'all')!.q.m).toBe('29'); expect(understand(base, 'لون السماء', 'all')).toBeNull()
  })
  it('carries the question in the link, never the answer', () => { const q: Query = { ...newQuery('16', 'mal'), dep: 'med', by: 'why' }; expect(fromKey(linkOf(q))).toEqual(q); expect(fromKey('99|mal|1|2')).toBeNull(); expect(on(as('uhead@f:tun'), { t: 'rpAsk', q }).stop?.control).toBe('access') })
})
describe('what is refused', () => {
  const s = as('hhead@f:mal'), q = newQuery('16', 'mal')
  it('opens no names and no rows behind a figure', () => { for (const t of ['rpNames', 'rpRows'] as const) expect(on(s, { t, q }).stop?.control).toBe('access') })
  it('does not answer a second question that differs by a few people', () => {
    const n = answer(s, q).f.n; expect(on({ ...s, rep: { ...s.rep, asks: [{ by: 'hhead@f:mal', key: `${q.m}|mal|${LAST}|${LAST}|||||`, link: '', n }] } }, { t: 'rpAsk', q: { ...q, sex: 'm' } }).stop).toBeNull()
    const near = answer(s, { ...q, sex: 'm' }).f.n + 3; expect(on({ ...s, rep: { ...s.rep, asks: [{ by: 'hhead@f:mal', key: `${q.m}|mal|${LAST}|${LAST}|||||`, link: '', n: near }] } }, { t: 'rpAsk', q: { ...q, sex: 'm' } }).stop?.control).toBe('access')
  })
  it('gives no task on a grey figure, only a request to complete it', () => { const m = as('minister@top'), g = newQuery('2', 'dmb'); expect(on(m, { t: 'rpTask', q: g, to: 'under@gov:dmb', what: 'x' }).stop?.control).toBe('report'); expect(on(m, { t: 'rpTask', q: g, to: 'under@gov:dmb', what: 'x', fix: true }).stop).toBeNull() })
  it('keeps a download only with its reason', () => { expect(on(s, { t: 'rpFile', q, kind: 'csv', why: '' }).stop?.control).toBe('reason'); expect(on(s, { t: 'rpFile', q, kind: 'csv', why: 'اجتماع المستشفى' }).rep.files).toHaveLength(1) })
  it.runIf(MAIN)('never changes an approved figure without a new version', () => {
    let x = on(s, { t: 'rpSend', q, name: 'الجرعات الفائتة' }); expect(x.stop).toBeNull(); const o = x.rep.official[0]; expect(x.tx.some((t) => t.id === o.tx && t.type === 'w99_2')).toBe(true)
    expect(on(x, { t: 'rpEdit', id: o.id }).stop?.control).toBe('sentlock'); expect(on(x, { t: 'rpFix', id: o.id, why: '' }).stop?.control).toBe('reason')
    x = on(x, { t: 'rpFix', id: o.id, why: 'صُححت سجلات قسم' }); expect(x.stop).toBeNull(); expect(x.rep.official.map((y) => y.ver)).toEqual([2, 1]); expect(x.rep.official[1]).toEqual(o)
  })
})
describe('files', () => {
  it('writes a cell that looks like a formula as text', () => { const x = csvOf([['=1+1', '+a', '-b', '@c', 'عدد']]); expect(x.startsWith('\uFEFF')).toBe(true); expect(x).toContain(`"'=1+1","'+a","'-b","'@c","عدد"`) })
  it('makes an Excel file that keeps Arabic as text', () => { const b = xlsx([['=1+1', 'مرضى']], true), t = new TextDecoder().decode(b); expect([...b.slice(0, 4)]).toEqual([0x50, 0x4b, 3, 4]); expect(t).toContain('مرضى'); expect(t).toContain('rightToLeft'); expect(t).not.toContain('<f>') })
})
describe.runIf(MAIN)('stories that start from a figure', () => {
  it.each(REPORT_STORIES.map((x) => x.id))('%s ends with every step accepted', (id) => {
    let s = on(base, { t: 'story', id, step: 0 } as Action)
    for (const [n, st] of REPORT_STORIES.find((x) => x.id === id)!.steps.entries()) for (const a of st.run) { s = on(s, a); expect(s.stop?.msg.en ?? null, `${id} ${n} ${a.t}`).toBeNull(); if (a.t === 'nav') expect(s.screen).toBe(a.to) }
    expect(s.screen).toBe('finale'); if (['doses', 'voices', 'gaps'].includes(id)) expect(s.rep.tasks).toHaveLength(1)
    if (id === 'audit3') expect(s.chk.cases.map((x) => x.st).sort()).toEqual(['closed', 'closed', 'end'])
    if (id === 'doses') { const t = s.rep.tasks[0]; expect(t.now!).toBeLessThan(t.was!) }
  })
  it('puts the unit with most complaints among the lowest per 1,000 visits, and shows no data for the silent one', () => {
    const p = answer(base, newQuery('29', 'dma')).parts, v = (id: string) => p.find((x) => x.id === id)!; expect(v('del').none).toBe(true); expect(measureOf('29').den.en).toBe('Visits'); expect([...p].filter((x) => x.f).sort((a, b) => a.f!.v! - b.f!.v!)[0].id).toBe('tun')
  })
  it('opens the page to every manager', () => { for (const id of DEMO_ALL.filter((x) => capOf(base, x).lead && ['exec', 'middle', 'upper', 'minister', 'office'].includes(capOf(base, x).kind))) expect(opens(capOf(base, id), 'reports'), id).toBe(true) })
})
