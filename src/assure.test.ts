import { beforeAll, describe, expect, it } from 'vitest'
import { ACTS, may } from './access'
import { capOf } from './accounts'
import { auditor, findsBy, itemState, lateFinds, planOf, scoreOf } from './assure'
import { REPORTS, TYPES } from './catalog'
import { CONTROLS } from './controls'
import { reduce } from './engine'
import { start } from './flow'
import { dep } from './org'
import { loadRef } from './ref'
import { initial, type Action, type State } from './state'

const T = Date.now(), DAY = 86_400_000, fresh = () => initial('both', T), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T), s), as = (id: string, s = fresh()) => reduce(s, { t: 'sign', id }, T)
beforeAll(async () => { await loadRef() })

describe('independent oversight', () => {
  it('leaves no control in the hands of internal audit, and no report addressed to it', () => {
    expect(CONTROLS.filter((c) => c.owner.ar === dep(28).ar).map((c) => c.id)).toEqual([]); expect(REPORTS.filter((r) => r.to === 'audit')).toEqual([]); expect(CONTROLS).toHaveLength(52)
  })
  it('audit accounts of any rank cannot approve, pay, publish or edit', () => {
    const s = fresh(), OK = ['openFile', 'drawSample', 'caseResult', 'audStart', 'flowAdvise', 'revDoc', 'revFind', 'revClose', 'letterNew', 'letterOp', 'letterEdit', 'circOp', 'qualNew', 'hrAsk', 'reqOp', 'ordOp']
    for (const id of [auditor(1), auditor(2), 'head@n28', 'spec@n28']) {
      const c = capOf(s, id)
      for (const t of Object.keys(ACTS) as Action['t'][]) if (ACTS[t] !== 'all' && !OK.includes(t)) expect(may(s, c, { t } as Action), `${id} ${t}`).toBe(false)
      for (const t of ['circOp', 'reqOp', 'ordOp'] as const) expect(may(s, c, { t, op: 'ok', as: 'n28' } as unknown as Action), `${id} ${t}`).toBe(false)
      for (const type of TYPES) for (const at of type.steps.keys()) {
        if (type.steps[at].verb === 'check') continue
        const x = start(type, type.side === 'patient' ? 'citizen' : 'emp', { title: 'x', amount: 500 }, [], 'zz', 'N', T, s); if ('control' in x) continue
        expect(may({ ...s, tx: [{ ...x, at, steps: type.steps }] }, c, { t: 'txAct', id: 'zz', op: 'ok' } as Action), `${id} ${type.id} ${at}`).toBe(false)
      }
    }
  })
  it('publishes a workflow after legal affairs, whatever audit advises', () => {
    const type = 'purchase', s = run(as('head@n101'), { t: 'flowSubmit', type }); expect(s.stop).toBeNull()
    const adv = run(as('auditor@n28', s), { t: 'flowAdvise', type, note: 'x' }); expect([adv.flows[type].status, adv.advice.length]).toEqual(['review', s.advice.length + 1])
    expect(run(adv, { t: 'flowReview', type, ok: true, note: '' }).stop?.control).toBe('access'); expect(run(as('head@n101', adv), { t: 'flowPublish', type }).stop?.control).toBe('sod')
    const ok = run(as('spec@n29', adv), { t: 'flowReview', type, ok: true, note: '' }); expect(run(ok, { t: 'flowPublish', type }).stop?.control).toBe('access'); expect(run(as('head@n101', ok), { t: 'flowPublish', type }).flows[type].status).toBe('approved')
  })
  it('keeps an adviser away from that workflow for 12 months', () => {
    const s = as('auditor@n28'), a = (who: 1 | 2): Action => ({ t: 'audStart', id: 'u1', who })
    expect(run(s, a(1)).stop?.control).toBe('audit'); const y = run(s, a(2)); expect([y.stop, y.reviews[0].dept, itemState(y, y.audits[0])]).toEqual([null, 'n101', 'running'])
    expect(reduce(fresh(), a(1), T + 400 * DAY).stop).toBeNull()
  })
  it('orders the plan by risk, shows late recommendations, and keeps a rejected finding visible', () => {
    const s = fresh(), xs = planOf(s).map((x) => scoreOf(s.risks.find((r) => r.id === x.risk)!)); expect(xs).toEqual([...xs].sort((a, b) => b - a)); expect(lateFinds(findsBy(s, 'n28'), T).map((x) => x.f.id)).toEqual(['fds4'])
    const no = (why: string): State => run(s, { t: 'revReject', id: 'rvs1', find: 'fds1', why }); expect(no('').stop?.control).toBe('reason'); expect(no('سبب').reviews[0].finds[0]).toMatchObject({ st: 'rejected', against: { why: 'سبب' } })
  })
  it('raises the linked risk when a control test fails', () => {
    const s = fresh(), at = (y: State) => y.risks.find((r) => r.control === 'split')!.like; expect(at(run(s, { t: 'ctlTest', id: 'split', ok: true }))).toBe(at(s)); expect(at(run(s, { t: 'ctlTest', id: 'split', ok: false }))).toBe(at(s) + 1)
  })
  it('gives an outside body a read-only file for one review, until a date, with a log', () => {
    const g = (rev: string, days = 7): State => run(fresh(), { t: 'passGive', rev, days }), s = g('rvs1'), id = s.passes[0].id
    expect(g('rvs3').passes).toEqual([]); expect(g('rvs1', 90).stop?.control).toBe('deadline'); expect(run(s, { t: 'passOpen', id }).passes[0].seen).toHaveLength(1)
    expect(reduce(s, { t: 'passOpen', id }, T + 8 * DAY).stop?.control).toBe('access'); expect(run(as('auditor@n28'), { t: 'passGive', rev: 'rvs1', days: 7 }).stop?.control).toBe('access')
  })
})
