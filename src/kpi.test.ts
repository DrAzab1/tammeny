import { describe, expect, it } from 'vitest'
import { completeness, KPIS, measure, sampleDay, type Stamp } from './kpi'

const M = 60_000, k = (id: string) => KPIS.find((x) => x.id === id)!
describe('automatic indicators', () => {
  it('measures the time between two stamps per visit, without any typed value', () => {
    const s: Stamp[] = [
      { visit: 'a', ev: 'arrive', ts: 0, unit: 'x' }, { visit: 'a', ev: 'dx', ts: 20 * M, unit: 'x' },
      { visit: 'b', ev: 'arrive', ts: 0, unit: 'x' }, { visit: 'b', ev: 'dx', ts: 40 * M, unit: 'x' },
      { visit: 'c', ev: 'arrive', ts: 0, unit: 'x' },
    ]
    const r = measure(s, k('door2doc'))
    expect(r.n).toBe(2); expect(r.median).toBe(20); expect(r.p90).toBe(40); expect(r.within).toBe(50); expect(r.missing).toBe(1)
  })
  it('uses the first stamp of each kind and ignores visits the indicator does not apply to', () => {
    const s: Stamp[] = [{ visit: 'a', ev: 'pharmIn', ts: 0, unit: 'x' }, { visit: 'a', ev: 'dispensed', ts: 10 * M, unit: 'x' }, { visit: 'a', ev: 'dispensed', ts: 50 * M, unit: 'x' }, { visit: 'b', ev: 'arrive', ts: 0, unit: 'x' }]
    expect(measure(s, k('pharm'))).toMatchObject({ n: 1, median: 10, missing: 0 })
  })
  it('the sample day is stable, finds the slow facility and reports data completeness', () => {
    const d = sampleDay(0)
    expect(sampleDay(0)).toEqual(d)
    expect(measure(d, k('door2doc')).worst).toBe('b')
    const c = completeness(d); expect(c).toBeGreaterThan(80); expect(c).toBeLessThan(100)
  })
})
