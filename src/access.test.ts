import { beforeAll, describe, expect, it } from 'vitest'
import { capNow, capOf, DEMO, DEMO_ALL, doorOf, face, SAME, type Kind } from './accounts'
import { ACTS, caseFor, may, opens, SCREENS, userFor } from './access'
import { reduce } from './engine'
import { partyOf } from './letters'
import { teamOf } from './people'
import { loadRef } from './ref'
import { JOB_GROUPS } from './profile/main/roles'
import { blocks, hide } from './screensRoles'
import { openEntry, openStep } from './screensRoles'
import { stepsOf } from './profile/main/roles'
import { initial, type Action, type State } from './state'
import { resolve, STORIES } from './profile/sample/stories'

const T0 = Date.now()
beforeAll(async () => { await loadRef() })
/** Plays actions the way the screens do, one after the other. */
const play = (s0: State) => { const box = { s: s0 }; return { box, d: (a: Action) => { box.s = reduce(box.s, a, T0) } } }
const BASE = initial('both', T0), as = (id: string) => reduce(BASE, { t: 'sign', id }, T0)
const PRIVATE = ['hospital', 'doctor', 'file', 'rx', 'refer', 'samples', 'visits', 'me'] as const

describe('demo users', () => {
  it('covers every post on the list, each with its own username', () => {
    const posts = ['minister@top', 'vice@top', 'assistant@top', 'advisor@top', 'aide@top', 'head@n5', 'head@n1', 'head@n13', 'head@n57', 'head@n109', 'spec@n100', 'under@gov:dma', 'dhead@ds:a1', 'hhead@f:mal', 'uhead@f:tun', 'ward@f:mal/obgyn', 'famdoc@f:tun', 'dentist@f:tun', 'pharm@f:mal', 'nurse@f:mal/obgyn', 'chemist@f:mal', 'radtech@f:min', 'desk@f:mal', 'visitor@f:tun', 'reviewer@b:uhia', 'auditor@n28', 'structure@n107', 'pt:p1', 'pt:p3']
    expect(posts.filter((x) => !DEMO_ALL.includes(x))).toEqual([])
    const s = initial('both', T0), users = DEMO_ALL.map((x) => face(s, x).user)
    expect(new Set(users).size).toBe(users.length)
    for (const x of DEMO_ALL) { expect(face(s, x).user, x).toMatch(x.startsWith('pt:') ? /^p-\d{6}$/ : /^[a-z0-9]+\.[a-z]+\.\d{2,3}$/); expect(face(s, x).name.ar, x).not.toContain('غير مسجل') }
    expect(face(s, 'head@n28').user).toBe('28.gm.01')
    expect([face(s, 'pt:p3').title.en, face(s, 'pt:p1').title.en]).toEqual(['Parent', 'Patient'])
  })
  it('keeps leading posts and Ministry staff behind separate entries', () => {
    for (const door of Object.keys(DEMO) as (keyof typeof DEMO)[]) for (const id of DEMO[door]) expect(doorOf(id), id).toBe(door)
    for (const id of DEMO.lead) expect(capOf(initial('ar', T0), id).tier, id).not.toBe('staff')
    for (const id of DEMO.work) expect(capOf(initial('ar', T0), id).tier, id).toBe('staff')
  })
  it('gives each person at most five blocks and three steps that open for them', () => {
    for (const id of DEMO_ALL) {
      const s0 = as(id), c = capNow(s0)!, b = blocks(s0, c)
      expect(b.length, id).toBeGreaterThan(1); expect(b.length, id).toBeLessThanOrEqual(5)
      for (const x of b) { const { box, d } = play(s0); openEntry(s0, d, x.go); expect([box.s.stop, opens(c, box.s.screen)], `${id} ${x.name.en}`).toEqual([null, true]) }
      const steps = stepsOf(s0); expect(steps, id).toHaveLength(3)
      for (const n of [0, 1, 2]) { const { box, d } = play(s0); openStep(s0, d, n); expect([box.s.stop, box.s.pass, opens(c, box.s.screen)], `${id} ${steps[n].name.en}`).toEqual([null, null, true]) }
    }
  })
  it('lets each person finish one piece of work of their own', () => {
    // The two follow-up seats read the totals only: now.test.ts proves they can change nothing.
    for (const id of DEMO_ALL.filter((x) => !x.startsWith('watch@'))) {
      const s = as(id), c = capNow(s)!, a: Action = c.pid ? { t: 'txStart', type: 'clinic', p: { title: 'باطنة', pid: c.pid } } : { t: 'letterNew', to: partyOf(c.place) === 'audit' ? 'curative' : 'audit', subject: 'طلب بيان', body: 'نص توضيحي', urgent: false }, y = reduce(s, a, T0)
      expect(y.stop, id).toBeNull(); expect(c.pid ? y.tx.length - s.tx.length : y.letters.length - s.letters.length, id).toBe(1)
      if (!c.pid) expect(y.letters.find((x) => !s.letters.some((k) => k.id === x.id))!.from, id).toBe(partyOf(c.place))
    }
  })
  it('keeps one person under one name in both capacities', () => {
    for (const [a, b] of SAME) expect(face(as(a), a).name, a).toEqual(face(as(b), b).name)
    const s = reduce(as('hhead@f:mal'), { t: 'sign', id: 'consult@f:mal' }, T0); expect([capNow(s)!.kind, s.screen]).toEqual(['doctor', 'roles'])
  })
})

