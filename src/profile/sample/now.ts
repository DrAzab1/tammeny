import type { NowState } from '../../now'

/** Totals sent by the insurance bodies for the two sample governorates. Invented, with no person in them. */
export const seedNow = (): NowState => ({ covRolls: [
  { gov: 'dma', sys: 'hio', n: 412_000 }, { gov: 'dma', sys: 'work', n: 61_000 }, { gov: 'dma', sys: 'state', n: 9_400 }, { gov: 'dma', sys: 'cash', n: 148_000 },
  { gov: 'dmb', sys: 'uhi', n: 505_000 }, { gov: 'dmb', sys: 'work', n: 32_000 }, { gov: 'dmb', sys: 'state', n: 2_100 }, { gov: 'dmb', sys: 'cash', n: 27_000 },
] })
