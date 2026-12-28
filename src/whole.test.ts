import { describe, expect, it } from 'vitest'
import { colleague } from './accounts'
import { headFor } from './duty'
import { reduce } from './engine'
import { holder } from './flow'
import { nowId, OPENS } from './catalog'
import { AFFAIRS, SERVICES5 } from './profile/main/doors'
import { DESKS } from './profile/main/work'
import { resolve } from './profile/sample/stories'
import { initial, type Action, type State } from './state'
import { stepAt, kgOf, tryData, WORKS } from './work'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now(), base = initial('both', T0)
const run = (s: State, a: Action) => reduce(s, resolve(a, s), T0)
/** Opens the service as whoever may, and lets each holder do their step. Returns why it stopped, or null when it ended with a record. */
function walk(w: (typeof WORKS)[number]): string | null {
  const old = base.tx.filter((x) => x.type === w.id && x.owner).map((x) => x.owner!)[0], first = w.steps[0].role, seat = base.tx.find((x) => x.type === w.id && x.at === 0)
  const tries = [w.pid && `pt:${w.pid}`, old, seat && headFor(seat), 'pt:p2', `spec@n${w.owner}`, `head@n${w.owner}`, 'nurse@f:mal', 'doctor@f:mal', 'hhead@f:mal', 'desk@f:mal', 'cpharm@f:mal'].filter((x): x is string => !!x)
  let s = base, id = ''; const why: string[] = []
  for (const by of tries) {
    const y = run(run(base, { t: 'sign', id: by }), { t: 'txStart', type: w.id, p: { title: 'طلب جديد للاختبار', ...(w.pid ? { pid: w.pid } : {}), ...(w.first.length ? { data: tryData(w.first, T0) } : {}) } } as Action)
    const x = y.tx.find((q) => q.type === w.id && !base.tx.some((o) => o.id === q.id)); if (x) { s = y; id = x.id; break } else why.push(`${by}: ${y.stop?.msg.en}`)
  }
  if (!id) return `${w.id} (${first}) does not open: ${why.join(' / ')}`
  for (let i = 0; i < 12; i++) {
    const x = s.tx.find((q) => q.id === id)!; if (!holder(x)) return x.status === 'done' && x.trail.length > x.steps.length - 1 && Object.keys(x.did ?? {}).length === x.steps.length ? null : `${w.id} ends without a full record: ${x.status}`
    const at = stepAt(x), h = headFor(x) ?? (x.pid ? `pt:${x.pid}` : x.owner!), data = tryData(at?.asks ?? [], T0, kgOf(s, x.pid)); s = run(s, { t: 'sign', id: at?.other && x.did?.[x.at - 1] === h ? colleague(h, 2) : h }); s = { ...s, stop: null }
    if (at?.many) s = run(s, { t: 'txRow', id, data } as Action)
    s = run(s, { t: 'txAct', id, op: 'ok', p: { data, file: { name: 'photo.jpg', hash: 'a1' } } } as Action); if (s.stop) return `${w.id} stops at ${x.at} (${h}): ${s.stop.msg.en}`
  }
  return `${w.id} never ends`
}
describe('every service, from the first press to the record', () => {
  const part = (n: number) => WORKS.filter((w) => nowId(w.id) === w.id && !OPENS[w.id]).filter((_, i) => i % 4 === n)
  it.each([0, 1, 2, 3])('ends for its own people, part %i', (n) => expect(part(n).map(walk).filter(Boolean)).toEqual([]), 300_000)
})
describe.runIf(MAIN)('the numbers of the plan', () => {
  it('has every citizen service, each once', () => expect(SERVICES5.map((x) => x.no).sort((a, b) => a - b)).toEqual(Array.from({ length: SERVICES5.length }, (_, i) => i + 1)))
  it('has every staff service, each once', () => expect(AFFAIRS.map((x) => x.no).sort((a, b) => a - b)).toEqual(Array.from({ length: AFFAIRS.length }, (_, i) => i + 1)))
  it('has all 85 departments, each with a service that ended', () => { const no = Object.keys(DESKS).filter((n) => !WORKS.some((w) => w.owner === +n && w.kind === 'dept')); expect(Object.keys(DESKS)).toHaveLength(85); expect(no).toEqual([]) })
})
