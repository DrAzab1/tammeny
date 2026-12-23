import { facClaims } from './claims'
import { isOpenOrder, ITEMS } from './hospital'
import { JOBS_ALL } from './profile/main/roles'
import { resolve, STORIES } from './profile/sample/stories'
import { describe, expect, it } from 'vitest'
import { missingStep } from './care2'
import { billGaps, checks, preOf, preState } from './cover'
import { DX, dxName, findDx } from './dx'
import { reduce } from './engine'
import { mayOpen, relatives } from './family'
import { expiring, KEY, nextFor, trainingNeeds } from './hr'
import { brief, closedBy, gapList, gapOf, goalOf, matches, report, rollUp, securedOf } from './plan'
import { below, bodyOf, lateRoll, liveItems, parents, registry, relations, relsOf, totalOf } from './relations'
import { dispensedShare, firstTime, seenShare, topRefusals } from './results'
import { altOf, pharmsWith, rxOf } from './rx'
import { initial, type Action, type State } from './state'

const T0 = 1_800_000_000_000, DAY = 86_400_000
const run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s), fresh = () => initial('both', T0)
const logs = (s: State) => s.log.map((x) => x.what.ar).join('\n')

describe('insurance before the service', () => {
  it('checks cover, then plan, then pre-authorization, and stops at the first failure', () => {
    const s = fresh(), at = (pid: string, item: string) => checks(s, pid, item, T0).map((x) => [x.id, x.ok])
    expect(at('p4', 'cbc')).toEqual([['cover', false]])
    expect(checks(s, 'u9', 'cbc', T0)[0].say.ar).toContain('لا يوجد اشتراك')
    expect(at('p2', 'cbc')).toEqual([['cover', true], ['plan', true]])
    expect(at('p2', 'mri')).toEqual([['cover', true], ['plan', false], ['pre', false]])
    expect(at('p2', 'cataract')).toEqual([['cover', true], ['plan', true], ['pre', false]]) // above the cost limit
  })
  it('the facility asks, the insurer decides, a refusal needs a reason, and the patient can follow it', () => {
    const ask: Action = { t: 'preAsk', pid: 'p2', item: 'mri', dx: 'M54', why: 'ألم مع تنميل' }
    expect(run(fresh(), { t: 'hub', role: 'insurer' }, ask).stop?.control).toBe('access')
    expect(run(fresh(), { t: 'hub', role: 'hospital' }, { ...ask, why: ' ' }).stop?.control).toBe('reason')
    let s = run(fresh(), { t: 'hub', role: 'hospital' }, ask)
    const x = preOf(s, 'p2', 'mri')!
    expect(preState(x)).toBe('open')
    expect(x.due).toBeGreaterThan(T0)
    expect(run(s, { t: 'preRule', id: x.id, ok: true }).stop).toBeTruthy() // the facility cannot approve its own request
    s = run(s, { t: 'hub', role: 'insurer' })
    expect(run(s, { t: 'preRule', id: x.id, ok: false }).stop?.control).toBe('reason')
    const no = run(s, { t: 'preRule', id: x.id, ok: false, note: 'يلزم تقرير' })
    expect(preState(preOf(no, 'p2', 'mri'))).toBe('refused')
    expect(checks(no, 'p2', 'mri', T0)[2].say.ar).toContain('يلزم تقرير')
    expect(checks(run(s, { t: 'preRule', id: x.id, ok: true }), 'p2', 'mri', T0).at(-1)!.ok).toBe(true)
  })
})

