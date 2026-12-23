import { describe, expect, it } from 'vitest'
import { agreement, heldBy2, isFull, recorded, SHARED, tally } from './agree'
import { reduce } from './engine'
import { addLink, bodyOf, relations } from './relations'
import { initial, type Action, type State } from './state'

const T0 = 1_800_000_000_000, DAY = 86_400_000, fresh = () => initial('both', T0), run = (s: State, now: number, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, now), s)
const nudge: Action = { t: 'net' }

describe('relation agreements', () => {
  it('gives every recorded relation a complete card with an owner on both sides, and says none has a basis yet', () => {
    const s = fresh(), n = tally(s, T0)
    expect(n).toEqual({ all: 22, full: 22, basis: 0, owners: 22 })
    for (const r of recorded(s, T0)) { const x = agreement(s, r, T0); expect(isFull(x), r.id).toBe(true); expect([r.a, r.b], r.id).not.toContain(x.arbiter); expect(x.review, r.id).toBeGreaterThan(T0); if (r.flows.includes('data')) expect(x.fields.length, r.id).toBeGreaterThan(0) }
    for (const r of relations(s)) expect(isFull(agreement(s, r, T0)), r.id).toBe(true)
  })
  it('shows a new relation without a purpose as incomplete', () => {
    const s = fresh(), p = { a: 'n36', b: 'x-fin', type: 'coord' as const, flows: ['requests' as const], days: 7, basis: '' }, at = (q: object) => { const rels = addLink(s, { ...p, ...q }, 'zz', T0); return agreement({ ...s, rels }, rels.at(-1)!, T0) }
    expect(isFull(at({}))).toBe(false); expect(isFull(at({ purpose: 'تنسيق', arbiter: 'n6' }))).toBe(true); expect(isFull(at({ purpose: 'تنسيق', arbiter: 'n36' }))).toBe(false)
  })
  it('sends an overdue request to the named arbiter with what each side did', () => {
    const s = run(fresh(), T0, { t: 'reqNew', kind: 'transfer', from: 'dr-dma', to: 'dr-dmb', text: 'حالة' }), id = s.reqs[0].id, q = (y: State) => y.reqs.find((x) => x.id === id)!
    expect(q(run(s, T0 + DAY / 2, nudge)).arb).toBeUndefined()
    const late = run(s, T0 + 3 * DAY, nudge); expect(q(late)).toMatchObject({ hold: 'n54', arb: { body: 'n54' }, due: T0 + 8 * DAY }); expect(heldBy2(q(late), T0 + 4 * DAY)).toEqual([0, 3]); expect(q(late).trail).toHaveLength(2)
    const op = (as: string, o: 'done' | 'refuse' | 'ask', text = 'سبب'): State => run(late, T0 + 3 * DAY, { t: 'reqOp', id, op: o, as, text })
    expect(op('dr-dmb', 'done').stop?.control).toBe('access'); expect(op('n54', 'done', '').stop?.control).toBe('reason'); expect(q(op('n54', 'ask')).st).toBe('open'); expect(q(op('n54', 'done')).st).toBe('done')
    expect(q(run(late, T0 + 4 * DAY, nudge)).trail).toHaveLength(2)
  })
  it('sends only agreed data, and logs it on both sides', () => {
    const s = fresh(), n = s.log.length, ok = run(s, T0, { t: 'dataSend', rel: 'cd1', as: 'dr-dma' })
    expect(ok.swaps[0]).toMatchObject({ from: 'dr-dma', to: 'dr-dmb' }); expect(ok.log.slice(n).map((x) => x.who.ar)).toEqual([bodyOf(s, 'dr-dma').name.ar, bodyOf(s, 'dr-dmb').name.ar])
    for (const a of [{ rel: 'cd1', extra: 'الاسم' }, { rel: 'te-1-dma' }]) { const r = run(s, T0, { t: 'dataSend', as: 'dr-dma', ...a }); expect([r.stop?.control, r.swaps.length]).toEqual(['access', 0]) }
  })
  it('gives each shared service one lead, a named part for every other body, and a timeline in order', () => {
    const s = fresh()
    for (const x of SHARED) { expect(Object.keys(x.parts), x.id).not.toContain(x.lead); for (const y of x.line) expect(y.body === x.lead || y.body in x.parts, `${x.id} ${y.body}`).toBe(true); expect(x.line.map((y) => y.at)).toEqual(x.line.map((y) => y.at).sort((a, b) => a - b)); for (const b of [x.lead, ...Object.keys(x.parts)]) expect(bodyOf(s, b).name.ar, b).not.toBe(b) }
  })
})
