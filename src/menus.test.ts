import { leaveOf } from './testkit'
import { describe, expect, it } from 'vitest'
import { capNow, capOf, DEMO, face } from './accounts'
import { opens } from './access'
import { headFor, mayAsk } from './duty'
import { reduce } from './engine'
import { typeOf } from './catalog'
import { payNow } from './payer'
import { needsPoints, pointsDue, pracOfAcct } from './practice'
import { menuOf } from './profile/main/roles'
import { VIEW } from './App'
import { SERVICES } from './screensGov'
import { txState } from './screensHospital'
import { initial, type State } from './state'

const T0 = Date.now(), as = (id: string): State => reduce(initial('ar', T0), { t: 'sign', id }, T0)
const all = Object.values(DEMO).flat().filter((id) => !id.startsWith('pt:') && !id.startsWith('watch@'))

describe('errors found in the review', () => {
  it('asks for points by year, and only of physicians licensed since 2021', () => {
    expect([2026, 2027, 2028, 2029, 2030, 2034].map((y) => pointsDue(Date.UTC(y, 5, 1)))).toEqual([50, 100, 150, 200, 250, 250])
    const s = initial('ar', T0), p = s.pracs.find((x) => x.job === 'doctor' && !x.accts.some((a) => a.startsWith('dentist')))!
    expect([needsPoints({ ...p, first: Date.UTC(2022, 0, 1) }), needsPoints({ ...p, first: Date.UTC(2019, 0, 1) }), needsPoints({ ...p, job: 'pharm', first: Date.UTC(2022, 0, 1) }), needsPoints({ ...p, accts: ['dentist@f:tun'], first: Date.UTC(2022, 0, 1) })]).toEqual([true, false, false, false])
  })
  it('never lists the system that pays now among those of before', () => {
    const s = initial('ar', T0)
    for (const p of s.patients) { const { live, past } = payNow(s, p.id, T0); expect(past.every((r) => r !== live && r.to! <= T0), p.id).toBe(true) }
    expect(s.patients.some((p) => payNow(s, p.id, T0).live)).toBe(true)
  })
  it('shows the review list to those who review only', () => {
    const has = (id: string) => menuOf(as(id)).some((x) => x.to === 'review' && opens(capOf(as(id), id), 'review'))
    expect([has('pharm@f:mal'), has('cpharm@f:mal'), has('hpharm@f:mal')]).toEqual([false, true, true]); expect(menuOf(as('pharm@f:mal')).some((x) => x.to === 'review')).toBe(false)
  })
  it('gives the governor an office of the governorate', () => {
    const s = as('governor@gov:dma'); expect(face(s, 'governor@gov:dma').unit.ar).toMatch(/^ديوان/); expect(face(s, 'under@gov:dma').unit.ar).not.toMatch(/^ديوان/)
  })
  it('tells the holder that a request waits for them, and others that it is in progress', () => {
    const s = as('minister@top'), x = s.tx.find((y) => y.status === 'open' && txState(s, y)[1].ar === 'ينتظر قرارك'); expect(x).toBeTruthy()
    expect(txState(as('advisor@top'), x!)[1].ar).toBe('قيد التنفيذ')
  })
  it('opens cover from the old address of insurance claims', () => { expect(VIEW['svc-claims']).toBe(VIEW.cover); expect(SERVICES.some((x) => x.to === 'svc-claims')).toBe(false) })
  it('answers an account of a body that does not exist with a message, not an empty page', () => {
    for (const id of ['bodyhead@b:none', 'nobody@top', 'areg@b:drug', 'x', 'head@n999']) { const s = as(id); expect([s.acct, s.lost, s.screen], id).toEqual([null, true, 'roles']) }
    expect(reduce(as('x'), { t: 'sign', id: 'minister@top' }, T0).lost).toBeUndefined()
  })
  it('keeps the affairs of a body inside it, and lets its head ask the Ministry', () => {
    const ask = (id: string, type: string) => { const y = reduce(as(id), { t: 'txStart', type, p: { title: 'طلب جديد', ...(type === 'leave' ? { data: leaveOf(3, T0) } : {}) } }, T0); expect(y.stop, id).toBeNull(); return y.tx.find((z) => z.owner === id && z.title === 'طلب جديد')! }
    expect([ask('areg@b:acc', 'leave').steps[0].role, ask('bodyhead@b:drug', 'leave').steps[0].role, ask('pvmgr@p:pv1', 'leave').steps[0].role, ask('bodyhead@b:drug', 'opinion').owner]).toEqual(['b_h_acc', 'minister', 'b_owner', 'bodyhead@b:drug'])
  })
})
describe('every desk reaches its own affairs', () => {
  it('lets every employee ask for leave from the desk', () => {
    for (const id of all) { const s = as(id), c = capNow(s)!, xs = menuOf(s); expect(xs.some((x) => x.name.en === 'New request') && opens(c, 'hub'), id).toBe(true); if (c.kind === 'minister' || id.startsWith('owner@')) continue; expect(mayAsk(c, typeOf('leave')), id).toBe(true); const y = reduce(s, { t: 'txStart', type: 'leave', p: { title: 'إجازة 3 أيام', data: leaveOf(3, T0) } }, T0), x = y.tx.find((z) => z.owner === id && z.type === 'leave' && z.title === 'إجازة 3 أيام'); expect([y.stop, x?.owner, !!x && !!headFor(x)], id).toEqual([null, id, true]) }
  })
  it('lets every licensed practitioner reach the licence', () => {
    for (const id of all) { const s = as(id), c = capNow(s)!; if (!['doctor', 'nurse', 'pharm', 'lab', 'rad', 'allied', 'visitor'].includes(c.kind)) continue; expect(menuOf(s).some((x) => x.to === 'pracs') && opens(c, 'pracs'), id).toBe(true) }
    expect(pracOfAcct(initial('ar', T0), 'famdoc@f:tun')).toBeTruthy()
  })
  it('opens the pages that had no way in', () => {
    const has = (id: string, to: string) => menuOf(as(id)).some((x) => x.to === to) && opens(capOf(as(id), id), to as never)
    for (const [id, to] of [['pt:p1', 'payer'], ['pt:p1', 'liab'], ['dshort@b:drug', 'track'], ['pstore@b:proc', 'track'], ['bcall@b:amb', 'amb'], ['owner@p:pv2', 'track'], ['minister@top', 'now'], ['minister@top', 'staff'], ['minister@top', 'tree'], ['visitor@f:tun', 'letters']]) expect(has(id, to), `${id} ${to}`).toBe(true)
  })
})
