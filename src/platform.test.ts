import { STEP_NAMES } from './flow'
import { workOf } from './work'
import { describe, expect, it } from 'vitest'
import { CUTS, GROUPS, TYPES, typeOf } from './catalog'
import { CONTROLS, isStop } from './controls'
import { reduce } from './engine'
import { amounts, isCommitted, seedBuys } from './money'
import { seedPlan } from './plan'
import { act, hands, holder, INVOICED, ROLES, start, type Role, type Tx } from './flow'
import { access, activeMeds, DEPTS, ITEMS, orderOps, orderStep, place, seedCharts } from './hospital'
import { DOCS, docStatus, dueList, REMINDERS, requestType, selfRequest } from './care'
import { allocate, CANDIDATES, FACILITIES, fit, freshWorkforce, moves, need, SPECS, vacancies } from './workforce'
import { NODES, nodeOf, OWNER, SEAT, SHIFT } from './org'
import { rightsDue } from './rights'
import { resolve, STORIES } from './profile/sample/stories'
import { PROBES } from './profile/sample/probes'
import { advance } from './profile/sample/seed'
import { ITEM_FIT } from './profile/main/fit'
import { initial, type Action, type State } from './state'
import { PROFILE } from './profile/id'

const NOW = 1_800_000_000_000
const run = (s: State, ...a: Action[]) => a.reduce((x, y) => reduce(x, y, NOW), s)
const fresh = () => initial('both', NOW)
/** Most hospital tests start with p1 already in emergency. */
const inEr = () => run(fresh(), { t: 'arriveHosp', pid: 'p1', to: 'er' })

const FUND = { ...seedPlan(NOW), buys: seedBuys() }
describe('catalogue', () => {
  it('has unique ids, known groups and known removed steps', () => {
    expect(new Set(TYPES.map((x) => x.id)).size).toBe(TYPES.length)
    for (const x of TYPES) { expect(GROUPS[x.group], x.id).toBeDefined(); for (const c of x.cuts) expect(CUTS[c], `${x.id} ${c}`).toBeDefined() }
  })
  it('never gives two requests the same number', () => { const s = reduce(reduce(initial('ar', NOW), { t: 'sign', id: 'pt:p1' }, NOW), { t: 'txStart', type: 'clinic', p: { title: 'باطنة', pid: 'p1' } }, NOW), nos = s.tx.map((x) => x.no); expect(s.tx.length).toBe(initial('ar', NOW).tx.length + 1); expect(nos.filter((x, i) => nos.indexOf(x) !== i)).toEqual([]) })
  it('every service finishes, whoever starts it, and nobody decides twice', () => {
    for (const type of TYPES) for (const by of (type.side === 'patient' ? ['citizen'] : Object.keys(ROLES).filter((r) => r !== 'citizen')) as Role[]) {
      const x = start(type, by, { title: 'x', amount: 2_000_000, vendor: 'v', line: 'ln17', buy: 'b6', qty: 1 }, [], 't', 'n', NOW, FUND)
      expect(isStop(x), type.id).toBe(false)
      const y = advance(x as Tx, 30, [], NOW)
      expect(y.status, `${type.id} by ${by}`).toBe('done')
      const deciders = y.trail.slice(1).filter((e) => ['approve', 'decide', 'pay', 'receive'].includes(e.verb ?? ''))
      for (const e of deciders) { const before = y.trail.slice(0, y.trail.indexOf(e)).map((z) => z.role); if (STEP_NAMES.has(type.id)) continue /* checked by person in work.test */; expect(before, `${type.id} by ${by}`).not.toContain(e.role) }
    }
  })
  it('an ordinary request goes to exactly the roles written in the catalogue', () => {
    for (const type of TYPES) {
      let x = start(type, type.side === 'patient' ? 'citizen' : 'emp', { title: 'x', amount: 500, vendor: 'v', line: 'ln17', buy: 'b6', qty: 1 }, [], 't', 'n', NOW, FUND) as Tx
      while (holder(x)) { expect(holder(x), type.id).toBe(x.steps[x.at].role); x = advance(x, 1, [], NOW) }
    }
  })
  it('Internal Audit never approves, buys or pays', () => {
    for (const type of TYPES) for (const st of type.steps) if (st.role === 'audit') expect(st.verb, type.id).toBe('check')
  })
  it('money only leaves after a budget or committee step', () => {
    for (const type of TYPES) type.steps.forEach((st, i) => { if (st.verb === 'pay') expect(type.money && type.steps.slice(0, i).some((y) => y.role === 'budget' || y.role === 'council'), type.id).toBe(true) })
    expect(INVOICED.has('purchase')).toBe(true)
  })
})