describe('the claim that builds itself', () => {
  it('appears when the service is finished, with everything the record holds', () => {
    const s = run(fresh(), { t: 'hosp', dept: 'unit', pid: 'p2' }, { t: 'order', item: 'xray', why: 'سعال مستمر', dx: 'J18' }, { t: 'hosp', dept: 'rad' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'result' }), b = facClaims(s)[0]
    expect(b).toMatchObject({ pid: 'p2', item: 'xray', dx: 'J18', why: 'سعال مستمر', status: 'draft' })
    expect(billGaps(s, b)).toEqual([])
    expect(facClaims(s)).toHaveLength(facClaims(fresh()).length + 1)
  })
  it('lists every gap in plain words, each with its field, and none is sent until they are fixed', () => {
    const s = fresh(), b = facClaims(s).find((x) => x.id === 'B-2040')!
    expect(billGaps(s, b).map((g) => g.field)).toEqual(['why', 'face'])
    expect(run(s, { t: 'billSend', id: b.id }).stop).toBeTruthy()
    const ok = run(s, { t: 'billFix', id: b.id, field: 'why', v: 'متابعة نمو الجنين' }, { t: 'billFix', id: b.id, field: 'face' }, { t: 'billSend', id: b.id })
    expect(ok.stop).toBeNull()
    expect(facClaims(ok).find((x) => x.id === b.id)!.status).toBe('sent')
  })
  it("Control: a service that needed pre-authorization is not billed without one, or with another service's", () => {
    const s = fresh(), b = { ...facClaims(s)[4], id: 'B-1', pid: 'p2', item: 'mri', status: 'draft' as const }
    expect(run({ ...s, claims: [b] }, { t: 'billSend', id: 'B-1' }).stop?.control).toBe('preauth')
    const got = run({ ...s, claims: [b] }, { t: 'hub', role: 'hospital' }, { t: 'preAsk', pid: 'p2', item: 'cataract', dx: 'H25', why: 'ضعف نظر' }, { t: 'hub', role: 'insurer' }, { t: 'preRule', id: '@', ok: true }, { t: 'hub', role: 'hospital' })
    expect(run({ ...got, claims: [{ ...b, pre: preOf(got, 'p2', 'cataract')!.id }] }, { t: 'billSend', id: 'B-1' }).stop?.msg.ar).toContain('خدمة أخرى')
  })
  it('a refused claim returns with its reason, what to fix and a date; whoever sends never decides', () => {
    let s = run(fresh(), { t: 'hub', role: 'insurer' })
    expect(run(s, { t: 'billRule', id: 'B-2037', ok: false }).stop?.control).toBe('reason')
    s = run(s, { t: 'billRule', id: 'B-2037', ok: false, why: 'why' })
    expect(facClaims(s).find((x) => x.id === 'B-2037')).toMatchObject({ status: 'back', refusal: 'why', due: T0 + 14 * DAY })
    expect(run(s, { t: 'billSend', id: 'B-2037' }).stop?.control).toBe('sod')
    const h = run(s, { t: 'hub', role: 'hospital' })
    expect(reduce(h, { t: 'billSend', id: 'B-2037' }, T0 + 15 * DAY).stop?.control).toBe('deadline')
    expect(run(h, { t: 'billSend', id: 'B-2037' }, { t: 'billRule', id: 'B-2037', ok: true }).stop?.control).toBe('sod')
  })
})

describe('diagnosis and medical reason', () => {
  it('is found by words, and the code is never part of the words', () => {
    expect(findDx('الكلى').some((x) => x.code === 'N18')).toBe(true)
    expect(findDx('asthma')[0].code).toBe('J45')
    for (const x of DX) expect(`${x.name.ar} ${x.name.en}`).not.toContain(x.code)
    expect(dxName('zz')).toBeUndefined()
  })
  it('is asked only when the service needs it', () => {
    const s = run(fresh(), { t: 'hosp', dept: 'unit', pid: 'p2' })
    expect(run(s, { t: 'order', item: 'cbc', why: '' }).stop).toBeNull()
    expect(run(s, { t: 'order', item: 'xray', why: '' }).stop?.control).toBe('reason')
  })
})

describe('results are counted, not typed', () => {
  it('moves when a claim is paid', () => {
    const s = fresh(), a = firstTime(s)
    expect(a.n).toBe(facClaims(s).filter((b) => b.status === 'pay' || b.status === 'back').length)
    expect(topRefusals(s)[0].v).toBe(2)
    const b = firstTime(run(s, { t: 'hub', role: 'insurer' }, { t: 'billRule', id: 'B-2037', ok: true }))
    expect([b.ok, b.n]).toEqual([a.ok + 1, a.n + 1])
  })
  it('referrals and prescriptions move too', () => {
    const s = fresh(), a = seenShare(s), d = dispensedShare(s)
    const y = run(s, { t: 'refBook', pid: 'p2', slot: 'k1', dx: 'I10', why: 'ضغط' }, { t: 'refArrive', id: s.refs[0].id }, { t: 'rxGive', pid: 'g1', id: '@' })
    expect(seenShare(run(y, { t: 'refArrive', id: y.refs[0].id })).n).toBe(a.n + 1)
    expect(dispensedShare(y)).toEqual({ ok: d.ok + 1, n: d.n })
  })
})

