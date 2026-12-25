import type { CoverState } from '../../cover'
import type { PayerState, PayRow } from '../../payer'

// Invented systems, decisions and prices.
const DAY = 86_400_000
export const TRIP_PRICE: Record<string, number> = { refuniv: 48_000, refteach: 36_000, hioref: 14_000 }
export function seedPayer(now: number, covers: CoverState['covers'], people: string[]): PayerState {
  const rows: PayRow[] = []
  for (const [pid, c] of Object.entries(covers)) { rows.push({ id: `py-${pid}`, pid, sys: 'uhi', from: now - 700 * DAY, to: c.until, why: 'قيد' }); if (c.until < now) rows.push({ id: `py-${pid}c`, pid, sys: 'cash', from: c.until, why: 'انتهى الاشتراك' }) }
  people.forEach((pid, i) => { if (!covers[pid]) rows.push({ id: `py-${pid}`, pid, sys: pid === 'g1' ? 'cash' : i % 5 === 4 ? 'work' : 'hio', from: now - 900 * DAY, why: 'قيد' }) })
  return { payRows: rows, stateDecs: [], tripVisits: [], fates: {}, entries: [], frozen: [], caps: { mal: 2, a: 3 }, priceRows: [{ item: 'dialysis', price: 650, from: now - 500 * DAY }, { item: 'dialysis', price: 900, from: now - 60 * DAY }, { item: 'cathlab', price: 18_000, from: now - 300 * DAY }], alts: {} }
}
