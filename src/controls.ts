import { l, type L } from './rules'

/** A refused action: which control stopped it, and why, in plain words. */
export interface Stop { control: string; msg: L }
export const isStop = (x: object): x is Stop => 'control' in x && 'msg' in x

export type ControlKind = 'prevent' | 'detect' | 'correct'
export interface Control { id: string; area: 'care' | 'admin' | 'both'; kind: ControlKind; name: L; risk: L; owner: L }
const C = (id: string, area: Control['area'], kind: ControlKind, ar: string, en: string, riskAr: string, riskEn: string, ownAr: string, ownEn: string): Control => ({ id, area, kind, name: l(ar, en), risk: l(riskAr, riskEn), owner: l(ownAr, ownEn) })

export const CONTROLS: Control[] = [
  C('access', 'both', 'prevent', 'كل واحد في حدود دوره', 'Each person acts within their role', 'حد ياخد قرار أو يشوف بيانات مش من حقه', 'Someone decides or sees what is not theirs', 'التحول الرقمي', 'Digital transformation'),
  C('sod', 'admin', 'prevent', 'الفصل بين المهام', 'Separation of duties', 'نفس الشخص يطلب ويعتمد ويصرف', 'One person requests, approves and pays', 'الحوكمة', 'Governance'),
  C('limit', 'admin', 'prevent', 'حدود الصلاحيات المالية', 'Spending authority limits', 'اعتماد مبلغ أكبر من الصلاحية', 'Approving more than the authority allows', 'الموازنة', 'Budget'),
  C('budget', 'admin', 'prevent', 'الارتباط بالموازنة', 'Budget check', 'تعاقد من غير رصيد متاح', 'A commitment with no funds behind it', 'الموازنة', 'Budget'),
  C('split', 'admin', 'detect', 'كشف تجزئة المشتريات', 'Split purchase detection', 'تقسيم شراء كبير لأجزاء صغيرة تهرب من الاعتماد', 'A big purchase cut up to avoid approval', 'الحوكمة', 'Governance'),
  C('dup', 'both', 'prevent', 'منع التكرار', 'No duplicates', 'نفس الطلب أو المريض يتسجل مرتين', 'The same request or patient entered twice', 'صاحب الخدمة', 'Service owner'),
  C('invoice', 'admin', 'prevent', 'الفاتورة تتصرف مرة واحدة', 'An invoice is paid once', 'صرف مكرر أو أكبر من المعتمد', 'Paying twice, or more than approved', 'الحسابات', 'Accounts'),
  C('evidence', 'both', 'prevent', 'لا خطوة ميدانية من غير دليل', 'No field step without evidence', 'استلام أو معاينة على الورق بس', 'A receipt or visit that never happened', 'صاحب الخدمة', 'Service owner'),
  C('reason', 'both', 'prevent', 'كل رفض له سبب مكتوب', 'Every refusal has a written reason', 'رفض أو تعطيل من غير مساءلة', 'Refusals nobody can question', 'الحوكمة', 'Governance'),
  C('coi', 'admin', 'prevent', 'إقرار عدم تعارض المصالح', 'Conflict of interest declaration', 'قرار لصالح قريب أو شريك', 'A decision that favours a relative or partner', 'الحوكمة', 'Governance'),
  C('deadline', 'both', 'correct', 'مهلة وتصعيد تلقائي', 'Deadlines that escalate', 'المعاملة تنام في درج', 'A request left in a drawer', 'المدير المباشر', 'Line manager'),
  C('report', 'admin', 'detect', 'مراجعة أرقام التقارير', 'Report number checks', 'أرقام ناقصة أو مستحيلة توصل للقيادة', 'Missing or impossible numbers reach leadership', 'الجودة', 'Quality'),
  C('verify', 'admin', 'prevent', 'اللي نفّذ ما يقفلش لنفسه', 'Doers do not sign off their own work', 'توجيه يتقال إنه اتنفذ وهو ما اتنفذش', 'A directive marked done that was not', 'مكتب الوزير', "Minister's office"),
  C('allergy', 'care', 'prevent', 'إيقاف الدوا لو فيه حساسية', 'Allergy stop', 'صرف دوا المريض عنده حساسية منه', 'Giving a medicine the patient is allergic to', 'الصيدلية', 'Pharmacy'),
  C('pregnancy', 'care', 'prevent', 'حماية الحامل', 'Pregnancy safety', 'دوا أو إشعاع يضر الجنين', 'A medicine or scan that harms the baby', 'النساء والتوليد', 'Obstetrics'),
  C('kidney', 'care', 'detect', 'تحذير الصبغة والكلى', 'Contrast and kidney warning', 'صبغة لمريض كلاه ضعيفة', 'Contrast given to weak kidneys', 'الأشعة', 'Radiology'),
  C('interaction', 'care', 'detect', 'تعارض الأدوية', 'Medicine interactions', 'دواءين مع بعض يعملوا نزيف', 'Two medicines that cause bleeding together', 'الصيدلية', 'Pharmacy'),
  C('repeat', 'care', 'detect', 'منع تكرار التحاليل والأشعة', 'Repeat test check', 'إعادة فحص نتيجته موجودة', 'Repeating a test already on file', 'المعمل والأشعة', 'Lab and radiology'),
  C('consent', 'care', 'prevent', 'موافقة المريض قبل الإجراء', 'Patient consent first', 'إجراء من غير موافقة', 'A procedure without agreement', 'الطبيب المعالج', 'Treating doctor'),
  C('checklist', 'care', 'prevent', 'قائمة أمان العمليات', 'Surgical safety checklist', 'عملية غلط أو آلة منسية', 'Wrong surgery or an instrument left behind', 'العمليات', 'Surgery'),
  C('twoperson', 'care', 'prevent', 'شخصين يأكدوا الدم والكيماوي', 'Two people confirm blood and chemo', 'كيس دم لمريض تاني', 'Blood given to the wrong patient', 'بنك الدم', 'Blood bank'),
  C('critical', 'care', 'correct', 'النتيجة الحرجة لازم تتشاف', 'Critical results must be seen', 'نتيجة خطيرة محدش شافها', 'A dangerous result nobody read', 'الطبيب المعالج', 'Treating doctor'),
  C('discharge', 'care', 'prevent', 'خروج آمن', 'Safe discharge', 'خروج ونتيجته لسه ما طلعتش', 'Leaving with results still pending', 'الطبيب المعالج', 'Treating doctor'),
  C('glass', 'care', 'detect', 'الفتح الطارئ بسبب ومراجعة', 'Emergency access is reviewed', 'حد يتفرج على ملف مش مريضه', "Browsing a stranger's record", 'المراجعة الداخلية', 'Internal Audit'),
  C('unverified', 'care', 'detect', 'الورق القديم يتراجع الأول', 'Old paper is checked first', 'معلومة غلط من ورقة قديمة تتاخد كحقيقة', 'An old paper error taken as fact', 'السجلات الطبية', 'Medical records'),
  C('derived', 'both', 'prevent', 'الوثيقة تطلع من خدمة فعلية', 'Documents come from real care', 'شهادة اتختمت من غير فحص', 'A certificate stamped without a check', 'السجلات الطبية', 'Medical records'),
  C('fair', 'admin', 'prevent', 'تكليف بقاعدة معلنة', 'Placement by a public rule', 'واسطة في توزيع الأطباء', 'Favouritism in posting doctors', 'شئون التكليف', 'Assignment affairs'),
  C('audit', 'admin', 'prevent', 'المراجعة الداخلية ما بتنفذش', 'Internal audit never operates', 'اللي ياخد القرار هو اللي يراجع عليه', 'Whoever decides also audits the decision', 'المراجعة الداخلية والحوكمة', 'Internal audit and governance'),
  C('log', 'both', 'detect', 'سجل ما يتعدلش', 'A log that shows tampering', 'حد يمسح أثر قراره', 'Someone erases their own trace', 'المراجعة الداخلية', 'Internal Audit'),
]
export const controlOf = (id: string) => CONTROLS.find((c) => c.id === id)!