describe('prescriptions', () => {
  it('checks allergies again at the counter', () => {
    const s = fresh(), bad = { ...s, charts: { ...s.charts, p1: { ...s.charts.p1, orders: [...s.charts.p1.orders, { id: 'zz', item: 'amox', from: 'unit', ts: T0, status: 'new' as const, checks: [] }] } } }
    expect(run(bad, { t: 'rxGive', pid: 'p1', id: 'zz' }).stop?.control).toBe('allergy')
  })
  it('out of stock: an approved alternative, or the nearest pharmacy that has it', () => {
    const s = run(fresh(), { t: 'rxGive', pid: 'p2', id: '@' }), one = (y: State) => rxOf(y, 'p2').find((x) => x.o.id === 'rxs4')!
    expect(one(s).info.short).toBe(true)
    expect(one(s).o.status).toBe('new')
    const near = pharmsWith(s, one(s).pharm, 'metformin')
    expect(near[0].district).toBe('a1')
    expect(near.every((f) => f.id !== 'tun')).toBe(true)
    const moved = run(s, { t: 'rxTo', pid: 'p2', id: 'rxs4', pharm: near[0].id }, { t: 'rxGive', pid: 'p2', id: 'rxs4' })
    expect(one(moved).o.status).toBe('done')
    expect(moved.msgs.at(-1)!.pid).toBe('p2')
    expect(altOf('metformin')).toBeTruthy()
    expect(one(run(s, { t: 'rxAlt', pid: 'p2', id: 'rxs4' }, { t: 'rxGive', pid: 'p2', id: 'rxs4' })).o.status).toBe('done')
  })
  it('one button takes it from the doctor to the patient, and never twice', () => {
    const s = run(fresh(), { t: 'rxGive', pid: 'g1', id: '@' })
    expect(s.charts.g1.meds.some((m) => m.id === 'para')).toBe(true)
    expect(run(s, { t: 'rxGive', pid: 'g1', id: 'rxs5' }).ledger).toEqual(s.ledger)
  })
})

describe('referrals and samples', () => {
  it('a referral stays open until the patient arrives, and a missed slot goes back to the sender', () => {
    const s = run(fresh(), { t: 'refBook', pid: 'p2', slot: 'k3', dx: 'I10', why: 'ضغط غير منضبط' }), r = s.refs[0]
    expect(r.status).toBe('booked')
    expect(s.slots.find((x) => x.id === 'k3')!.left).toBe(0)
    expect(run(s, { t: 'refBook', pid: 'p5', slot: 'k3', dx: 'I10', why: 'x' }).toast?.tone).toBe('yellow')
    expect(run(s, { t: 'refBook', pid: 'p2', slot: 'k1', dx: 'I10', why: 'x' }).stop?.control).toBe('dup')
    const late = reduce(s, { t: 'nav', to: 'refer' }, r.at + 3 * 3_600_000)
    expect(late.refs[0].status).toBe('missed')
    expect(late.log.some((x) => x.what.ar.includes('وحدة النور'))).toBe(true)
    expect(run(s, { t: 'refArrive', id: r.id }).refs[0].status).toBe('arrived')
  })
  it('Control: a sample with a missing step is flagged and gives no result', () => {
    const s = run(fresh(), { t: 'smTake', pid: 'p2', item: 'cbc', fac: 'tun' }, { t: 'smStep', id: '@', k: 'received' })
    expect(s.samples[0].broken).toBe('sent')
    expect(run(s, { t: 'smStep', id: '@', k: 'result' }).stop?.control).toBe('chain')
    const again = run(s, { t: 'smAgain', id: '@' })
    expect(again.samples[0].steps.map((x) => x.k)).toEqual(['taken'])
    expect(missingStep(again.samples[0], 'result')).toBe('received')
  })
  it('a full chain puts the result in the record and tells the patient', () => {
    const s = run(fresh(), { t: 'smStep', id: 'S-0998', k: 'received' }, { t: 'smStep', id: 'S-0998', k: 'result' })
    expect(s.charts.p2.orders.some((o) => o.item === 'lipids' && o.status === 'done')).toBe(true)
    expect(s.msgs.at(-1)!.text.ar).toContain('نتيجة')
  })
})

