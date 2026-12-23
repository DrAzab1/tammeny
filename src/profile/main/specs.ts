import { l, type L } from '../../rules'

// Specialties, and the minutes one patient takes in each.
// Need is worked out from workload (the idea behind WHO's WISN method). All numbers are illustrative.
export const SPECS: Record<string, { name: L; minutes: number }> = {
  family: { name: l('طب أسرة', 'Family medicine'), minutes: 15 }, em: { name: l('طوارئ', 'Emergency'), minutes: 30 }, icu: { name: l('رعاية مركزة', 'Intensive care'), minutes: 240 }, an: { name: l('تخدير', 'Anaesthesia'), minutes: 120 }, ob: { name: l('نساء وتوليد', 'Obstetrics'), minutes: 35 }, nurse: { name: l('تمريض', 'Nursing'), minutes: 25 },
}
