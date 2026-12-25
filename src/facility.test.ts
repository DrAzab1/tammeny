import { describe, expect, it } from 'vitest'
import { capNow, capOf } from './accounts'
import { opens } from './access'
import { reduce } from './engine'
import { accAt, codeOf, dealAt, dueBy, good, licAt, openViols, publicOf, schedule, sitesOf, violTx } from './facility'
import { holder } from './flow'
import { itemsFor } from './profile/main/facility'
import { isSample } from './places'
import { inView } from './screensSites'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), DAY = 86_400_000, F = (h: string) => ({ file: { name: 'محضر', hash: h }, coi: 'none' as const })
const run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s), fresh = () => initial('both', T0)
const marks = (bad: string[] = []) => itemsFor('hospital').map((i) => ({ item: i.id, ok: !bad.includes(i.id), proof: 'x' }))
const visit = (bad: string[] = [], sign: string | null = 'مدير'): Action => ({ t: 'siteVisit', site: 'pv1', marks: marks(bad), sign, coi: 'none' })
const ok = (id: string, p = {}): Action => ({ t: 'txAct', id, op: 'ok', p })

describe('path A: a private facility from the first request to the first claim', () => {
  it('goes from the syndicate to the governor, and only then has a licence', () => {
    let s = run(fresh(), 'owner@p:pv2', { t: 'txStart', type: 'licclinic', p: { title: 'عيادة' } }); const id = s.tx.find((x) => x.title === 'عيادة')!.id, at = () => s.tx.find((x) => x.id === id)!
    expect(licAt(s, 'pv2', T0).st).toBe('none')
    s = run(s, 'ssites@b:synd', ok(id), 'examiner@gov:dma'); s = run(s, capNow(s) ? 'pcare@gov:dma' : 'pcare@gov:dma', ok(id)); expect([s.stop, at().at]).toEqual([null, 2])
    s = run(s, 'inspector@gov:dma', ok(id, F('v1'))); expect(holder(at())).toBe('governor')
    s = run(s, 'governor@gov:dma', ok(id, { data: { until: '2031-01-01' } }), 'head@n42', ok(id)); expect([s.stop, at().status]).toEqual([null, 'done'])
    expect([licAt(s, 'pv2', T0).st, licAt(s, 'pv2', T0).ev?.to]).toEqual(['valid', Date.parse('2031-01-01')])
    s = run(s, 'pvmgr@p:pv1'); expect(good(accAt(s, 'pv2', T0))).toBe(false) // licensed is not accredited
  })
  it('writes no end date when the decision does not state one', () => { expect(licAt(fresh(), 'pv1', T0).ev!.to).toBeUndefined() })
  it('accredits, contracts and pays in that order', () => {
    let s = run(fresh(), 'hhead@f:del', { t: 'txStart', type: 'contract', p: { title: 'تعاقد', fac: 'del' } }); const id = s.tx.find((x) => x.title === 'تعاقد')!.id
    s = run(s, 'ucontract@b:uhia', ok(id)); expect([s.stop?.control, s.tx.find((x) => x.id === id)!.at]).toEqual(['accfirst', 0])
    s = run(s, 'assessor@b:acc', { t: 'txStart', type: 'accdecide', p: { title: 'قرار', on: 'site:del' } }); const a = s.tx.find((x) => x.title === 'قرار')!.id
    s = run(s, 'ahigh@b:acc', ok(a, { data: { result: 'full' } }), 'aexec@b:acc', ok(a)); expect([s.stop, accAt(s, 'del', T0).st]).toEqual([null, 'valid'])
    expect(codeOf(accAt(s, 'del', T0).ev!)).toMatch(/^AC-[0-9A-Z]{6}$/)
    s = run(s, 'ucontract@b:uhia', ok(id)); expect([s.stop, s.tx.find((x) => x.id === id)!.at]).toEqual([null, 1])
  })
  it('sends a suspension to the insurer, and treatment under way goes on', () => {
    let s = run(fresh(), 'afollow@b:acc', { t: 'txStart', type: 'accfollow', p: { title: 'إيقاف', on: 'site:mal' } }); const id = s.tx.find((x) => x.title === 'إيقاف')!.id
    s = run(s, 'bodyhead@b:acc'); expect(good(accAt(s, 'mal', T0))).toBe(true)
    s = run(s, 'afollow@b:acc', ok(id), 'ahigh@b:acc', ok(id)); expect(holder(s.tx.find((x) => x.id === id)!)).toBe('b_ucontract')
    s = run(s, 'ucontract@b:uhia', ok(id)); expect([accAt(s, 'mal', T0).st, dealAt(s, 'mal', T0).st]).toEqual(['stopped', 'valid'])
  })
})
describe('inspection on the phone', () => {
  it('records every item with evidence, and opens a request for what failed', () => {
    const bad = run(fresh(), 'inspector@gov:dma', { ...(visit() as object), marks: [{ item: 'fire', ok: true }] } as Action); expect(bad.stop?.control).toBe('evidence')
    const s = run(fresh(), 'inspector@gov:dma', visit(['fire'])), v = s.viols.at(-1)!; expect([s.stop, v.item, violTx(s, v)!.due - v.told!]).toEqual([null, 'fire', 30 * DAY])
  })
  it('waits on the device with no network, then goes by itself', () => {
    const off = run(fresh(), { t: 'sim', patch: { online: false } }, 'inspector@gov:dma', visit(['fire'])); expect([off.siteVisits.at(-1)!.sent, off.viols.length]).toEqual([false, fresh().viols.length])
    const on = run(off, { t: 'sim', patch: { online: true } }); expect([on.siteVisits.at(-1)!.sent, on.viols.length]).toEqual([true, fresh().viols.length + 1])
  })
  it('starts the deadline only after proof of notice', () => {
    let s = run(fresh(), 'inspector@gov:dma', visit(['fire'], null)); const v = s.viols.at(-1)!; expect([v.told, v.tx]).toEqual([undefined, undefined])
    s = run(s, { t: 'violTold', id: v.id, proof: ' ' }); expect(s.stop?.control).toBe('viol')
    s = run(s, { t: 'violTold', id: v.id, proof: 'خطاب 12' }); expect(violTx(s, s.viols.at(-1)!)?.type).toBe('violation')
  })
  it('closes a violation with proof, a second inspector and the governor', () => {
    let s = run(fresh(), 'inspector@gov:dma', visit(['fire'])); const v = s.viols.at(-1)!, id = v.tx!, end = () => s.viols.find((y) => y.id === v.id)!.end
    s = run(s, 'pvmgr@p:pv1', ok(id)); expect(s.stop?.control).toBe('viol')
    s = run(s, 'pvmgr@p:pv1', ok(id, F('fix')), 'inspector@gov:dma', ok(id, F('re'))); expect(s.stop).not.toBeNull()
    s = run(s, 'pcare@gov:dma', ok(id, F('re'))); expect([s.stop, s.siteVisits.at(-1)!.viol, end()]).toEqual([null, v.id, undefined])
    s = run(s, 'governor@gov:dma', ok(id)); expect([s.stop, end()]).toEqual([null, T0])
    s = run(s, 'pcare@gov:dma', { t: 'violPub', id: v.id }); expect([s.stop?.control, publicOf(s, 'pv1', T0).viols.length]).toEqual(['publish', 0])
    s = reduce(s, { t: 'violPub', id: v.id }, T0 + 16 * DAY); expect([s.stop, publicOf(s, 'pv1', T0).viols.length]).toEqual([null, 1])
  })
  it('plans every facility within a year, the riskiest first', () => {
    const s = fresh(), xs = schedule(s, 'dma', T0); expect(xs[0].id).toBe('pv1'); expect(xs.every((x, i) => !i || xs[i - 1].risk >= x.risk)).toBe(true)
    const a = run(s, 'inspector@gov:dma', { t: 'visitPlan', site: 'pv6', at: dueBy(s, 'pv6')! + DAY }), b = run(s, 'inspector@gov:dma', { t: 'visitPlan', site: 'pv6', at: T0 + DAY }); expect([a.stop?.control, b.stop, b.siteDates.pv6]).toEqual(['yearly', null, T0 + DAY])
  })
  it('keeps an inspector to the own governorate, and to private facilities', () => {
    for (const site of ['pv7', 'mal']) expect(run(fresh(), 'inspector@gov:dma', { ...(visit() as object), site } as Action).stop?.control, site).toBe('access')
  })
  it('links a violation to the renewal only when the decision maker opens the setting', () => {
    let s = run(fresh(), 'pvmgr@p:pv1', { t: 'txStart', type: 'renew', p: { title: 'تجديد' } }); const id = s.tx.find((x) => x.title === 'تجديد')!.id
    s = { ...s, tx: s.tx.map((x) => (x.id === id ? { ...x, at: 2 } : x)) }; expect([s.siteOpts.renew, openViols(s, 'pv1').length]).toEqual([false, 1])
    expect(run(s, 'governor@gov:dma', ok(id)).stop).toBeNull()
    expect(run(s, 'pcare@gov:dma', { t: 'siteOpt', k: 'renew', on: true }).siteOpts.renew).toBe(false)
    expect(run(s, 'minister@top', { t: 'siteOpt', k: 'renew', on: true }, 'governor@gov:dma', ok(id)).stop?.control).toBe('viol')
  })
})
describe('who sees what', () => {
  it('shows each body its own facilities', () => {
    const s = fresh(), n = (id: string) => sitesOf(s).filter((x) => inView(s, capOf(s, id), x)).map((x) => x.id)
    expect(n('owner@p:pv2')).toEqual(['pv2']); expect(n('dinspect@b:drug')).toEqual(['pv6']); expect(n('ucontract@b:uhia').sort()).toEqual(['del', 'mal', 'pv1', 'tun']); expect(n('inspector@gov:dma').every((x) => sitesOf(s).find((y) => y.id === x)!.gov === 'dma')).toBe(true)
    expect(opens(capOf(s, 'pt:p1'), 'sites')).toBe(false); expect(opens(null, 'find')).toBe(true)
  })
  it('holds sample facilities only, never a real one', () => { const s = fresh(); for (const x of sitesOf(s)) expect(isSample(x.gov), x.id).toBe(true); for (const e of [...s.siteEvs, ...s.siteVisits]) expect(sitesOf(s).some((x) => x.id === e.site), e.site).toBe(true) })
  it('hides a decision under appeal from the public', () => {
    let s = run(fresh(), 'hhead@f:del', { t: 'txStart', type: 'accappeal', p: { title: 'تظلم', fac: 'mal' } }); s = { ...s, tx: s.tx.map((x) => (x.title === 'تظلم' ? { ...x, fac: 'mal', unit: undefined } : x)) }
    expect([accAt(s, 'mal', T0).st, publicOf(s, 'mal', T0).acc.st]).toEqual(['valid', 'none'])
  })
  it('refuses an assessor with a link, and accepts another', () => {
    let s = run(fresh(), 'areg@b:acc', { t: 'txStart', type: 'accvisit', p: { title: 'زيارة', on: 'site:tun' } }); const id = s.tx.find((x) => x.title === 'زيارة')!.id
    expect(run(s, 'acoord@b:acc', ok(id, { data: { assessor: 'as1' } })).stop?.control).toBe('assessor')
    s = run(s, 'acoord@b:acc', ok(id)); expect([s.stop, s.tx.find((x) => x.id === id)!.data!.assessor]).toEqual([null, 'as2'])
  })
})
