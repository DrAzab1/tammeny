import { dayText } from './values'
import { stepAt, tryData } from './work'
import { describe, expect, it } from 'vitest'
import { capNow, capOf, DEMO } from './accounts'
import { opens, userFor } from './access'
import { TYPES } from './catalog'
import { isMine, mayAsk } from './duty'
import { reduce } from './engine'
import { holder, start, type Tx } from './flow'
import { bossOf, make, peopleAt, STARTS, unitAbove, unitsUnder } from './people'
import { BODY_DEFS, BODY_POSTS } from './profile/main/bodies'
import { BODY_WORK, deskOfRole } from './profile/main/bodywork'
import { initial, type Action, type Screen, type State } from './state'
import { renamed } from './storage'

const T0 = Date.now(), fresh = () => initial('both', T0), as = (id: string, s: State = fresh()) => reduce(s, { t: 'sign', id }, T0)
const act = (s: State, a: Action) => reduce(s, a, T0), file = (id: string) => ({ file: { name: 'محضر', hash: `h-${id}` }, coi: 'none' as const })
/** Everything any step may ask for, filled in once. */
const SURE = { result: 'pass', ref: 'x', bed: '4', ceiling: 9000, amount: 100, until: dayText(Date.now() + 90 * 86_400_000), n: 2, d1: 'a', d2: 'b', d3: 'c', price: 900, item: 'dialysis', alt: 'pv1', regno: 'R', lot: 'L-801', cause: 'late', yes1: 'yes', yes2: 'yes' }
const people = BODY_DEFS.flatMap((b) => peopleAt(`b:${b.id}`))

