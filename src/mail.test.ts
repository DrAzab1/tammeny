import { beforeAll, describe, expect, it } from 'vitest'
import { capNow, DEMO, DEMO_ALL } from './accounts'
import { may, opens, overLimit } from './access'
import { reduce } from './engine'
import { startOf, take, type Attach, type LetterOp } from './letters'
import { actorOf, canCirc, folderOf, owes, receivers, waiting, type CircDraft } from './mail'
import { parse } from './people'
import { govOfDistrict, isSample } from './places'
import { LEVELS, levelOfUser, rightsOf, type LevelId } from './powers'
import { loadRef } from './ref'
import { initial, type Action, type State } from './state'
import { LIMITS } from './profile/limits'
import { PROFILE } from './profile/id'

const T0 = Date.now(), DAY = 86_400_000
beforeAll(async () => { await loadRef() })
const run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const as = (id: string, s = initial('both', T0)) => run(s, { t: 'sign', id })
const get = (s: State, id: string) => s.letters.find((x) => x.id === id)!
const write = (s: State, to: string, p: Partial<Extract<Action, { t: 'letterNew' }>> = {}) => run(s, { t: 'letterNew', to, subject: 'طلب', body: 'نص', urgent: false, ...p })
const op = (id: string, o: LetterOp, p: Partial<Extract<Action, { t: 'letterOp' }>> = {}): Action => ({ t: 'letterOp', id, op: o, ...p })
const file = (p: Partial<Attach> = {}): Attach => ({ id: 'x', name: 'x.pdf', size: 10, type: 'pdf', by: { ar: 'x', en: 'x' }, ts: T0, ...p })
const draft = (scope: string[], p: Partial<CircDraft> = {}): Action => ({ t: 'circNew', draft: { subject: 'تعميم', body: 'نص', scope, startIn: 0, days: null, impl: false, ...p } })

/** Every number each unit gave, by register. */
function numbers(s: State) {
  const books: Record<string, number[]> = {}, put = (k: string, no?: string | null) => { if (no) { const at = no.lastIndexOf('/'); (books[`${no.slice(0, at)}/${k}`] ??= []).push(+no.slice(at + 1)) } }
  for (const x of s.letters) { put('o', x.no); x.ins.forEach((i) => put('i', i.no)); x.items.forEach((i) => { put('o', i.no); put('i', i.inNo) }) }
  for (const c of s.circs) put('c', c.no)
  return books
}
const sound = (s: State) => { for (const [k, xs] of Object.entries(numbers(s))) { const from = startOf(k); expect([...xs].sort((a, b) => a - b), k).toEqual(xs.map((_, i) => from + 1 + i)); expect(s.regs[k], k).toBe(from + xs.length) } }

describe('registers', () => {
  it('have no gaps and no repeats, in the sample mail and after a full exchange', () => {
    let s = initial('both', T0); sound(s)
    s = as('stat@ds:a1', s); s = write(s, 'dirA'); const id = s.letters[0].id
    expect(get(s, id).no).toBeNull()
    s = run(as('dhead@ds:a1', s), op(id, 'approve')); expect(get(s, id).no).toMatch(/^D-a1\/\d{4}\/\d{4}$/)
    s = run(as('under@gov:dma', s), op(id, 'receive'), op(id, 'reply', { text: 'تم' })); s = run(as('dhead@ds:a1', s), op(id, 'close'), op(id, 'archive'))
    expect([get(s, id).status, get(s, id).ins.length, !!get(s, id).items.at(-1)!.no, !!get(s, id).items.at(-1)!.inNo, folderOf(get(s, id), actorOf(s, T0))]).toEqual(['closed', 1, true, true, 'arch']); sound(s)
  })
  it('start again each year, and a cancelled letter keeps its number and its reason', () => {
    const [a, r] = take({}, 'audit', 'o', new Date('2026-06-01').getTime()), [b] = take(r, 'audit', 'o', new Date('2027-01-02').getTime())
    expect([a.startsWith('28/2026/'), b.startsWith('28/2027/')]).toEqual([true, true])
    let s = write(as('under@gov:dma'), 'curative', { send: true }); const id = s.letters[0].id, no = get(s, id).no
    expect(run(s, op(id, 'cancel')).stop?.control).toBe('reason')
    s = run(s, op(id, 'cancel', { text: 'أُرسل بالخطأ' })); expect([get(s, id).no, get(s, id).status, get(s, id).why]).toEqual([no, 'cancelled', 'أُرسل بالخطأ']); sound(s)
  })
})