describe('for whom', () => {
  const as = (pid: string) => run(fresh(), { t: 'me', pid, tab: 'home' })
  it('a minor child opens at once; an adult only with consent; booking stays possible', () => {
    const h = run(as('p3'), { t: 'whom', whom: 'child' })
    expect(h.me).toBe('c1')
    expect(run(h, { t: 'me', tab: 'record' }).stop).toBeNull()
    const o = run(h, { t: 'whom', whom: 'parent' })
    expect(o.me).toBe('p4')
    expect(run(o, { t: 'me', tab: 'record' }).stop?.control).toBe('access')
    const asked = run(o, { t: 'txStart', type: 'unitvisit', p: { title: 'كشف', pid: 'p4' } })
    expect(asked.stop).toBeNull()
    expect(asked.charts.p4.entries.at(-1)!.text.ar).toContain('هند')
    expect(logs(asked)).toContain('إجراء نيابة عن')
  })
  it('consent can be given and withdrawn by the owner only', () => {
    let s = as('p4')
    expect(mayOpen(s, 'p3', 'p4')).toBe(false)
    s = run(s, { t: 'agent', pid: 'p4', who: 'p3', on: true })
    expect(mayOpen(s, 'p3', 'p4')).toBe(true)
    expect(run(s, { t: 'agent', pid: 'p4', who: 'p3', on: false }).agents.p4).toEqual([])
    expect(run(as('p3'), { t: 'agent', pid: 'p4', who: 'p3', on: true }).stop?.control).toBe('access')
  })
  it('an emergency for a stranger opens no record', () => {
    const s = run(as('g1'), { t: 'whom', whom: 'street' }, { t: 'sos', op: 'call' })
    expect(s.me).toBe('g1')
    expect(s.sos).toHaveLength(1)
    expect(s.views).toEqual(fresh().views)
  })
  it('knows both sides of a family tie', () => {
    expect(relatives(fresh(), 'p1', 'child')).toEqual([{ pid: 'g1', rel: 'child' }])
    expect(relatives(fresh(), 'g1', 'parent').map((x) => x.pid)).toEqual(['p1', 'p5'])
  })
})

describe('human resources', () => {
  const nur = () => run(fresh(), { t: 'hr', me: 'W-02' }, { t: 'qualNew', kind: 'degree', title: 'ماجستير تمريض', issuer: 'جامعة توضيحية', no: 'M-1' }, { t: 'hrAsk', kind: 'allow', qual: '@' })
  it('Control: an allowance or promotion waits for verification', () => {
    const s = nur()
    expect(run(s, { t: 'hrRule', id: '@', ok: true }).stop?.control).toBe('qualify')
    const v = run(s, { t: 'hr', dept: 109 }, { t: 'qualOp', id: '@', op: 'start' })
    expect(run(v, { t: 'qualOp', id: '@', op: 'ok' }).stop?.control).toBe('evidence')
    const ok = run(v, { t: 'qualOp', id: '@', op: 'ok', text: 'ت-55' }, { t: 'hrRule', id: '@', ok: true })
    expect(ok.asks[0].st).toBe('done')
    expect(ok.log.length).toBe(fresh().log.length + 5)
  })
  it('Control: the same document cannot serve two employees', () => {
    expect(run(nur(), { t: 'hr', me: 'W-05' }, { t: 'qualNew', kind: 'degree', title: 'ماجستير', issuer: 'جامعة توضيحية', no: 'm-1 ' }).stop?.control).toBe('dup')
  })
  it('nobody verifies a colleague of their own department, and only the responsible departments verify', () => {
    const s = run(fresh(), { t: 'hr', me: 'W-08', dept: 109 }, { t: 'qualNew', kind: 'cert', title: 'شهادة', issuer: 'مركز', no: 'Z-1' })
    expect(run(s, { t: 'qualOp', id: '@', op: 'start' }).stop?.control).toBe('sod')
    expect(run(s, { t: 'hr', dept: 107 }, { t: 'qualOp', id: '@', op: 'start' }).stop).toBeNull()
    expect(run(s, { t: 'hr', dept: 95 }, { t: 'qualOp', id: '@', op: 'start' }).stop?.control).toBe('access')
  })
  it('licences warn before they end, attendance is taken on the day, needs come from scores', () => {
    const s = fresh()
    expect(expiring(s, T0).map((q) => q.emp)).toEqual(['W-05', 'W-02'])
    expect(run(s, { t: 'seatHere', course: 'c3', emp: 'W-09' }).stop?.control).toBe('evidence')
    expect(run(s, { t: 'seatScore', course: 'c2', emp: 'W-02', pre: 40, post: 80 }).stop?.control).toBe('evidence')
    expect(run(s, { t: 'seatHere', course: 'c2', emp: 'W-02' }, { t: 'seatScore', course: 'c2', emp: 'W-02', pre: 40, post: 80 }).stop).toBeNull()
    expect(trainingNeeds(s)[0].need).toBeGreaterThan(0)
    expect(nextFor(s, KEY[0]).some((x) => x.ready)).toBe(true)
  })
  it('issues a certificate of employment with a code', () => {
    const s = run(fresh(), { t: 'hr', me: 'W-02' }, { t: 'hrAsk', kind: 'cert' })
    expect(s.asks[0].st).toBe('done')
    expect(s.asks[0].code).toMatch(/^TM-/)
  })
})

