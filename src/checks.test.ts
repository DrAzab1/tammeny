import { describe, expect, it } from 'vitest'
import { allHits, AUDIT_HEAD, CHECKS, falseShare, hitsOf, riskOf, sampleOf, type CkCase } from './checks'
import { reduce } from './engine'
import { opens } from './access'
import { capOf } from './accounts'
import { BOOKS } from './profile/sample/books'
import { initial, type Action, type State } from './state'

const T0 = Date.now(), base = initial('both', T0), MAIN = import.meta.env.VITE_PROFILE !== 'second', on = (s: State, a: Action) => reduce(s, a, T0), as = (id: string, s = base) => on(s, { t: 'sign', id })
describe('audit checks', () => {
  it.each(CHECKS.map((c) => [c.id, c.name.en, c] as const))('%s %s finds what was planted and leaves the sound record', (id, _n, c) => {
    const got = new Set(hitsOf(base, c).flatMap((h) => h.rows)), bad = BOOKS.filter((x) => x.tag === `bad:${id}`), ok = BOOKS.filter((x) => x.tag === `ok:${id}`)
    expect(bad.length).toBeGreaterThan(0); expect(ok.length).toBeGreaterThan(0)
    expect([...got].sort()).toEqual(bad.map((x) => x.id).sort()); expect(ok.some((x) => got.has(x.id))).toBe(false)
  })
  it('has thirty checks, each with a rule in both languages', () => { expect(CHECKS).toHaveLength(30); for (const c of CHECKS) { expect(c.rule(1).ar && c.rule(1).en).toBeTruthy(); expect(new Set(hitsOf(base, c).map((h) => h.key)).size).toBe(hitsOf(base, c).length) } })
  it('names no person in any result', () => expect(allHits(base).filter((h) => /موظف|staff \d|\b2\d\d\b/.test(`${h.say.ar} ${h.say.en}`))).toEqual([]))
  it('counts money once, even when two checks raise the same record', () => { const rows = new Set(allHits(base).flatMap((h) => h.rows)); expect(riskOf(base)).toBe(BOOKS.filter((x) => rows.has(x.id)).reduce((t, x) => t + (x.amt ?? 0), 0)) })
  it('draws the same sample from the same number', () => { expect(sampleOf(CHECKS[0], 2026)).toEqual(sampleOf(CHECKS[0], 2026)); expect(sampleOf(CHECKS[0], 2026)).not.toEqual(sampleOf(CHECKS[0], 7)) })
})
describe.runIf(MAIN)('from a question to its end', () => {
  const key = hitsOf(base, CHECKS[0])[0].key, au = as('auditor@n28'), asked = on(au, { t: 'ckAsk', key, q: 'لماذا؟' }), back = on(as('hhead@f:mal', asked), { t: 'ckReply', key, text: 'طلبان لقسمين' }), note = { is: 'وضع', rule: 'معيار', cause: 'سبب', risk: 'أثر', fix: 'توصية' }
  it('refuses any change to a record by audit', () => expect(on(au, { t: 'ckEdit', id: 'buy-1' }).stop?.control).toBe('audit'))
  it('uncovers a patient code only with a reason and a time', () => { for (const [why, days] of [['', 3], ['مراجعة صرف بعد الوفاة', 0], ['مراجعة صرف بعد الوفاة', 30]] as const) expect(on(au, { t: 'ckOpen', pid: '730', why, days }).stop?.control).toBe('glass'); const s = on(au, { t: 'ckOpen', pid: '730', why: 'مراجعة صرف بعد الوفاة', days: 3 }); expect(s.stop).toBeNull(); expect(s.chk.seen[0].what.en).toContain('730') })
  it('closes nothing before the place has answered', () => { expect(on(asked, { t: 'ckClose', key, why: 'سبب كاف' }).stop?.control).toBe('evidence'); expect(on(asked, { t: 'ckNote', key, note }).stop?.control).toBe('evidence') })
  it('takes a reply only from whoever was asked', () => expect(on(as('meddir@f:mal', asked), { t: 'ckReply', key, text: 'رد من غيره' }).stop?.control).toBe('access'))
  it('does not let the writer of a finding verify it', () => { let s = on(as('auditor@n28', back), { t: 'ckNote', key, note }); s = on(as('hhead@f:mal', s), { t: 'ckDid', key, text: 'خطة شهرية' }); expect(on(as('auditor@n28', s), { t: 'ckEnd', key, ok: true }).stop?.control).toBe('verify'); expect(on(as(AUDIT_HEAD, s), { t: 'ckEnd', key, ok: true }).chk.cases[0].st).toBe('end') })
  it('changes a limit only when the head of audit approves', () => { const s = on(au, { t: 'ckLimit', ck: '1', v: 5, why: 'إنذارات كثيرة' }); expect(hitsOf(s, CHECKS[0])).toHaveLength(3); expect(on(s, { t: 'ckAllow', ck: '1' }).stop?.control).toBe('verify'); expect(hitsOf(on(as(AUDIT_HEAD, s), { t: 'ckAllow', ck: '1' }), CHECKS[0])).toHaveLength(1) })
  it('does not let an auditor review their own access', () => { const s = on(au, { t: 'ckLook', ck: '1' }); expect(on(s, { t: 'ckSeen' }).stop?.control).toBe('verify'); expect(on(as(AUDIT_HEAD, s), { t: 'ckSeen' }).chk.seen[0].ok).toBe(AUDIT_HEAD) })
  it('asks to retune a check that is wrong more than half the time', () => { const c = (key: string, st: CkCase['st']): CkCase => ({ key, ck: '1', at: 'mal', st, to: '', ask: '', ts: 0, due: 0, by: '' }), s = { ...base, chk: { ...base.chk, cases: [c('a', 'closed'), c('b', 'closed'), c('c', 'end')] } }; expect(falseShare(s, '1')).toEqual({ n: 3, wrong: 2, tune: true }) })
  it('keeps limits and results from the places being checked', () => { expect(on(as('hhead@f:mal'), { t: 'ckLook', ck: '1' }).stop?.control).toBe('access'); expect(opens(capOf(base, 'auditor@n28'), 'checks')).toBe(true) })
})
