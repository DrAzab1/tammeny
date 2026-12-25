import type { LiabState } from '../../liability'

/** Invented lessons, with no person and no place in them. */
export const seedLiab = (now: number): LiabState => ({ errs: {}, lessons: [{ id: 'ls-1', ts: now - 70 * 86_400_000, cause: 'hand', kind: 'hospital-general' }, { id: 'ls-2', ts: now - 40 * 86_400_000, cause: 'drug', kind: 'unit' }], trips: [] })
