import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { angle, count, EXERCISES, figure, measure, startCount } from './pose'
import { initial } from './state'

const run = (id: string, degs: number[]) => degs.reduce((s, d) => count(s, d, EXERCISES.find((e) => e.id === id)!), startCount())

describe('joint tracking', () => {
  it('measures angles, also on a wide picture', () => {
    expect(angle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90)
    expect(angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 })).toBeCloseTo(180)
    expect(angle({ x: 1, y: 2 }, { x: 0, y: 0 }, { x: 1, y: 0 }, 2)).toBeCloseTo(45)
    expect(angle({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBe(0)
  })
  it('gives no number when a joint is hidden', () => {
    const p = figure('knee', 120, 'left')
    expect(measure(p, [23, 25, 27])).toBeCloseTo(120)
    expect(measure(p, [24, 26, 28])).toBeNull()
    p[27] = { ...p[27], visibility: 0.2 }
    expect(measure(p, [23, 25, 27])).toBeNull()
  })
  it('counts full movements only', () => {
    expect(run('knee', [90, 130, 160, 130, 90, 170, 90]).reps).toBe(2)
    expect(run('knee', [90, 140, 90, 140, 90]).reps).toBe(0)
    expect(run('knee', [170, 90]).reps).toBe(0) // began in the middle of a movement
    expect(run('knee', [90, 160, 150, 160, 90]).reps).toBe(1) // shaking at the top
  })
  it('works for a closing joint too', () => {
    const s = run('elbow', [160, 100, 50, 100, 160])
    expect([s.reps, s.best]).toEqual([1, 50])
  })
  it.each(EXERCISES.flatMap((e) => (['right', 'left'] as const).map((side) => [e.id, side] as const)))('the demo figure shows the true angle: %s %s', (id, side) => {
    const e = EXERCISES.find((x) => x.id === id)!
    for (const d of [60, 100, 160]) expect(measure(figure(id, d, side), e[side])).toBeCloseTo(d)
  })
  it('strong pain alerts the doctor; mild pain does not', () => {
    const p = (pain: number) => reduce(initial(), { t: 'physioSave', pid: 'p4', ex: 'knee', side: 'right', reps: 8, best: 140, pain, real: false })
    expect(p(6).alerts.length).toBe(initial().alerts.length)
    const s = p(7)
    expect(s.alerts.length).toBe(initial().alerts.length + 1)
    expect([s.sessions.at(-1)!.best, s.alerts[0].level]).toEqual([140, 'yellow'])
  })
})