describe('requests', () => {
  const buy = (p: object = {}, all: Tx[] = [], by: Role = 'emp') => start(typeOf('purchase'), by, { title: 'x', amount: 5000, vendor: 'v', line: 'ln17', buy: 'b6', qty: 1, ...p }, all, 't1', 'n', NOW, FUND)
  it('a returned request goes back to its owner and then continues where it stopped', () => {
    const x = act(buy() as Tx, 'head', 'return', { note: 'ناقص' }, [], NOW) as Tx
    expect(holder(x)).toBe('emp')
    const y = act(x, 'emp', 'ok', {}, [], NOW) as Tx
    expect([y.status, holder(y)]).toEqual(['open', 'head'])
  })
  it('a conflict of interest hands the decision to governance', () => {
    const x = act(advance(buy() as Tx, 2, [], NOW), 'tech', 'ok', { coi: 'conflict' }, [], NOW) as Tx
    expect([holder(x), hands(x).includes('tech')]).toEqual(['gov', false])
  })
  it('an approval commits the money to its line, and a refusal gives it back', () => {
    const left = amounts(FUND, FUND.lines.find((y) => y.id === 'ln17')!, []).left, a = advance(buy({ amount: left }) as Tx, 4, [], NOW)
    expect(isCommitted(a)).toBe(true); expect(isStop(buy({ title: 'y' }, [a]))).toBe(true)
    expect(isStop(buy({ title: 'y' }, [{ ...a, status: 'refused' }]))).toBe(false)
  })
  it('rejects bad amounts and an invoice above the approved amount', () => {
    for (const amount of [0, -5, NaN, undefined]) expect(isStop(buy({ amount })), String(amount)).toBe(true)
    expect(isStop(act(advance(buy() as Tx, 5, [], NOW), 'pay', 'ok', { invoice: 'i', invoiceAmount: 6000 }, [], NOW))).toBe(true)
  })
})

describe('unified record', () => {
  it('every order has a real department and its work can be finished', () => {
    for (const [id, it] of Object.entries(ITEMS)) {
      expect(DEPTS[it.to], id).toBeDefined()
      // Each order goes to somebody it suits.
      const r = ITEM_FIT[id] ?? {}, sick = r.need === 'onco' ? [{ ar: 'ورم', en: 'Tumour' }] : [], who = { sex: r.sex ?? ('m' as const), age: r.need === 'premature' ? 0 : r.to !== undefined && r.to < 40 ? r.to : 40, ...(r.need === 'premature' ? { days: 3 } : {}), pregnant: r.need === 'preg' }
      let c = place({ ...seedCharts(NOW).p4, problems: sick, at: 'er' }, id, 'er', 'سبب', who, 'z', NOW)
      const go = (op: Parameters<typeof orderStep>[2], dept: string, person = 1) => { expect(isStop(c), `${id} ${op}`).toBe(false); c = orderStep(c as never, 'z', op, dept, person, '', NOW) }
      if (it.consent) go('consent', 'er')
      go('accept', it.to); it.checks?.forEach((_, i) => go('check', it.to, (i % 2) + 1)); go('result', it.to)
      expect(isStop(c), id).toBe(false)
    }
  })
  it('follows the patient: unit, clinic and hospital see the same chart when the patient is there', () => {
    const c = inEr().charts
    expect([access(c.p2, 'unit'), access(c.p5, 'clinic'), access(c.p1, 'er')]).toEqual(['full', 'full', 'full'])
    expect([access(c.p2, 'er'), access(c.p1, 'clinic'), access(c.p1, 'finance')]).toEqual(['none', 'none', 'limited'])
  })
  it('a dispensed medicine joins the current list and can be stopped, keeping the history', () => {
    let s = run(inEr(), { t: 'order', item: 'para', why: '' }, { t: 'hosp', dept: 'pharm' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'result' })
    expect(activeMeds(s.charts.p1).map((m) => m.id)).toContain('para')
    s = run(s, { t: 'hosp', dept: 'er' }, { t: 'stopMed', id: 'para' })
    expect([activeMeds(s.charts.p1).some((m) => m.id === 'para'), s.charts.p1.meds.some((m) => m.id === 'para')]).toEqual([false, true])
  })
  it('a typed penicillin allergy blocks amoxicillin from then on', () => {
    const s = run(fresh(), { t: 'hosp', dept: 'clinic', pid: 'p5' }, { t: 'allergy', kind: 'drug', name: 'بنسلين' }, { t: 'order', item: 'amox', why: 'مهم' })
    expect(s.stop?.control).toBe('allergy')
  })
  it('only a critical result asks the doctor to confirm reading it', () => {
    const s = run(inEr(), { t: 'order', item: 'troponin', why: '' }, { t: 'hosp', dept: 'lab' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'critical' })
    const o = s.charts.p1.orders.at(-1)!
    expect([orderOps(o, s.charts.p1, 'er'), orderOps(o, s.charts.p1, 'lab')]).toEqual([['ack'], []])
  })
  it('an unidentified patient is treated, then joined to the real record', () => {
    let s = run(fresh(), { t: 'unknown' })
    const temp = s.hospPid, before = s.charts.p4.orders.length
    s = run(s, { t: 'order', item: 'cbc', why: '' }, { t: 'merge', real: 'p4' })
    expect([s.hospPid, s.charts.p4.at, s.charts.p4.orders.length, s.charts[temp], s.patients.some((p) => p.id === temp)]).toEqual(['p4', 'er', before + 1, undefined, false])
  })
  it('emergency access is recorded and goes to the data protection officer, not to Internal Audit', () => {
    const s = run(fresh(), { t: 'hosp', dept: 'icu', pid: 'p4' }, { t: 'glass', why: 'غيبوبة' })
    expect([access(s.charts.p4, 'icu'), s.cases]).toEqual(['full', []])
  })
  it('mental health entries never reach the general log in readable form', () => {
    const s = run(inEr(), { t: 'order', item: 'cPsych', why: '' }, { t: 'hosp', dept: 'psych' }, { t: 'orderOp', id: '@', op: 'accept' })
    expect(s.log.at(-1)!.what.en).toMatch(/hidden/)
    expect(s.charts.p1.entries.at(-1)!.secret).toBe(true)
  })
})

