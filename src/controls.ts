import { l, type L } from './rules'

/** A refused action: which control stopped it, and why, in plain words. */
export interface Stop { control: string; msg: L }
export const isStop = (x: object): x is Stop => 'control' in x && 'msg' in x

export type ControlKind = 'prevent' | 'detect' | 'correct'
export interface Control { id: string; area: 'care' | 'admin' | 'both'; kind: ControlKind; name: L; risk: L; owner: L }
const C = (id: string, area: Control['area'], kind: ControlKind, ar: string, en: string, riskAr: string, riskEn: string, ownAr: string, ownEn: string): Control => ({ id, area, kind, name: l(ar, en), risk: l(riskAr, riskEn), owner: l(ownAr, ownEn) })

export const CONTROLS: Control[] = [
  C('access', 'both', 'prevent', 'كل واحد في حدود دوره', 'Each person acts within their role', 'أن يتخذ أحد قرارًا أو يطّلع على بيانات ليست من حقه', 'Someone decides or sees what is not theirs', 'التحول الرقمي', 'Digital transformation'),
  C('sod', 'admin', 'prevent', 'الفصل بين المهام', 'Separation of duties', 'الشخص نفسه يطلب ويعتمد ويصرف', 'One person requests, approves and pays', 'الحوكمة', 'Governance'),
  C('limit', 'admin', 'prevent', 'حدود الصلاحيات المالية', 'Spending authority limits', 'اعتماد مبلغ أكبر من الصلاحية', 'Approving more than the authority allows', 'الموازنة', 'Budget'),
  C('budget', 'admin', 'prevent', 'الارتباط بالموازنة', 'Budget check', 'تعاقد دون رصيد متاح', 'A commitment with no funds behind it', 'الموازنة', 'Budget'),
  C('split', 'admin', 'detect', 'كشف تجزئة المشتريات', 'Split purchase detection', 'تقسيم شراء كبير إلى أجزاء صغيرة للتهرب من الاعتماد', 'A big purchase cut up to avoid approval', 'الحوكمة', 'Governance'),
  C('dup', 'both', 'prevent', 'منع التكرار', 'No duplicates', 'تسجيل الطلب أو المريض نفسه مرتين', 'The same request or patient entered twice', 'صاحب الخدمة', 'Service owner'),
  C('invoice', 'admin', 'prevent', 'الفاتورة تُصرف مرة واحدة', 'An invoice is paid once', 'صرف مكرر أو أكبر من المعتمد', 'Paying twice, or more than approved', 'الحسابات', 'Accounts'),
  C('evidence', 'both', 'prevent', 'لا خطوة ميدانية دون دليل', 'No field step without evidence', 'استلام أو معاينة على الورق فقط', 'A receipt or visit that never happened', 'صاحب الخدمة', 'Service owner'),
  C('reason', 'both', 'prevent', 'كل رفض له سبب مكتوب', 'Every refusal has a written reason', 'رفض أو تعطيل دون مساءلة', 'Refusals nobody can question', 'الحوكمة', 'Governance'),
  C('coi', 'admin', 'prevent', 'إقرار عدم تعارض المصالح', 'Conflict of interest declaration', 'قرار لصالح قريب أو شريك', 'A decision that favours a relative or partner', 'الحوكمة', 'Governance'),
  C('deadline', 'both', 'correct', 'مهلة وتصعيد تلقائي', 'Deadlines that escalate', 'المعاملة تبقى في الأدراج', 'A request left in a drawer', 'المدير المباشر', 'Line manager'),
  C('report', 'admin', 'detect', 'مراجعة أرقام التقارير', 'Report number checks', 'أرقام ناقصة أو مستحيلة تصل إلى القيادة', 'Missing or impossible numbers reach leadership', 'الجودة', 'Quality'),
  C('verify', 'admin', 'prevent', 'من ينفّذ لا يُغلق لنفسه', 'Doers do not sign off their own work', 'توجيه يُقال إنه نُفّذ ولم يُنفّذ', 'A directive marked done that was not', 'مكتب الوزير', "Minister's office"),
  C('allergy', 'care', 'prevent', 'إيقاف الدواء عند وجود حساسية', 'Allergy stop', 'صرف دواء للمريض لديه حساسية منه', 'Giving a medicine the patient is allergic to', 'الصيدلية', 'Pharmacy'),
  C('pregnancy', 'care', 'prevent', 'حماية الحامل', 'Pregnancy safety', 'دواء أو إشعاع يضر الجنين', 'A medicine or scan that harms the baby', 'النساء والتوليد', 'Obstetrics'),
  C('kidney', 'care', 'detect', 'تحذير الصبغة والكلى', 'Contrast and kidney warning', 'صبغة لمريض كُلاه ضعيفة', 'Contrast given to weak kidneys', 'الأشعة', 'Radiology'),
  C('interaction', 'care', 'detect', 'تعارض الأدوية', 'Medicine interactions', 'دواءان معًا يسببان نزيفًا', 'Two medicines that cause bleeding together', 'الصيدلية', 'Pharmacy'),
  C('repeat', 'care', 'detect', 'منع تكرار التحاليل والأشعة', 'Repeat test check', 'إعادة فحص نتيجته موجودة', 'Repeating a test already on file', 'المعمل والأشعة', 'Lab and radiology'),
  C('consent', 'care', 'prevent', 'موافقة المريض قبل الإجراء', 'Patient consent first', 'إجراء دون موافقة', 'A procedure without agreement', 'الطبيب المعالج', 'Treating doctor'),
  C('checklist', 'care', 'prevent', 'قائمة أمان العمليات', 'Surgical safety checklist', 'عملية خاطئة أو أداة منسية', 'Wrong surgery or an instrument left behind', 'العمليات', 'Surgery'),
  C('twoperson', 'care', 'prevent', 'شخصان يؤكدان الدم والعلاج الكيماوي', 'Two people confirm blood and chemo', 'كيس دم لمريض آخر', 'Blood given to the wrong patient', 'بنك الدم', 'Blood bank'),
  C('critical', 'care', 'correct', 'النتيجة الحرجة يجب الاطلاع عليها', 'Critical results must be seen', 'نتيجة خطيرة لم يطّلع عليها أحد', 'A dangerous result nobody read', 'الطبيب المعالج', 'Treating doctor'),
  C('discharge', 'care', 'prevent', 'خروج آمن', 'Safe discharge', 'خروج قبل ظهور النتيجة', 'Leaving with results still pending', 'الطبيب المعالج', 'Treating doctor'),
  C('glass', 'care', 'detect', 'الفتح الطارئ بسبب ومراجعة', 'Emergency access is reviewed', 'أن يطّلع أحد على ملف مريض ليس مريضه', "Browsing a stranger's record", 'المراجعة الداخلية', 'Internal Audit'),
  C('unverified', 'care', 'detect', 'الأوراق القديمة تُراجع أولًا', 'Old paper is checked first', 'معلومة خاطئة من ورقة قديمة تُعامل كحقيقة', 'An old paper error taken as fact', 'السجلات الطبية', 'Medical records'),
  C('derived', 'both', 'prevent', 'الوثيقة تصدر من خدمة فعلية', 'Documents come from real care', 'شهادة خُتمت دون فحص', 'A certificate stamped without a check', 'السجلات الطبية', 'Medical records'),
  C('fair', 'admin', 'prevent', 'تكليف بقاعدة معلنة', 'Placement by a public rule', 'واسطة في توزيع الأطباء', 'Favouritism in posting doctors', 'شئون التكليف', 'Assignment affairs'),
  C('audit', 'admin', 'prevent', 'المراجعة الداخلية لا تنفّذ', 'Internal audit never operates', 'أن يراجع صاحب القرار قراره بنفسه', 'Whoever decides also audits the decision', 'المراجعة الداخلية والحوكمة', 'Internal audit and governance'),
  C('preauth', 'admin', 'prevent', 'الموافقة المسبقة قبل المطالبة', 'Pre-authorization before a claim', 'خدمة خارج التغطية تُقدَّم ثم تُرفض مطالبتها', 'A service outside the plan is given, then its claim is refused', 'التأمين الصحي', 'Health insurance'),
  C('chain', 'care', 'detect', 'سلسلة العينة كاملة', 'The sample chain is complete', 'نتيجة من عينة ضاعت أو تأخرت في الطريق', 'A result from a sample that was lost or delayed', 'المعامل', 'Laboratories'),
  C('qualify', 'admin', 'prevent', 'المؤهل يُتحقق منه أولًا', 'Qualifications are verified first', 'علاوة أو ترقية بشهادة لم يؤكدها أحد', 'An allowance or promotion on a document nobody confirmed', 'الموارد البشرية', 'Human resources'),
  C('inplan', 'admin', 'prevent', 'لا تمويل خارج الخطة', 'No funding outside the plan', 'مشروع لا يخدم أي هدف معتمد', 'A project that serves no approved goal', 'التخطيط', 'Planning'),
  C('onefund', 'admin', 'prevent', 'النشاط لا يُموَّل مرتين', 'An activity is not funded twice', 'مصدران يدفعان التكلفة نفسها', 'Two sources pay the same cost', 'الموازنة', 'Budget'),
  C('purpose', 'admin', 'prevent', 'المال لغرضه فقط', 'Money stays with its purpose', 'صرف تمويل نشاط على نشاط آخر', 'Money for one activity spent on another', 'الموازنة', 'Budget'),
  C('extok', 'admin', 'prevent', 'موافقات القرض قبل التوقيع', 'Loan approvals before signing', 'توقيع قرض لم توافق عليه الجهات المختصة', 'Signing a loan the responsible bodies never approved', 'العلاقات الدولية', 'International relations'),
  C('log', 'both', 'detect', 'سجل لا يمكن تعديله', 'A log that shows tampering', 'أن يمحو أحد أثر قراره', 'Someone erases their own trace', 'المراجعة الداخلية', 'Internal Audit'),
]
export const controlOf = (id: string) => CONTROLS.find((c) => c.id === id)!
