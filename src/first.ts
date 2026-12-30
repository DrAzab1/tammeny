import { alertsOf } from './alerts'
import type { Cap } from './accounts'
import { typeOf } from './catalog'
import { isMine } from './duty'
import { isLateTx, type Tx } from './flow'
import { isUrgent } from './modes'
import { say } from './profile/sample/say'
import { l, type L } from './rules'
import type { Action, State } from './state'

// The one thing at the top of a desk. Danger to a patient comes first, then what is late, then today, then the next three days.
export type Rank = 'danger' | 'late' | 'today' | 'soon'
export const RANK: Record<Rank, L> = { danger: l('خطر على مريض', 'Danger to a patient'), late: l('متأخر', 'Late'), today: l('اليوم', 'Today'), soon: l('خلال 3 أيام', 'Within 3 days') }
const ORDER: Rank[] = ['danger', 'late', 'today', 'soon'], DAY = 86_400_000
/** Leaders and offices see the kind of request, never what is inside a patient's one. */
export const hidden = (c: Cap, x: Tx) => !!typeOf(x.type).secret || (c.lead && !!x.pid && !['doctor', 'nurse', 'pharm'].includes(c.kind))
export const nameTx = (c: Cap, x: Tx): L => (hidden(c, x) ? typeOf(x.type).name : say(x.title))
/** A call is due at its hour, not at the last day of the request. */
const dueOf = (x: Tx, now: number) => (x.call && x.call > now ? Math.min(x.call, x.due) : x.due)
export function rankOf(x: Tx, now: number): Rank | null {
  const end = new Date(now).setHours(24, 0, 0, 0)
  return x.due > now + 7 * DAY ? null : isUrgent(x.type) ? 'danger' : isLateTx(x, now) ? 'late' : dueOf(x, now) < end ? 'today' : dueOf(x, now) < end + 3 * DAY ? 'soon' : null
}
/** What waits for this person, in the order to work through it. */
export const waitingFor = (s: State, c: Cap, now: number): Tx[] => { const k = (x: Tx) => { const r = rankOf(x, now); return r ? ORDER.indexOf(r) : 9 }; return s.tx.filter((x) => isMine(c, x)).sort((a, b) => k(a) - k(b) || dueOf(a, now) - dueOf(b, now)) }
/** Alerts about a patient, not about someone's own licence. */
const harms = (id: string) => !/\|(lic|staff)-/.test(id)
export function topNow(s: State, c: Cap, now: number): { rank: Rank; x: L; run: Action[] } | null {
  const red = alertsOf(s, now).find((x) => x.tone === 'red' && harms(x.id))
  if (red) return { rank: 'danger', x: red.x, run: red.run }
  const x = waitingFor(s, c, now)[0], rank = x && rankOf(x, now)
  return x && rank ? { rank, x: nameTx(c, x), run: [{ t: 'hub', tab: 'mine', sel: x.id }, { t: 'nav', to: 'hub' }] } : null
}
