import { AUDIT, type AssureState, type Risk } from '../../assure'
import { DAY } from '../../kit'
import { N, type Review } from '../../relations'
import { l } from '../../rules'

// Invented audit work.
export function seedAssure(now: number): AssureState {
  const r = (id: string, ar: string, en: string, owner: number, like: number, effect: number, control: string, nar: string, nen: string): Risk => ({ id, name: l(ar, en), owner, like, effect, control, next: l(nar, nen) })
  return {
    aud: 'cases', passes: [], tests: {},
    risks: [
      r('k1', 'تجزئة المشتريات لتجنب الاعتماد', 'Purchases split to avoid approval', 101, 4, 4, 'split', 'مراجعة عينة شهرية', 'Review a monthly sample'), r('k2', 'صرف فاتورة مرتين', 'An invoice paid twice', 100, 2, 5, 'invoice', 'مطابقة ربع سنوية', 'Quarterly matching'),
      r('k3', 'الاطلاع على ملف مريض دون سبب', 'A record opened without a reason', 97, 3, 4, 'glass', 'مراجعة كل فتح طارئ', 'Review every emergency opening'), r('k4', 'معاملات تتأخر دون تصعيد', 'Requests that stall without escalation', 107, 3, 3, 'deadline', 'متابعة أسبوعية', 'Weekly follow-up'),
      r('k5', 'صرف دواء مع حساسية مسجلة', 'A medicine given despite an allergy', 55, 1, 5, 'allergy', 'اختبار شهري للضابط', 'Monthly control test'), r('k6', 'قرار لصالح قريب أو شريك', 'A decision that favours a relative', 29, 2, 4, 'coi', 'تحديث الإقرارات سنويًا', 'Renew declarations yearly'),
      r('k7', 'أرقام غير صحيحة في التقارير', 'Wrong numbers in reports', 38, 3, 3, 'report', 'مطابقة عينة مع السجلات', 'Match a sample to records'), r('k8', 'توثيق مؤهل غير صحيح', 'A false qualification accepted', 109, 2, 3, 'qualify', 'مراسلة الجهة المانحة', 'Write to the issuing body'),
    ],
    audits: [
      { id: 'u1', risk: 'k1', title: l('خطوات الشراء واعتمادها', 'Purchase steps and approval'), dept: 101, q: 1, flow: 'purchase' }, { id: 'u2', risk: 'k3', title: l('مراجعة الفتح الطارئ للملفات', 'How emergency openings are reviewed'), dept: 97, q: 1 },
      { id: 'u3', risk: 'k2', title: l('صرف الفواتير', 'Invoice payment'), dept: 100, q: 2 }, { id: 'u4', risk: 'k4', title: l('مدد المعاملات والتصعيد', 'Request times and escalation'), dept: 107, q: 3 }, { id: 'u5', risk: 'k8', title: l('توثيق المؤهلات', 'Checking qualifications'), dept: 109, q: 4, by: 'auditor@n28', rev: 'rvs3' },
    ],
    advice: [{ type: 'purchase', by: 'auditor@n28', ts: now - 60 * DAY, note: 'فصل الاستلام عن الصرف' }],
  }
}
/** The seeded internal review: one recommendation past its date and one finding the department rejected. */
export const seedReview = (now: number): Review => ({ id: 'rvs3', no: 'A-10', by: N(AUDIT), dept: N(109), title: l('توثيق المؤهلات', 'Checking qualifications'), ts: now - 50 * DAY, docs: [{ id: 'dcs4', name: 'سجل المؤهلات', due: now - 44 * DAY, given: 'كشف 31' }], finds: [
  { id: 'fds4', text: 'مؤهلات دون خطاب تأكيد', ts: now - 40 * DAY, plan: { act: 'مراسلة الجهات المانحة', owner: 'مدير الاستحقاقات والمزايا', due: now - 6 * DAY }, st: 'plan' },
  { id: 'fds5', text: 'مدة التحقق تتجاوز المهلة', ts: now - 40 * DAY, st: 'rejected', against: { why: 'المهلة تبدأ من اكتمال المستندات', ts: now - 33 * DAY } }] })
