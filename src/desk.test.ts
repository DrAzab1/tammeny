import { codeOf } from './proof'
import { describe, expect, it } from 'vitest'
import { capNow, capOf } from './accounts'
import { opens } from './access'
import { typeOf } from './catalog'
import { apptsOf, turnOf } from './citizen'
import { mayAsk } from './duty'
import { dangers, startTab } from './emr'
import { reduce } from './engine'
import { make } from './people'
import { POSTS } from './posts'
import { AFFAIRS, ARTICLES, DOORS5, REVIEW_MONTHS, SERVICES5, SWITCH } from './profile/main/doors'
import { stepsOf } from './profile/main/roles'
import { TOOLS5 } from './screensCitizen'
import { initial, type Action, type Screen, type State } from './state'
import { startFields } from './fields'
import { whoFor } from './testkit'
import { tryData, workOf } from './work'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now(), fresh = () => initial('both', T0), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s), as = (id: string) => run(fresh(), { t: 'sign', id })
const seat = (p: (typeof POSTS)[number]) => make(p.id, p.at ? (p.at === 'priv' ? 'p:pv1' : `b:${p.at}`) : p.seat === 'top' ? 'top' : p.seat === 'node' ? `n${p.only ?? 100}` : p.seat === 'gov' ? 'gov:dma' : p.seat === 'dist' ? 'ds:a1' : p.seat === 'unit' ? 'f:tun' : 'f:mal')

const TRY = (type: string) => ({ ...Object.fromEntries(startFields(fresh(), type).map((f) => [f.k, f.opts ? f.opts[0][0] : f.kind === 'date' ? new Date(T0 + 86_400_000).toISOString().slice(0, 10) : '1'])), ...tryData(workOf(type)?.first ?? [], T0) })
describe.runIf(MAIN)('a desk for every post', () => {
  it('opens with three steps of its own, the work screen and the shared affairs', () => {
    const bad: string[] = []
    for (const p of POSTS) {
      const s = as(seat(p)), c = capNow(s)
      if (!c || c.pid) { if (!c) bad.push(`${p.id}: no account`); continue }
      if (stepsOf(s).length !== 3) bad.push(`${p.id}: steps`)
      if (c.kind !== 'watch') for (const to of ['work', 'affairs', 'letters'] as Screen[]) if (!opens(c, to)) bad.push(`${p.id}: ${to}`)
    }
    expect(bad).toEqual([])
  })
  it('has all 30 staff affairs, and each one starts or opens', () => {
    expect(AFFAIRS.map((x) => x.no)).toEqual(Array.from({ length: AFFAIRS.length }, (_, i) => i + 1))
    const c = capOf(fresh(), 'nurse@f:mal')!
    for (const x of AFFAIRS.filter((y) => y.way === 'ask')) { expect(typeOf(x.to), x.name.en).toBeTruthy(); expect(mayAsk(c, typeOf(x.to)), x.name.en).toBe(true) }
  })
  it('opens a record where each role starts', () => expect(['doctor', 'nurse', 'cpharm', 'diet'].map(startTab)).toEqual(['sum', 'nurse', 'meds', 'vit']))
  it('reads the safety strip from the record', () => {
    const s = as('nurse@f:mal'), y = run(s, { t: 'emr', pid: 'h2' }, { t: 'risk', fall: [0, 1], skin: [2] })
    expect(y.stop).toBeNull(); expect(dangers(y, 'h2')).toMatchObject({ fall: true, food: true })
  })
})
describe.runIf(MAIN)('five doors for the citizen', () => {
  it('has every citizen service, each behind one door, and each leads to something real', () => {
    expect(SERVICES5.length).toBeGreaterThan(150); expect(SERVICES5.map((x) => x.no)).toEqual(Array.from({ length: SERVICES5.length }, (_, i) => i + 1))
    for (const x of SERVICES5) {
      expect(DOORS5.some((y) => y.id === x.door), x.name.en).toBe(true)
      if (x.way === 'ask') expect(typeOf(x.to), `${x.no}`).toBeTruthy()
      if (x.way === 'tool') expect([...TOOLS5, 'sos'], `${x.no}`).toContain(x.to)
      if (x.way === 'art') expect(ARTICLES.some((y) => (!x.to || y.group === x.to) && y.seen <= REVIEW_MONTHS), `${x.no}`).toBe(true)
    }
  })
  it('starts every service that is a request, for the person who asks', () => {
    const bad: string[] = []
    for (const x of SERVICES5.filter((y) => y.way === 'ask')) { const dead = x.to === 'death', pid = dead ? 'p1' : whoFor(x.to) ?? 'p3', s = dead ? { ...as('pt:g1'), me: 'p1', whom: 'parent' as const } : as(`pt:${pid}`), y = run(s, { t: 'txStart', type: x.to, p: { title: 'طلب', pid, unusual: 'سبب مكتوب', data: TRY(x.to), ...(x.to === 'complaint' ? { fac: 'mal', about: 'clinic' } : {}) } }); if (y.stop || y.tx.length !== s.tx.length + 1) bad.push(`${x.no} ${x.to}: ${y.stop?.msg.en}`) }
    expect(bad).toEqual([])
  })
  it('sends every choice of the one number somewhere', () => { for (const x of SWITCH) expect(x.to.startsWith('ask:') ? !!typeOf(x.to.slice(4)) : SERVICES5.some((y) => y.no === +x.to), x.name.en).toBe(true) })
  it('gives a cancelled place to the first person waiting', () => {
    let s = as('pt:g1'); const a = apptsOf(s, 'g1').find((x) => x.st === 'on')!
    s = run(s, { t: 'sign', id: 'pt:p3' }, { t: 'apWait', type: a.type, fac: a.fac, at: a.at }); expect(s.stop).toBeNull()
    s = run(s, { t: 'sign', id: 'pt:g1' }, { t: 'apOff', id: a.id }); expect(s.stop).toBeNull(); expect(apptsOf(s, 'p3').some((x) => x.st === 'on' && x.at === a.at)).toBe(true)
  })
  it('counts who is ahead once the person arrives', () => { let s = as('pt:g1'); const a = apptsOf(s, 'g1').find((x) => x.st === 'on')!; s = reduce(s, { t: 'apHere', id: a.id, code: codeOf(`f:${a.fac}`, a.at) }, a.at); expect(turnOf(s, s.appts.find((x) => x.id === a.id)!)).toMatchObject({ n: 1, ahead: 0 }) })
  it('keeps one patient’s appointment away from another, and from staff elsewhere', () => {
    const s = as('pt:p3'), a = s.appts.find((x) => x.pid === 'g1')!
    for (const x of [{ t: 'apOff', id: a.id }, { t: 'apPrep', id: a.id, text: 'x' }, { t: 'apHere', id: a.id }, { t: 'apMove', id: a.id, at: a.at }] as Action[]) { const y = run(s, x); expect(y.stop, x.t).not.toBeNull(); expect(y.appts).toEqual(s.appts) }
    const n = as('nurse@f:mal'), other = n.appts.find((x) => x.fac === 'tun' && x.st === 'here')!
    expect(run(n, { t: 'apDone', id: other.id }).appts).toEqual(n.appts)
  })
})
