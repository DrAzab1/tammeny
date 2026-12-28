import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { may, opens } from './access'
import { reduce } from './engine'
import { headFor } from './duty'
import { holder } from './flow'
import { colleague } from './accounts'
import { typeOf } from './catalog'
import { resolve } from './profile/sample/stories'
import { initial, type Action, type State } from './state'
import { stepAt, kgOf, tryData, workOf, WORKS } from './work'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now(), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, resolve(a, y), T0), s), day = (n: number) => new Date(T0 + n * 86_400_000).toISOString().slice(0, 10)
/** Opens a request and takes it as far as this step, each step by the person who holds it. */
function upTo(type: string, by: string, pid: string | undefined, step: number, given: Record<string, string> = {}): { s: State; id: string } {
  let s = run(initial('both', T0), { t: 'sign', id: by }, { t: 'txStart', type, p: { title: `${type} للاختبار`, ...(pid ? { pid } : {}), data: tryData(workOf(type)?.first ?? [], T0) } }); expect(s.stop?.msg.en ?? null, type).toBeNull()
  const id = s.tx.reduce((m, x) => (x.type === type && x.no > m.no ? x : m), s.tx.find((x) => x.type === type)!).id
  for (let i = 0; i < step; i++) { const x = s.tx.find((y) => y.id === id)!, h = headFor(x)!, at = stepAt(x)!; s = run(s, { t: 'sign', id: at.other && x.did?.[x.at - 1] === h ? colleague(h, 2) : h }, ...(at.many ? [{ t: 'txRow', id, data: tryData(at.asks, T0, kgOf(s, x.pid)) } as Action] : []), { t: 'txAct', id, op: 'ok', p: { data: { ...tryData(at.asks, T0, kgOf(s, x.pid)), ...given } } }); expect(s.stop?.msg.en ?? null, `${type} ${i}`).toBeNull() }
  return { s, id }
}
const at = (s: State, id: string) => s.tx.find((x) => x.id === id)!
/** Tries the step and expects a refusal that leaves the request where it was. */
function no(s: State, id: string, by: string, data: Record<string, string>, more: object = {}) {
  const before = at(s, id).at, y = run(s, { t: 'sign', id: by }, { t: 'txAct', id, op: 'ok', p: { data: { ...tryData(stepAt(at(s, id))?.asks ?? [], T0), ...data }, ...more } } as Action)
  expect(y.stop, 'refused').not.toBeNull(); expect(at(y, id).at).toBe(before); return y.stop!.msg
}
describe.runIf(MAIN)('the fourteen attempts that must be refused', () => {
  it('1 chemotherapy is not prepared before the pharmacist’s review', () => { const { s, id } = upTo('on2', 'doctor@f:mal', 'k2', 2); expect(holder(at(s, id))).toBe('p_oncpharm'); no(s, id, 'ivpharm@f:mal', {}) })
  it('2 whoever prepared does not verify alone', () => { const { s, id } = upTo('iv1', 'doctor@f:mal', 'p1', 2), x = at(s, id); expect(stepAt(x)!.other).toBe(true); expect(no(s, id, x.did![1], {}).en).toContain('yourself') })
  it('3 a cycle does not start on an old blood test', () => { const { s, id } = upTo('on2', 'doctor@f:mal', 'k2', 1, { lab: day(-9) }); no(s, id, headFor(at(s, id))!, { lab: day(-9) }) })
  it('4 an expired mixture is refused at the scan', () => { const { s: s0, id } = upTo('iv1', 'doctor@f:mal', 'p1', 5), s = { ...s0, tx: s0.tx.map((x) => (x.id === id ? { ...x, data: { ...x.data, use: day(-3) } } : x)) }; expect(no(s, id, headFor(at(s, id))!, {}).en).toContain('expired') })
  it('5 tube feeding does not start before the position is confirmed', () => { const { s, id } = upTo('diet3', 'diet@f:mal', 'p1', 0); no(s, id, headFor(at(s, id))!, { tube: 'no' }); no(s, id, 'nurse@f:mal', {}) })
  it('6 a meal with the patient’s allergy is refused', () => { const { s, id } = upTo('diet2', 'nurse@f:mal', 'h5', 0); expect(no(s, id, headFor(at(s, id))!, { has: 'البيض' }).en).toContain('allergic') })
  it('7 a manager does not open the file of a patient they do not treat', () => { const s = run(initial('both', T0), { t: 'sign', id: 'hhead@f:mal' }); expect(opens(capOf(s, 'hhead@f:mal'), 'hospital')).toBe(false); expect(may(s, capOf(s, 'hhead@f:mal')!, { t: 'emr', pid: 'p1' })).toBe(false) })
  it('8 the Minister does not sign the decision of an independent body', () => { const s = initial('both', T0), x = s.tx.find((y) => holder(y)?.startsWith('b_') && y.steps[y.at].verb === 'decide' || holder(y)?.startsWith('b_') && y.steps[y.at].verb === 'approve')!; no(s, x.id, 'minister@top', {}) })
  it('9 an aide does not sign for the Minister without delegation', () => { const s = initial('both', T0), x = s.tx.find((y) => holder(y) === 'minister')!; no(s, x.id, 'aide@top', {}) })
  it('10 a shift is not swapped with a colleague whose licence ended', () => { const { s, id } = upTo('e5', 'nurse@f:mal', undefined, 0), bad = s.pracs.find((p) => run(s, { t: 'sign', id: headFor(at(s, id))! }, { t: 'txAct', id, op: 'ok', p: { data: { with: p.id } } }).stop?.msg.en.includes('licence')); expect(bad, 'someone has an ended licence').toBeTruthy(); no(s, id, headFor(at(s, id))!, { with: bad!.id }) })
  it('11 a member with a conflict does not vote', () => {
    const s = initial('both', T0), m = s.meets.find((y) => y.items.some((q) => !q.res))!, item = m.items.find((q) => !q.res)!.id, who = m.members[1]
    const y = run(s, { t: 'sign', id: who }, { t: 'meetOut', id: m.id, item } as Action); expect(y.stop).toBeNull()
    const z = run(y, { t: 'meetVote', id: m.id, item, v: 'yes' } as Action); expect(z.stop?.control).toBe('coi'); expect(z.meets.find((q) => q.id === m.id)!.items.find((q) => q.id === item)!.votes[who]).toBeUndefined()
  })
  it('12 a failed pack is not released', () => { const { s, id } = upTo('st1', 'sterile@f:mal', undefined, 2); no(s, id, headFor(at(s, id))!, { test: 'bad' }) })
  it('13 the spokesperson does not publish a text before approval', () => {
    const w = WORKS.find((x) => x.sample.en === 'A news item on a shortage')!, { s, id } = upTo(w.id, 'spokes@n34', undefined, 2)
    expect(headFor(at(s, id))).not.toBe('spokes@n34'); no(s, id, 'spokes@n34', {})
  })
  it('14 one party’s premarital result is not shown to the other', () => { const { s } = upTo('m15', 'pt:g1', 'g1', 2), c = capOf(s, 'pt:p3')!; expect(may(s, c, { t: 'openFile', pid: 'g1' } as Action)).toBe(false); const y = run(s, { t: 'sign', id: 'pt:p3' }); expect(y.tx.some((x) => x.type === 'm15' && x.pid === y.me && x.pid === 'g1')).toBe(false); expect(typeOf('m15')).toBeTruthy() })
  it('no employee approves a step that waits for the head of the department', () => {
    const s = initial('both', T0); let n = 0
    for (const x of s.tx.filter((y) => /^d_/.test(holder(y) ?? '') && y.steps[y.at].verb === 'approve')) { const h = headFor(x)!, staff = `spec@${h.split('@')[1]}`, c = capOf(s, staff); if (!h.startsWith('head@') || !c) continue; n++; expect(may(s, c, { t: 'txAct', id: x.id, op: 'ok', p: {} } as Action), `${x.type} ${staff}`).toBe(false); expect(may(s, capOf(s, h)!, { t: 'txAct', id: x.id, op: 'ok', p: {} } as Action), `${x.type} ${h}`).toBe(true) }
    expect(n).toBeGreaterThan(5)
  })
})