describe('suggestions', () => {
  it('reach the department that owns the work, with a date', () => {
    const s = run(fresh(), { t: 'nav', to: 'refer' }, { t: 'idea', text: 'أضف موعدًا مسائيًا' }), id = s.ideas[0].id
    expect(s.ideas[0]).toMatchObject({ to: 56, due: T0 + 10 * DAY })
    expect(run(s, { t: 'ideaReply', id, text: '' }).stop?.control).toBe('reason')
    expect(run(s, { t: 'ideaReply', id, text: 'سيُضاف' }).ideas[0].reply).toBe('سيُضاف')
  })
})

describe('bodies and relations', () => {
  it('has one name for each body, and every relation joins two of them', () => {
    const s = fresh(), ids = registry(s).map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const r of relations(s)) { expect(ids).toContain(r.a); expect(ids).toContain(r.b) }
  })
  it('a directorate has a technical and an administrative parent, and changing one keeps the history', () => {
    let s = fresh()
    expect(parents(s, 'dr-dma', 'technical', T0)).toEqual(['n1', 'n2', 'n3'])
    expect(parents(s, 'dr-dma', 'admin', T0)).toEqual(['x-local'])
    const link: Action = { t: 'mdDraft', draft: { kind: 'link', p: { a: 'n54', b: 'dr-dma', type: 'admin', flows: ['requests'], days: 7, basis: '' } } }
    expect(run(s, { t: 'hub', role: 'emp' }, link).stop?.control).toBe('access')
    s = run(s, { t: 'hub', role: 'master' }, link)
    expect(run(s, { t: 'mdRule', id: '@', ok: true }).stop?.control).toBe('sod')
    s = run({ ...s, person: 2 }, { t: 'mdRule', id: '@', ok: true })
    expect(parents(s, 'dr-dma', 'admin', T0)).toEqual(['n54'])
    expect(relsOf(s, 'dr-dma', T0 + 1, true).map((r) => r.a)).toEqual(['x-local'])
  })
  it('a relation opens what is live on it', () => {
    const s = fresh(), at = (id: string) => liveItems(s, relations(s).find((x) => x.id === id)!, T0)
    expect(at('cd1')).toHaveLength(2)
    expect(at('te-2-dma').map((x) => x.tab)).toEqual(['orders'])
    expect(at('te-3-dma').map((x) => x.sel)).toEqual(['rl1', 'rl2', 'rl3'])
    expect(at('ov2')[0].late).toBe(true)
  })
  it('directives follow the technical chain; Control: whoever implements does not verify', () => {
    const s = fresh(), op = (body: string, o: 'ack' | 'give' | 'done' | 'ok', as: string, proof = ''): Action => ({ t: 'ordOp', id: '@', body, op: o, as, proof })
    expect(below(s, 'n55', T0)).toHaveLength(2)
    expect(below(s, 'n100', T0)).toEqual([])
    expect(run(s, { t: 'ordNew', from: 'n100', text: 'x', to: ['dr-dma'] }).stop?.control).toBe('access')
    let y = run(s, { t: 'ordNew', from: 'n55', text: 'جرد الأدوية', to: ['dr-dmb'], card: { problem: 'نقص', ind: 'out', opts: [{ name: 'أ', cost: 0 }, { name: 'ب', cost: 1 }], pick: 0, why: 'أسرع', post: 'dr-dmb', line: 'ln15', target: 10, days: 30 } }, op('dr-dmb', 'ack', 'dr-dmb'), op('dr-dmb', 'give', 'dr-dmb'))
    expect(y.orders[0].rows.map((r) => r.body)).toEqual(['dr-dmb', 'ds-b1', 'ds-b2'])
    expect(run(y, op('dr-dmb', 'done', 'dr-dmb', 'x')).stop?.control).toBe('evidence')
    y = run(y, op('ds-b1', 'ack', 'ds-b1'), op('ds-b1', 'done', 'ds-b1', 'محضر'))
    expect(run(y, op('ds-b1', 'ok', 'ds-b1')).stop?.control).toBe('verify')
    expect(run(y, op('ds-b1', 'ok', 'n55')).stop?.control).toBe('access')
    expect(run(y, op('ds-b1', 'ok', 'dr-dmb')).orders[0].rows[1].st).toBe('ok')
  })
  it('reports add up by themselves; Control: a total that differs from its parts is flagged', () => {
    const s = fresh(), r = s.rolls[0]
    expect(totalOf(s, r, 'ds-a1', T0)).toBe(3860 + 940 + 1015 + 310)
    expect(lateRoll(r, 'ds-a1', T0)).toBe(true)
    const bad = run(s, { t: 'rollSend', id: 'rl1', body: 'ds-a1', said: 7000 })
    expect(bad.stop?.control).toBe('report')
    expect(bad.rolls[0].flags['ds-a1']).toEqual({ said: 7000, sum: 6125 })
    expect(bad.rolls[0].sent['ds-a1']).toBeUndefined()
    const ok = run(bad, { t: 'rollSend', id: 'rl1', body: 'ds-a1' })
    expect(ok.rolls[0].sent['ds-a1']).toBe(T0)
    expect(ok.rolls[0].flags['ds-a1']).toBeUndefined()
    expect(run(s, { t: 'rollSend', id: 'rl1', body: 'dr-dma' }).stop?.control).toBe('report')
  })
  it('one report model: the platform fills its own figures, and the level above accepts or returns', () => {
    const s = fresh(), rule = (st: State, as: string, ok = true, note = ''): State => run(st, { t: 'rollRule', id: 'rl2', body: 'dr-dma', ok, note, as }), sent = run(s, { t: 'rollSend', id: 'rl2', body: 'dr-dma' })
    expect(run(s, { t: 'rollSet', id: 'rl2', body: 'f-tun', field: 'ok', v: 1 }).stop?.control).toBe('report')
    expect(sent.rolls[1].sent['dr-dma']).toBe(T0); expect(rule(sent, 'dr-dma').stop?.control).toBe('verify'); expect(rule(sent, 'n1').stop?.control).toBe('access'); expect(rule(sent, 'n3', false).stop?.control).toBe('reason')
    expect(rule(sent, 'n3').rolls[1].ok['dr-dma']).toBe(T0); const back = rule(sent, 'n3', false, 'راجع المنطقة 5'); expect([back.rolls[1].sent['dr-dma'], back.rolls[1].back['dr-dma']]).toEqual([undefined, 'راجع المنطقة 5'])
    const y = run(s, { t: 'rollSet', id: 'rl3', body: 'f-mal', field: 'out', v: 60 }); expect(run(y, { t: 'rollSend', id: 'rl3', body: 'ds-a1' }).stop?.control).toBe('report'); expect(run(y, { t: 'rollSend', id: 'rl3', body: 'ds-a1', why: 'تأخر التوريد' }).stop).toBeNull()
    expect(below(s, 'n6', T0)).toEqual(['dr-dma', 'dr-dmb'])
  })
  it('two directorates deal directly, and the one that asked does not answer', () => {
    const s = fresh()
    expect(run(s, { t: 'reqNew', kind: 'loan', from: 'n94', to: 'dr-dma', text: 'x' }).stop?.control).toBe('access')
    const q = run(s, { t: 'reqNew', kind: 'share', from: 'dr-dma', to: 'dr-dmb', text: 'جهاز أشعة' })
    expect(q.reqs[0].hold).toBe('dr-dmb')
    expect(run(q, { t: 'reqOp', id: '@', op: 'done', as: 'dr-dma', text: '' }).stop?.control).toBe('sod')
    expect(run(q, { t: 'reqOp', id: '@', op: 'refuse', as: 'dr-dmb', text: '' }).stop?.control).toBe('reason')
    const back = run(q, { t: 'reqOp', id: '@', op: 'ask', as: 'dr-dmb', text: 'المدة؟' })
    expect(back.reqs[0].hold).toBe('dr-dma')
    expect(run(back, { t: 'reqOp', id: '@', op: 'reply', as: 'dr-dma', text: 'أسبوع' }, { t: 'reqOp', id: '@', op: 'done', as: 'dr-dmb', text: '' }).reqs[0].st).toBe('done')
  })
  it('Control: a finding is never closed by the department it concerns', () => {
    const s = fresh(), close = (as: string): Action => ({ t: 'revClose', id: 'rvs2', find: 'fds3', as })
    expect(run(s, close('n101')).stop?.control).toBe('verify')
    expect(run(s, close('n28')).stop?.control).toBe('access')
    expect(run(s, close('x-adm')).reviews[1].finds[0].st).toBe('closed')
    expect(run(s, { t: 'revClose', id: 'rvs1', find: 'fds1', as: 'x-aud' }).stop?.control).toBe('evidence')
    expect(run(s, { t: 'revNew', by: 'x-aud', dept: 'n55', title: 'x' }).stop?.control).toBe('access')
    expect(bodyOf(s, 'x-aud').type).toBe('oversight')
  })
})

