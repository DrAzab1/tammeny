import { describe, expect, it } from 'vitest'
import { TYPES, typeOf } from './catalog'
import { PROFILE } from './profile/id'
import type { Tx } from './flow'
import { recordsOf } from './shared'
import { initial } from './state'
import { workOf, workStop } from './work'

/** Who hands to whom: the request that carries it, who gives and who receives. */
const HAND: [string, string, string][] = [
  ['nurse to nutrition', 'nurse', 'diet1'], ['nutrition to nurse', 'diet', 'diet1'], ['clinical pharmacist to preparation', 'cpharm', 'iv1'], ['preparation to nurse', 'ivpharm', 'iv1'],
  ['nutrition to kitchen', 'diet', 'diet2'], ['laboratory to doctor', 'chemist', 'lab1'], ['laboratory to infection control', 'chemist', 'lab2'], ['ward to unit', 'citizen', 'm49'],
  ['hospital to surveillance', 'quality', 'infection'], ['hospital to accreditation', 'quality', 'accevent'], ['hospital to insurer', 'accounts', 'claimpay'], ['directorate to department', 'head', 'gap'], ['sector to Minister', 'gov', 'decision'],
]
const TO: Record<string, string> = { diet1: 'diet', iv1: 'nurse', diet2: 'kitchen', lab1: 'doctor', lab2: 'infect', m49: 'unurse', infection: 'prevent', accevent: 'b_aevent', claimpay: 'b_upay', gap: 'sector', decision: 'minister' }
describe.runIf(PROFILE === 'main')('handovers', () => {
  it.each(HAND)('%s', (_, from, id) => {
    const t = typeOf(id), roles = t.steps.map((x) => x.role.replace(/^p_/, '')), to = TO[id]
    expect(roles.includes(from) || t.from?.includes(from)).toBe(true); expect(roles).toContain(to)
    // Every handover has a time, so a late one can be passed up.
    for (const x of t.steps) expect(typeof x.days).toBe('number')
  })
  it('gives every request a last step, so none ends without a record', () => { for (const t of TYPES) expect(t.steps.length, t.id).toBeGreaterThan(0) })
})
describe.runIf(PROFILE === 'main')('data for research', () => {
  it('leaves only after an ethics approval, and never with a group under ten', () => {
    const t = typeOf('w99_3'), x = { type: 'w99_3', at: 1, steps: t.steps, status: 'open' } as Tx, s = initial('both', Date.now())
    expect(workOf('w99_3')!.at[0].asks.some((y) => y.k === 'no' && !y.free)).toBe(true)
    expect(workStop(s, x, null, { data: { min: '4' } }, Date.now())?.control).toBe('checklist'); expect(workStop(s, x, null, { data: { min: '10' } }, Date.now())).toBeNull()
  })
})
describe('records written once', () => {
  it('opens the record behind a request', () => {
    const to = (x: Parameters<typeof recordsOf>[0]) => recordsOf(x).map((y) => y.to)
    expect(to({ pid: 'p1' })).toEqual(['hospital']); expect(to({ on: 'dev:d1' })).toEqual(['track']); expect(to({ on: 'prac:x' })).toEqual(['pracs']); expect(recordsOf({ on: 'site:pv1' })[0].first).toEqual({ t: 'site', id: 'pv1' }); expect(to({})).toEqual([])
  })
})
