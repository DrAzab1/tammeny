import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
const clock = vi.hoisted(() => ({ now: Date.now() }))
vi.mock('./ui', async (get) => { const o = await get<Record<string, unknown>>(), x = { ...o }; Object.defineProperty(x, 'NOW', { get: () => clock.now, enumerable: true }); return x })
import { typeOf } from './catalog'
import { slotsOf, daysFrom } from './citizen'
import { reduce } from './engine'
import { isUrgent, modeNow, modeOf, waysOf, decides } from './modes'
import { near, nearestEr } from './near'
import { idOf, nextCalls, nextOf, wayOf } from './next'
import { given } from './layout'
import { PROFILE } from './profile/id'
import { SERVICES5 } from './profile/main/doors'
import { GIVEN } from './profile/main/modes'
import { Ask, Doors5 } from './screensCitizen'
import { initial, type Action, type State } from './state'
import { Ctx } from './ui'

const T0 = new Date(2026, 11, 28, 9, 0).getTime(), fresh = (now = T0) => initial('ar', now), run = (s: State, ...xs: Action[]) => xs.reduce((y, a) => reduce(y, a, T0), s)
const show = (s: State, x: () => unknown) => renderToString(createElement(Ctx.Provider, { value: { s, d: () => {}, play: () => {} } }, createElement(x as never))).replace(/<!-- -->/g, '')
const mona = 'famdoc@f:tun', citizen = (s: State, id = 'pt:p1') => run(s, { t: 'sign', id }), start = (s: State, type: string, p: object = {}) => run(s, { t: 'txStart', type, p: { title: typeOf(type).name.ar, pid: s.me, ...p } })

