import { SPECS } from '../main/specs'
import { l, type L } from '../../rules'
import type { Candidate, Facility } from '../../workforce'
const f = (id: string, ar: string, en: string, gov: L, load: number[], have: number[]): Facility => { const k = Object.keys(SPECS); return { id, name: l(ar, en), gov, load: Object.fromEntries(k.map((x, i) => [x, load[i]])), have: Object.fromEntries(k.map((x, i) => [x, have[i]])) } }
const c = (id: number, spec: string, score: number, wishes: string, special?: L): Candidate => ({ id: `D-${String(id).padStart(2, '0')}`, spec, score, wishes: wishes.split(' '), special })

// Invented staff and shortages.
export const MINYA = l('{governorate.a} توضيحية', 'Sample {governorate}'), PS = l('{governorate.a} توضيحية ثانية', 'Second sample {governorate}')
export const FACILITIES: Facility[] = [
  f('mal', 'مستشفى الأمل التوضيحي', 'Al-Amal Sample Hospital', MINYA, [0, 42000, 2400, 5200, 14000, 98000], [0, 9, 4, 5, 6, 31]),
  f('dei', 'مستشفى الرجاء التوضيحي', 'Al-Ragaa Sample Hospital', MINYA, [0, 26000, 1200, 2100, 8200, 52000], [0, 4, 1, 2, 4, 12]),
  f('min', 'مستشفى الشفاء التوضيحي', 'Al-Shifa Sample Hospital', MINYA, [0, 51000, 4100, 8800, 12000, 130000], [0, 22, 14, 13, 9, 44]),
  f('ash', 'وحدة الزهور التوضيحية', 'Al-Zohour sample unit', MINYA, [21000, 0, 0, 0, 2400, 11000], [2, 0, 0, 0, 1, 4]),
  f('del', 'وحدة الوادي التوضيحية', 'Al-Wadi sample unit', MINYA, [26000, 0, 0, 0, 3000, 13000], [1, 0, 0, 0, 0, 3]),
  f('pss', 'مستشفى البحر التوضيحي', 'Al-Bahr Sample Hospital', PS, [0, 30000, 2200, 4400, 7600, 76000], [0, 12, 7, 7, 6, 27]),
  f('psu', 'وحدة الشاطئ التوضيحية', 'Al-Shatea sample unit', PS, [12000, 0, 0, 0, 1300, 6000], [5, 0, 0, 0, 1, 4]),
]
export const CANDIDATES: Candidate[] = [
  c(1, 'family', 91.2, 'psu ash del'), c(2, 'family', 88.4, 'ash del'), c(3, 'family', 86.1, 'ash psu'), c(4, 'family', 79.5, 'ash del'), c(5, 'em', 90.3, 'min mal'), c(6, 'em', 85.7, 'mal dei'), c(7, 'em', 81.9, 'pss min'), c(8, 'icu', 89.0, 'min pss mal'),
  c(9, 'icu', 84.6, 'mal dei'), c(10, 'an', 87.7, 'min mal'), c(11, 'an', 80.2, 'mal dei'), c(12, 'ob', 92.5, 'pss del'), c(13, 'ob', 83.3, 'del ash'), c(14, 'family', 77.0, 'del', l('ظرف صحي موثق', 'Documented health condition')),
]
