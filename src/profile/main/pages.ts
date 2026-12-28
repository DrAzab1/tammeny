import type { Screen } from '../../state'

/** The work that belongs to a page: it can be started there, and what is open shows there. */
export const PAGE_WORK: Partial<Record<Screen, string[]>> = {
  samples: ['lab1', 'lab2', 'pat1', 'w71_1', 'w71_2'], review: ['ph1', 'ph2', 'ph3', 'ph5', 'ph7', 'iv1', 'iv2'], rx: ['ph11', 'ph10', 'iv3', 'm39', 'shortage'], unit: ['e21', 'missing', 'w89_1'],
  visits: ['m17', 'm18', 'm23', 'm49', 'm57', 'w90_1', 'w90_2'], reading: ['m17', 'm23', 'm41', 'm49'], doctor: ['m41', 'm49', 'w87_2'], refer: ['bamb3', 'buniv4', 'w45_2', 'w66_2', 'refuniv', 'refteach'],
  physio: ['clinic', 'phy1', 'w61_2', 'm56'], family: ['m41', 'm17'], amb: ['bamb1', 'bamb2', 'bamb3', 'bamb4'], stock: ['w105_1', 'e9', 'bproc3', 'count'], track: ['bdrug3', 'bdrug4', 'bproc3', 'bproc4', 'w62_3'],
  healthmap: ['w53_1', 'w111_1', 'w112_2', 'w71_3', 'w74_1', 'w69_2', 'w82_1'], money: ['w40_1', 'on2', 'iv1', 'w47_1'], staff: ['w94_1', 'w95_1', 'w95_2', 'w95_3', 'gap'], security: ['w97_1', 'w97_2', 'bdp2', 'bdp3', 'accessreq'],
  published: ['w99_2', 'w99_1', 'm33'], tourism: ['m76'], plan: ['w53_1', 'w39_1', 'w104_1'], hr: ['e4', 'e5', 'e6', 'e9', 'e17'], kpis: ['w54_1', 'w99_2'], sites: ['bpv1', 'bpv2', 'w43_1', 'w43_2'], pracs: ['w91_1', 'w42_2', 'bcouncil4'], letters: ['w31_3', 'w32_1', 'w35_1'],
}
