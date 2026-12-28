import { dep } from './org'
import { l, type L } from './rules'

/** A refused action: which control stopped it, and why, in plain words. */
export interface Stop { control: string; msg: L }
export const isStop = (x: object): x is Stop => 'control' in x && 'msg' in x

export type ControlKind = 'prevent' | 'detect' | 'correct'
export interface Control { id: string; area: 'care' | 'admin' | 'both'; kind: ControlKind; name: L; risk: L; owner: L }
const C = (id: string, area: Control['area'], kind: ControlKind, ar: string, en: string, riskAr: string, riskEn: string, own: number | [string, string]): Control => ({ id, area, kind, name: l(ar, en), risk: l(riskAr, riskEn), owner: typeof own === 'number' ? dep(own) : l(...own) })

export const CONTROLS: Control[] = [
  C('fit', 'care', 'prevent', 'ما يناسب الشخص فقط', 'Only what suits the person', 'خدمة أو دواء أو إحالة لا تناسب نوعه أو عمره أو حالته', 'A service, medicine or referral that does not suit their sex, age or condition', 9),
  C('access', 'both', 'prevent', 'كل واحد في حدود دوره', 'Each person acts within their role', 'أن يتخذ أحد قرارًا أو يطّلع على بيانات ليست من حقه', 'Someone decides or sees what is not theirs', 24),
  C('sod', 'admin', 'prevent', 'الفصل بين المهام', 'Separation of duties', 'الشخص نفسه يطلب ويعتمد ويصرف', 'One person requests, approves and pays', 24),
  C('limit', 'admin', 'prevent', 'حدود الصلاحيات المالية', 'Spending authority limits', 'اعتماد مبلغ أكبر من الصلاحية', 'Approving more than the authority allows', 100),
  C('budget', 'admin', 'prevent', 'الارتباط بالموازنة', 'Budget check', 'تعاقد دون رصيد متاح', 'A commitment with no funds behind it', 100),
  C('split', 'admin', 'detect', 'كشف تجزئة المشتريات', 'Split purchase detection', 'تقسيم شراء كبير إلى أجزاء صغيرة للتهرب من الاعتماد', 'A big purchase cut up to avoid approval', 101),
  C('dup', 'both', 'prevent', 'منع التكرار', 'No duplicates', 'تسجيل الطلب أو المريض نفسه مرتين', 'The same request or patient entered twice', ['صاحب الخدمة', 'Service owner']),
  C('invoice', 'admin', 'prevent', 'الفاتورة تُصرف مرة واحدة', 'An invoice is paid once', 'صرف مكرر أو أكبر من المعتمد', 'Paying twice, or more than approved', 100),
  C('evidence', 'both', 'prevent', 'لا خطوة ميدانية دون دليل', 'No field step without evidence', 'استلام أو معاينة على الورق فقط', 'A receipt or visit that never happened', ['صاحب الخدمة', 'Service owner']),
  C('reason', 'both', 'prevent', 'كل رفض له سبب مكتوب', 'Every refusal has a written reason', 'رفض أو تعطيل دون مساءلة', 'Refusals nobody can question', ['صاحب الخدمة', 'Service owner']),
  C('coi', 'admin', 'prevent', 'إقرار عدم تعارض المصالح', 'Conflict of interest declaration', 'قرار لصالح قريب أو شريك', 'A decision that favours a relative or partner', 29),
  C('deadline', 'both', 'correct', 'مهلة وتصعيد تلقائي', 'Deadlines that escalate', 'المعاملة تبقى في الأدراج', 'A request left in a drawer', ['المدير المباشر', 'Line manager']),
  C('report', 'admin', 'detect', 'مراجعة أرقام التقارير', 'Report number checks', 'أرقام ناقصة أو مستحيلة تصل إلى القيادة', 'Missing or impossible numbers reach leadership', 12),
  C('verify', 'admin', 'prevent', 'من ينفّذ لا يُغلق لنفسه', 'Doers do not sign off their own work', 'توجيه يُقال إنه نُفّذ ولم يُنفّذ', 'A directive marked done that was not', 6),
  C('allergy', 'care', 'prevent', 'إيقاف الدواء عند وجود حساسية', 'Allergy stop', 'صرف دواء للمريض لديه حساسية منه', 'Giving a medicine the patient is allergic to', ['الصيدلية', 'Pharmacy']),
  C('pregnancy', 'care', 'prevent', 'حماية الحامل', 'Pregnancy safety', 'دواء أو إشعاع يضر الجنين', 'A medicine or scan that harms the baby', ['النساء والتوليد', 'Obstetrics']),
  C('kidney', 'care', 'detect', 'تحذير الصبغة والكلى', 'Contrast and kidney warning', 'صبغة لمريض كُلاه ضعيفة', 'Contrast given to weak kidneys', ['الأشعة', 'Radiology']),
  C('interaction', 'care', 'detect', 'تعارض الأدوية', 'Medicine interactions', 'دواءان معًا يسببان نزيفًا', 'Two medicines that cause bleeding together', ['الصيدلية', 'Pharmacy']),
  C('repeat', 'care', 'detect', 'منع تكرار التحاليل والأشعة', 'Repeat test check', 'إعادة فحص نتيجته موجودة', 'Repeating a test already on file', ['المعمل والأشعة', 'Lab and radiology']),
  C('consent', 'care', 'prevent', 'موافقة المريض قبل الإجراء', 'Patient consent first', 'إجراء دون موافقة', 'A procedure without agreement', ['الطبيب المعالج', 'Treating doctor']),
  C('checklist', 'care', 'prevent', 'قائمة أمان العمليات', 'Surgical safety checklist', 'عملية خاطئة أو أداة منسية', 'Wrong surgery or an instrument left behind', ['العمليات', 'Surgery']),
  C('twoperson', 'care', 'prevent', 'شخصان يؤكدان الدم والعلاج الكيماوي', 'Two people confirm blood and chemo', 'كيس دم لمريض آخر', 'Blood given to the wrong patient', ['بنك الدم', 'Blood bank']),
  C('critical', 'care', 'correct', 'النتيجة الحرجة يجب الاطلاع عليها', 'Critical results must be seen', 'نتيجة خطيرة لم يطّلع عليها أحد', 'A dangerous result nobody read', ['الطبيب المعالج', 'Treating doctor']),
  C('discharge', 'care', 'prevent', 'خروج آمن', 'Safe discharge', 'خروج قبل ظهور النتيجة', 'Leaving with results still pending', ['الطبيب المعالج', 'Treating doctor']),
  C('glass', 'care', 'detect', 'الفتح الطارئ بسبب ومراجعة', 'Emergency access is reviewed', 'أن يطّلع أحد على ملف مريض ليس مريضه', "Browsing a stranger's record", ['مسئول حماية البيانات', 'Data protection officer']),
  C('unverified', 'care', 'detect', 'الأوراق القديمة تُراجع أولًا', 'Old paper is checked first', 'معلومة خاطئة من ورقة قديمة تُعامل كحقيقة', 'An old paper error taken as fact', ['السجلات الطبية', 'Medical records']),
  C('derived', 'both', 'prevent', 'الوثيقة تصدر من خدمة فعلية', 'Documents come from real care', 'شهادة خُتمت دون فحص', 'A certificate stamped without a check', ['السجلات الطبية', 'Medical records']),
  C('fair', 'admin', 'prevent', 'تكليف بقاعدة معلنة', 'Placement by a public rule', 'واسطة في توزيع الأطباء', 'Favouritism in posting doctors', 94),
  C('audit', 'admin', 'prevent', 'المراجعة الداخلية لا تنفّذ', 'Internal audit never operates', 'أن يراجع صاحب القرار قراره بنفسه', 'Whoever decides also audits the decision', 6),
  C('preauth', 'admin', 'prevent', 'الموافقة المسبقة قبل المطالبة', 'Pre-authorization before a claim', 'خدمة خارج التغطية تُقدَّم ثم تُرفض مطالبتها', 'A service outside the plan is given, then its claim is refused', ['التأمين الصحي', 'Health insurance']),
  C('chain', 'care', 'detect', 'سلسلة العينة كاملة', 'The sample chain is complete', 'نتيجة من عينة ضاعت أو تأخرت في الطريق', 'A result from a sample that was lost or delayed', ['المعامل', 'Laboratories']),
  C('qualify', 'admin', 'prevent', 'المؤهل يُتحقق منه أولًا', 'Qualifications are verified first', 'علاوة أو ترقية بشهادة لم يؤكدها أحد', 'An allowance or promotion on a document nobody confirmed', 27),
  C('inplan', 'admin', 'prevent', 'لا تمويل خارج الخطة', 'No funding outside the plan', 'مشروع لا يخدم أي هدف معتمد', 'A project that serves no approved goal', 38),
  C('onefund', 'admin', 'prevent', 'النشاط لا يُموَّل مرتين', 'An activity is not funded twice', 'مصدران يدفعان التكلفة نفسها', 'Two sources pay the same cost', 100),
  C('purpose', 'admin', 'prevent', 'المال لغرضه فقط', 'Money stays with its purpose', 'صرف تمويل نشاط على نشاط آخر', 'Money for one activity spent on another', 100),
  C('extok', 'admin', 'prevent', 'موافقات القرض قبل التوقيع', 'Loan approvals before signing', 'توقيع قرض لم توافق عليه الجهات المختصة', 'Signing a loan the responsible bodies never approved', 36),
  C('clinpharm', 'care', 'prevent', 'مراجعة الدواء قبل تجهيزه', 'Medicine reviewed before preparation', 'دواء يُصرف قبل مراجعة الصيدلي الإكلينيكي', 'Medicine dispensed before the clinical pharmacist’s review', ['الصيدلية', 'Pharmacy']),
  C('circ', 'admin', 'prevent', 'التعميم في حدود النطاق', 'Circulars stay in scope', 'تعميم على جهات لا تتبع من أصدره', 'A circular to units the issuer does not head', 6),
  C('sentlock', 'admin', 'prevent', 'الخطاب المُرسل لا يُعدّل', 'A sent letter is locked', 'تغيير نص خطاب بعد إرساله', 'Changing a letter after it was sent', ['الجهة صاحبة البريد', 'The unit that owns the mailbox']),
  C('answered', 'admin', 'prevent', 'لا إغلاق قبل الرد', 'No closing before a reply', 'إغلاق خطاب لم يرد عليه أحد', 'Closing a letter nobody answered', ['الجهة صاحبة البريد', 'The unit that owns the mailbox']),
  C('adviser', 'admin', 'prevent', 'لا اعتماد دون تفويض', 'No approval without delegation', 'معاون أو مستشار يعتمد دون تفويض مكتوب', 'An aide or adviser approving with no written delegation', 6),
  C('file', 'both', 'prevent', 'مرفقات آمنة', 'Safe attachments', 'ملف مريض يُرسل لمن لا يحق له', 'A patient file sent to someone not allowed to see it', 97),
  C('study', 'both', 'prevent', 'بيانات البحث لسؤالها فقط', 'Research data serve one question', 'متغير زائد، أو سؤال آخر، أو جدول يكشف شخصًا', 'An extra variable, another question, or a table that reveals someone', 99),
  C('licvalid', 'both', 'prevent', 'لا عمل دون ترخيص سارٍ', 'No work without a valid licence', 'ممارس أو منشأة يعملان بترخيص منتهٍ أو موقوف', 'A practitioner or facility working on an expired or suspended licence', 42),
  C('assessor', 'admin', 'prevent', 'استقلال المقيّم', 'Independent assessor', 'أن يقيّم المنشأة من درّبها أو له مصلحة فيها', 'An assessor who trained the facility or gains from it', ['{body.acc2}', '{body.acc2}']),
  C('examiner', 'admin', 'prevent', 'من عاين لا يقرر', 'Inspectors do not decide', 'شخص واحد يعاين ويصدر القرار', 'One person inspects and decides', 42),
  C('viol', 'admin', 'prevent', 'المخالفة لها مهلة ودليل', 'Violations have a deadline and proof', 'إغلاق مخالفة دون دليل، أو تركها دون إجراء', 'A violation closed with no proof, or left alone', 42),
  C('yearly', 'admin', 'prevent', 'مرور كل سنة على الأقل', 'A visit at least every year', 'منشأة تمر عليها سنة دون زيارة', 'A facility with no visit for a year', 42),
  C('accfirst', 'admin', 'prevent', 'الاعتماد قبل التعاقد', 'Accreditation before a contract', 'سداد لمنشأة غير معتمدة', 'Paying a facility that is not accredited', ['{body.ins}', '{body.ins}']),
  C('fund', 'admin', 'prevent', 'شهادة الصندوق قبل الترخيص', 'Fund certificate before a licence', 'ترخيص يصدر أو يُجدد دون الشهادة', 'A licence issued or renewed without it', 42),
  C('pack', 'care', 'prevent', 'العبوة في مكان واحد وتُصرف مرة', 'A pack is in one place and dispensed once', 'صرف عبوة موقوفة أو منتهية أو صُرفت من قبل', 'Dispensing a stopped, expired or used pack', ['{body.drug2}', '{body.drug2}']),
  C('onesys', 'admin', 'prevent', 'نظام تأمين واحد لكل مواطن في كل تاريخ', 'One insurance system for each citizen on each date', 'تغطية مزدوجة أو فترة بلا تغطية', 'Double cover, or a time with none', ['{body.ins}', '{body.ins}']),
  C('necessity', 'admin', 'prevent', 'سند للشراء خارج الشراء الموحد', 'A document to buy outside unified procurement', 'شراء مباشر دون ضرورة معتمدة', 'Direct buying with no approved necessity', 101),
  C('publish', 'admin', 'prevent', 'لا نشر قبل القرار النهائي', 'No publishing before a final decision', 'مخالفة تظهر للناس قبل انتهاء التظلم', 'A violation shown to the public before the appeal ends', 42),
  C('log', 'both', 'detect', 'سجل لا يمكن تعديله', 'A log that shows tampering', 'أن يمحو أحد أثر قراره', 'Someone erases their own trace', 24),
]
export const controlOf = (id: string) => CONTROLS.find((c) => c.id === id)!