describe('what an account may do', () => {
  it('never opens a screen with named patients to a manager', () => {
    for (const k of ['exec', 'middle', 'upper', 'aide', 'minister', 'office', 'structure'] as Kind[]) for (const p of PRIVATE) expect(SCREENS[p], `${k} ${p}`).not.toContain(k)
    for (const id of ['minister@top', 'under@gov:dma', 'hhead@f:mal', 'uhead@f:tun']) { const s = reduce(as(id), { t: 'openFile', pid: 'p1', who: { ar: 'x', en: 'x' } }, T0); expect([s.stop?.control, s.views.length, s.screen], id).toEqual(['access', 0, 'roles']) }
  })
  it('refuses an action from another profession in the reducer, logs it, and says who can do it', () => {
    const s = as('nurse@f:mal/obgyn'), y = reduce(s, { t: 'order', item: 'para', why: 'x' }, T0)
    expect([y.stop?.control, y.charts === s.charts, y.log.length - s.log.length]).toEqual(['access', true, 1])
    expect(capOf(y, y.pass!).kind).toBe('doctor')
    expect(reduce(y, { t: 'sign', id: y.pass!, quiet: true }, T0).pass).toBeNull()
  })
  it('stops one body from acting for another', () => {
    const s = as('head@n79'), o = s.orders[0], row = o.rows.find((r) => r.st === 'new')!
    const y = reduce(s, { t: 'ordOp', id: o.id, body: row.body, op: 'ack', as: row.body }, T0)
    expect(y.stop?.control).toBe('access'); expect(capOf(y, y.pass!).body).toBe(row.body)
    expect(reduce(reduce(y, { t: 'sign', id: y.pass!, quiet: true }, T0), { t: 'ordOp', id: o.id, body: row.body, op: 'ack', as: row.body }, T0).stop).toBeNull()
  })
  it('lets an aide issue a directive only in the scope of a delegation', () => {
    const send = (id: string, from: string, to: string) => reduce(as(id), { t: 'ordNew', from, text: 'x', to: [to] }, T0).stop?.control
    expect(send('advisor@top', 'n1', 'dr-dma')).toBe('access'); expect(send('vice@top', 'n1', 'dr-dma')).toBeUndefined(); expect(send('vice@top', 'n3', 'dr-dma')).toBe('access')
  })
  it('opens a record to internal audit only for an open case', () => {
    const file: Action = { t: 'openFile', pid: 'p4', who: { ar: 'x', en: 'x' } }, s = as('auditor@n28')
    expect(reduce(s, file, T0).stop?.control).toBe('access')
    const y = { ...s, cases: [{ id: 'q', pid: 'p4', kind: 'tip' as const, by: 'er', text: { ar: 'x', en: 'x' }, status: 'open' as const }] }
    expect(caseFor(y, 'p4')).toBe(true); const z = reduce(y, file, T0); expect([z.stop, z.views.length, z.log.length - y.log.length]).toEqual([null, 1, 1])
  })
  it('hides a small group from management', () => { expect([hide(0), typeof hide(4), hide(10)]).toEqual([0, 'object', 10]) })
  it('finds a user for every action that needs one', () => {
    const s = initial('both', T0)
    for (const t of Object.keys(ACTS) as Action['t'][]) if (ACTS[t] !== 'all' && !['ordNew', 'ordOp', 'ordJudge', 'svcStop', 'svcBack', 'reqOp', 'dataSend', 'actLink', 'actCost', 'actLine', 'actOk', 'dealAmendOk', 'dealStep', 'dealShift', 'indSet', 'rollSet', 'rollSend', 'rollRule', 'me', 'openFile', 'letterOp'].includes(t)) expect(userFor(s, { t } as Action), t).not.toBeNull()
  })
})

describe('stories', () => {
  it('plays every story as the right users, with each screen open to them', () => {
    for (const st of STORIES) {
      let s = reduce(initial('both', T0), { t: 'story', id: st.id, step: 0 }, T0)
      for (const [n, step] of st.steps.entries()) {
        for (const a of step.run) { s = reduce(s, resolve(a, s), T0); const c = capNow(s); if (ACTS[a.t] !== 'all') expect(c && may(s, c, resolve(a, s)) || a.t !== 'openFile', `${st.id} ${n} ${a.t}`).toBeTruthy(); expect(s.stop?.msg.en, `${st.id} ${n}`).not.toBe('Your account cannot do this') }
        expect(opens(capNow(s), s.screen), `${st.id} ${n} ${s.screen} ${s.acct}`).toBe(true)
      }
    }
  })
  it('keeps an example for every kind of work', () => expect(JOB_GROUPS.flatMap((g) => g.jobs).every((j) => j.stories.length)).toBe(true))
  it('has a team for every leader in the list', () => { for (const id of DEMO.lead) if (capOf(initial('ar', T0), id).lead && !['head@n109', 'governor@gov:dma'].includes(id)) expect(teamOf(id).length, id).toBeGreaterThan(0) })
})
