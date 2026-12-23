import { DAY } from '../../kit'
import { nameOfPerson } from '../../people'
import type { SeatState } from '../../seats'

// Demo data and settings used by seats.ts.
/** The units each aide follows. They may comment and draft there, and nothing more without a delegation. */
export const FOLLOWS: Record<string, string[]> = { 'vice@top': ['n1', 'n2', 'n3'], 'assistant@top': ['n7', 'n12'], 'advisor@top': ['n1'], 'aide@top': ['n6'] }
export const seedSeats = (now: number): SeatState => ({
  ladder: {}, vacant: ['head@n111', 'dhead@ds:a3'], tree: { tab: 'tree', at: 'top' },
  holds: [{ seat: 'dhead@ds:a3', who: nameOfPerson('dhead@ds:a1'), kind: 'acting', from: now - 40 * DAY, to: null, no: '31/2026' }, { seat: 'hhead@f:min', who: nameOfPerson('hdep@f:min'), kind: 'leave', from: now - 2 * DAY, to: now + 5 * DAY, no: '58/2026' }],
  grants: [{ id: 'g1', from: 'minister@top', to: 'vice@top', scope: 'n1', start: now - 30 * DAY, end: now + 60 * DAY, no: '12/2026' }],
})
