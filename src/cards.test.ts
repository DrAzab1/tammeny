import { describe, expect, it } from 'vitest'
import { CARDS, cardDays, cardProblems, hearDays, REPEAT, stepsOf } from './cards'
import { TYPES, typeOf } from './catalog'
import { reduce } from './engine'
import { holder } from './flow'
import { initial, type Action, type State } from './state'

const T0 = 1_800_000_000_000, fresh = () => initial('both', T0), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const FIRST = 'clinic refer bed refill homevisit childvacc approval state report complaint purchase grievance'.split(' ')
const cmp = (title: string, p: object = {}): Action => ({ t: 'txStart', type: 'complaint', p: { title, pid: 'g1', fac: 'mal', about: 'clinic', ...p } }) as Action
const step = (role: State['role'], note = ''): Action[] => [{ t: 'hub', role }, { t: 'txAct', id: '@', op: 'ok', p: { note } }] as Action[]

describe('service cards', () => {
  it('completes the twelve first services, with one owner, a time and a complaint route each', () => {
    const s = fresh()
    expect(Object.keys(CARDS).sort()).toEqual([...FIRST].sort())
    for (const id of FIRST) {
      expect(cardProblems(CARDS[id], stepsOf(s, id)), id).toEqual([])
      if (typeof CARDS[id].paid === 'string') expect(s.acts.some((a) => a.id === CARDS[id].paid), id).toBe(true)
    }
    expect(TYPES.length).toBeGreaterThan(FIRST.length)
  })
  it('refuses a card with two accountable posts, no time limit or no complaint route', () => {
    const c = CARDS.clinic, steps = typeOf('clinic').steps
    expect(cardProblems({ ...c, posts: [60, 86] }, steps)).toEqual(['owner']); expect(cardProblems({ ...c, hears: 0 }, steps)).toEqual(['complaint'])
    expect(cardProblems(c, [])).toEqual(['time']); expect(cardProblems(c, [{ ...steps[0], days: NaN }])).toEqual(['time'])
  })
  it('takes the time from the published steps', () => {
    const s = fresh(), live = typeOf('clinic').steps.map((x) => ({ ...x, days: 4 }))
    expect(cardDays(stepsOf(s, 'clinic'))).toBe(2); expect(cardDays(stepsOf({ flows: { clinic: { steps: live, live, status: 'approved', v: 1 } } }, 'clinic'))).toBe(8); expect(hearDays(s)).toBe(7)
  })
})
describe('complaints', () => {
  it('names a facility and a service, never a real one', () => {
    const s = fresh(), real = 'zz-real'
    for (const p of [{ about: undefined }, { fac: undefined }, { fac: real }, { about: 'purchase' }]) { const r = run(s, cmp('x', p)); expect([r.stop?.control, r.tx.length]).toEqual(['reason', s.tx.length]) }
    expect(run(s, cmp('x')).tx[0]).toMatchObject({ type: 'complaint', about: 'clinic', fac: 'mal' })
  })
  it('closes only with an action, and the person has the last word', () => {
    const s = run(fresh(), cmp('تأخر الموعد'), ...step('quality')), no = run(s, ...step('gov'))
    expect([no.stop?.control, holder(no.tx[0])]).toEqual(['reason', 'gov'])
    const done = run(s, ...step('gov', 'أُضيفت عيادة مسائية')); expect(done.tx[0].status).toBe('done')
    const id = done.tx[0].id, yes = run({ ...done, me: 'g1' }, { t: 'cmpSay', id, ok: true }); expect(yes.tx[0].solved).toBe(true)
    const again = run({ ...done, me: 'g1' }, { t: 'cmpSay', id, ok: false }); expect([again.tx[0].status, again.tx[0].solved]).toEqual(['open', undefined]); expect(holder(again.tx[0])).not.toBeNull(); expect(holder(again.tx[0])).not.toBe('gov')
    expect(run({ ...done, me: 'p1' }, { t: 'cmpSay', id, ok: true }).tx[0].solved).toBeUndefined()
  })
  it('opens one review by itself when the same service and place repeat', () => {
    const reviews = (s: State) => s.tx.filter((x) => x.type === 'inspect' && x.about === 'clinic'), xs = Array.from({ length: REPEAT.times + 1 }, (_, i) => cmp(`شكوى ${i}`))
    expect(reviews(run(fresh(), ...xs.slice(0, REPEAT.times - 1)))).toHaveLength(0)
    const s = run(fresh(), ...xs.slice(0, REPEAT.times)); expect(reviews(s)).toHaveLength(1); expect([reviews(s)[0].fac, s.tx[0].type]).toEqual(['mal', 'complaint'])
    expect(reviews(run(fresh(), ...xs))).toHaveLength(1); expect(reviews(run(fresh(), cmp('a'), cmp('b', { fac: 'min' }), cmp('c', { about: 'scan' })))).toHaveLength(0)
  })
})
