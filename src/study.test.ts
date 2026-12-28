import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { PROFILE } from './profile/id'
import { DATASETS } from './profile/main/research'
import { REPORT_STORIES } from './profile/sample/stories3'
import { SAID_NO, rowOf } from './profile/sample/cohort'
import { initial, type Action, type State } from './state'
import { aboutHow, copyOf, haltOf, outWrong, silent, studiesWith, tableOf, trialOf, varOf, type Spec } from './study'
import { OPENS, typesOf } from './catalog'

const now = Date.now(), run = (s: State, ...as: Action[]) => as.reduce((t, a) => reduce(t, a, now), s), as = (id: string): Action => ({ t: 'sign', id })
const upto = (id: string, n: number, s = initial('both', now)) => run(s, ...REPORT_STORIES.find((x) => x.id === id)!.steps.slice(0, n).flatMap((x) => x.run))
const spec = (p: Spec): Action => ({ t: 'rsOut', id: '@', spec: p })

describe.runIf(PROFILE === 'main')('research on platform data', () => {
  it('walks from a question to a published result, and refuses the table with four people', () => {
    const s = upto('thesis', 7), x = s.rs.list[0]
    expect(x.outs[0].st).toBe('no'); expect(x.outs[0].why).toContain('4')
    expect(tableOf(x, { kind: 'cross', a: 'age', b: 'reg' }).rows.flatMap((r) => r.n)).toContain(4)
    const e = upto('thesis', 9), y = e.rs.list[0]
    expect(y.st).toBe('done'); expect(y.outs.filter((o) => o.st === 'ok')).toHaveLength(2); expect(e.stop).toBeNull()
  })
  it('opens one page for the five old services', () => {
    expect(Object.keys(OPENS)).toHaveLength(5)
    const s = run(initial('both', now), as('resco@f:mal'))
    for (const id of Object.keys(OPENS)) { expect(typesOf(s).some((t) => t.id === id)).toBe(false); expect(run(s, { t: 'txStart', type: id, p: {} } as Action).screen).toBe('study') }
  })
  it('gives a copy with no direct field, no small group, and nobody who said no', () => {
    const a = run(upto('thesis', 5, run(initial('both', now), as('pt:p1'), { t: 'rsNo', on: true })), as('spec@n97'), { t: 'rsCopy', id: '@' }), x = a.rs.list[0], xs = copyOf(x)
    expect(x.copy!.left).toEqual(expect.arrayContaining([...SAID_NO, rowOf('p1')])); expect(xs).toHaveLength(2000 - x.copy!.left.length)
    expect(Object.keys(xs[0]).sort()).toEqual(['age', 'code', 'drug', 'reg', 'sex', 'sys']); expect(new Set(xs.map((r) => r.code)).size).toBe(xs.length)
    for (const vars of [['age', 'sex'], ['age', 'sex', 'gov'], ['age', 'sex', 'gov', 'ds', 'job']] as const) {
      const z = run(upto('thesis', 1), as('uresearch@b:univ')), id = z.rs.list[0].id, t = run({ ...z, rs: { ...z.rs, list: z.rs.list.map((q) => (q.id === id ? { ...q, st: 'prepare' as const, ok: { irb: { no: '1', until: now + 9e9, by: '', ts: now }, waive: { no: '1', until: now + 9e9, by: '', ts: now }, dpc: { no: '1', until: now + 9e9, by: '', ts: now } }, vars: vars.map((v) => ({ id: v, why: 'لازم' })) } : q)) } }, as('spec@n97'), { t: 'rsCopy', id: '@' })
      const by = new Map<string, number>(); for (const r of copyOf(t.rs.list[0])) { const k = `${r.age}|${r.sex}|${r.gov}|${r.ds}|${r.job}`; by.set(k, (by.get(k) ?? 0) + 1) }
      expect(Math.min(...by.values())).toBeGreaterThanOrEqual(10)
    }
  })
  it('stops everything that must not happen', () => {
    const open = run(upto('thesis', 6), as('uresearch@b:univ')), no = (s: State, ...a: Action[]) => { const t = run(s, ...a); expect(t.stop, JSON.stringify(a)).not.toBeNull(); return t }
    no(open, { t: 'rsVar', id: '@', v: 'job', why: 'لازم للسؤال' }); no(open, { t: 'rsAgainFor', id: '@', q: 'x' }); no(open, { t: 'rsRows', id: '@' }); no(open, { t: 'rsAbroad', id: '@' }); no(open, spec({ kind: 'one', a: 'job' }))
    const sent = run(open, spec({ kind: 'cross', a: 'age', b: 'reg' }))
    no(sent, as('outcheck@n97'), { t: 'rsJudge', id: '@', out: '@', ok: true }); no(sent, as('spec@n97'), { t: 'rsJudge', id: '@', out: '@', ok: true }); no(sent, as('uresearch@b:univ'), { t: 'rsPub', id: '@', plain: 'نتيجة واضحة للناس', advice: 'تجربة' })
    no(upto('thesis', 5), as('spec@n97'), { t: 'rsCopy', id: '@' }, { t: 'rsSecond', id: '@' })
    const old = open.rs.list.find((x) => x.id === 'ST-04')!; expect(haltOf(old, now)).not.toBeNull(); no(open, { t: 'rsOut', id: 'ST-04', spec: { kind: 'one', a: 'sex' } })
    no(run(open, { t: 'rsLeave', id: '@' }), spec({ kind: 'one', a: 'sex' }))
  })
  it('will not let two tables be subtracted', () => {
    const s = run(upto('thesis', 6), as('uresearch@b:univ'), spec({ kind: 'one', a: 'sex' }), as('outcheck@n97'), { t: 'rsJudge', id: '@', out: '@', ok: true }), x = s.rs.list[0], near = { ...x, copy: { ...x.copy!, no: 'other', left: [...x.copy!.left, 20, 21, 22] } }
    expect(outWrong(x, { kind: 'one', a: 'sex' }).length).toBe(0)
    expect(outWrong({ ...near, outs: near.outs }, { kind: 'one', a: 'sex', only: ['reg', 'yes'] }).length).toBe(0)
    const t = tableOf(x, { kind: 'one', a: 'age' }); expect(t.rows.reduce((n, r) => n + r.n[0], 0)).toBe(t.all)
  })
  it('matches a mean and an interval worked out by hand', () => {
    const x = upto('thesis', 6).rs.list[0], r = tableOf(x, { kind: 'diff', a: 'sys', b: 'reg' }).diff!, g = (k: string) => copyOf(x).filter((y) => y.reg === k).map((y) => Number(y.sys)), m = (y: number[]) => y.reduce((a, b) => a + b) / y.length
    expect(r.d).toBeCloseTo(m(g('yes')) - m(g('no')), 8); expect(r.lo).toBeLessThan(r.d); expect(r.hi).toBeLessThan(0)
    const t = trialOf(); expect(t.d).toBeCloseTo((484 - 406) / 6.2 - (414 - 402) / 6.1, 6); expect(t.lo).toBeGreaterThan(0)
  })
  it('rounds the number of people and hides the small ones', () => {
    const s = initial('both', now); expect(aboutHow(s, { cond: 'bp' })! % 10).toBe(0); expect(aboutHow(s, { age: 'f', reg: 'no' })).toBeNull()
    expect(DATASETS).toHaveLength(13); expect(DATASETS.filter((d) => d.rows).every((d) => ['visits', 'measure', 'drugs'].includes(d.id))).toBe(true); expect(varOf('age').wide).toBeTruthy()
  })
})
describe.runIf(PROFILE === 'main')('from a study to the person and the decision', () => {
  it('ends with a decision taken from the comparison, never before the measure', () => {
    const s = upto('reminder', 5); expect(s.rs.list[0].reply!.res).toBe('try'); expect(s.rs.list[0].trial!.end!.ok).toBe(true); expect(upto('reminder', 3).rs.look).toBe(s.rs.list[0].id); expect(s.stop).toBeNull()
    expect(run(upto('reminder', 2), { t: 'rsRule', id: '@', ok: true, why: 'سبب واضح' }).stop).not.toBeNull()
    expect(run(upto('reminder', 1), as('head@n55'), { t: 'rsReply', id: '@', res: 'take', why: 'سبب واضح' }).stop).not.toBeNull()
  })
  it('lets only the person choose, for the next studies only, and keeps invitations off', () => {
    const s = run(initial('both', now), as('pt:p1')), was = studiesWith(s, 'p1').length; expect(was).toBeGreaterThan(0); expect(s.rs.ask).toEqual([])
    const t = run(s, { t: 'rsNo', on: true }); expect(t.rs.no).toEqual(['p1']); expect(studiesWith(t, 'p1')).toHaveLength(was); expect(run(t, { t: 'rsNo', on: false }).rs.no).toEqual([])
    expect(run(s, as('minister@top'), { t: 'rsNo', on: true }).rs.no).toEqual([])
  })
  it('keeps refused and unpublished studies in the register', () => { const xs = initial('both', now).rs.list; expect(xs.some((x) => x.st === 'refused' && x.why)).toBe(true); expect(xs.some((x) => silent(x, now))).toBe(true) })
})
