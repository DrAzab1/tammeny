import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { opens } from './access'
import { TYPES } from './catalog'
import { claimsIn, WAITING } from './claims'
import { partyOf } from './letters'
import { actorOf, waiting } from './mail'
import { isMine } from './duty'
import { reduce } from './engine'
import { frontOf } from './front'
import { peopleAt } from './people'
import { BODY_DEFS } from './profile/main/bodies'
import { FRONTS, MINISTER } from './profile/main/fronts'
import { initial, type State } from './state'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now(), s = initial('both', T0), c = (id: string) => capOf(s, id)!, LEADERS = ['minister@top', 'vice@top', 'assistant@top', 'aide@top', 'advisor@top', 'head@n5', 'head@n1', 'head@n57', 'under@gov:dma', 'governor@gov:dma', 'dhead@ds:a1', 'hhead@f:mal', 'uhead@f:tun', ...BODY_DEFS.map((b) => `bodyhead@b:${b.id}`), 'uexec@b:uhia', 'eexec@b:eha', 'aexec@b:acc']
describe.runIf(MAIN)('the first page of a leader', () => {
  it('names only services that exist', () => { const have = new Set(TYPES.map((x) => x.id)), bad = [...MINISTER, ...Object.values(FRONTS).flat()].flatMap((r) => r.from).filter((k) => k.startsWith('tx:')).flatMap((k) => k.slice(3).split(',')).filter((x) => !have.has(x)); expect([...new Set(bad)]).toEqual([]) })
  it('gives each leader parts of their own, with something in every one', () => {
    const empty: string[] = []
    for (const id of LEADERS) { const ps = frontOf(s, c(id), T0); expect(ps.length, id).toBeGreaterThan(0); for (const p of ps) if (!p.xs.length && !['late', 'blocks', 'ask'].includes(p.id)) empty.push(`${id} ${p.id}`) }
    expect(empty).toEqual([])
  })
  it('gives the Minister thirteen, and opens any line in two presses', () => {
    const ps = frontOf(s, c('minister@top'), T0); expect(ps).toHaveLength(13)
    for (const p of ps) for (const x of p.xs) { const y = x.run.reduce((q: State, a) => reduce(q, a, T0), reduce(s, { t: 'sign', id: 'minister@top' }, T0)); expect(y.acct, `${p.id} ${x.x.en}`).toBe('minister@top'); expect(y.stop, p.id).toBeNull(); expect(opens(c('minister@top'), y.screen), `${p.id} ${y.screen}`).toBe(true); expect(y.screen).not.toBe('roles') }
  })
  it('opens every line for the leader who sees it', () => {
    const bad = new Set<string>(); for (const id of LEADERS) for (const p of frontOf(s, c(id), T0)) for (const x of p.xs) { const y = x.run.reduce((q: State, a) => reduce(q, a, T0), reduce(s, { t: 'sign', id }, T0)); if (y.stop || !opens(c(id), y.screen)) bad.add(`${id} ${p.id} ${y.screen} ${y.stop?.msg.en ?? ''}`) }
    expect([...bad]).toEqual([])
  })
  it('sends a directive that waits at once on the desk of whoever is in charge', () => {
    const y = reduce(reduce(s, { t: 'sign', id: 'minister@top' }, T0), { t: 'letterNew', to: partyOf('n1'), subject: 'بيان', body: 'بيان', urgent: true, need: true, send: true, days: 3 }, T0), m = y.letters[0]
    expect(y.stop).toBeNull(); expect(m.no).toBeTruthy(); expect(Math.round((m.due! - T0) / 86_400_000)).toBe(3)
    expect(waiting(y, actorOf(reduce(y, { t: 'sign', id: 'head@n1' }, T0), T0)).some((x) => x.id === m.id)).toBe(true)
    expect(frontOf(y, c('minister@top'), T0).find((p) => p.id === 'quick')!.xs.some((x) => x.sub.en.includes(m.no!))).toBe(true)
  })
  it('lets the head of a body ask another body, by number', () => { const y = reduce(reduce(s, { t: 'sign', id: 'bodyhead@b:drug' }, T0), { t: 'letterNew', to: partyOf('b:proc'), subject: 'بيان', body: 'بيان', urgent: false, need: true, send: true, days: 7 }, T0); expect(y.stop).toBeNull(); expect(y.letters[0].no).toBeTruthy(); expect(frontOf(y, c('bodyhead@b:drug'), T0).at(-1)!.n).toBeGreaterThan(0) })
  it('names no patient to a leader', () => { const names = s.patients.map((p) => p.name.en); for (const id of LEADERS) for (const p of frontOf(s, c(id), T0)) for (const x of p.xs) expect(names.some((n) => x.x.en.includes(n)), `${id} ${p.id}`).toBe(false) })
})
describe.runIf(MAIN)('every post in every body', () => {
  const all = BODY_DEFS.flatMap((b) => peopleAt(`b:${b.id}`))
  it('has work waiting, and a first page of its own', () => {
    const idle: string[] = [], seen = new Map<string, string>()
    for (const id of all) { const xs = s.tx.filter((x) => isMine(c(id), x)); const claims = c(id).kind === 'insurer' ? claimsIn(s, WAITING).length : 0; if (!xs.length && !claims && !frontOf(s, c(id), T0).some((p) => p.xs.length)) idle.push(id); const k = c(id).kind === 'insurer' ? id : xs.map((x) => x.id).sort().join() + frontOf(s, c(id), T0).map((p) => p.id).join(); if (k && seen.has(k)) idle.push(`${id} = ${seen.get(k)}`); seen.set(k, id) }
    expect(idle).toEqual([])
  })
})