it('gives every one of the 166 services one way, once', () => {
  const all = GIVEN.flatMap(([, n]) => n.split(' ').map(Number)); expect(all.length).toBe(166); expect(new Set(all).size).toBe(166); expect(SERVICES5.every((x) => modeOf(x)?.length)).toBe(true)
  const n = (w: string) => SERVICES5.filter((x) => modeOf(x).join() === w).length
  expect(['phone', 'remote', 'remote,place', 'place', 'home', 'remote,home', 'home,place', 'ward', 'urgent'].map(n)).toEqual([23, 40, 28, 46, 7, 1, 2, 11, 8])
})
it('never shows a closed place, a deadline or a first form in an urgent service, at any hour', () => {
  const urgent = SERVICES5.filter((x) => modeOf(x)[0] === 'urgent' && given(x)); expect(urgent.map((x) => x.no)).toEqual(PROFILE === 'main' ? [73, 74, 88, 94, 109, 114, 115, 116] : [73, 74, 88, 109, 114, 115, 116])
  for (let h = 0; h < 24; h++) {
    clock.now = new Date(2026, 11, 25 + (h % 2) * 3, h, 5).getTime()
    const s = citizen(fresh(clock.now)); expect(nearestEr(s, s.me, clock.now)).toMatchObject({ open: true, hours: [0, 24] })
    for (const x of urgent) {
      if (x.way === 'ask') expect(near(s, s.me, typeOf(x.to), clock.now).every((y) => y.open), x.to).toBe(true)
      const page = show({ ...s, door5: { no: x.no } }, Doors5); expect(page, `${x.no} at ${h}`).not.toMatch(/مغلق|الرد حتى|تفتح|<input|<textarea/)
      if (x.way === 'ask') expect(page).toMatch(x.to === 'm104' || x.to === 'm89' ? /هل أنت في أمان الآن/ : /اتصل/)
    }
  }
  clock.now = T0
}, 120_000)
it('puts the real number first, then the nearest emergency, then first aid, then the demo request', () => {
  const page = show({ ...citizen(fresh()), door5: { no: 116 } }, Doors5), at = ['tel:', 'أقرب طوارئ', 'ماذا تفعل الآن', 'أرسل طلبًا تجريبيًا'].map((x) => page.indexOf(x)); expect(at.every((x) => x > 0)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at)
  expect(show({ ...citizen(fresh()), door5: { no: 114 } }, Doors5)).toContain('لا تنتظر الرد هنا. اتصل بالإسعاف الآن، وخذ العبوة معك.')
  const bite = show({ ...citizen(fresh()), door5: { no: 115 } }, Doors5); expect(bite.indexOf('اعرض أقرب مكان')).toBeLessThan(bite.indexOf('tel:')); expect(bite).toContain('اذهب الآن، ولا تؤجل.')
  for (const no of [94, 109].filter((n) => given(SERVICES5.find((x) => x.no === n)!))) expect(show({ ...citizen(fresh()), door5: { no } }, Doors5)).toContain('إخفاء الصفحة')
})
it('keeps a quiet request out of the log, the lists and a relative’s view', () => {
  const s = start(citizen(fresh()), 'm104', { reach: 'text', call: nextCalls(T0, 1)[0] }), name = typeOf('m104').name.ar; expect([s.stop?.msg.ar, s.tx[0].type]).toEqual([undefined, 'm104'])
  expect(s.log.at(-1)!.what.ar).not.toContain(name); expect(s.toast?.text.ar ?? '').not.toContain(name); const home = show(s, Doors5); expect(home).toContain('طلب سري'); expect(home).not.toContain(name)
  expect(show({ ...s, user: 'c1' }, Doors5)).not.toContain('طلب سري')
})
it('offers a remote consultation at the registered unit, and the hospital way stays', () => {
  const s = start(citizen(fresh()), 'tele', { fac: 'tun' }), x = s.tx[0]; expect([x.steps[0].role, idOf(x), wayOf(s, x)!.ar]).toEqual(['unit', mona, 'مكالمة 10:00'])
  const far = run(s, { t: 'sign', id: mona }, { t: 'txMet', id: x.id, how: 'far' }); expect([far.stop?.msg.ar, far.tx[0].status, nextOf(far, far.tx[0], T0).kind]).toEqual([undefined, 'done', 'done'])
  const come = run(s, { t: 'sign', id: mona }, { t: 'txMet', id: x.id, how: 'place' }); expect([modeNow(come.tx[0]), nextOf(come, come.tx[0], T0).kind]).toEqual(['place', 'choose'])
  const at = daysFrom(T0).flatMap((d) => slotsOf(come, 'tun', 'unitvisit', d, T0)).find((y) => y.free)!.at, seen = run(citizen(come), { t: 'apBook', type: 'unitvisit', fac: 'tun', at, tx: x.id }); expect([seen.stop?.msg.ar, nextOf(seen, seen.tx[0], T0).kind, seen.tx.length]).toEqual([undefined, 'visit', s.tx.length]); expect(wayOf(seen, seen.tx[0])!.ar).toMatch(/في العيادة/)
  expect(start(citizen(fresh()), 'tele', { fac: 'mal' }).tx[0].steps[0].role).toBe('hospital')
  expect(run(s, { t: 'sign', id: 'desk@f:mal' }, { t: 'txMet', id: x.id, how: 'far' }).tx[0].met).toBeUndefined()
})
it('lets the person change the time, say nobody called, and cancel', () => {
  let s = start(citizen(fresh()), 'tele', { fac: 'tun' }); const id = s.tx[0].id, late = nextCalls(T0)[2]
  s = run(s, { t: 'txWhen', id, at: late }); expect(s.tx[0].call).toBe(late); s = run(s, { t: 'txNudge', id }); expect(s.tx[0].escalated).toBe(true)
  s = run(s, { t: 'txOff', id }); expect([s.tx[0].status, nextOf(s, s.tx[0], T0).kind]).toEqual(['closed', 'off'])
  expect(run(citizen(start(citizen(fresh()), 'tele', { fac: 'tun' }), 'pt:g1'), { t: 'txOff', id }).tx.find((x) => x.id === id)!.status).toBe('open')
})
it('books inside the same request, and books nothing when the request was refused', () => {
  const s0 = citizen(fresh()), at = daysFrom(T0).flatMap((d) => slotsOf(s0, 'tun', 'unitvisit', d, T0)).find((y) => y.free)!.at, s = run(start(s0, 'm7', { fac: 'tun' }), { t: 'apBook', type: 'unitvisit', fac: 'tun', at, tx: '@' }); expect(s.stop).toBeNull(); expect(s.appts.at(-1)!.tx).toBe(s.tx[0].id)
  const no = run(start(s0, 'm7', { fac: 'mal' }), { t: 'apBook', type: 'unitvisit', fac: 'tun', at, tx: '@' }); expect(no.stop).toBeTruthy(); expect(no.appts.length).toBe(s0.appts.length)
})
it('asks for a place only when the first step is in a place', () => {
  const s = citizen(fresh()); for (const x of SERVICES5.filter((y) => given(y) && y.way === 'ask' && !isUrgent(y.to))) { const page = show(s, () => createElement(Ask, { type: x.to })), place = page.includes('اختر مكانًا آخر'); if (place) expect(waysOf(x.to)[0], x.to).toBe('place'); expect(page, x.to).not.toMatch(/مغلق الآن|الرد حتى/) }
}, 120_000)
it('writes a next step for every state of every service', () => {
  const s = fresh()
  for (const x of SERVICES5.filter((y) => given(y) && y.way === 'ask')) for (const status of ['open', 'returned', 'done', 'refused', 'closed'] as const) for (const met of [undefined, 'far', 'place'] as const) {
    const y = typeOf(x.to), base = { id: 'z', no: 'M', type: y.id, by: 'citizen' as const, pid: 'p1', title: '', steps: y.steps, status, ts: T0, due: T0, escalated: false, files: [], trail: [{ ts: T0, role: 'citizen' as const, what: y.name }], fac: 'tun', ...(met && decides(y.id) ? { met } : {}) }
    for (let at = 0; at < y.steps.length; at++) { const n = nextOf(s, { ...base, at } as never, T0); for (const v of [n.did, n.step, n.when, n.where, n.you]) { expect(v.ar.trim(), `${x.to} ${status}`).not.toBe(''); expect(v.ar + v.en).not.toMatch(/undefined|NaN|null/) } }
  }
}, 120_000)