describe('a letter', () => {
  it('is drafted by an employee and sent by the manager only', () => {
    let s = write(as('gspec@gov:dma'), 'curative', { draft: true }); const id = s.letters[0].id
    expect(run(as('under@gov:dma', s)).letters[0].status).toBe('draft')
    s = run(s, op(id, 'resubmit')); expect(run(s, op(id, 'approve')).stop?.control).toBe('access')
    s = run(as('under@gov:dma', s), op(id, 'return', { text: 'أضف الأرقام' })); s = run(as('gspec@gov:dma', s), { t: 'letterEdit', id, subject: 'طلب', body: 'نص بالأرقام' }, op(id, 'resubmit')); s = run(as('under@gov:dma', s), op(id, 'approve'))
    expect([get(s, id).status, get(s, id).body.ar, get(s, id).rec.v > 3]).toEqual(['sent', 'نص بالأرقام', true])
  })
  it('goes down to an employee and comes back up with a number at each level', () => {
    let s = as('chemist@f:mal'); expect(waiting(s, actorOf(s, T0)).map((x) => x.id)).toContain('m6')
    s = run(s, op('m6', 'reply', { text: 'جهاز واحد يعمل' })); expect([get(s, 'm6').status, folderOf(get(s, 'm6'), actorOf(as('hhead@f:mal', s), T0))]).toEqual(['answer', 'sign'])
    s = run(as('hhead@f:mal', s), op('m6', 'okReply')); expect([get(s, 'm6').status, get(s, 'm6').hold.at(-1)!.party]).toEqual(['received', 'disA1'])
    s = run(as('dhead@ds:a1', s), op('m6', 'reply', { text: 'مرفق رد المستشفى' })); s = run(as('under@gov:dma', s), op('m6', 'reply', { text: 'تم الإصلاح' })); expect([get(s, 'm6').status, get(s, 'm6').reply]).toEqual(['replied', 'تم الإصلاح'])
    s = run(as('head@n6', s), op('m6', 'close')); expect(get(s, 'm6').status).toBe('closed'); sound(s)
  })
  it('skips a level only when urgent, with a copy to the level it skipped', () => {
    const s = as('dhead@ds:a1'); expect(write(s, 'minister').stop?.control).toBe('access')
    const y = write(s, 'minister', { urgent: true, send: true }); expect([y.stop, y.letters[0].cc, y.letters[0].status]).toEqual([null, ['dirA'], 'sent'])
  })
  it('asks for completion and continues after it', () => {
    let s = run(as('under@gov:dma'), op('m1', 'ask', { text: 'عن أي مدة؟' })); expect(get(s, 'm1').status).toBe('asked')
    s = run(as('head@n3', s), op('m1', 'supply', { text: 'آخر 30 يومًا' })); expect(get(s, 'm1').status).toBe('received')
  })
  it('hides a confidential letter from everyone who is not part of it', () => {
    const s = write(as('under@gov:dma'), 'disA1', { conf: true, send: true }), id = s.letters[0].id, sees = (u: string) => { const y = as(u, s); return waiting(y, actorOf(y, T0)).some((x) => x.id === id) }
    expect([sees('dhead@ds:a1'), sees('stat@ds:a1'), sees('dhead@ds:a2')]).toEqual([true, false, false])
  })
  it('keeps attachments small, of a known type, and patient files among those allowed', () => {
    const s = as('hhead@f:mal'), c = (files: Attach[], p = {}, to = 'disA1') => write(s, to, { files, ...p }).stop?.control
    expect([c([file()]), c([file({ name: 'x.exe' })]), c([file({ size: 6e6 })]), c(Array(6).fill(file())), c([file({ pt: true })]), c([file({ pt: true })], { conf: true }), c([file({ pt: true })], { conf: true }, 'uhia')]).toEqual([undefined, 'file', 'file', 'file', 'file', 'file', undefined])
  })
  it('belongs to a sample place or to headquarters, never to a real one', () => {
    const ok = (p: string) => { const [k, x] = p.split(':'); return k === 'gov' ? isSample(x) : k === 'ds' ? isSample(govOfDistrict(x)) : k === 'f' ? ['mal', 'tun', 'min', 'dei', 'del', 'ash'].includes(x) : true }
    for (const x of initial('both', T0).letters) for (const p of [x.from, x.to, ...x.cc, ...x.hold.map((h) => h.party)]) expect(ok(p), `${x.id} ${p}`).toBe(true)
  })
})