describe('data once', () => {
  it('documents and reminders only use services that exist', () => {
    for (const id of [...DOCS.flatMap((d) => d.needs.flatMap((n) => n.any)), ...REMINDERS.flatMap((r) => r.any)]) expect(ITEMS[id], id).toBeDefined()
    for (const id of Object.keys(ITEMS).filter(selfRequest)) expect(typeOf(requestType(id)), id).toBeDefined()
  })
  it('the premarital certificate asks only for what is missing, then issues itself', () => {
    const doc = DOCS[0]
    let s = fresh()
    expect(docStatus(s.charts.g1, doc, NOW).missing.map((m) => m.item)).toEqual(['hiv', 'sugar', 'kPremarital'])
    s = run(s, { t: 'docIssue', pid: 'g1', doc: 'marriage' })
    expect(s.stop?.control).toBe('derived')
    s = run(s, { t: 'docMissing', pid: 'g1', doc: 'marriage' }, { t: 'docMissing', pid: 'g1', doc: 'marriage' })
    const mine = s.tx.filter((x) => x.pid === 'g1' && !workOf(x.type))
    expect(mine.length).toBe(3)
    for (const x of mine) while (holder(s.tx.find((y) => y.id === x.id)!)) s = run(s, { t: 'hub', role: holder(s.tx.find((y) => y.id === x.id)!)! }, { t: 'txAct', id: x.id, op: 'ok', p: {} })
    s = run(s, { t: 'docIssue', pid: 'g1', doc: 'marriage' })
    expect([s.stop, s.charts.g1.docs.length]).toEqual([null, 1])
  })
  it('reminds only when due, once a day, and stops after the test is done', () => {
    const s = run(fresh(), { t: 'remind' }), n = s.msgs.length
    expect(n).toBeGreaterThan(0)
    expect(run(s, { t: 'remind' }).msgs.length).toBe(n)
    const late = (st: State) => dueList(st.charts.p5, { age: 59, sex: 'f' }, NOW).filter((x) => x.state === 'late').map((x) => x.rule.id)
    expect(late(s)).toContain('dm-hba1c')
    expect(dueList(s.charts.p2, { age: 58, sex: 'f' }, NOW).find((x) => x.rule.id === 'dm-hba1c')!.state).toBe('ok')
  })
})

describe('new stories', () => {
  it('end where their captions say they end', () => {
    const play = (id: string) => STORIES.find((x) => x.id === id)!.steps.flatMap((x) => x.run).reduce((s, a) => reduce(s, resolve(a, s), NOW), fresh())
    expect(play('wedding').charts.g1.docs.map((x) => x.id)).toEqual(['marriage'])
    expect([play('placement').wf.status, play('placement').stop]).toEqual(['approved', null])
    const o = play('chest').charts.p1.orders.at(-1)!
    expect([o.item, o.critical, o.ack]).toEqual(['troponin', true, true])
  })
})

