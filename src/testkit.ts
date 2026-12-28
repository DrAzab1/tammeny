import { fits } from './person'
import { initial } from './state'
import { dayText } from './values'

// Helpers that several tests share.
/** The first sample person a service suits, the one it would be opened for. */
// The sample people are the same all day, so one copy serves every question.
let people: ReturnType<typeof initial> | null = null
export const whoFor = (type: string, T0 = Date.now()) => { const s = (people ??= initial('both', T0)), xs = s.patients.filter((p) => !p.id.startsWith('u') && s.charts[p.id]); return (xs.find((p) => fits({ ...s, user: p.id, me: p.id, acct: `pt:${p.id}` }, p.id, { svc: type }, T0).v === 'ok') ?? xs.find((p) => fits({ ...s, user: type === 'death' ? 'p2' : p.id, acct: null }, p.id, { svc: type }, T0).v !== 'no'))?.id }
/** A leave of some days that starts soon. */
export const leaveOf = (days: number, now = Date.now(), from = 7) => ({ kind: 'year', from: dayText(now + from * 86_400_000), to: dayText(now + (from + days - 1) * 86_400_000) })
