import type { IconName } from './Icon'
import type { JobId } from './roles'
import { l, type L } from './rules'

// Every post in the structure: its tier, its legal class, what it sees, what it does and how much it may approve.
// A post is a seat. A person holds it from one date to another, and the permissions stay with the seat.
// Leading posts head a sector, a central administration or a general department; supervisory posts head a department (Civil Service Law 81 of 2016).
// Classes below headquarters, limits and rights are our proposal, and the structure administrator can edit them.
export type Tier = 'authority' | 'aides' | 'upper' | 'middle' | 'exec' | 'staff'
export type Cls = 'authority' | 'advisory' | 'leading' | 'supervisory' | 'none'
export const TIERS: Record<Tier, L> = { authority: l('السلطة المختصة', 'Competent authority'), aides: l('معاونو الوزير', 'Minister’s aides'), upper: l('الإدارة العليا', 'Senior management'), middle: l('الإدارة الوسطى', 'Middle management'), exec: l('الإدارة التنفيذية', 'Operational management'), staff: l('العاملون', 'Staff') }
export const CLASSES: Record<Cls, L> = { authority: l('السلطة المختصة', 'Competent authority'), advisory: l('غير تنفيذية، إلا بتفويض', 'Not executive, unless delegated'), leading: l('قيادية', 'Leading'), supervisory: l('إشرافية', 'Supervisory'), none: l('غير إشرافية', 'Not supervisory') }
/** Where the post sits. It decides which lists the sign-in shows. */
export type Seat = 'top' | 'node' | 'gov' | 'dist' | 'hosp' | 'unit' | 'body'
/** How far a circular from this post goes. Null: this post cannot issue one. */
export type Reach = 'all' | 'node' | 'gov' | 'dist' | 'fac' | null
export type Family = 'lead' | 'doctor' | 'nursing' | 'pharmacy' | 'support' | 'admin' | 'control'
export const FAMILIES: Record<Family, L> = { lead: l('القيادات', 'Leadership'), doctor: l('الأطباء', 'Doctors'), nursing: l('التمريض والرائدات', 'Nursing and visitors'), pharmacy: l('الصيادلة', 'Pharmacists'), support: l('الأخصائيون والفنيون', 'Specialists and technicians'), admin: l('الإداريون', 'Administrators'), control: l('الرقابة والشئون القانونية', 'Oversight and legal') }
export interface Post { id: string; seat: Seat; tier: Tier; cls: Cls; family: Family; i: IconName; name: L; sees: L; does: L; limit: number; circ: Reach; job: JobId; dept?: string; care?: 'doctor' | 'nurse' | 'result' | 'dispense'; only?: number }