describe('workforce', () => {
  it('finds shortage, balance and surplus', () => {
    expect([fit(1, 10), fit(10, 10), fit(15, 10), fit(0, 0)]).toEqual(['short', 'ok', 'extra', 'none'])
    const seen = new Set(FACILITIES.flatMap((x) => Object.keys(SPECS).map((k) => fit(x.have[k], need(x, k)))))
    expect([...seen].sort()).toEqual(['extra', 'none', 'ok', 'short'])
  })
  it('is fair: nobody loses a wished place to a lower score, and no place is overfilled', () => {
    const w = freshWorkforce(), out = allocate(w.have), by = (id: string) => CANDIDATES.find((c) => c.id === id)!
    for (const r of out.filter((x) => !by(x.id).special)) for (const wish of by(r.id).wishes.slice(0, r.wish ? r.wish - 1 : undefined)) for (const o of out) if (o.to === wish && by(o.id).spec === by(r.id).spec) expect(by(o.id).score).toBeGreaterThan(by(r.id).score)
    for (const f of FACILITIES) for (const k of Object.keys(SPECS)) expect(out.filter((x) => x.to === f.id && by(x.id).spec === k).length).toBeLessThanOrEqual(vacancies(w.have, f.id, k))
    for (const r of out) expect(r.why.length, r.id).toBeGreaterThan(0)
    expect(allocate(w.have, [...CANDIDATES].reverse()).map((x) => [x.id, x.to])).toEqual(expect.arrayContaining(out.map((x) => [x.id, x.to])))
  })
  it('is run by one role and approved by another, then closes the gap', () => {
    let s = run(fresh(), { t: 'hub', role: 'takleef' }, { t: 'wfRun' }, { t: 'wfApprove' })
    expect(s.stop?.control).toBe('sod')
    const gap = (x: State) => FACILITIES.reduce((n, f) => n + Object.keys(SPECS).reduce((m, k) => m + vacancies(x.wf.have, f.id, k), 0), 0), before = gap(s)
    s = run(s, { t: 'hub', role: 'profs' }, { t: 'wfApprove' })
    expect([s.wf.status, gap(s)]).toEqual(['approved', before - s.wf.placed.filter((x) => x.to).length])
  })
  it('transfer ideas never create a new shortage', () => {
    const w = freshWorkforce(), left = structuredClone(w.have)
    for (const m of moves(w.have)) { left[m.from][m.spec] -= m.n; left[m.to][m.spec] += m.n }
    for (const m of moves(w.have)) expect(left[m.from][m.spec]).toBeGreaterThanOrEqual(need(FACILITIES.find((f) => f.id === m.from)!, m.spec))
  })
})

describe('approved structure', () => {
  it.runIf(PROFILE === 'main')('holds all 112 jobs of the decision once, each with a real parent', () => {
    expect(NODES.map((x) => x.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 112 }, (_, i) => i + 1))
    for (const x of NODES) if (x.parent) expect(nodeOf(x.parent), String(x.n)).toBeDefined()
  })
  it('every service has an owner in the structure', () => {
    for (const x of TYPES) expect(nodeOf(OWNER[x.id]), x.id).toBeDefined()
    for (const n of [...Object.values(SEAT) as number[], ...Object.keys(SHIFT).map(Number)]) expect(nodeOf(n)).toBeDefined()
  })
  it('gives staff what they are owed once, and only through accounts', () => {
    const n = rightsDue([]).length, s = run(fresh(), { t: 'hub', role: 'hr' }, { t: 'rightsPay' })
    expect([n > 0, s.stop?.control, s.rights.length]).toEqual([true, 'access', 0])
    const p = run(s, { t: 'hub', role: 'pay' }, { t: 'rightsPay' }, { t: 'rightsPay' })
    expect([p.rights.length, rightsDue(p.rights).length]).toEqual([n, 0])
  })
})

describe('controls', () => {
  it('every control has a live attempt to break it, and every attempt is stopped', async () => {
    expect(Object.keys(PROBES).sort()).toEqual(CONTROLS.map((c) => c.id).sort())
    for (const [id, p] of Object.entries(PROBES)) expect(await p.run(), id).toBeTruthy()
  })
  it('a refusal changes nothing but leaves a trace', () => {
    const a = inEr(), s = run(a, { t: 'order', item: 'amox', why: 'مهم' })
    expect([s.charts, s.blocked.length, s.log.length]).toEqual([a.charts, 1, a.log.length + 1])
  })
})
