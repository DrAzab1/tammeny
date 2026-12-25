import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACTS, may, opens, SCREENS } from './access'
import { capOf, DEMO, doorOf, face } from './accounts'
import { reduce } from './engine'
import { DAY } from './kit'
import { isLow, lowMeds, shareIn, six, three, type Node } from './now'
import { nameOfPerson, peopleAt } from './people'
import { holder, ROLES } from './flow'
import { payerAt } from './payer'
import { SYS } from './profile/main/payer'
import { Answers, Price, Where } from './screensAnswers'
import { NowBoard } from './screensNow'
import { Ctx } from './ui'
import { resolve, STORIES } from './profile/sample/stories'
import { initial, type Action, type Screen, type State } from './state'

const T0 = Date.now(), fresh = () => initial('both', T0), run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s)
const walk = (x: Node, f: (n: Node) => void) => { f(x); x.kids?.forEach((k) => walk(k, f)) }, SEATS = ['watch@st:pres', 'watch@st:cab']
const by = (s: State, id: string) => six(s, T0).find((x) => x.id === id)!

describe('the six figures', () => {
  it('equal the sum of what is under them, at every level', () => { for (const t of six(fresh(), T0)) { expect(t.kids.length, t.id).toBeGreaterThan(0); walk(t, (n) => { if (n.kids) { expect(n.n, n.id).toBeCloseTo(n.kids.reduce((a, k) => a + k.n, 0), 3); expect(n.of, n.id).toBeCloseTo(n.kids.reduce((a, k) => a + k.of, 0), 3) } expect(n.n).toBeLessThanOrEqual(n.of) }) } })
  it('open down to the levels asked for', () => { const depth = (n: Node): number => (n.kids ? 1 + Math.max(...n.kids.map(depth)) : 0); expect(six(fresh(), T0).map((t) => [t.id, depth(t)])).toEqual([['cover', 2], ['safe', 2], ['visit', 2], ['med', 2], ['staff', 2], ['money', 2]]) })
  it('move with the records, not by hand', () => {
    const s = fresh(), low = lowMeds(s, T0); expect(by(s, 'med').n).toBe(low); const b = s.ledger.find((x) => x.place === 'mal' && x.item === 'para')!; expect(by({ ...s, ledger: s.ledger.map((x) => (x.id === b.id ? { ...x, qty: 1 } : x)) }, 'med').n).toBe(low + 1)
    const busy = { ...s, moves: [...s.moves, { id: 'zz', ts: T0 - DAY, kind: 'give' as const, batch: b.id, item: 'para', place: 'mal', qty: 40 }] }; expect([isLow(s, 'mal', 'para', T0), isLow(busy, 'mal', 'para', T0)]).toEqual([false, true])
    const c = by(s, 'cover').n, g = run(s, 'imembers@b:hio', { t: 'payAdd', pid: 'g1', sys: 'hio', from: T0 }); expect(by(g, 'cover').n).toBe(c + 1)
    const v = by(s, 'visit').n; expect(by({ ...s, siteVisits: [] }, 'visit').n).toBe(0); expect(v).toBeGreaterThan(0); expect(by({ ...s, siteEvs: s.siteEvs.filter((e) => e.k !== 'acc') }, 'safe').n).toBe(0); expect(shareIn({ n: 1, of: 0 })).toBe(0)
  })
  it('never show a person, or what a person wrote', () => { const s = fresh(), all = JSON.stringify([six(s, T0), three(s, T0)]); for (const p of s.patients.filter((x) => x.name.ar && x.name.en && x.id !== 'u0')) { expect(all).not.toContain(p.name.ar); expect(all).not.toContain(p.name.en) } for (const p of s.pracs.filter((x) => x.name.ar)) expect(all).not.toContain(p.name.ar) })
})
describe('three short lists', () => {
  it('say what needs a decision, what is late and with whom, and what is due for review', () => { const s = fresh(), late = { ...s, tx: s.tx.map((x) => (x.type === 'shortage' ? { ...x, due: T0 - DAY } : x)) }, xs = three(late, T0); expect(xs.map((x) => x.id)).toEqual(['today', 'between', 'effect']); expect(xs[1].xs.length).toBeGreaterThan(0); expect(xs[1].xs[0].sub.ar).toMatch(/^عند ./); expect(xs[0].xs.length).toBeGreaterThan(0) })
})
describe('the two read-only seats', () => {
  it('are offices with no holder’s name', () => { const s = fresh(); for (const id of SEATS) { expect(DEMO.lead).toContain(id); expect(doorOf(id)).toBe('lead'); expect(face(s, id).name).toEqual(nameOfPerson(id)); expect(nameOfPerson(id).ar).toMatch(/^رئاسة/) } expect(peopleAt('top')).not.toContain('watch@top') })
  it('open the board and no screen with names or work', () => { const s = fresh(); for (const id of SEATS) { const c = capOf(s, id); expect(opens(c, 'now')).toBe(true); for (const k of Object.keys(SCREENS) as Screen[]) if (k !== 'now') expect(opens(c, k), k).toBe(false) } expect(['famdoc@f:tun', 'pt:p1', 'bodyhead@b:drug', 'hhead@f:mal'].map((x) => opens(capOf(s, x), 'now'))).toEqual([false, false, false, false]) })
  it('change nothing, whatever is sent', () => {
    const s = run(fresh(), SEATS[0]), c = capOf(s, SEATS[0]); for (const t of ['txStart', 'txAct', 'ordNew', 'letterNew', 'circNew', 'ideaReply', 'siteOpt', 'payMove', 'shipNew', 'actOk'] as Action['t'][]) { expect(t in ACTS, t).toBe(true); expect(may(s, c, { t, type: 'complaint', p: { title: 'x' } } as unknown as Action), t).toBe(false) }
    const r = run(s, { t: 'txStart', type: 'complaint', p: { title: 'x' } }); expect(r.tx).toBe(s.tx)
  })
})
describe('the ten-step story', () => {
  it('crosses six bodies, stops nowhere, and moves the figure by one', () => {
    const story = STORIES.find((x) => x.id === 'shortage')!, who = new Set<string>(); expect(story.steps).toHaveLength(11); let s = fresh(); const was = lowMeds(s, T0)
    for (const x of story.steps.slice(0, 10)) for (const a of x.run) { s = reduce(s, resolve(a, s), T0); expect(s.stop, JSON.stringify(a)).toBeNull(); if (s.acct) who.add(s.acct.split('@')[1]) }
    expect(who.size).toBeGreaterThanOrEqual(6); expect(lowMeds(s, T0)).toBe(was - 1); expect(s.orders[0].card).toBeTruthy(); expect(s.screen).toBe('now')
  })
})
describe('the citizen’s five answers', () => {
  const show = (s: State, x: () => unknown) => renderToString(createElement(Ctx.Provider, { value: { s, d: () => {}, play: () => {} } }, createElement(x as never)))
  it('say who pays before the service, and who holds each open request until when', () => {
    const s = run(fresh(), 'pt:p1', { t: 'txStart', type: 'clinic', p: { title: 'باطنة', pid: 'p1' } }), x = s.tx.find((y) => y.pid === 'p1' && holder(y))!
    const w = show(s, Where); expect(w).toContain(x.no); expect(w).toContain(ROLES[holder(x)!].ar); for (const y of s.tx.filter((z) => z.pid !== 'p1')) expect(w).not.toContain(y.no)
    const p = show(s, Price); expect(p).toContain('السعر المعلن'); expect(p).toContain(SYS[payerAt(s, 'p1', T0)].ar)
    const a = show(s, Answers); for (const q of ['هل الطبيب مرخص؟', 'هل المكان مرخص ومعتمد؟', 'هل العبوة سليمة؟', 'بكم الخدمة، ومن يدفع؟', 'أين وصل طلبي، وعند من؟']) expect(a).toContain(q)
  })
  it('draws the board for the two seats and for the Minister', () => { for (const id of [...SEATS, 'minister@top']) { const s = run(fresh(), id), h = show(s, NowBoard); for (const t of six(s, T0)) expect(h).toContain(t.name.ar) } })
})
