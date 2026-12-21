import { describe, expect, it } from 'vitest'
import { TYPES, typeOf } from './catalog'
import { reduce } from './engine'
import { flowProblems, parseStep } from './flow'
import { initial } from './state'

describe('department workflows', () => {
  it('every draft shipped with the model passes the controls', () => {
    const bad = TYPES.map((t) => [t.id, flowProblems(t, t.steps).map((p) => p.msg.en)] as const).filter(([, p]) => p.length)
    expect(bad).toEqual([])
  })
  it('catches a workflow that breaks the controls', () => {
    const buy = TYPES.find((t) => t.invoice && t.side === 'staff')!
    expect(flowProblems(buy, [parseStep('pay.pay.2')]).map((p) => p.control)).toEqual(expect.arrayContaining(['sod', 'evidence']))
    expect(flowProblems(buy, [parseStep('audit.approve.2')]).map((p) => p.control)).toContain('access')
  })
  it('edit, review, publish: new requests follow the published version', () => {
    const type = TYPES.find((t) => t.side === 'staff' && !t.money)!, steps = [...type.steps, parseStep('legal.check.3')]
    let s = reduce(initial(), { t: 'flowPublish', type: type.id })
    expect(s.stop?.control).toBe('sod')
    s = reduce(s, { t: 'flowSave', type: type.id, steps })
    s = reduce(s, { t: 'flowSubmit', type: type.id })
    expect(s.flows[type.id].status).toBe('review')
    expect(reduce(s, { t: 'flowSave', type: type.id, steps: type.steps }).stop?.control).toBe('access')
    expect(reduce(s, { t: 'flowReview', type: type.id, ok: false, note: '' }).stop?.control).toBe('reason')
    s = reduce(s, { t: 'flowReview', type: type.id, ok: true, note: '' })
    s = reduce(s, { t: 'flowPublish', type: type.id })
    expect(s.flows[type.id]).toMatchObject({ status: 'approved', v: 1 })
    expect(s.flows[type.id].live).toHaveLength(typeOf(type.id).steps.length + 1)
  })
  it('a returned workflow keeps its reason and can be edited again', () => {
    const type = TYPES.find((t) => t.side === 'staff')!
    let s = reduce(initial(), { t: 'flowSubmit', type: type.id })
    s = reduce(s, { t: 'flowReview', type: type.id, ok: false, note: 'أضيفوا مراجعة قانونية' })
    expect(s.flows[type.id]).toMatchObject({ status: 'returned', note: 'أضيفوا مراجعة قانونية' })
    expect(reduce(s, { t: 'flowSave', type: type.id, steps: type.steps }).flows[type.id].status).toBe('draft')
  })
})
