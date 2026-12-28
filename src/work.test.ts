import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { headFor, isMine } from './duty'
import { holder } from './flow'
import { NODES } from './org'
import { DESKS, SPECIALTIES } from './profile/main/work'
import { initial } from './state'
import { reduce } from './engine'
import { LEFT_OUT, WORKS } from './work'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now(), BASE = initial('both', T0), fresh = () => BASE
describe('work written as rows', () => {
  it('reads every row, and leaves none out in the main profile', () => {
    expect(new Set(WORKS.map((w) => w.id)).size).toBe(WORKS.length)
    if (MAIN) expect(LEFT_OUT).toEqual([])
    for (const w of WORKS) { expect(w.steps.length, w.id).toBeGreaterThan(0); expect(NODES.some((n) => n.n === w.owner), w.id).toBe(true) }
  })
  it('gives every department a service of its own, a register and departments it works with', () => {
    if (!MAIN) return
    const own = new Set(WORKS.filter((w) => w.kind === 'dept').map((w) => w.owner)), leaf = NODES.filter((n) => DESKS[n.n])
    expect(leaf.length).toBe(85); for (const n of leaf) { expect(own.has(n.n), String(n.n)).toBe(true); for (const k of DESKS[n.n].near) expect(NODES.some((y) => y.n === k), `${n.n} ${k}`).toBe(true) }
  })
  it('gives every specialty a path, with a sample that ended', () => {
    if (!MAIN) return
    const s = fresh()
    for (const k of Object.keys(SPECIALTIES)) expect(WORKS.some((w) => w.in === k && s.tx.some((x) => x.type === w.id && x.status === 'done')), k).toBe(true)
  })
  it('has something waiting for every post that takes part, and that person can open it', () => {
    const s = fresh(), roles = [...new Set(WORKS.flatMap((w) => w.steps.map((x) => x.role)))].filter((r) => /^[bdp]_/.test(r))
    const idle = roles.filter((r) => !s.tx.some((x) => { if (holder(x) !== r) return false; const id = headFor(x); return !!id && isMine(capOf(s, id), x) }))
    expect(idle).toEqual([])
  })
  it('ends every sample with a record of who did each step', () => {
    for (const x of fresh().tx) if (WORKS.some((w) => w.id === x.type) && x.status === 'done') { expect(Object.keys(x.did ?? {}).length, x.type).toBe(x.steps.length); expect(Object.keys(x.data ?? {}).length + x.trail.length, x.type).toBeGreaterThan(1) }
  })
  it('records which patient agreed to a procedure', () => {
    const s0 = fresh(), x = s0.tx.find((y) => y.type === 'm45' && y.status === 'open' && y.at === 1)!
    for (const acct of [null, `pt:${x.pid}`]) {
      const s = reduce({ ...s0, acct, user: x.pid!, me: x.pid!, role: 'citizen' }, { t: 'txAct', id: x.id, op: 'ok', p: { data: { ok: 'yes' } } }, T0)
      expect(s.stop).toBeNull()
      expect(s.tx.find((y) => y.id === x.id)!.did?.[1]).toBe(`pt:${x.pid}`)
    }
  })
  it.runIf(MAIN)('puts each sample on a patient it suits', () => {
    const s = fresh(), old = (id: string) => s.patients.find((p) => p.id === id)!.age, of = (id: string) => WORKS.filter((w) => w.id === id).map((w) => w.pid!)
    for (const id of ['er2', 'm21']) expect(old(of(id)[0]), id).toBeGreaterThan(5), expect(old(of(id)[0]), id).toBeLessThan(18)
    for (const w of WORKS.filter((x) => x.in === 'onco')) { expect(old(w.pid!), w.id).toBeGreaterThan(39); expect(s.patients.find((p) => p.id === w.pid)!.pregnant, w.id).toBeFalsy() }
    for (const id of ['nic1', 'm19']) expect(old(of(id)[0]), id).toBe(0)
    for (const id of ['m7', 'm23']) expect(old(of(id)[0]), id).toBeGreaterThan(59)
    for (const id of ['dy1', 'm42', 'm55']) expect(s.charts[of(id)[0]].problems.some((p) => p.en.includes('kidney')), id).toBe(true)
    for (const id of ['diet5', 'm41', 'm51', 'ph12', 'lab1']) expect(s.charts[of(id)[0]].problems.some((p) => p.en.includes('diabetes')), id).toBe(true)
    for (const w of WORKS.filter((x) => x.pid)) expect(s.charts[w.pid!] ?? w.pid === 'c1', w.id).toBeTruthy()
  })
})
