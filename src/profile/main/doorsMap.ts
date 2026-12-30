import { l, type L } from '../../rules'
import type { DoorId } from './doors'

// How the 166 services are laid out. Nothing is removed: a door shows six, and the rest sit under short folded headings.
// "@" names a joined entry: several numbers that people see as one thing. The old numbers still open it.
export interface Joined { id: string; door: DoorId; name: L; nos: number[]; /** Shown as numbered steps. */ steps?: boolean }
export const JOINED: Joined[] = [
  { id: 'visit', door: 'book', name: l('مواعيدي', 'My appointments'), nos: [27, 28, 29] },
  { id: 'stay', door: 'file', name: l('إقامتي في المستشفى', 'My hospital stay'), nos: [43, 48, 44, 45, 119, 120, 122, 123, 124, 125, 126] },
  { id: 'ill', door: 'file', name: l('متابعة مرضي', 'Follow my condition'), nos: [41, 42, 96, 97, 98, 99] },
  { id: 'mind', door: 'keep', name: l('الصحة النفسية', 'Mental health'), nos: [9, 53] },
  { id: 'after', door: 'rights', name: l('بعد الوفاة', 'After a death'), nos: [79, 154, 155, 156, 158], steps: true },
  { id: 'drug', door: 'meds', name: l('بلاغ عن دواء', 'Report a medicine'), nos: [60, 135] },
]
/** Which numbers follow which illness, by the words of the diagnosis. */
export const ILL: [RegExp, number][] = [[/diabet|sugar/i, 41], [/kidney|renal|dialysis/i, 42], [/pressure|hypertens|heart|cardiac/i, 96], [/asthma|chest|copd|lung/i, 97], [/liver|hepat/i, 98]]
export const TOP: Record<DoorId, string> = { keep: '20 17 95 6 @mind 7', book: '30 @visit 77 78 26 73', file: '40 34 @ill 36 @stay 143', meds: '37 35 59 61 39 @drug', rights: '67 81 80 62 70 64' }
const TRAVEL = l('السفر والانتقال', 'Travel and moving'), CHILD = l('الحمل والطفل', 'Pregnancy and child'), OLD = l('كبار السن', 'Older people')
export const FOLDS: Record<DoorId, [L, string][]> = {
  keep: [[l('نصائح ومعلومات', 'Advice and information'), '1 2 3 4 10 14'], [CHILD, '16 18 19 21 22 85 86 89 90 91'], [l('فحوص وعادات', 'Checks and habits'), '8 15 100 101 102'], [OLD, '23 110 111'], [TRAVEL, '13 145'], [l('أشارك وأتطوع', 'Take part'), '5 11 149']],
  book: [[l('عيادات واستشارات', 'Clinics and advice'), '31 51 52 57 103 104 105 106 107 157'], [l('إصابات وحالات عاجلة', 'Injuries and urgent cases'), '74 109 114 115 116'], [l('المستشفى والعمليات', 'Hospital and surgery'), '32 46 47 49 117 118 121'], [CHILD, '87 88 165'], [l('في منزلك', 'At your home'), '127 128'], [l('كشوف مطلوبة لجهة', 'Checks a body asks for'), '140 141'], [OLD, '112'], [l('رأيك والتواصل', 'Your view and contact'), '33 75']],
  file: [[l('علاج طويل', 'Long treatment'), '50 54 55'], [l('الرعاية والقرار', 'Care and decisions'), '25 113 159 164'], [l('ملفي وبياناتي', 'My record and data'), '131 147 152 160 166'], [TRAVEL, '144 146 161']],
  meds: [[l('اعرف دواءك', 'Know your medicine'), '38 58 162 163'], [TRAVEL, '132 134'], [l('حالات خاصة', 'Special cases'), '130 133']],
  rights: [[l('التأمين والدفع', 'Insurance and payment'), '63 65 66 82 136 137 138'], [l('شكاوى وبلاغات', 'Complaints and reports'), '71 72 83 84 150 151 153'], [l('وثائق وشهادات', 'Documents and certificates'), '12 68 69 92 142'], [l('حماية الطفل', 'Child protection'), '93 94'], [l('دعم وإعاقة وعمل', 'Support, disability and work'), '24 56 108 129'], [l('بعد الوفاة', 'After a death'), '@after 148'], [TRAVEL, '76 139']],
}
/** What moves to the front when the record says so. */
export const FIRST: Record<'preg' | 'child' | 'old', number[]> = { preg: [17], child: [20, 19], old: [23] }
