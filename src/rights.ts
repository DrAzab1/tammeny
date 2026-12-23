import { count } from './count'
import { l, type L } from './rules'

// "The right reaches its owner without being asked for." Facts already on file decide; nobody files a request.
// Names, facts and rules are illustrative. Amounts come from the real regulations, so none are shown.
export interface Employee { id: string; name: L; job: L; degree?: boolean; degreePaid?: boolean; leave: number; leaveMoved?: boolean; owed?: L; sameAsRuling?: boolean }
export const EMPLOYEES: Employee[] = [
  { id: 'E-11', name: l('ممرضة · مستشفى الأمل', 'Nurse, Al-Amal'), job: l('تمريض', 'Nursing'), degree: true, leave: 12 },
  { id: 'E-12', name: l('طبيب أسرة · وحدة الوادي', 'Family doctor, Al-Wadi'), job: l('طب أسرة', 'Family medicine'), leave: 18, owed: l('حافز مناطق نائية 3 شهور', 'Remote area incentive, 3 months') },
  { id: 'E-13', name: l('فني أشعة · مستشفى الشفاء', 'Radiographer, Al-Shifa'), job: l('أشعة', 'Radiology'), leave: 0, sameAsRuling: true },
  { id: 'E-14', name: l('صيدلي · مستشفى البحر', 'Pharmacist, Al-Bahr'), job: l('صيدلة', 'Pharmacy'), degree: true, degreePaid: true, leave: 7 },
  { id: 'E-15', name: l('إداري · مستشفى الرجاء', 'Administrator, Al-Ragaa'), job: l('شئون عاملين', 'Staff affairs'), leave: 0 },
]
export interface Right { id: string; who: Employee; what: L; proof: L }
export function rightsDue(given: string[]): Right[] {
  const out: Right[] = []
  for (const who of EMPLOYEES) {
    const add = (k: string, what: L, proof: L) => { const id = `${who.id}:${k}`; if (!given.includes(id)) out.push({ id, who, what, proof }) }
    if (who.degree && !who.degreePaid) add('degree', l('حافز الشهادة الأعلى', 'Higher degree allowance'), l('الشهادة مسجلة في الملف', 'The degree is on file'))
    if (who.leave > 0 && !who.leaveMoved) add('leave', l(`ترحيل ${count(who.leave, 'leave', true).ar}`, `${count(who.leave, 'leave').en} carried over`), l('الرصيد محسوب من الحضور', 'Balance worked out from attendance'))
    if (who.owed) add('owed', who.owed, l('عمل فعلي مسجّل ولم يُصرف', 'Work recorded but not paid'))
    if (who.sameAsRuling) add('ruling', l('تطبيق حكم على كل الحالات المماثلة', 'A court ruling applied to everyone in the same position'), l('المركز القانوني نفسه بعد مراجعة الشئون القانونية', 'Same legal position, checked by legal affairs'))
  }
  return out
}
