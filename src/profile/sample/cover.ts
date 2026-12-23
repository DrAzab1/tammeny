import { priceOf } from '../../care'
import type { Bill } from '../../claims'
import type { CoverState } from '../../cover'
import { DAY } from '../../kit'
import type { Stamps } from '../../rules'

// Invented claims.
export function seedCover(now: number): CoverState {
  return {
    covers: { p1: { plan: 'base', until: now + 200 * DAY }, p2: { plan: 'base', until: now + 90 * DAY }, p3: { plan: 'base', until: now + 300 * DAY }, p4: { plan: 'base', until: now - 12 * DAY }, p5: { plan: 'base', until: now + 40 * DAY }, f1: { plan: 'wide', until: now + 250 * DAY }, f2: { plan: 'wide', until: now + 250 * DAY }, c1: { plan: 'base', until: now + 300 * DAY } },
  }
}
export function seedBills(now: number): Bill[] {
  const good: Stamps = { face: 'face', gps: 'in', time: 'ok', device: 'ok' }, b = (id: number, pid: string, item: string, days: number, dx: string, why: string, p: Partial<Bill>): Bill => ({ kind: 'facility', id: `B-${id}`, pid, item, oid: `s${id}`, fac: { p1: 'tun', p2: 'tun', p3: 'ash', p5: 'del', f1: 'psu', f2: 'psu' }[pid], dx, why, stamps: good, amount: priceOf(item), ts: now - days * DAY, status: 'pay', tries: 1, ...p })
  return [
    b(2040, 'p3', 'us', 1, 'O13', '', { status: 'draft', tries: 0, stamps: { ...good, face: 'none' } }),
    b(2039, 'p2', 'kidney', 4, 'I10', 'متابعة', { status: 'back', refusal: 'why', due: now + 9 * DAY }),
    b(2038, 'p5', 'hba1c', 6, 'I10', 'متابعة السكر كل 3 شهور', { status: 'back', refusal: 'dx', due: now + 7 * DAY }),
    b(2037, 'f1', 'xray', 7, 'J18', 'سعال مستمر وحرارة', { status: 'sent' }),
    b(2036, 'p1', 'kidney', 30, 'N18', 'متابعة وظائف الكلى', {}), b(2035, 'p2', 'hba1c', 33, 'E11', 'متابعة السكر كل 3 شهور', {}), b(2034, 'f2', 'hba1c', 35, 'E11', 'متابعة السكر كل 3 شهور', {}),
    b(2033, 'p3', 'us', 60, 'O13', 'متابعة نمو الجنين', { tries: 2, refusal: 'why' }),
  ]
}