describe('bodies around the Ministry', () => {
  it('starts the structure from four branches, each body under one of them', () => {
    expect(STARTS).toEqual(['root:pres', 'root:cab', 'top', 'root:edu'])
    for (const b of BODY_DEFS) if (b.over !== 'free') expect(unitsUnder(b.over === 'top' ? 'top' : `root:${b.over}`), b.id).toContain(`b:${b.id}`)
    for (const b of BODY_DEFS.filter((x) => x.over !== 'top')) { expect(unitAbove(`b:${b.id}`), b.id).not.toBe('top'); expect(bossOf(`bodyhead@b:${b.id}`), b.id).toBeNull() }
  })
  it('gives each body 6 to 15 units and staff under its head', () => {
    for (const b of BODY_DEFS) { expect(b.units.length, b.id).toBeGreaterThanOrEqual(6); expect(b.units.length, b.id).toBeLessThanOrEqual(15); expect(peopleAt(`b:${b.id}`).length, b.id).toBeGreaterThan(2) }
    for (const p of BODY_POSTS) { expect(BODY_DEFS.find((b) => b.id === p.at)!.units.some(([u]) => u === p.unit), p.id).toBe(true); expect(bossOf(make(p.id, `b:${p.at}`))).toBe(`bodyhead@b:${p.at}`) }
  })
  it('signs in every employee to work of their own, and one step takes it on', () => {
    let crossed = 0
    for (const id of people) {
      const s = as(id), c = capNow(s)!, own = s.tx.filter((x) => isMine(c, x)); if (c.kind === 'insurer') continue // reviewers work on the approvals page, tested in cover
      expect(own.length, id).toBeGreaterThan(0)
      const x = own.find((y) => y.at < y.steps.length - 1) ?? own[0], y = act(s, { t: 'txAct', id: x.id, op: 'ok', p: { ...file(id), note: 'سبب مكتوب', data: stepAt(x) ? tryData(stepAt(x)!.asks, T0) : x.type === 'mederr' ? { ...SURE, result: 'risk' } : SURE } }), z = y.tx.find((k) => k.id === x.id)!
      expect([y.stop, z.trail.length], id).toEqual([null, x.trail.length + 1])
      const to = deskOfRole(holder(z)); if (holder(z) && to?.at !== c.place.slice(2)) crossed++
    }
    expect(crossed).toBeGreaterThan(20)
  }, 300000)
  it('passes work from one body to the next: accreditation, then insurance', () => {
    let s = as('ucontract@b:uhia'); const x = s.tx.find((y) => y.type === 'contract' && y.status === 'open')!
    s = act(s, { t: 'txAct', id: x.id, op: 'ok', p: {} }); expect(isMine(capOf(s, 'areg@b:acc'), s.tx.find((y) => y.id === x.id)!)).toBe(true)
    s = act(as('areg@b:acc', s), { t: 'txAct', id: x.id, op: 'ok', p: {} }); expect(isMine(capOf(s, 'uexec@b:uhia'), s.tx.find((y) => y.id === x.id)!)).toBe(true)
  })
  it('stops one body from doing the work of another, and names who can', () => {
    const s = as('dshort@b:drug'), x = s.tx.find((y) => holder(y) === 'b_areg')!, y = act(s, { t: 'txAct', id: x.id, op: 'ok', p: {} })
    expect([y.stop?.control, y.tx.find((k) => k.id === x.id)!.at]).toEqual(['access', x.at]); expect(y.pass).toBe('areg@b:acc')
  })
  it('keeps named patients and the Ministry’s own screens closed, even when the address is typed', () => {
    const shut: Screen[] = ['me', 'hospital', 'doctor', 'file', 'rx', 'refer', 'samples', 'claims', 'cover', 'brief', 'dash', 'money', 'plan', 'staff', 'ministry', 'overview', 'audit', 'log', 'openings', 'stock']
    for (const id of people) { const s = as(id), c = capNow(s)!; if (c.kind === 'body') for (const to of shut) expect(opens(c, to), `${id} ${to}`).toBe(false) }
    for (const id of ['areg@b:acc', 'dshort@b:drug', 'pstore@b:proc']) expect(act(as(id), { t: 'openFile', pid: 'p1', who: { ar: 'x', en: 'x' } }).stop?.control, id).toBe('access')
  })
  it('lets a request start only from the posts written for it', () => {
    const type = (id: string) => TYPES.find((x) => x.id === id)!
    expect([mayAsk(capOf(fresh(), 'owner@p:pv2'), type('licclinic')), mayAsk(capOf(fresh(), 'dshort@b:drug'), type('licclinic')), mayAsk(capOf(fresh(), 'desk@f:mal'), type('recall')), mayAsk(capOf(fresh(), 'pt:p1'), type('mederr'))]).toEqual([true, false, false, true])
    expect(act(as('desk@f:mal'), { t: 'txStart', type: 'recall', p: { title: 'x' } }).stop?.control).toBe('access')
  })
  it('moves a late or conflicted matter to the head of the same body, never to a Ministry manager', () => {
    const x = start(TYPES.find((y) => y.id === 'exam')!, 'b_hexam', { title: 'x' }, [], 'q', 'n', T0, fresh()) as Tx
    expect(holder({ ...x, at: 1 })).toBe('b_h_council')
  })
  it('keeps the owner of a private facility to that facility', () => {
    const s = as('owner@p:pv2'), y = act(s, { t: 'txStart', type: 'licclinic', p: { title: 'عيادة جديدة' } }), x = y.tx.find((k) => k.owner === 'owner@p:pv2' && k.title === 'عيادة جديدة')!
    expect([y.stop, x.on, x.unit, holder(x)]).toEqual([null, 'site:pv2', 'p:pv2', 'b_ssites'])
    expect(isMine(capOf(y, 'governor@gov:dmb'), { ...x, at: 3 })).toBe(false); expect(isMine(capOf(y, 'governor@gov:dma'), { ...x, at: 3 })).toBe(true)
  })
  it('gives every procedure a sample in both languages and at least two parties', () => {
    for (const [id, w] of Object.entries(BODY_WORK)) { expect(w.sample.every(Boolean), id).toBe(true); expect(fresh().tx.some((x) => x.type === id), id).toBe(true) }
    expect(DEMO.body.every((x) => userFor(fresh(), { t: 'sign', id: x }) !== undefined)).toBe(true)
  })
  it('opens an older save: the four bodies keep their records under the new id', () => {
    expect(renamed('{"to":"x-drug","ask":"new:x-acc","who":"x-fin"}')).toBe('{"to":"b-drug","ask":"new:b-acc","who":"x-fin"}')
    expect(JSON.stringify(fresh())).not.toMatch(/"x-(ins|acc|drug|proc)"/)
  })
})
