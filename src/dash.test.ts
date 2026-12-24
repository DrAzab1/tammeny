import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { devicesOf, DOORS_OF, figureId, scopeOf, shareOf, UP, viewOf, type Dash, type Door, type Look } from './dash'
import { decisions, measureOf, progress } from './decide'
import { reduce } from './engine'
import { isSample } from './places'
import { resolve, STORIES } from './profile/sample/stories'
import { initial, type Action, type State } from './state'

const T = Date.now(), s = initial('ar', T), cap = (id: string) => capOf(s, id), M = cap('minister@top'), run = (y: State, ...xs: Action[]) => xs.reduce((z, a) => reduce(z, resolve(a, z), T), y)
const q = (door: Door, p: Partial<Dash> = {}): Dash & { door: Door } => ({ ...s.dash, ...p, door })
const DOORS = DOORS_OF.map((x) => x.id)

describe('the leadership dashboard', () => {
  it('adds up: every total equals the level under it, under every filter', () => {
    let n = 0
    const same = (a: Dash & { door: Door }) => { const v = viewOf(s, M, a, T); n++; for (const k of ['total', 'bad', 'late', 'v'] as const) expect(v.rows.reduce((z, x) => z + x[k], 0), JSON.stringify([a, k])).toBe(v.sum[k]); return v }
    for (const door of DOORS) for (const look of ['all', 'ok', 'bad', 'late'] as Look[]) for (const days of [30, 90]) {
      const top = same(q(door, { look, days }))
      for (const dept of top.depts) same(q(door, { look, days, dept }))
      for (const i of top.rows) { const a = q(door, { look, days, item: i.id }), g = same(a); expect(g.sum.v).toBe(i.v)
        for (const x of g.rows.filter((y) => !y.none)) { const b = { ...a, gov: x.id }, ds = same(b); expect(ds.sum.v).toBe(x.v)
          for (const y of ds.rows.filter((z) => !z.none)) { const c = { ...b, dist: y.id }, fs = viewOf(s, M, c, T); expect(fs.sum.v).toBe(y.v); if (fs.level === 'fac') same(c)
            if (door === 'dev') for (const f of fs.level === 'fac' ? fs.rows.filter((z) => !z.none) : []) expect(devicesOf(s, f.id, i.id, look, T).length, `${f.id} ${i.id} ${look}`).toBe(f.v) } } }
    }
    expect(n).toBeGreaterThan(200)
  })
  it('says that nothing was received, and never shows zero for it', () => {
    const v = viewOf(s, M, q('dev', { item: 'dial', gov: 'dmb', dist: 'b2' }), T); expect(v.rows.find((x) => x.id === 'ax1')?.none).toBe(true); expect(v.sent).toBeLessThan(v.of)
    expect(viewOf(s, M, q('perf', { item: 'ok', gov: 'dmb', dist: 'b1' }), T).rows.find((x) => x.id === 'b')?.none).toBe(true) // a group under 10
  })
  it('shows each leader only the places they answer for, all of them sample places', () => {
    const at = (id: string) => scopeOf(s, cap(id)), all = at('minister@top')
    expect(all.length).toBeGreaterThan(10); expect(all.every((f) => isSample(f.gov))).toBe(true)
    expect(at('under@gov:dma').every((f) => f.gov === 'dma')).toBe(true); expect(at('dhead@ds:a1').every((f) => f.district === 'a1')).toBe(true); expect(at('hhead@f:mal').map((f) => f.id)).toEqual(['mal']); expect(at('head@n1').map((f) => f.id).sort()).toEqual(['dei', 'mal', 'min'])
    const v = viewOf(s, cap('under@gov:dma'), q('dev', { item: 'dial', gov: 'dmb' }), T); expect(v.sum.total).toBe(0)
    expect(scopeOf(s, cap('nurse@f:mal/obgyn')).length).toBeLessThan(2); expect(reduce({ ...s, acct: 'nurse@f:mal/obgyn' }, { t: 'dash', door: 'dev' }, T).stop?.control).toBe('access')
  })
  it('reaches one device in at most five presses from the first door', () => {
    let a = q('dev', { ...UP, item: null }), presses = 1
    for (; presses < 9; presses++) { const v = viewOf(s, M, a, T); if (v.level === 'end') break; const x = v.rows.find((y) => !y.none && y.total)!; a = { ...a, ...(v.level === 'item' ? { item: 'dial' } : v.level === 'gov' ? { gov: 'dma' } : v.level === 'dist' ? { gov: v.at.gov, dist: 'a1' } : { gov: v.at.gov, dist: v.at.dist, fac: x.id }) } }
    expect(presses).toBeLessThanOrEqual(5)
  })
  it('compares with the same places one period earlier', () => { const v = viewOf(s, M, q('dev', { item: 'dial', days: 90 }), T); expect(v.sum.was).toBe(0); expect(viewOf(s, M, q('dev', { item: 'dial', days: 30 }), T).sum.was).toBeGreaterThan(0); expect(viewOf(s, M, q('staff'), T).sum.was).toBeNull() })
  it('fills the decision with the place, the figure and its value today', () => {
    const a = q('dev', { item: 'dial', gov: 'dma', dist: 'a2', fac: 'dei' }), v = viewOf(s, M, a, T), m = measureOf(s, figureId(a, v.at))!; expect(m.now(s, T)).toBe(shareOf(v.sum)); expect(m.name.en).toContain('Al-Ragaa'); expect(measureOf(s, 'dash|x')).toBeUndefined()
  })
  it('lets only the facility change its own devices', () => {
    const id = 'ft-dei-dial-5'; expect(reduce({ ...s, acct: 'hhead@f:mal' }, { t: 'devBack', id }, T).stop?.control).toBe('access'); expect(reduce({ ...s, acct: 'hhead@f:dei' }, { t: 'devBack', id }, T).faults.find((x) => x.id === id)!.back).toBe(T)
    expect(reduce({ ...s, acct: 'hhead@f:dei' }, { t: 'devAsk', id }, T).stop?.control).toBe('dup')
  })
  it('goes from a high share to a decision whose target is reached', () => {
    let y = run(initial('ar', T), { t: 'story', id: 'machines', step: 0 })
    for (const x of STORIES.find((z) => z.id === 'machines')!.steps) for (const a of x.run) { y = run(y, a); expect(y.stop, JSON.stringify(a)).toBeNull() }
    const o = decisions(y).find((x) => x.card.ind.startsWith('dash|'))!; expect([o.card.was, progress(y, o.card, T).at, progress(y, o.card, T).met]).toEqual([50, 13, true])
    expect(progress(y, o.card, T - 60_000).at).toBe(13) // the page's clock starts before the repair is recorded
  })
})