describe('new controls', () => {
  it('stops a circular outside the scope of its issuer', () => {
    expect([run(as('under@gov:dma'), draft(['gov:dmb'])).stop?.control, run(as('hhead@f:mal'), draft(['ds:a1'])).stop?.control, run(as('head@n1'), draft(['n2'])).stop?.control]).toEqual(['circ', 'circ', 'circ'])
    expect(run(as('under@gov:dma'), draft(['gov:dma'])).stop).toBeNull()
  })
  it('stops editing a sent letter', () => { const s = run(as('under@gov:dma'), { t: 'letterEdit', id: 'm5', subject: 'x', body: 'x' }); expect([s.stop?.control, get(s, 'm5').body.ar.startsWith('برجاء')]).toEqual(['sentlock', true]) })
  it('stops closing a letter that needs a reply', () => { const s = run(as('under@gov:dma'), op('m5', 'close')); expect([s.stop?.control, get(s, 'm5').status]).toEqual(['answered', 'received']) })
  it('stops an adviser approving without a delegation, and allows it with one', () => {
    let s = write(as('aide@top'), 'primary'); const id = s.letters[0].id
    expect(run(as('advisor@top', s), op(id, 'approve')).stop?.control).toBe('adviser')
    s = write(as('spec@n1'), 'smc'); const n = s.letters[0].id
    expect(run(as('vice@top', s), op(n, 'approve', { as: 'curative' })).letters[0].status).toBe('sent')
    expect(run(as('advisor@top', s), op(n, 'approve', { as: 'curative' })).letters[0].status).toBe('approval')
  })
})

describe('circulars', () => {
  it('reach every unit below, each confirms, and the issuer sees who has not', () => {
    let s = run(as('under@gov:dma'), draft(['gov:dma'], { impl: true })); const id = s.circs[0].id, all = receivers('under@gov:dma', ['gov:dma'])
    expect(all).toEqual(expect.arrayContaining(['dhead@ds:a1', 'hhead@f:mal', 'uhead@f:tun'])); expect(s.circs[0].open).toEqual(all)
    s = run(as('uhead@f:tun', s), { t: 'circOp', id, op: 'got' }); expect([owes(s.circs[0], 'uhead@f:tun'), s.circs[0].open.length]).toEqual(['done', all.length - 1])
    s = run(s, { t: 'circOp', id, op: 'done' }); expect(owes(s.circs[0], 'uhead@f:tun')).toBeNull(); sound(s)
  })
  it('go up as a draft from whoever may not issue, and replace an earlier one', () => {
    let s = run(as('dhead@ds:a1'), draft(['ds:a1'])); const id = s.circs[0].id; expect([s.circs[0].st, s.circs[0].to, s.circs[0].no]).toEqual(['up', 'under@gov:dma', null])
    s = run(as('under@gov:dma', s), { t: 'circOp', id, op: 'ok' }); expect([s.circs[0].st, !!s.circs[0].no]).toEqual(['live', true])
    s = run(s, draft(['gov:dma'], { replaces: id })); expect(s.circs.find((c) => c.id === id)!.st).toBe('ended'); sound(s)
  })
  it('remind late units by themselves, once', () => { const s = reduce(run(as('under@gov:dma'), draft(['gov:dma'])), { t: 'clearStop' }, T0 + 5 * DAY); expect(s.circs[0].warned).toBe(true) })
  it('are late only at sample places', () => { for (const c of initial('both', T0).circs) for (const r of [...c.open, ...c.undone]) expect(parse(r).place, r).toMatch(/^(ds:a|f:(mal|tun))/) })
})

