import { describe, expect, it } from 'vitest'
import { firstBroken, sealAll } from './chain'
import { reduce } from './engine'
import { finalLevel, vitalsLevel } from './rules'
import { initial, type Action, type State } from './state'

const rows = ['a', 'b', 'c', 'd'].map((what, i) => ({ ts: 1000 + i, who: 'x', what }))
const run = (s: State, ...a: Action[]) => a.reduce((x, y) => reduce(x, y), s)
const visit = (pid: string, reading: 'green' | 'yellow' | 'red'): State =>
  run(initial(), { t: 'sim', patch: { reading } }, { t: 'loginPw', ok: true }, { t: 'loginFace', ok: true }, { t: 'openVisit', pid }, { t: 'verified', method: 'face' }, { t: 'measure' })

describe('sealed log', () => {
  it('accepts an untouched or empty log', async () => {
    expect(await firstBroken(await sealAll(rows))).toBe(-1)
    expect(await firstBroken([])).toBe(-1)
  })
  it('finds an edited row, a deleted row, and an edit with a forged seal', async () => {
    const s = await sealAll(rows), forged = await sealAll([rows[0], { ...rows[1], what: 'z' }])
    expect(await firstBroken(s.map((r, i) => (i === 2 ? { ...r, who: 'y' } : r)))).toBe(2)
    expect(await firstBroken(s.filter((_, i) => i !== 1))).toBe(1)
    expect(await firstBroken([s[0], forged[1], s[2], s[3]])).toBe(2)
  })
})

describe('safety of the visit', () => {
  it('uses stricter limits in pregnancy', () => {
    const v = { sys: 162, dia: 100, glu: 110, ox: 98 }
    expect([vitalsLevel(v), vitalsLevel(v, true)]).toEqual(['yellow', 'red'])
    expect(vitalsLevel({ ...v, sys: 142, dia: 91 }, true)).toBe('yellow')
    const s = run(visit('p3', 'yellow'), { t: 'noSymptoms' }, { t: 'finish' })
    expect(s.readings[0].preg).toBe(true)
    expect(s.msgs.at(-1)!.text.en).toMatch(/today/)
  })
  it('a red reading cannot be closed before asking about symptoms', () => {
    const s = run(visit('p1', 'red'), { t: 'repeat' }, { t: 'finish' })
    expect(s.active).not.toBeNull()
    expect(run(s, { t: 'noSymptoms' }, { t: 'finish' }).active).toBeNull()
  })
  it('"no symptoms" and a symptom cancel each other', () => {
    const s = run(visit('p1', 'red'), { t: 'symptom', id: 'chest' }, { t: 'noSymptoms' })
    expect([s.readings[0].symptoms, s.readings[0].noSymptoms]).toEqual([[], true])
    expect(run(s, { t: 'symptom', id: 'chest' }).readings[0].noSymptoms).toBe(false)
  })
  it('an unfinished reading blocks the next visit', () => {
    const s = run(visit('p1', 'red'), { t: 'nav', to: 'visits' }, { t: 'openVisit', pid: 'p2' })
    expect([s.active!.pid, s.screen]).toEqual(['p1', 'reading'])
    expect(run(s, { t: 'familyStart', pid: 'f1' }).active!.pid).toBe('p1')
  })
  it('medicine that ran out reaches the pharmacy once, and the doctor sees it', () => {
    const n = initial().packs.length, s = run(visit('p1', 'yellow'), { t: 'meds', v: 'out' }, { t: 'noSymptoms' }, { t: 'finish' })
    expect([s.packs.length, s.packs[0].pid]).toEqual([n + 1, 'p1'])
    expect(s.alerts[0].info.en).toMatch(/ran out/)
    expect(finalLevel(s.readings[0])).toBe('yellow')
  })
})

describe('patient rights and links between services', () => {
  it('withdrawn consent stops visits and family readings until given again', () => {
    const s = run(initial(), { t: 'consent', pid: 'p1', on: false })
    expect(s.todo).not.toContain('p1')
    expect(run(s, { t: 'openVisit', pid: 'p1' }).active).toBeNull()
    expect(run(s, { t: 'consent', pid: 'f1', on: false }, { t: 'familyStart', pid: 'f1' }).active).toBeNull()
    expect(run(s, { t: 'consent', pid: 'p1', on: true }, { t: 'openVisit', pid: 'p1' }).active!.pid).toBe('p1')
  })
  it('opening a file is recorded', () => {
    const s = run(initial(), { t: 'nav', to: 'doctor' }, { t: 'openFile', pid: 'p2', who: { ar: 'س', en: 'Dr' } })
    expect([s.screen, s.filePid, s.fileFrom, s.views.at(-1)!.who.en]).toEqual(['file', 'p2', 'doctor', 'Dr'])
  })
  it('the insurer question becomes a letter, and its reply comes back to the claim', () => {
    const id = 'C-104234', s = run(initial(), { t: 'ask', id, q: 'Why?' }), x = s.letters[0]
    expect([x.from, x.to, x.status, x.link]).toEqual(['uhia', 'disA1', 'sent', `claim:${id}`])
    const r = run(s, { t: 'seat', org: 'disA1', rank: 'manager' }, { t: 'letterOp', id: x.id, op: 'receive' }, { t: 'letterOp', id: x.id, op: 'reply', text: 'GPS fault' }, { t: 'answer', id, ok: true })
    expect([r.letters.find((y) => y.id === x.id)!.status, r.claims.find((c) => c.id === id)!.status]).toEqual(['closed', 'paidAfter'])
  })
})