const USUAL: Record<Tier, Cls> = { authority: 'authority', aides: 'advisory', upper: 'leading', middle: 'supervisory', exec: 'supervisory', staff: 'none' }
const P = (id: string, seat: Seat, tier: Tier, family: Family, i: IconName, name: L, sees: L, does: L, job: JobId, x: Partial<Post> = {}): Post => ({ id, seat, tier, cls: USUAL[tier], family, i, name, sees, does, limit: 0, circ: null, job, ...x })
const care = l('ملفات مرضى القسم', 'Records of patients in the department'), own = l('طلبات القسم المحوّلة إليه', 'Orders sent to the department')
const sign = l('يعتمد الخطابات والقرارات في حدّه', 'Signs letters and decisions within the limit')
export const POSTS: Post[] = [
  P('minister', 'top', 'authority', 'lead', 'decision', l('الوزير', 'The Minister'), l('كل المحافظات والقطاعات', 'All governorates and sectors'), l('يعتمد القرارات ويصدر التعميمات', 'Approves decisions and issues circulars'), 'decision', { limit: 1_000_000_000, circ: 'all' }),
  P('vice', 'top', 'aides', 'lead', 'decision', l('نائب الوزير', 'Deputy Minister'), l('كل المحافظات والقطاعات', 'All governorates and sectors'), l('يعلّق ويُعدّ المسودة، ويعتمد بالتفويض', 'Comments and drafts, and approves when delegated'), 'manager'),
  P('assistant', 'top', 'aides', 'lead', 'manager', l('مساعد الوزير', 'Assistant Minister'), l('الملفات المسندة إليه', 'The files assigned to the post'), l('يتابع التنفيذ ويرفع تقريرًا', 'Follows delivery and reports'), 'manager'),
  P('aide', 'top', 'aides', 'lead', 'manager', l('معاون الوزير', 'Aide to the Minister'), l('الملفات المسندة إليه', 'The files assigned to the post'), l('يجهّز العرض ويتابع الردود', 'Prepares briefs and follows replies'), 'manager'),
  P('advisor', 'top', 'aides', 'lead', 'manager', l('مستشار الوزير', 'Advisor to the Minister'), l('الموضوعات المحالة إليه', 'Subjects referred to the post'), l('يكتب رأيًا في كل موضوع', 'Writes an opinion on each subject'), 'manager'),
  P('head', 'node', 'middle', 'lead', 'manager', l('مدير', 'Head'), l('إدارته وما يتبعها', 'The department and what is under it'), sign, 'manager', { limit: 100_000, circ: 'node' }),
  P('spec', 'node', 'staff', 'admin', 'admin', l('أخصائي', 'Specialist'), l('المعاملات المحالة إليه', 'Requests assigned to the post'), l('يدرس المعاملة ويعد الرد', 'Studies the request and drafts the answer'), 'admin'),
  P('clerk', 'node', 'staff', 'admin', 'office', l('كاتب صادر ووارد', 'Registry clerk'), l('دفتر الصادر والوارد', 'The register of letters'), l('يقيّد الخطابات ويوزعها', 'Registers and distributes letters'), 'admin'),
  P('auditor', 'node', 'staff', 'control', 'audit', l('مراجع داخلي', 'Internal auditor'), l('الإجراءات والمدد والسجل', 'Processes, time and the log'), l('يفحص الحالة ويكتب الملاحظة', 'Examines the case and writes the finding'), 'gov', { only: 28 }),
  P('structure', 'node', 'staff', 'admin', 'gov', l('مسئول الهيكل', 'Structure administrator'), l('الهيكل والوظائف والتفويضات', 'The structure, posts and delegations'), l('يعدّل الوظائف ويسجل التفويض', 'Edits posts and records delegations'), 'gov', { only: 107 }),
  P('bodyhead', 'body', 'upper', 'lead', 'decision', l('رئيس الهيئة', 'Head of the authority'), l('منشآت الهيئة', 'Facilities of the authority'), sign, 'decision', { limit: 5_000_000, circ: 'node' }),
  P('reviewer', 'body', 'staff', 'control', 'insurer', l('مراجع مطالبات', 'Claims reviewer'), l('المطالبات وأختامها، دون التشخيص', 'Claims and stamps, not diagnoses'), l('يراجع المطالبة ويكتب السبب', 'Reviews claims and writes the reason'), 'insurer'),
  P('under', 'gov', 'upper', 'lead', 'manager', l('مدير مديرية الشئون الصحية', 'Health directorate director'), l('كل منشآت المحافظة', 'All facilities in the governorate'), sign, 'manager', { limit: 1_000_000, circ: 'gov' }),
  P('depcare', 'gov', 'middle', 'lead', 'hospital', l('وكيل المديرية للطب العلاجي', 'Directorate deputy, curative care'), l('مستشفيات المديرية', 'Directorate hospitals'), l('يتابع المستشفيات ويوزع الموارد', 'Follows hospitals and shares resources'), 'manager', { limit: 250_000 }),
  P('depprev', 'gov', 'middle', 'lead', 'controls', l('وكيل المديرية للطب الوقائي', 'Directorate deputy, preventive care'), l('بلاغات الأمراض والتطعيمات', 'Disease reports and vaccination'), l('يتابع الترصد ومكافحة العدوى', 'Follows surveillance and infection control'), 'manager', { limit: 250_000 }),
  P('dprim', 'gov', 'middle', 'lead', 'visitor', l('مدير إدارة الرعاية الأساسية', 'Primary care manager'), l('وحدات ومراكز طب الأسرة', 'Family medicine units and centres'), l('يتابع التغطية والزيارات', 'Follows coverage and home visits'), 'manager', { limit: 50_000 }),
  P('dpharm', 'gov', 'middle', 'pharmacy', 'pharm', l('مدير إدارة الصيدلة', 'Pharmacy manager'), l('أرصدة الأدوية بالمحافظة', 'Medicine stock in the governorate'), l('ينقل الرصيد ويعالج النواقص', 'Moves stock and covers shortages'), 'pharm', { limit: 50_000 }),
  P('dnurse', 'gov', 'middle', 'nursing', 'nurse', l('مدير إدارة التمريض', 'Nursing manager'), l('أطقم التمريض بالمحافظة', 'Nursing teams in the governorate'), l('يوزع التمريض ويتابع التدريب', 'Places nurses and follows training'), 'manager', { limit: 50_000 }),
  P('dhr', 'gov', 'middle', 'admin', 'staff', l('مدير الموارد البشرية', 'Human resources manager'), l('ملفات العاملين، دون بيانات المرضى', 'Employee files, not patient data'), l('يعتمد النقل والندب والإجازات', 'Approves transfers, secondments and leave'), 'manager', { limit: 50_000 }),
  P('gspec', 'gov', 'staff', 'admin', 'admin', l('أخصائي شئون إدارية', 'Administrative specialist'), l('المعاملات المحالة إليه', 'Requests assigned to the post'), l('يجهّز الخطاب ويرفعه للاعتماد', 'Prepares the letter for signature'), 'admin'),
  P('dhead', 'dist', 'exec', 'lead', 'manager', l('مدير إدارة صحية أو منطقة طبية', 'Health district or medical zone manager'), l('وحدات ومراكز الإدارة', 'Units and centres of the district'), sign, 'manager', { limit: 100_000, circ: 'dist' }),
  P('dprev', 'dist', 'staff', 'doctor', 'controls', l('مسئول الطب الوقائي', 'Preventive medicine officer'), l('بلاغات الأمراض بالإدارة', 'Disease reports in the district'), l('يتابع البلاغ ويزور الموقع', 'Follows the report and visits the site'), 'gov'),
  P('visits', 'dist', 'staff', 'nursing', 'visitor', l('مشرف الرائدات', 'Visitors’ supervisor'), l('خطوط سير الرائدات وزياراتهن', 'Visitors’ routes and visits'), l('يوزع الزيارات ويراجعها', 'Assigns and reviews visits'), 'admin'),
  P('stat', 'dist', 'staff', 'admin', 'kpis', l('فني تسجيل طبي وإحصاء', 'Medical records and statistics technician'), l('الأرقام المجمعة، دون أسماء المرضى', 'Totals, not patient names'), l('يراجع البيان الشهري ويرفعه', 'Checks and submits the monthly return'), 'admin'),
  P('hhead', 'hosp', 'exec', 'lead', 'hospital', l('مدير المستشفى', 'Hospital director'), l('مؤشرات المستشفى، دون فتح الملفات', 'Hospital indicators, not patient records'), sign, 'manager', { limit: 100_000, circ: 'fac' }),
  P('hdep', 'hosp', 'exec', 'lead', 'hospital', l('نائب مدير المستشفى', 'Deputy hospital director'), l('مؤشرات المستشفى', 'Hospital indicators'), l('ينوب عن المدير ويتابع الأقسام', 'Stands in and follows departments'), 'manager', { limit: 50_000 }),
  P('ward', 'hosp', 'exec', 'doctor', 'doctorJob', l('رئيس قسم', 'Head of department'), care, l('يعتمد الخطط العلاجية ويوزع العمل', 'Approves treatment plans and assigns work'), 'doctor', { limit: 10_000, circ: 'fac', dept: 'ward', care: 'doctor' }),
  P('consult', 'hosp', 'staff', 'doctor', 'doctorJob', l('استشاري', 'Consultant'), care, l('يكشف ويقرر العلاج والعمليات', 'Examines and decides treatment and surgery'), 'doctor', { dept: 'ward', care: 'doctor' }),
  P('doctor', 'hosp', 'staff', 'doctor', 'doctorJob', l('أخصائي', 'Specialist doctor'), care, l('يكشف ويطلب ويكتب العلاج', 'Examines, orders and prescribes'), 'doctor', { dept: 'ward', care: 'doctor' }),
  P('resident', 'hosp', 'staff', 'doctor', 'doctorJob', l('طبيب مقيم', 'Resident doctor'), care, l('يتابع المريض ويسجل الملاحظات', 'Follows the patient and writes notes'), 'doctor', { dept: 'ward', care: 'doctor' }),
  P('matron', 'hosp', 'exec', 'nursing', 'nurse', l('مدير التمريض', 'Director of nursing'), l('أطقم التمريض ونوباتها', 'Nursing teams and shifts'), l('يوزع النوبات ويراجع الجودة', 'Assigns shifts and reviews quality'), 'manager', { circ: 'fac' }),
  P('charge', 'hosp', 'exec', 'nursing', 'nurse', l('مشرف تمريض', 'Nursing supervisor'), care, l('يراجع العلامات الحيوية والجرعات', 'Reviews vital signs and doses'), 'nurse', { dept: 'ward', care: 'nurse' }),
  P('nurse', 'hosp', 'staff', 'nursing', 'nurse', l('ممرض', 'Nurse'), care, l('يسجل العلامات الحيوية ويعطي الجرعات', 'Records vital signs and gives doses'), 'nurse', { dept: 'ward', care: 'nurse' }),
  P('pharm', 'hosp', 'staff', 'pharmacy', 'pharm', l('صيدلي', 'Pharmacist'), own, l('يراجع الروشتة ويصرفها', 'Reviews and dispenses prescriptions'), 'pharm', { dept: 'pharm', care: 'dispense' }),
  P('chemist', 'hosp', 'staff', 'support', 'lab', l('فني معمل', 'Laboratory technician'), own, l('يستلم العينة ويسجل النتيجة', 'Receives samples and records results'), 'lab', { dept: 'lab', care: 'result' }),
  P('radtech', 'hosp', 'staff', 'support', 'rad', l('فني أشعة', 'Radiology technician'), own, l('ينفذ الفحص ويسجل النتيجة', 'Performs scans and records results'), 'rad', { dept: 'rad', care: 'result' }),
  P('blood', 'hosp', 'staff', 'support', 'heart', l('مسئول بنك الدم', 'Blood bank officer'), own, l('يطابق الفصيلة ويسلم الكيس', 'Matches the group and issues units'), 'lab', { dept: 'blood', care: 'result' }),
  P('physio', 'hosp', 'staff', 'support', 'physio', l('أخصائي علاج طبيعي', 'Physiotherapist'), own, l('ينفذ الجلسات ويسجل التقدم', 'Runs sessions and records progress'), 'nurse', { dept: 'physio', care: 'result' }),
  P('diet', 'hosp', 'staff', 'support', 'heart', l('أخصائي تغذية علاجية', 'Clinical dietitian'), own, l('يكتب خطة التغذية', 'Writes the nutrition plan'), 'nurse', { dept: 'diet', care: 'result' }),
  P('infect', 'hosp', 'staff', 'control', 'controls', l('مسئول مكافحة العدوى', 'Infection control officer'), l('حالات العزل ونتائج المزارع', 'Isolation cases and culture results'), l('يقرر العزل ويتابع الالتزام', 'Decides isolation and follows compliance'), 'gov', { dept: 'infect', care: 'result' }),
  P('quality', 'hosp', 'staff', 'control', 'gov', l('مسئول الجودة وسلامة المرضى', 'Quality and patient safety officer'), l('الحوادث والمؤشرات، دون الأسماء', 'Incidents and indicators, not names'), l('يحلل الحادث ويتابع التصحيح', 'Analyses incidents and follows corrections'), 'gov'),
  P('social', 'hosp', 'staff', 'support', 'family', l('أخصائي اجتماعي', 'Social worker'), own, l('يبحث الحالة ويساند الأسرة', 'Assesses the case and supports the family'), 'admin', { dept: 'social', care: 'result' }),
  P('desk', 'hosp', 'staff', 'admin', 'office', l('موظف استقبال', 'Receptionist'), l('بيانات الهوية والموعد فقط', 'Identity and appointment only'), l('يسجل الوصول ويوجّه المريض', 'Records arrival and directs the patient'), 'admin', { dept: 'desk' }),
  P('records', 'hosp', 'staff', 'admin', 'papers', l('فني سجلات طبية', 'Medical records technician'), l('حالة الملف، دون محتواه الطبي', 'File status, not its medical content'), l('يستكمل الملف ويجيب طلبات النسخ', 'Completes files and answers copy requests'), 'admin', { dept: 'records' }),
  P('accounts', 'hosp', 'staff', 'admin', 'cover', l('محاسب التأمين', 'Insurance accountant'), l('الخدمة وسعرها، دون التشخيص', 'The service and price, not the diagnosis'), l('يجهّز المطالبة ويتابع سدادها', 'Prepares claims and follows payment'), 'admin', { dept: 'finance' }),
  P('store', 'hosp', 'staff', 'admin', 'unit', l('أمين مخزن', 'Storekeeper'), l('أرصدة المخزن', 'Stock levels'), l('يستلم ويصرف بإذن معتمد', 'Receives and issues against approval'), 'admin'),
  P('engineer', 'hosp', 'staff', 'support', 'flows', l('فني صيانة أجهزة طبية', 'Medical equipment technician'), l('سجل الأجهزة وأعطالها', 'The equipment and fault register'), l('يصلح الجهاز ويثبت الاختبار', 'Repairs and records the test'), 'admin'),
  P('uhead', 'unit', 'exec', 'lead', 'manager', l('مدير الوحدة', 'Unit manager'), l('مؤشرات الوحدة وفريقها', 'Unit indicators and team'), sign, 'manager', { limit: 10_000, circ: 'fac' }),
  P('famdoc', 'unit', 'staff', 'doctor', 'doctorJob', l('طبيب أسرة', 'Family doctor'), l('ملفات أسر الوحدة', 'Records of the unit’s families'), l('يكشف ويتابع ويحيل', 'Examines, follows up and refers'), 'doctor', { dept: 'unit', care: 'doctor' }),
  P('dentist', 'unit', 'staff', 'doctor', 'doctorJob', l('طبيب أسنان', 'Dentist'), l('مرضى عيادة الأسنان', 'Dental clinic patients'), l('يكشف ويعالج ويسجل', 'Examines, treats and records'), 'doctor', { dept: 'dental', care: 'doctor' }),
  P('unurse', 'unit', 'staff', 'nursing', 'nurse', l('ممرض الوحدة', 'Unit nurse'), l('مرضى اليوم والتطعيمات', 'Today’s patients and vaccinations'), l('يسجل القياسات ويعطي التطعيم', 'Records readings and gives vaccines'), 'nurse', { dept: 'unit', care: 'nurse' }),
  P('upharm', 'unit', 'staff', 'pharmacy', 'pharm', l('صيدلي الوحدة', 'Unit pharmacist'), own, l('يصرف العلاج الشهري', 'Dispenses monthly treatment'), 'pharm', { dept: 'pharm', care: 'dispense' }),
  P('visitor', 'unit', 'staff', 'nursing', 'visitor', l('رائدة صحية', 'Community health visitor'), l('أسر خط سيرها فقط', 'Only the families on the route'), l('تزور وتقيس في المنزل', 'Visits and measures at home'), 'visitor'),
]
const BY = new Map(POSTS.map((p) => [p.id, p]))
export const postById = (id: string) => BY.get(id)!