describe('plan, gap and funding', () => {
  it('the gap is need minus secured, and rolls up', () => {
    const s = fresh(), a = s.acts.find((x) => x.id === 'ac5')!, all = rollUp(s), ranks = gapList(s).map((x) => goalOf(s, x)!.rank)
    expect(gapOf(s, a)).toBe(70) // the loan of 50 is not signed yet
    expect(all.gap).toBeCloseTo(all.need - all.have)
    expect(s.goals.reduce((n, g) => n + rollUp(s, g.id).gap, 0)).toBeCloseTo(all.gap)
    expect(ranks).toEqual([...ranks].sort())
    expect(gapList(s, { gov: 'dmb' }).every((x) => x.govs.includes('dmb'))).toBe(true)
  })
  it('never funds an activity above its cost, anywhere in the sample data', () => { const s = fresh(); for (const a of s.acts) expect(securedOf(s, a.id)).toBeLessThanOrEqual(a.cost) })
  it('each department takes its own step; Control: no goal, no budget', () => {
    const s = fresh()
    expect(run(s, { t: 'actLine', id: 'ac10', amount: 5, source: 'state', as: 100 }).stop?.control).toBe('inplan')
    expect(run(s, { t: 'actLink', id: 'ac10', sub: 's22', as: 28 }).stop?.control).toBe('audit')
    expect(run(s, { t: 'actLink', id: 'ac10', sub: 's22', as: 40 }).stop?.control).toBe('access')
    const y = run(s, { t: 'actLink', id: 'ac10', sub: 's22', as: 38 }, { t: 'actCost', id: 'ac10', cost: 8, as: 40 }, { t: 'actLine', id: 'ac10', amount: 5, source: 'state', as: 100 })
    expect(y.lines.at(-1)).toMatchObject({ act: 'ac10', amount: 5 })
    expect(y.lines.at(-1)!.program.ar && y.lines.at(-1)!.chapter.ar).toBeTruthy()
    expect(run(y, { t: 'actOk', id: 'ac10', as: 38 }).stop?.control).toBe('access')
    expect(run(y, { t: 'actOk', id: 'ac10', as: 6 }).acts.at(-1)!.st).toBe('approved')
  })
  it('a grant goes from match to money; Control: no double funding', () => {
    const s = fresh()
    expect(matches(s, 'x-d1').map((a) => a.id)).toEqual(['ac3', 'ac1', 'ac5', 'ac4'])
    expect(brief(s, 'ac1').every((r) => r.v.ar)).toBe(true)
    let y = run(s, { t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 24 })
    for (const as of [36, 36, 36, 29, 6, 36]) y = run(y, { t: 'dealStep', id: '@', as })
    expect(y.deals[0].stage).toBe('disbursing')
    expect(gapOf(y, y.acts[0])).toBe(0)
    expect(run(y, { t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 40 }).stop?.control).toBe('onefund')
    expect(run(y, { t: 'actLine', id: 'ac1', amount: 1, source: 'state', as: 100 }).stop?.control).toBe('onefund')
    y = run(y, { t: 'dealPay', id: '@', amount: 10 }, { t: 'spend', line: '@', amount: 8 }, { t: 'indSet', act: 'ac1', v: 35, as: 39 })
    expect(report(y, y.deals[0])).toMatchObject({ got: 10, spent: 8, done: 50 }) // the plan's own indicator
    expect(closedBy(y).grant).toBe(27)
  })
  it('two offers for the same gap cannot both be signed', () => {
    let y = run(fresh(), { t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 24 }, { t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 24 })
    const [b, a] = y.deals
    for (const id of [a.id, b.id]) for (const as of [36, 36, 36, 29, 6, 36]) y = run(y, { t: 'dealStep', id, as })
    expect(y.stop?.control).toBe('onefund')
    expect(securedOf(y, 'ac1')).toBe(40)
  })
  it('Control: outside the plan waits for an amendment the Minister approves, with a written reason', () => {
    const s = run(fresh(), { t: 'dealOffer', donor: 'x-d1', text: 'مركز أبحاث', tool: 'grant', amount: 30 })
    expect(run(s, { t: 'dealStep', id: '@', as: 36 }).stop?.control).toBe('inplan')
    expect(run(s, { t: 'dealAmendOk', id: '@', as: 6 }).stop?.control).toBe('reason')
    const w = run(s, { t: 'dealAmend', id: '@', sub: 's21', why: 'يخدم الكشف المبكر' })
    expect(run(w, { t: 'dealAmendOk', id: '@', as: 38 }).stop?.control).toBe('access')
    expect(run(w, { t: 'dealAmendOk', id: '@', as: 6 }, { t: 'dealStep', id: '@', as: 36 }).deals[0].stage).toBe('presented')
    expect(run(fresh(), { t: 'dealNew', donor: 'x-d1', act: 'ac10', tool: 'grant', amount: 5 }).stop?.control).toBe('inplan')
  })
  it('Control: a loan needs its outside approvals first, and money stays with its activity', () => {
    const s = fresh()
    expect(run(s, { t: 'dealStep', id: 'dls3', as: 6 }).stop?.control).toBe('extok')
    expect(run(s, { t: 'dealExt', id: 'dls3', body: 'x-fin' }, { t: 'dealStep', id: 'dls3', as: 6 }).deals[0].stage).toBe('signed')
    expect(run(s, { t: 'dealPay', id: 'dls2', amount: 5, act: 'ac7' }).stop?.control).toBe('purpose')
    expect(run(s, { t: 'spend', line: 'ln13', amount: 5, act: 'ac7' }).stop?.control).toBe('purpose')
    expect(run(s, { t: 'spend', line: 'ln13', amount: 11 }).stop?.control).toBe('budget') // 25 received, 15 spent
    expect(run(s, { t: 'dealShift', id: 'dls1', act: 'ac1', why: '', as: 6 }).stop?.control).toBe('reason')
    const m = run(s, { t: 'dealShift', id: 'dls1', act: 'ac1', why: 'اكتمل التدريب', as: 6 })
    expect([securedOf(m, 'ac1'), securedOf(m, 'ac2')]).toEqual([19, 9])
  })
  it('the plan is sent once to the outside bodies, and shows who holds it', () => {
    const s = run(fresh(), { t: 'planSend' })
    expect(s.reqs.slice(0, 2).map((q) => q.hold)).toEqual(['x-fin', 'x-plan'])
    expect(new Set(s.reqs.map((q) => q.id)).size).toBe(s.reqs.length)
    expect(run(s, { t: 'planSend' }).reqs).toHaveLength(s.reqs.length)
  })
})