describe('each level has its own authority', () => {
  const who: Record<string, LevelId> = { 'minister@top': 'minister', 'advisor@top': 'aide', 'head@n1': 'sector', 'head@n13': 'central', 'head@n57': 'general', 'head@n109': 'general', 'head@n112': 'unit', 'under@gov:dma': 'dir', 'dhead@ds:a1': 'dist', 'hhead@f:mal': 'fac', 'uhead@f:tun': 'fac', 'ward@f:mal/obgyn': 'ward', 'spec@n100': 'staff' }
  it.runIf(PROFILE === 'main')('puts every post on one level, and no two levels have the same rights', () => {
    for (const [id, k] of Object.entries(who)) expect(levelOfUser(id), id).toBe(k)
    const all = Object.values(LEVELS).map(({ name: _n, sees: _s, like: _l, circ, ...r }) => JSON.stringify([circ?.en ?? null, r])), lead = all.slice(0, 10)
    expect(new Set(lead).size).toBe(lead.length)
  })
  it('opens the national screens and the plan by level', () => {
    const see = (id: string) => { const c = capNow(as(id))!; return [opens(c, 'healthmap'), opens(c, 'plan')] }
    expect(['minister@top', 'advisor@top', 'head@n1', 'head@n57', 'under@gov:dma', 'dhead@ds:a1', 'hhead@f:mal'].map(see)).toEqual([[true, true], [true, true], [true, true], [false, true], [true, true], [false, false], [false, false]])
  })
  it('gives circulars and directives only to the levels that hold them', () => {
    expect(DEMO.lead.filter(canCirc).sort()).toEqual(['minister@top', 'head@n5', 'head@n1', 'head@n13', 'under@gov:dma', 'hhead@f:mal', 'uhead@f:tun'].filter((x) => rightsOf(x).circ).sort())
    const send = (id: string) => { const s = as(id), c = capNow(s)!; return may(s, c, { t: 'ordNew', from: c.body, text: 'x', to: ['x-1'] } as Action) }
    expect(['head@n1', 'under@gov:dma', 'dhead@ds:a1', 'hhead@f:mal', 'advisor@top'].map(send)).toEqual([true, true, true, false, false])
  })
  it('stops a final approval above the limit of the post, and names who can give it', () => {
    let s = as('spec@n100'); s = { ...s, role: 'emp' }; s = run(s, { t: 'txStart', type: 'purchase', p: { title: 'أجهزة توضيحية', amount: LIMITS.head * 0.6, vendor: 'v', line: 'ln17', buy: 'b6', qty: 5 } } as Action); const t = s.tx.find((x) => x.title === 'أجهزة توضيحية')!
    expect(t.steps[0].verb).toBe('approve')
    const low = run(as('uhead@f:tun', s), { t: 'txAct', id: t.id, op: 'ok', p: {} } as Action); expect([low.stop?.control, low.tx.find((x) => x.id === t.id)!.at]).toEqual(['limit', 0])
    const up = as(low.pass!, low); expect(overLimit(up, capNow(up)!, { t: 'txAct', id: t.id, op: 'ok', p: {} } as Action)).toBeNull()
    expect(run(up, { t: 'txAct', id: t.id, op: 'ok', p: {} } as Action).tx.find((x) => x.id === t.id)!.at).toBe(1)
  })
  it('lets nobody without a leading post give a leading approval', () => { for (const id of DEMO_ALL) { const s = as(id), c = capNow(s)!; if (!c.lead) for (const t of s.tx) if (t.status === 'open' && t.steps[t.at].verb === 'approve' && ['head', 'sector', 'minister'].includes(t.steps[t.at].role)) expect(may(s, c, { t: 'txAct', id: t.id, op: 'ok', p: {} } as Action), `${id} ${t.id}`).toBe(false) } })
})
