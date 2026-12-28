import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { fieldsOf } from './fields'
import { startFields } from './fields'
import { TYPES, typeOf } from './catalog'
import { doneAt, headFor, isMine, ownerless } from './duty'
import { reduce } from './engine'
import { holder, type Tx } from './flow'
import { askPlace, near } from './near'
import { parse, peopleAt, placeOf } from './people'
import { SERVICES5 } from './profile/main/doors'
import { initial, type Action, type State } from './state'
import { stepAt, tryData, workOf } from './work'

// The whole platform, used the way a person uses it: the place the screen suggests, the values it fills, and the person who really holds each step.
const T0 = new Date().setHours(11, 0, 0, 0), fresh = () => initial('both', T0), go = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const MAIN = import.meta.env.VITE_PROFILE !== 'second'
const citizen = TYPES.filter((t) => t.side === 'patient')
/** Sends a request exactly as the request card does. */
export function send(s: State, pid: string, type: string): State {
  const y = go(s, { t: 'sign', id: `pt:${pid}` }), w = workOf(type), fac = askPlace(y, pid, typeOf(type), T0), fs = startFields(y, type)
  const data = Object.fromEntries(fs.map((f) => [f.k, w ? tryData(w.first, T0)[f.k] : f.opts?.[0]?.[0] ?? '1']))
  return go(y, { t: 'txStart', type, p: { title: `تجربة ${type}`, pid, ...(fac ? { fac } : {}), ...(type === 'complaint' ? { fac: fac ?? 'tun', about: 'clinic' } : {}), ...(fs.length ? { data } : {}) } })
}
/** The real account that holds the step now. */
const keeper = (s: State, x: Tx): string | null => { const id = headFor(x); if (id) return id; const h = holder(x)!; return h === 'citizen' ? `pt:${x.pid}` : [doneAt(x) ?? '', 'f:mal', 'n2', 'n12', 'n28', 'n57', 'n100', 'n107', 'n102', 'b:uhia'].filter(Boolean).flatMap((p) => [...peopleAt(p), ...(p.startsWith('f:') && !placeOf(p.slice(2)).unit ? peopleAt(p, 'ward') : [])]).find((p) => isMine(capOf(s, p), x)) ?? null }
describe('every service of the citizen, from the screen to its end', () => {
  it('opens from the five doors with a place that gives it, or asks for none', () => {
    const bad = SERVICES5.filter((x) => x.way === 'ask' && TYPES.some((t) => t.id === x.to)).flatMap((x) => { const s = send(fresh(), 'p1', x.to), made = s.tx[0].title === `تجربة ${x.to}`; return made || (s.stop && ['fit', 'dup'].includes(s.stop.control)) ? [] : [`${x.no} ${x.to}: ${s.stop?.msg.ar}`] })
    expect(bad).toEqual([])
  })
  it('sends every step to a person who exists at the right kind of place', () => {
    const bad: string[] = []
    for (const type of citizen) for (const pid of ['p1', 'f1']) {
      const s = send(fresh(), pid, type.id), x = s.tx[0]
      if (x.title !== `تجربة ${type.id}`) { if (!['fit', 'dup', 'reason', 'evidence', 'access'].includes(s.stop?.control ?? '')) bad.push(`${type.id} ${pid}: ${s.stop?.msg.ar}`); continue }
      const gap = ownerless(x)
      if (gap) bad.push(`${type.id} ${pid}: step ${gap}`)
    }
    expect(bad).toEqual([])
  })
  it('ends when each holder does the step', () => {
    const bad: string[] = []
    for (const type of citizen) {
      let s = send(fresh(), type.id === 'state' ? 'g1' : 'p1', type.id)
      const id = s.tx[0].id
      if (s.tx[0].title !== `تجربة ${type.id}` || ['mederr'].includes(type.id)) continue
      for (let k = 0; k < 12; k++) {
        const x = s.tx.find((y) => y.id === id)!
        if (!holder(x)) break
        const who = keeper(s, x), at = stepAt(x)
        if (!who) { bad.push(`${type.id}: nobody holds step ${x.at} ${holder(x)}`); break }
        const data = at ? tryData(at.asks, T0) : Object.fromEntries(fieldsOf(s, x).map((f) => [f.k, f.kind === 'date' ? '2027-06-01' : f.opts?.[0]?.[0] ?? (f.kind === 'number' ? '1000' : `${f.k}1`)]))
        s = go(s, { t: 'sign', id: who }, ...(at?.many ? [{ t: 'txRow', id, data } as Action] : []), { t: 'txAct', id, op: 'ok', p: { note: 'تم', coi: 'none', file: { name: 'محضر', hash: `${id}-${x.at}` }, invoice: `I-${id}`, ...(Object.keys(data).length ? { data } : {}) } })
        const z = s.tx.find((y) => y.id === id)!
        if (z.at === x.at && z.status === x.status) { bad.push(`${type.id} step ${x.at} by ${who}: ${s.stop?.msg.ar}`); break }
      }
      if (holder(s.tx.find((y) => y.id === id)!) && !bad.some((b) => b.startsWith(`${type.id}`))) bad.push(`${type.id}: never ended`)
    }
    expect(bad).toEqual([])
  })
})
describe('nobody decides for themselves', () => {
  it('moves the approval of a personal request to someone else', () => {
    const bad: string[] = []
    for (const id of ['pcare@gov:dma', 'head@n57', 'head@n109', 'spec@n109', 'payspec@n109', 'hhead@f:mal', 'uhead@f:tun', 'desk@f:mal', 'spec@n100'].filter((x) => MAIN || !/n109|n57/.test(x))) for (const type of ['leave', 'train', ...TYPES.filter((t) => /^e\d/.test(t.id)).map((t) => t.id)]) {
      const s = go(fresh(), { t: 'sign', id }), w = workOf(type), y = go(s, { t: 'txStart', type, p: { title: 'طلب يخصني', ...(w?.first.length ? { data: tryData(w.first, T0) } : {}) } }), x = y.tx.find((z) => z.title === 'طلب يخصني')
      if (!x) continue
      x.steps.forEach((st, at) => { const z = { ...x, at }; if (['check', 'approve', 'decide', 'pay'].includes(st.verb) && isMine(capOf(y, id), z)) bad.push(`${id} ${type} ${at}`); if (headFor(z) === id && ['check', 'approve', 'decide', 'pay'].includes(st.verb)) bad.push(`${id} ${type} ${at} head`) })
      const p = headFor(x); if (p && p !== id && !p.startsWith('pt:') && !isMine(capOf(y, p), x)) bad.push(`${id} ${type}: ${p} cannot act`)
    }
    expect(bad).toEqual([])
  })
})
describe('time', () => {
  it('opens arrival two hours before on the same day only, and never two appointments at once', () => {
    const s = go(fresh(), { t: 'sign', id: 'pt:g1' }), a = s.appts.find((x) => x.pid === 'g1')!, here = (at: number) => reduce(s, { t: 'apHere', id: a.id }, at)
    expect(here(a.at - 3 * 3_600_000).stop).not.toBeNull(); expect(here(a.at - 86_400_000).stop).not.toBeNull(); expect(here(a.at + 86_400_000).stop).not.toBeNull()
    expect(here(a.at - 3_600_000).appts.find((x) => x.id === a.id)!.st).toBe('here')
    expect(go(s, { t: 'apBook', type: 'dental', fac: 'tun', at: a.at }).stop?.control).toBe('dup')
  })
  it('never offers an appointment that has passed as the next one', () => {
    const s = go(initial('both', T0), { t: 'sign', id: 'pt:g1' }), late = T0 + 6 * 3_600_000
    expect(near(s, 'g1', typeOf('clinic'), T0).length).toBeGreaterThan(0)
    expect(parse('desk@f:mal').post.id).toBe('desk')
    expect(s.appts.filter((a) => a.pid === 'g1').length).toBe(1)
    return import('./citizen').then(({ nextAppt }) => { const a = nextAppt(s, 'g1', late); expect(!a || a.at > late).toBe(true) })
  })
})
