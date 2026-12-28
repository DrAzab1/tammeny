import { SAMPLE_GOVS } from '../../places'
import type { Path, WarnKind } from '../../ahead'

// Invented journeys of people with no name and no facility. They let the results be counted instead of typed.
const DAY = 86_400_000
export function seedPaths(now: number): Path[] {
  let r = 41
  const next = (n: number) => (r = (r * 7621 + 1) % 32768) % n
  return Array.from({ length: 180 }, (_, i): Path => {
    const age = 4 + next(78), found = next(5) < 3, late = next(10) < 3, slow = i % 2 ? 0 : 4, from = 20 + next(120)
    return { id: `pa${i}`, gov: SAMPLE_GOVS[i % 2].id, sex: next(2) ? 'f' : 'm', age, ...(next(9) === 0 ? { dis: (['move', 'move', 'see', 'hear'] as const)[next(4)] } : {}), said: now - from * DAY, right: now - (from - 2 - slow - next(age > 59 ? 16 : 11)) * DAY, ...(found ? { found: now - (from - 1) * DAY, ...(late && next(3) ? {} : { began: now - (from - 1 - (late ? 18 : 3 + next(9))) * DAY }) } : {}) }
  })
}
/** Deaths a review committee has looked at. Only the committee says whether one could have been prevented. */
export const seedReviews = (now: number) => Array.from({ length: 64 }, (_, i) => ({ id: `dr${i}`, ts: now - (i + 2) * DAY, avoid: i % 9 < 4 && i % 2 === 0 ? (['late', 'late', 'miss'] as const)[i % 3] : null }))
/** What people decided about earlier warnings: right, or a false alarm. */
export const seedCalls = (now: number): { id: string; kind: WarnKind; ok: boolean; ts: number }[] => (['late', 'med', 'dev', 'busy'] as const).flatMap((kind, k) => Array.from({ length: 12 }, (_, i) => ({ id: `wc-${kind}-${i}`, kind, ok: i % (k + 3) !== 0, ts: now - (i + 1) * 2 * DAY })))
