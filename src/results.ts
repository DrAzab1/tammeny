import { REFUSALS, type Refusal } from './cover'
import { allRx } from './rx'
import type { L } from './rules'
import type { State } from './state'

// Results of the service, each one counted from the records behind it.
export interface Share { ok: number; n: number }
/** Of the claims an insurer has decided, those paid on the first submission. */
export const firstTime = (s: State): Share => { const xs = s.bills.filter((b) => b.status === 'paid' || b.status === 'back' || b.refusal); return { ok: xs.filter((b) => b.status === 'paid' && b.tries === 1).length, n: xs.length } }
export const topRefusals = (s: State): { x: L; v: number }[] => (Object.keys(REFUSALS) as Refusal[]).map((k) => ({ x: REFUSALS[k].name, v: s.bills.filter((b) => b.refusal === k).length })).filter((r) => r.v).sort((a, b) => b.v - a.v)
/** Of the referrals whose time has come, those where the patient was seen. Open ones are not counted either way. */
export const seenShare = (s: State): Share => { const a = s.refs.filter((r) => r.status !== 'booked'), b = s.referrals.filter((r) => r.status !== 'booked'); return { ok: a.filter((r) => r.status === 'arrived').length + b.filter((r) => r.status === 'arrived').length, n: a.length + b.length } }
export const dispensedShare = (s: State): Share => { const xs = allRx(s).filter((x) => x.o.status !== 'rejected'); return { ok: xs.filter((x) => x.o.status === 'done').length, n: xs.length } }
export const pct = (x: Share) => (x.n ? Math.round((100 * x.ok) / x.n) : 0)
