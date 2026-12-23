import { describe, expect, it } from 'vitest'
import { carried } from './money'
import { claimsIn, PAID, WAITING } from './claims'
import { areaSum, control, costPer, priorities, seedAreas, unvisited } from './areas'
import { reduce } from './engine'
import { totalOf } from './relations'
import { initial, type State } from './state'

const T0 = Date.UTC(2026, 11, 20, 9), fresh = () => initial('both', T0), edit = (s: State, id: string, p: object): State => ({ ...s, areas: s.areas.map((x) => (x.id === id ? { ...x, ...p } : x)) })
const report = (s: State, k: string) => ['dr-dma', 'dr-dmb'].reduce((n, b) => n + totalOf(s, s.rolls.find((r) => r.def === 'primary')!, b, T0, k), 0)
describe('one record behind every screen', () => {
  it('gives the overview, the priorities, the map and the report the same totals', () => {
    const s = fresh()
    for (const k of ['reg', 'seen', 'ok'] as const) expect(report(s, k)).toBe(areaSum(s, k))
    expect(priorities(s, T0).find((x) => x.id === 'visitors')!.text.en).toContain(String(unvisited(s, T0, { dist: 'a2' }))); expect(unvisited(s, T0)).toBe(6)
  })
  it('changes every screen when one record changes', () => {
    const s = fresh(), y = edit(s, 'q5', { ok: 1400, villages: [T0] })
    expect(report(y, 'ok') - report(s, 'ok')).toBe(700); expect(control(y)).toBeGreaterThan(control(s)); expect(costPer(y, y.areas[4])!).toBeLessThan(costPer(s, s.areas[4])!)
    expect(unvisited(y, T0)).toBe(2); expect(priorities(y, T0)[0].text.en).toContain('2 villages')
  })
  it('counts a new patient once, and drops a priority when its cause is gone', () => {
    const s = fresh(), [a, b] = carried(s).slice(1), y = reduce(s, { t: 'reorder', id: a.id }, T0), z = reduce(y, { t: 'reorder', id: b.id }, T0)
    expect(priorities(s, T0).map((x) => x.id)).toEqual(['visitors', 'strips', 'nudges']); expect(priorities(z, T0).map((x) => x.id)).toEqual(['visitors', 'nudges'])
    expect(costPer(s, s.areas[8])).toBeNull(); expect(seedAreas(T0).reduce((n, x) => n + x.reg, 0)).toBe(16480)
  })
})

describe('one claim, one referral, one clock', () => {
  it('keeps home and facility claims in one list, and a decision moves the shared total', () => {
    const s = reduce(fresh(), { t: 'hub', role: 'insurer' }, T0), y = reduce(s, { t: 'billRule', id: 'B-2037', ok: true }, T0)
    expect(claimsIn(s, WAITING).map((c) => c.kind).sort()).toEqual(['facility', 'home', 'home'])
    expect([claimsIn(y, PAID).length - claimsIn(s, PAID).length, claimsIn(y, WAITING).length]).toEqual([1, 2])
  })
  it('keeps the unit follow-up in the same referrals, and a missed one goes back to the home visitor', () => {
    const s = reduce(fresh(), { t: 'refPass', id: 'r2' }, T0)
    expect(s.refs.find((r) => r.id === 'r2')!.status).toBe('missed'); expect(s.todo[0]).toBe('p2')
  })
  it('writes the service times from the work itself', () => {
    const M = 60_000; let s = fresh()
    const before = s.stamps.length, at = (a: Parameters<typeof reduce>[1], m: number) => { s = reduce(s, a, T0 + m * M) }
    at({ t: 'arriveHosp', pid: 'p4', to: 'er' }, 0); at({ t: 'order', item: 'cbc', why: '', dx: 'I10' }, 12); at({ t: 'hosp', dept: 'lab' }, 19); at({ t: 'orderOp', id: '@', op: 'accept' }, 20); at({ t: 'orderOp', id: '@', op: 'result' }, 45)
    const mine = s.stamps.slice(before)
    expect(mine.map((x) => [x.ev, (x.ts - T0) / M])).toEqual([['arrive', 0], ['dx', 12], ['labIn', 20], ['labOut', 45]]); expect(new Set(mine.map((x) => x.visit)).size).toBe(1)
  })
})
