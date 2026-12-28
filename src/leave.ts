import { l, type L } from './rules'
import type { Stop } from './controls'
import type { Tx } from './flow'
import { no } from './kit'
import type { State } from './state'
import { daysTo } from './values'

// A leave has a first day, a last day and a balance. The yearly number here is an example: the law sets it by grade and years of service.
export const LEAVE_YEAR = 30
/** Every kind of leave. Only the first two are taken from the yearly balance. */
export const LEAVE_KINDS: [string, L][] = [['year', l('سنوية', 'Annual')], ['short', l('عارضة', 'Casual')], ['sick', l('مرضية', 'Sick')], ['birth', l('وضع', 'Maternity')], ['child', l('رعاية طفل', 'Child care')], ['hajj', l('حج', 'Hajj')], ['study', l('دراسة أو امتحان', 'Study or exam')], ['free', l('بدون أجر', 'Unpaid')]]
const counts = (d: Record<string, string | number> | undefined) => !d?.kind || d.kind === 'year' || d.kind === 'short'
export const leaveDays = (d: Record<string, string | number> | undefined, now: number) => (d?.from && d.to ? daysTo(String(d.to), now) - daysTo(String(d.from), now) + 1 : 0)
const mine = (s: State, owner: string, now: number) => s.tx.filter((x: Tx) => x.type === 'leave' && x.owner === owner && x.status !== 'refused' && !!x.data?.from && new Date(String(x.data.from)).getFullYear() === new Date(now).getFullYear())
export const leaveLeft = (s: State, owner: string, now: number) => LEAVE_YEAR - mine(s, owner, now).filter((x) => counts(x.data)).reduce((n, x) => n + leaveDays(x.data, now), 0)
export function leaveStop(s: State, owner: string | null, d: Record<string, string | number> | undefined, now: number): Stop | null {
  if (!d?.from || !d.to) return no('reason', 'اكتب أول يوم وآخر يوم', 'Write the first and the last day')
  const n = leaveDays(d, now), left = owner ? leaveLeft(s, owner, now) : LEAVE_YEAR
  if (n > left) return no('evidence', `المطلوب ${n} يومًا، والرصيد ${left}`, `${n} days asked, and ${left} left in the balance`)
  return owner && mine(s, owner, now).some((x) => String(x.data!.from) <= String(d.to) && String(d.from) <= String(x.data!.to)) ? no('dup', 'لديك إجازة في الأيام نفسها', 'You already have leave on these days') : null
}
