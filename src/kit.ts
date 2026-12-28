import { controlOf, type Stop } from './controls'
import { l, type L } from './rules'
import type { State } from './state'

// Shared by the modules that sit beside the first reducer: refuse, log, and move on in the same way.
export const DAY = 86_400_000
export const no = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
/** A refusal changes nothing except the record that it happened. */
export const halt = (s: State, now: number, who: L, r: Stop): State => ({ ...s, seq: s.seq + 1, stop: r, blocked: [...s.blocked, { ts: now, control: r.control, who }], log: [...s.log, { ts: now, who, what: l(`ضابط "${controlOf(r.control).name.ar}" أوقف إجراء: ${r.msg.ar}`, `Control "${controlOf(r.control).name.en}" stopped an action: ${r.msg.en}`) }] })
/** A step that went through: a new state with one line in the sealed log. */
export const did = (s: State, now: number, who: L, ar: string, en: string, p: Partial<State> = {}): State => ({ ...s, ...p, seq: s.seq + 1, stop: null, log: [...s.log, { ts: now, who, what: l(ar, en) }] })
export const tell = (s: State, tone: 'green' | 'yellow' | 'red' | 'info', ar: string, en: string): State => ({ ...s, seq: s.seq + 1, toast: { id: s.seq + 1, tone, text: l(ar, en) } })
export const swap = <T extends { id: string }>(xs: T[], id: string, p: Partial<T>): T[] => xs.map((x) => (x.id === id ? { ...x, ...p } : x))
export const nameOf = (s: State, pid: string): L => s.patients.find((p) => p.id === pid)?.name ?? l(pid, pid)
/** The same record before this action. Each list is indexed once, so a long list does not slow every press down. */
const INDEX = new WeakMap<object, Map<string, unknown>>()
export function was<T extends { id: string }>(xs: T[], id: string): T | undefined {
  let m = INDEX.get(xs) as Map<string, T> | undefined
  if (!m) { m = new Map(); for (const x of xs) if (!m.has(x.id)) m.set(x.id, x); INDEX.set(xs, m) }
  return m.get(id)
}