describe('new stories', () => {
  const play = (id: string) => STORIES.find((x) => x.id === id)!.steps.flatMap((x) => x.run).reduce((s, a) => reduce(s, resolve(a, s), T0), fresh())
  it('degree: stopped before verification, paid after it, all in the log', () => {
    const s = play('degree')
    expect([s.quals[0].st, s.asks[0].st, s.stop, s.screen]).toEqual(['ok', 'done', null, 'finale'])
    expect(s.log.filter((x) => /q|مؤهل|علاوة/.test(JSON.stringify(x.what ?? x))).length).toBeGreaterThanOrEqual(4)
  })
  it('plan: gap closed, indicator moved, no double funding, offer outside the plan waits', () => {
    const s = play('plan'), deal = s.deals.find((x) => x.act === 'ac1')!
    expect([deal.stage, deal.got, s.acts.find((x) => x.id === 'ac1')!.ind.at]).toEqual(['disbursing', 24, 34])
    expect(s.deals.filter((x) => x.act === 'ac1')).toHaveLength(1)
    expect([s.deals[0].act, s.deals[0].offer, s.stop]).toEqual([null, 'منصة تدريب عن بعد', null])
  })
})

describe('roles', () => {
  it('gives every role a menu under the fixed headings', () => {
    for (const j of JOBS_ALL.filter((x) => x.id !== 'patient')) expect(Object.values(j.menu).flat().length, j.id).toBeGreaterThan(1)
  })
  it('opens the patient page with a clean start, and switching starts over', () => {
    const s = reduce(fresh(), { t: 'job', id: 'patient' }, T0)
    expect([s.screen, s.meTab, s.whom, s.need]).toEqual(['roles', 'services', null, null])
    expect(reduce(s, { t: 'job', id: null }, T0).job).toBeNull()
  })
  it('no role starts on an empty department', () => {
    for (const j of JOBS_ALL) for (const e of Object.values(j.menu).flat()) if (e!.to === 'hospital') {
      const s = e!.run!.reduce((x, a) => reduce(x, a, T0), fresh()), charts = Object.values(s.charts)
      expect(charts.some((c) => c.at === s.dept) || charts.some((c) => c.orders.some((o) => isOpenOrder(o) && ITEMS[o.item].to === s.dept)), j.id).toBe(true)
    }
  })
  it('every menu button leads somewhere without a stop', () => {
    for (const j of JOBS_ALL) for (const e of Object.values(j.menu).flat()) {
      const s = (e!.run ?? []).reduce((x, a) => reduce(x, a, T0), reduce(fresh(), { t: 'job', id: j.id }, T0))
      expect(s.stop, `${j.id} ${e!.name.en}`).toBeNull()
    }
  })
})
