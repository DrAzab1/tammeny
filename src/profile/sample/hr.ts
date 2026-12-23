import { VERIFY_DAYS, type Employee, type HrState, type Job, type Posting, type Qual, type QualSt } from '../../hr'
import { DAY } from '../../kit'
import { dep } from '../../org'
import { l, type L } from '../../rules'

// Invented employee files.
/** Key posts, how many each should have, and what the next person needs. An example list. */
export const KEY: { id: string; name: L; node: number; fac?: string; job: Job; grade: number; want: number }[] = [
  { id: 'nurse-head', name: l('مشرف تمريض · مستشفى الأمل التوضيحي', 'Nursing supervisor · Al-Amal Sample Hospital'), node: 95, fac: 'mal', job: 'nurse', grade: 3, want: 2 },
  { id: 'pharm-head', name: l('رئيس صيدلية · مستشفى الشفاء التوضيحي', 'Head pharmacist · Al-Shifa Sample Hospital'), node: 55, fac: 'min', job: 'pharm', grade: 3, want: 2 },
  { id: 'unit-head', name: l('مدير وحدة · وحدة النور التوضيحية', 'Unit manager · Al-Nour sample unit'), node: 86, fac: 'tun', job: 'doctor', grade: 3, want: 2 },
  { id: 'plan-lead', name: l('أخصائي تخطيط أول', 'Senior planning officer'), node: 38, job: 'admin', grade: 3, want: 3 },
]
export function seedHr(now: number): HrState {
  const ago = (d: number) => now - d * DAY, p = (node: number, fac: string | undefined, ar: string, en: string, from: number, to?: number): Posting => ({ node, fac, title: l(ar, en), from: ago(from), to: to === undefined ? undefined : ago(to) })
  const e = (id: string, ar: string, en: string, job: Job, grade: number, hired: number, posts: Posting[], aim?: string, notes: Employee['notes'] = []): Employee => ({ id, name: l(ar, en), job, grade, hired: ago(hired), posts, aim, notes })
  const q = (id: string, emp: string, kind: Qual['kind'], title: string, issuer: string, no: string, days: number, st: QualSt, x: Partial<Qual> = {}): Qual => ({ id, emp, kind, title, issuer, no, ts: ago(days), due: ago(days - VERIFY_DAYS), st, ref: st === 'ok' ? `ت-${no}` : undefined, ...x })
  return {
    hr: { me: 'W-02', view: 'me', dept: 109 },
    staff: [
      e('W-01', 'سامح فوزي', 'Sameh Fawzy', 'doctor', 3, 3600, [p(86, 'ash', 'طبيب أسرة', 'Family doctor', 3600, 1400), p(86, 'tun', 'مدير وحدة', 'Unit manager', 1400)], 'unit-head'),
      e('W-02', 'نهى سالم', 'Noha Salem', 'nurse', 2, 2900, [p(95, 'dei', 'ممرضة', 'Nurse', 2900, 1100), p(95, 'mal', 'ممرضة نساء وتوليد', 'Maternity nurse', 1100)], 'nurse-head', [{ ts: ago(90), text: l('التزام عالٍ في مكافحة العدوى', 'Strong on infection control') }]),
      e('W-03', 'رامي عادل', 'Ramy Adel', 'nurse', 3, 4100, [p(95, 'mal', 'مشرف تمريض', 'Nursing supervisor', 1500)]),
      e('W-04', 'هبة منصور', 'Heba Mansour', 'pharm', 3, 3300, [p(55, 'min', 'صيدلي أول', 'Senior pharmacist', 2000)], 'pharm-head'),
      e('W-05', 'وائل شريف', 'Wael Sherif', 'pharm', 2, 1700, [p(55, 'mal', 'صيدلي', 'Pharmacist', 1700)], 'pharm-head'),
      e('W-06', 'دينا رشاد', 'Dina Rashad', 'doctor', 2, 1300, [p(86, 'del', 'طبيب أسرة', 'Family doctor', 1300)], 'unit-head'),
      e('W-07', 'تامر حلمي', 'Tamer Helmy', 'tech', 2, 2200, [p(58, 'min', 'فني أشعة', 'Radiographer', 2200)]),
      e('W-08', 'منال عبده', 'Manal Abdo', 'admin', 3, 3900, [p(109, undefined, 'أخصائي استحقاقات', 'Entitlements officer', 2100)]),
      e('W-09', 'حازم بدر', 'Hazem Badr', 'admin', 2, 1500, [p(38, undefined, 'أخصائي تخطيط', 'Planning officer', 1500)], 'plan-lead'),
      e('W-10', 'لمياء حسن', 'Lamia Hassan', 'nurse', 3, 3500, [p(95, 'pss', 'مشرفة تمريض', 'Nursing supervisor', 900)], 'nurse-head'),
      e('W-11', 'أيمن زكي', 'Ayman Zaki', 'tech', 1, 700, [p(70, 'mal', 'فني معمل', 'Laboratory technician', 700)]),
      e('W-12', 'سلوى كامل', 'Salwa Kamel', 'admin', 3, 4400, [p(28, undefined, 'مراجع داخلي', 'Internal auditor', 1900)]),
    ],
    quals: [
      q('ql1', 'W-02', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-7781', 2900, 'ok'), q('ql2', 'W-02', 'licence', 'ترخيص مزاولة التمريض', 'نقابة توضيحية', 'L-2201', 700, 'ok', { until: now + 41 * DAY }),
      q('ql3', 'W-10', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-6014', 3500, 'ok'), q('ql4', 'W-10', 'diploma', 'دبلوم إدارة التمريض', 'معهد توضيحي', 'D-118', 400, 'ok'),
      q('ql5', 'W-03', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-5120', 4000, 'ok'), q('ql6', 'W-04', 'degree', 'بكالوريوس صيدلة', 'كلية صيدلة توضيحية', 'P-3310', 3300, 'ok'),
      q('ql7', 'W-05', 'degree', 'بكالوريوس صيدلة', 'كلية صيدلة توضيحية', 'P-4471', 1700, 'ok'), q('ql8', 'W-05', 'licence', 'ترخيص مزاولة الصيدلة', 'نقابة توضيحية', 'L-1904', 900, 'ok', { until: now + 12 * DAY }),
      q('ql9', 'W-01', 'diploma', 'دبلوم طب الأسرة', 'معهد توضيحي', 'D-090', 1500, 'ok'), q('ql10', 'W-06', 'cert', 'شهادة الإنعاش المتقدم', 'مركز توضيحي', 'C-552', 6, 'checking', { by: 109 }),
      q('ql11', 'W-09', 'diploma', 'دبلوم التخطيط الصحي', 'معهد توضيحي', 'D-204', 13, 'submitted'), q('ql12', 'W-06', 'licence', 'ترخيص مزاولة الطب', 'نقابة توضيحية', 'L-1177', 1200, 'ok', { until: now + 500 * DAY }),
    ],
    courses: [
      { id: 'c1', name: dep(79), node: 79, day: ago(40), seats: 20 }, { id: 'c2', name: l('الإنعاش القلبي الرئوي', 'Cardiopulmonary resuscitation'), node: 67, day: now, seats: 6 },
      { id: 'c3', name: l('جودة البيانات', 'Data quality'), node: 99, day: now + 9 * DAY, seats: 15 }, { id: 'c4', name: l('سلامة الدواء', 'Medicine safety'), node: 55, day: ago(20), seats: 12 },
    ],
    seats: [
      { course: 'c1', emp: 'W-02', here: ago(40), pre: 55, post: 88 }, { course: 'c1', emp: 'W-10', here: ago(40), pre: 60, post: 84 }, { course: 'c1', emp: 'W-03', here: ago(40), pre: 38, post: 52 }, { course: 'c1', emp: 'W-01', here: ago(40), pre: 58, post: 79 }, { course: 'c1', emp: 'W-06', here: ago(40), pre: 41, post: 56 },
      { course: 'c4', emp: 'W-04', here: ago(20), pre: 71, post: 92 }, { course: 'c4', emp: 'W-05', here: ago(20), pre: 49, post: 58 }, { course: 'c2', emp: 'W-02' }, { course: 'c2', emp: 'W-06' }, { course: 'c3', emp: 'W-09' },
    ],
    asks: [],
  }
}
