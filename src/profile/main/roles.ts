import { capNow } from '../../accounts'
import type { IconName } from '../../Icon'
import { ITEMS } from '../../hospital'
import type { EmrTab } from '../../emr'
import { parse } from '../../people'
import { rightsOf } from '../../powers'
import { below } from '../../relations'
import { l, type L } from '../../rules'
import type { Action, Screen, State } from '../../state'
import { deep } from '../words'

// Who is using the platform. Each job sees one page: three steps to start with, its own services, and an example.
export type JobId = 'patient' | 'doctor' | 'nurse' | 'pharm' | 'lab' | 'rad' | 'visitor' | 'admin' | 'insurer' | 'manager' | 'decision' | 'aide' | 'watch' | 'audit' | 'gov' | 'privacy' | 'body' | 'inspect'
export type GroupId = 'citizen' | 'health' | 'office' | 'lead' | 'oversee'
export type Via = 'roles' | 'services' | 'about'
/** What the app offers after an action: the next step of the role, or one natural follow-up. */
export type Next = { step: number } | { end: true } | { key: string } | null
export interface RoleState { job: JobId | null; group: GroupId | null; steps: Record<string, number[]>; next: Next; see: string | null; via: Via | null }
export type RoleAction = { t: 'job'; id: JobId | null; group?: GroupId | null } | { t: 'step'; n: number } | { t: 'tested' } | { t: 'leave' }
export const seedRoles = (): RoleState => ({ job: null, group: null, steps: {}, next: null, see: null, via: null })
export interface Entry { i: IconName; name: L; to: Screen; run?: Action[] }
/** `by` says which action completes the step. A step without it is done once it is opened. */
export interface Step extends Omit<Entry, 'i'> { by?: (a: { t: string } & Record<string, unknown>) => boolean; see?: string; prep?: (s: State) => Action[] }
export type Head = 'today' | 'patients' | 'team' | 'requests' | 'file'
export const HEADS: Record<Head, L> = { today: l('عملي اليوم', 'My work today'), patients: l('المرضى', 'Patients'), team: l('المتابعة', 'Follow-up'), requests: l('الطلبات', 'Requests'), file: l('ملفي', 'My file') }
export interface Job { id: JobId; i: IconName; name: L; menu: Partial<Record<Head, Entry[]>>; start: [Step, Step, Step]; stories: string[] }

const go = (i: IconName, ar: string, en: string, to: Screen, ...run: Action[]): Entry => ({ i, name: l(ar, en), to, run })
const step = (ar: string, en: string, to: Screen, run: Action[] = [], more: Pick<Step, 'by' | 'see' | 'prep'> = {}): Step => ({ name: l(ar, en), to, run, ...more })
const does = (...ts: string[]): Step['by'] => (a) => ts.includes(a.t)
const hosp = (dept: string, pid: string, tab: 'sum' | 'ask'): Action => ({ t: 'hosp', dept, pid, tab }), at = (dept: string): Action => ({ t: 'hosp', dept, tab: 'ask' }), hub = (role: State['role'], tab: State['tab'] = 'mine', sel: string | null = null): Action => ({ t: 'hub', role, tab, sel })
const mine = (me: string) => [go('hr', 'ملفي الوظيفي', 'My employee file', 'hr', { t: 'hr', me, view: 'me' })]
const lic = go('card', 'ترخيصي', 'My licence', 'pracs', { t: 'prac', id: null })
const letters = go('letters', 'البريد', 'Mail', 'letters')
const refer = go('refer', 'الإحالات', 'Referrals', 'refer'), review = go('done', 'تنتظر المراجعة', 'To review', 'review'), cover = go('cover', 'التغطية والمطالبات', 'Cover and claims', 'cover', hub('hospital')), samples = go('samples', 'العينات', 'Samples', 'samples')
const between = go('between', 'الجهات والعلاقات', 'Bodies and relations', 'between', { t: 'net', tab: 'map' }), plan = go('plan', 'الخطة والتمويل', 'Plan and funding', 'plan', { t: 'pl', tab: 'tree' }), legal = go('legal', 'الأساس القانوني', 'Legal basis', 'legal'), log = go('log', 'السجل المختوم', 'Sealed log', 'log'), controls = go('controls', 'اختبر الضوابط', 'Test the controls', 'controls'), flows = go('flows', 'سير العمل', 'Workflows', 'flows')
const stock = go('stock', 'رصيد المخزن والأجهزة', 'Stock and devices', 'stock'), money = go('money', 'أين ذهب المال؟', 'Where did the money go?', 'money')
const team = step('راجع فريقك', 'Review your team', 'hr', [{ t: 'hr', view: 'board' }])
const newReq = go('newReq', 'معاملة جديدة', 'New request', 'hub', { t: 'hub', tab: 'new', sel: null }), track = go('stock', 'التتبع', 'Tracking', 'track')
const openings = go('lock', 'الفتح الطارئ للملفات', 'Emergency openings', 'openings')
const circular = step('أصدر تعميمًا داخليًا', 'Issue an internal circular', 'letters', [], { by: does('circNew') })
const work = (ar: string, en: string) => step(ar, en, 'hub', [hub('emp')]), act = (ar: string, en: string) => step(ar, en, 'hub', [hub('emp')], { by: does('txAct') })
const readMail = step('اقرأ ما أُحيل إليك', 'Read what was referred to you', 'letters')
const bodyPage = go('between', 'الهيئات والجهات', 'Health bodies', 'bodies')
const brief = go('brief', 'الموجز التنفيذي', 'Executive brief', 'brief')
const orders = step('أصدر قرارًا', 'Issue a decision', 'between', [{ t: 'net', tab: 'orders', sel: 'new:strips' }], { by: does('ordNew') }), test = step('اختبر ضابطًا', 'Test a control', 'controls', [], { by: does('tested') })

export const JOB_GROUPS: { id: GroupId; i: IconName; name: L; line: L; jobs: Job[] }[] = [
  { id: 'citizen', i: 'citizen', name: l('مواطن أو مريض', 'Citizen or patient'), line: l('احجز، وتابع ملفك، واطلب وثيقة', 'Book, follow your record, request a document'), jobs: [
    { id: 'patient', i: 'citizen', name: l('مواطن أو مريض', 'Citizen or patient'), stories: ['tour', 'wedding'],
      start: [step('افتح ملفك', 'Open your record', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'record' }]), step('اعرف أقرب مكان واحجز', 'Find the nearest place and book', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'where' }], { by: does('txStart') }), step('اطلب وثيقة', 'Request a document', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'home' }], { by: does('docIssue', 'docMissing') })],
      menu: { today: [go('pin', 'أقرب مكان', 'Nearest place', 'me', { t: 'whom', whom: 'self' }, { t: 'me', tab: 'where' }), go('me', 'خدماتي', 'My services', 'me', { t: 'whom', whom: null }, { t: 'me', tab: 'services' }), go('papers', 'مواعيدي ووثائقي', 'Dates and documents', 'me', { t: 'me', tab: 'home' })], file: [go('heart', 'ملفي', 'My record', 'me', { t: 'whom', whom: 'self' }, { t: 'me', tab: 'record' }), go('privacy', 'خصوصيتي', 'My privacy', 'me', { t: 'whom', whom: 'self' }, { t: 'me', tab: 'privacy' })], team: [go('family', 'قياس بجهاز الأسرة', 'Measure at home', 'family'), go('physio', 'تمارين العلاج الطبيعي', 'Physiotherapy exercises', 'physio'), go('sms', 'رسائلي', 'My messages', 'sms')] } },
  ] },
  { id: 'health', i: 'health', name: l('مقدم خدمة صحية', 'Health worker'), line: l('مرضاك وطلباتهم في مكان واحد', 'Your patients and their orders in one place'), jobs: [
    { id: 'doctor', i: 'doctorJob', name: l('طبيب', 'Doctor'), stories: ['chest', 'emergency'],
      start: [step('افتح ملف مريض', 'Open a patient’s record', 'hospital', [hosp('unit', 'p2', 'sum')]), step('اطلب تحليلًا أو اكتب روشتة', 'Order a test or a prescription', 'hospital', [hosp('unit', 'p2', 'ask')], { by: does('order') }), step('راجع تنبيهات المتابعة عن بعد', 'Review remote follow-up alerts', 'doctor')],
      menu: { today: [go('hospital', 'مرضى الوحدة', 'Unit patients', 'hospital', hosp('unit', 'p2', 'ask')), go('doctor', 'المتابعة عن بعد', 'Remote follow-up', 'doctor')], patients: [refer, go('rx', 'الروشتات', 'Prescriptions', 'rx'), samples], requests: [cover, letters], file: mine('W-01') } },
    { id: 'nurse', i: 'nurse', name: l('تمريض', 'Nurse'), stories: ['chest'],
      start: [step('افتح مرضى القسم', 'Open the ward patients', 'hospital', [hosp('obgyn', 'p3', 'sum')]), step('سجّل العلامات الحيوية', 'Record vital signs', 'hospital', [{ t: 'emr', view: 'file', tab: 'vit' }], { by: does('vitals') }), step('أعطِ الجرعات المستحقة', 'Give the due doses', 'hospital', [{ t: 'emr', view: 'file', tab: 'meds' }], { by: does('dose') })],
      menu: { today: [go('hospital', 'مرضى القسم', 'Ward patients', 'hospital', hosp('obgyn', 'p3', 'sum'))], patients: [samples, refer], requests: [letters], file: [...mine('W-02'), lic] } },
    { id: 'pharm', i: 'pharm', name: l('صيدلي', 'Pharmacist'), stories: ['rescue'],
      start: [step('افتح الروشتات المنتظرة', 'Open waiting prescriptions', 'rx'), step('اصرف روشتة', 'Dispense a prescription', 'rx', [], { by: does('rxGive') }), step('راجع دواءً ناقصًا', 'Review a missing medicine', 'unit')],
      menu: { today: [review, go('rx', 'روشتات تنتظر الصرف', 'Prescriptions to dispense', 'rx'), go('unit', 'تجهيز الأدوية', 'Packing', 'unit')], patients: [go('hospital', 'طلبات الأقسام', 'Ward orders', 'hospital', at('pharm')), stock], requests: [letters], file: [...mine('W-05'), lic] } },
    { id: 'lab', i: 'lab', name: l('معمل', 'Laboratory'), stories: ['chest'],
      start: [step('استلم عينة', 'Receive a sample', 'samples', [], { see: 'S-0998', by: (a) => a.t === 'smStep' && a.k === 'received' }), step('سجّل النتيجة', 'Record the result', 'samples', [], { see: 'S-0998', by: (a) => a.t === 'smStep' && a.k === 'result' }), step('راجع عينة بها خطوة ناقصة', 'Review a sample with a missing step', 'samples', [], { see: 'S-0997' })],
      menu: { today: [samples], patients: [go('hospital', 'طلبات الأقسام', 'Ward orders', 'hospital', at('lab'))], requests: [letters], file: [...mine('W-11'), lic] } },
    { id: 'rad', i: 'rad', name: l('أشعة', 'Radiology'), stories: ['chest'],
      start: [step('افتح الطلبات', 'Open the orders', 'hospital', [hosp('rad', 'p3', 'ask')]), step('سجّل النتيجة', 'Record the result', 'hospital', [hosp('rad', 'p3', 'ask')], { by: (a) => a.t === 'orderOp' && (a.op === 'result' || a.op === 'critical') }), step('راجع التغطية', 'Check the cover', 'cover', [hub('hospital')])],
      menu: { today: [go('hospital', 'طلبات الأشعة', 'Imaging orders', 'hospital', at('rad'))], patients: [cover], requests: [letters], file: [...mine('W-07'), lic] } },
    { id: 'visitor', i: 'visitor', name: l('رائدة صحية', 'Community health visitor'), stories: ['rescue', 'offline'],
      start: [step('سجّل الدخول', 'Sign in', 'login', [], { by: (a) => a.t === 'loginFace' && a.ok === true }), step('قِس ضغط مريض', 'Measure a patient’s blood pressure', 'visits', [], { by: does('finish') }), step('راجع مستلزماتك', 'Check your supplies', 'unit')],
      menu: { today: [go('visits', 'زيارات اليوم', 'Today’s visits', 'login')], patients: [samples, refer], requests: [go('unit', 'مستلزماتي', 'My supplies', 'unit')], file: mine('W-06') } },
  ] },
  { id: 'office', i: 'office', name: l('موظف إداري', 'Administrative staff'), line: l('المعاملات والمطالبات والمخاطبات', 'Requests, claims and letters'), jobs: [
    { id: 'admin', i: 'admin', name: l('موظف إداري', 'Administrative employee'), stories: ['letter', 'degree'],
      start: [step('افتح معاملاتك', 'Open your requests', 'hub', [hub('budget')]), step('نفّذ خطوة', 'Carry out a step', 'hub', [hub('budget', 'mine', 's5')], { by: does('txAct') }), step('تابع موعدها', 'Follow its due date', 'hub', [hub('budget', 'who')])],
      menu: { today: [go('hub', 'معاملاتي', 'My requests to handle', 'hub', hub('budget'))], requests: [go('newReq', 'معاملة جديدة', 'New request', 'hub', hub('emp', 'new')), letters, go('checkdoc', 'التحقق من وثيقة', 'Check a document', 'checkdoc')], file: mine('W-08') } },
    { id: 'insurer', i: 'insurer', name: l('مراجع التأمين', 'Insurance reviewer'), stories: ['fraud'],
      start: [step('افتح المطالبات', 'Open the claims', 'claims'), step('راجع الأختام', 'Review the stamps', 'claims', [], { see: 'C-104234' }), step('اتخذ القرار', 'Make the decision', 'claims', [], { see: 'C-104234', by: does('examined', 'answer') })],
      menu: { today: [go('cover', 'الموافقات والمطالبات', 'Approvals and claims', 'cover', hub('insurer')), go('claims', 'مطالبات الزيارات', 'Home visit claims', 'claims')], requests: [letters, bodyPage] } },
    { id: 'inspect', i: 'checkdoc', name: l('العلاج الحر والتفتيش', 'Private care and inspection'), stories: ['state'],
      start: [step('سجّل مرورًا على منشأة', 'Record a visit to a facility', 'sites'), act('نفّذ ما ينتظرك', 'Do what is waiting for you'), readMail],
      menu: { today: [go('home', 'سجل المنشآت', 'Facility register', 'sites'), go('hub', 'معاملاتي', 'My requests', 'hub', hub('emp'))], requests: [go('newReq', 'معاملة جديدة', 'New request', 'hub', hub('emp', 'new')), letters, bodyPage] } },
    { id: 'body', i: 'between', name: l('موظف بهيئة أو جهة', 'Staff of a health body'), stories: ['state'],
      start: [act('نفّذ ما ينتظرك', 'Do what is waiting for you'), step('افتح صفحة جهتك', 'Open your body’s page', 'bodies'), readMail],
      menu: { today: [bodyPage, go('card', 'السجل المهني', 'Professional register', 'pracs', { t: 'prac', id: null }), go('home', 'سجل المنشآت', 'Facility register', 'sites'), go('hub', 'معاملاتي', 'My requests', 'hub', hub('emp'))], requests: [go('newReq', 'معاملة جديدة', 'New request', 'hub', hub('emp', 'new')), letters, go('checkdoc', 'التحقق من وثيقة', 'Check a document', 'checkdoc')] } },
  ] },
  { id: 'lead', i: 'lead', name: l('مدير أو متخذ قرار', 'Manager or decision maker'), line: l('المؤشرات والخطة والموارد', 'Indicators, plan and resources'), jobs: [
    { id: 'manager', i: 'manager', name: l('رئيس قسم أو مدير', 'Department head or manager'), stories: ['placement', 'degree'],
      start: [step('راجع ما ينتظر اعتمادك', 'Review what awaits your approval', 'hub', [hub('head')]), step('افتح المؤشرات', 'Open the indicators', 'kpis'), orders],
      menu: { today: [go('hub', 'تنتظر قراري', 'Waiting for me', 'hub', hub('head')), letters], team: [go('hr', 'فريقي', 'My team', 'hr', { t: 'hr', me: 'W-10', view: 'board' }), go('staff', 'العجز والتكليف', 'Shortage and placement', 'staff'), between, go('overview', 'التقارير والإحصائيات', 'Reports and statistics', 'reports')], requests: [flows], file: mine('W-10') } },
    { id: 'aide', i: 'manager', name: l('معاون {leader}', 'Aide to {leader}'), stories: ['plan'],
      start: [step('اقرأ ما أُحيل إليك', 'Read what was referred to you', 'letters'), step('تابع الوحدات في نطاقك', 'Follow the units in your scope', 'between', [{ t: 'net', tab: 'map' }]), step('افتح المؤشرات', 'Open the indicators', 'kpis')],
      menu: { today: [letters, go('ministry', 'أولويات التدخل', 'Where to act', 'ministry')], team: [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap'), go('overview', 'التقارير والإحصائيات', 'Reports and statistics', 'reports'), between, plan], requests: [go('tree', 'هيكل {ministry}', '{ministry.a} structure', 'tree')] } },
    { id: 'watch', i: 'dash', name: l('متابعة وطنية', 'National follow-up'), stories: ['shortage'],
      start: [step('افتح أرقام اليوم', 'Open today’s figures', 'now'), step('اطّلع على ما ننشره للناس', 'See what is published', 'published'), step('تعرّف على الجهات', 'Meet the bodies', 'bodies')],
      menu: { today: [go('legal', 'الأساس القانوني', 'Legal basis', 'legal')], team: [go('play', 'القصص', 'Stories', 'stories')], requests: [] } },
    { id: 'decision', i: 'decision', name: l('متخذ القرار', 'Decision maker'), stories: ['plan', 'letter'],
      start: [step('اقرأ الموجز التنفيذي', 'Read the executive brief', 'brief'), step('راجع فجوة التمويل', 'Review the funding gap', 'plan', [{ t: 'pl', tab: 'gap' }]), orders],
      menu: { today: [go('ministry', 'أولويات التدخل', 'Where to act', 'ministry'), brief], team: [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap'), between, plan, money], requests: [go('hub', 'تنتظر قراري', 'Waiting for me', 'hub', hub('minister')), letters] } },
  ] },
  { id: 'oversee', i: 'oversee', name: l('رقابة ومراجعة', 'Oversight and audit'), line: l('تابع المخالفات واختبر الضوابط', 'Follow violations and test the controls'), jobs: [
    { id: 'audit', i: 'auditJob', name: l('المراجعة الداخلية', 'Internal audit'), stories: ['fraud'],
      start: [step('افتح فحوص المراجعة', 'Open the audit checks', 'checks'), step('ابدأ مراجعة من الخطة', 'Start a review from the plan', 'audit', [{ t: 'aud', tab: 'plan' }], { by: does('audStart') }), test],
      menu: { today: [go('audit', 'فحوص المراجعة', 'Audit checks', 'checks'), go('audit', 'البلاغات والعينات', 'Reports and samples', 'audit', { t: 'aud', tab: 'cases' })], team: [log, controls, legal, brief], requests: [letters], file: mine('W-12') } },
    { id: 'privacy', i: 'lock', name: l('خصوصية البيانات', 'Data privacy'), stories: ['transfer'],
      start: [step('افتح مراجعات الفتح الطارئ', 'Open the emergency openings', 'openings'), step('سجّل نتيجة المراجعة', 'Record the outcome', 'openings', [], { by: does('endRule') }), test],
      menu: { today: [openings], team: [controls, legal], requests: [letters] } },
    { id: 'gov', i: 'gov', name: l('الحوكمة', 'Governance'), stories: ['transfer', 'placement'],
      start: [step('راجع سير عمل', 'Review a workflow', 'flows'), step('راجع الجهات والعلاقات', 'Review bodies and relations', 'between', [{ t: 'net', tab: 'map' }]), test],
      menu: { today: [flows, controls], team: [log, go('security', 'أمن المعلومات', 'Security', 'security'), between, legal], requests: [go('master', 'البيانات الأساسية', 'Master data', 'master', { t: 'hub', role: 'master' })] } },
  ] },
]
// ---- What each post does first ----
const file = (dept: string, pid: string, tab: EmrTab): Action[] => [hosp(dept, pid, 'sum'), { t: 'emr', view: 'file', tab }]
const write = step('جهّز مذكرة عرض', 'Prepare a brief', 'letters', [], { by: does('letterNew') }), answer = (ar: string, en: string) => step(ar, en, 'letters', [], { by: does('letterOp') })
const approve = work('راجع ما ينتظر اعتمادك', 'Review what awaits your approval'), indicators = step('افتح المؤشرات', 'Open the indicators', 'kpis'), staffing = step('راجع العجز في التخصصات', 'Review staff shortages', 'staff'), monthly = step('راجع التقارير الدورية', 'Review the periodic reports', 'between', [{ t: 'net', tab: 'reports', sel: null }])
const deals = step('راجع الاتفاقيات القائمة', 'Review current agreements', 'plan', [{ t: 'pl', tab: 'deals' }]), units = step('تابع الجهات التابعة', 'Follow the units below', 'between', [{ t: 'net', tab: 'map' }])
/** By account first, for a department with its own work, and then by post. */
const STUDIES = step('افتح الدراسات', 'Open the studies', 'study'), ASKED_REPORT = step('افتح التقارير', 'Open the reports', 'reports')
const START: Record<string, [Step, Step, Step]> = {
  uresearch: [step('ابدأ دراسة', 'Start a study', 'study', [], { by: does('rsNew') }), step('افتح دراستك', 'Open your study', 'study'), readMail], resco: [STUDIES, work('افتح معاملاتك', 'Open your requests'), readMail],
  dkeeper: [STUDIES, step('راجع طلب متغيرات', 'Review the variables asked for', 'study', [], { by: does('rsKeep') }), work('افتح معاملاتك', 'Open your requests')], accsec: [STUDIES, step('سجّل قرار اللجنة', 'Record the committee’s decision', 'study', [], { by: does('rsBoard') }), work('افتح معاملاتك', 'Open your requests')],
  outcheck: [STUDIES, step('افحص جدولًا قبل خروجه', 'Check a table before it leaves', 'study', [], { by: does('rsJudge') }), work('افتح معاملاتك', 'Open your requests')], biostat: [work('راجع خطة تحليل', 'Review an analysis plan'), STUDIES, readMail],
  ...Object.fromEntries(['repan', 'hrepan', 'grepan'].map((k) => [k, [ASKED_REPORT, step('اسأل عن رقم', 'Ask for a figure', 'reports', [], { by: does('rpAsk') }), readMail] as [Step, Step, Step]])),
  vice: [answer('أبدِ رأيك فيما أُحيل إليك', 'Give your opinion on what was referred'), step('تابع {sectors} في نطاقك', 'Follow the {sectors} in your scope', 'between', [{ t: 'net', tab: 'map' }]), step('حدّد أولويات التدخل', 'See where to act first', 'ministry')],
  assistant: [answer('تابع تنفيذ الملف المسند إليك', 'Follow the file assigned to you'), indicators, write],
  aide: [write, readMail, units],
  advisor: [answer('اكتب رأيك الفني', 'Write your technical opinion'), step('راجع الأساس القانوني', 'Check the legal basis', 'legal'), step('افتح الخريطة الصحية', 'Open the health map', 'healthmap')],
  'head@n5': [approve, step('راجع موقف الخطة والتمويل', 'Review the plan and its funding', 'plan', [{ t: 'pl', tab: 'gap' }]), circular],
  'head@n1': [approve, staffing, orders],
  'head@n13': [approve, answer('أعد مقترح توزيع الأجهزة', 'Draft the placement of machines'), orders],
  'head@n57': [act('اعرض طلبات العلاج على اللجنة', 'Decide on treatment requests'), answer('حدّد موعد الجلسة القادمة', 'Set the next session'), indicators],
  'head@n36': [deals, answer('راجع مذكرة التفاهم', 'Review the memorandum'), approve],
  'head@n109': [answer('رد على استفسار المستحقات', 'Answer the entitlements question'), approve, team],
  'head@n112': [answer('اعتمد قائمة طعام المرضى', 'Approve the patients’ menu'), approve, team],
  under: [approve, step('افتح الخريطة الصحية', 'Open the health map', 'healthmap'), orders],
  dhead: [answer('رد على الخطابات الواردة', 'Answer incoming letters'), monthly, orders],
  hhead: [approve, answer('تابع الردود المطلوبة من الأقسام', 'Follow the answers due from departments'), circular],
  meddir: [approve, readMail, indicators],
  uhead: [approve, answer('اعتمد خطابات الوحدة', 'Sign the unit’s letters'), circular],
  dhr: [approve, staffing, team], matron: [readMail, staffing, team], depcare: [approve, staffing, indicators], depprev: [approve, indicators, readMail], dprim: [approve, monthly, indicators], dnurse: [approve, staffing, team], dpharm: [approve, readMail, indicators], hdep: [approve, indicators, readMail],
  'spec@n100': [work('راجع توفر البند', 'Check the budget line'), step('تتبّع المال من البند', 'Follow the money from its line', 'money', [{ t: 'mo', k: 'line', id: 'ln17' }]), answer('رد على طلب تأكيد الرصيد', 'Answer the balance request')],
  'spec@n109': [act('راجع طلب نقل', 'Review a transfer request'), step('راجع العجز والتكليف', 'Review shortage and placement', 'staff'), answer('أعد رد المستحقات', 'Draft the entitlements reply')],
  spec: [work('افتح معاملاتك', 'Open your requests'), readMail, step('جهّز خطابًا للاعتماد', 'Prepare a letter for signature', 'letters', [], { by: does('letterNew') })],
  gspec: [answer('سجّل الوارد', 'Register incoming letters'), step('جهّز خطابًا للاعتماد', 'Prepare a letter for signature', 'letters', [], { by: does('letterNew') }), work('تابع طلبات {directorate}', 'Follow the {directorate}’s requests')],
  clerk: [answer('سجّل الوارد', 'Register incoming letters'), step('جهّز خطابًا للاعتماد', 'Prepare a letter for signature', 'letters', [], { by: does('letterNew') }), work('تابع معاملات الإدارة', 'Follow the department’s requests')],
  stat: [step('راجع التقارير المطلوبة', 'Review the reports due', 'between', [{ t: 'net', tab: 'reports', sel: null }]), step('ارفع التقرير الشهري', 'Submit the monthly report', 'between', [{ t: 'net', tab: 'reports', sel: null }], { by: does('rollSend') }), answer('رد على طلب البيان', 'Answer the data request')],
  dprev: [readMail, step('افتح الخريطة الصحية', 'Open the health map', 'healthmap'), indicators], visits: [readMail, step('راجع تغطية القرى', 'Review village coverage', 'healthmap'), indicators],
  structure: [step('افتح هيكل {ministry}', 'Open {ministry} structure', 'tree', [{ t: 'tree', tab: 'tree' }]), step('راجع الوظائف وصلاحياتها', 'Review posts and their rights', 'tree', [{ t: 'tree', tab: 'levels' }]), act('راجع تعديل نموذج', 'Review a form change')],
  dentist: [step('افتح مرضى عيادة الأسنان', 'Open the dental patients', 'hospital', [hosp('dental', 'h6', 'sum')]), step('سجّل الكشف وخطة العلاج', 'Record the examination and plan', 'hospital', file('dental', 'h6', 'notes'), { by: does('noteNew') }), step('اطلب إجراء أسنان', 'Order a dental procedure', 'hospital', [hosp('dental', 'h6', 'ask')], { by: does('order') })],
  ward: [step('راجع مرضى القسم', 'Review the ward patients', 'hospital', [hosp('obgyn', 'p3', 'sum')]), step('راجع خطة العلاج واكتب ملاحظتك', 'Review the plan and add your note', 'hospital', file('obgyn', 'p3', 'notes'), { by: does('noteNew', 'noteAdd') }), step('راجع نتائج التحاليل', 'Review the test results', 'hospital', file('obgyn', 'p3', 'labs'))],
  consult: [step('افتح ملف مريض', 'Open a patient’s record', 'hospital', [hosp('ward', 'h2', 'sum')]), step('راجع تقرير العملية', 'Review the operation report', 'hospital', file('ward', 'h2', 'ops')), step('اكتب قرارك العلاجي', 'Write your treatment decision', 'hospital', file('ward', 'h2', 'notes'), { by: does('noteNew', 'noteAdd') })],
  cpharm: [step('افتح ما ينتظر المراجعة', 'Open what waits for review', 'review'), step('راجع روشتة', 'Review a prescription', 'review', [], { by: does('rvOp') }), readMail],
  hpharm: [step('تابع المراجعات المتأخرة', 'Follow late reviews', 'review'), step('حدّد ما يُراجع خارج الأقسام', 'Set what is reviewed outside the wards', 'review', [], { by: does('rvSet') }), readMail],
  resident: [step('افتح مرضى القسم', 'Open the ward patients', 'hospital', [hosp('ward', 'h2', 'sum')]), step('سجّل ملاحظة المتابعة', 'Write a progress note', 'hospital', file('ward', 'h2', 'notes'), { by: does('noteNew', 'noteAdd') }), step('راجع العلامات الحيوية', 'Review the vital signs', 'hospital', file('ward', 'h2', 'vit'))],
  'doctor@f:mal/er': [step('افتح لوحة الطوارئ', 'Open the emergency board', 'hospital', [hosp('er', 'u0', 'sum'), { t: 'emr', view: 'er' }]), step('افتح الحالة الأشد خطورة', 'Open the most urgent case', 'hospital', file('er', 'u0', 'sum')), step('اطلب تحليلًا أو أشعة', 'Order a test or a scan', 'hospital', [hosp('er', 'u0', 'ask')], { by: does('order') })],
  unurse: [step('افتح مرضى اليوم', 'Open today’s patients', 'hospital', [hosp('unit', 'h5', 'sum')]), step('أعطِ التطعيم المستحق', 'Give the vaccine due', 'hospital', file('unit', 'h5', 'prog'), { by: does('vaccGive') }), step('سجّل القياسات', 'Record the readings', 'hospital', file('unit', 'p2', 'vit'), { by: does('vitals') })],
  radtech: [step('افتح طلبات الأشعة', 'Open the imaging orders', 'hospital', [hosp('rad', 'p3', 'ask')]), step('سجّل نتيجة الفحص', 'Record the scan result', 'hospital', [hosp('rad', 'p3', 'ask')], { by: (a) => a.t === 'orderOp' && (a.op === 'result' || a.op === 'critical') }), answer('أرسل شهادة المعايرة', 'Send the calibration certificate')],
  desk: [act('أكّد حجز موعد', 'Confirm a booking'), step('سجّل وصول محوّل', 'Record a referred arrival', 'refer', [], { by: does('refArrive', 'refPass') }), answer('أعد بيان ساعات الزحام', 'Draft the busy hours statement')],
  accounts: [step('جهّز مطالبة', 'Prepare a claim', 'cover', [], { by: does('billFix', 'billSend') }), act('احسب تكلفة خدمة', 'Work out the cost of a service'), answer('رد على {insurer}', 'Answer the insurer')],
  records: [act('أجب طلب نسخة من ملف', 'Answer a request for a copy'), readMail, step('تحقق من وثيقة', 'Check a document', 'checkdoc')],
  quality: [act('حلّل حادثة سلامة', 'Analyse a safety incident'), readMail, step('تحقق من وثيقة', 'Check a document', 'checkdoc')],
  store: [work('افتح طلبات المخزن', 'Open the store requests'), step('راجع الأرصدة', 'Review the stock', 'stock'), readMail], engineer: [work('افتح طلبات الصيانة', 'Open the repair requests'), readMail, step('راجع الأجهزة', 'Review the devices', 'stock')],
  ...Object.fromEntries((['physio', 'diet', 'infect', 'social', 'blood'] as const).map((k) => [k, [step('افتح الطلبات المحوّلة إليك', 'Open the orders sent to you', 'hospital', [at(k)]), step('سجّل النتيجة', 'Record the result', 'hospital', [at(k)], { by: does('orderOp') }), readMail] as [Step, Step, Step]])),
}
/** The names and buttons of a menu change with the post: a ward doctor has no unit patients, and a dentist no heart readings. */
const HIDE: Record<string, Screen[]> = { pharm: ['review'], upharm: ['review'], dpharm: ['review'], dentist: ['doctor', 'samples', 'cover'], ward: ['doctor'], consult: ['doctor', 'cover'], doctor: ['doctor', 'cover'], resident: ['doctor', 'cover'], radtech: ['cover'], desk: ['checkdoc'], blood: ['samples'], infect: ['refer'], diet: ['refer', 'samples'], physio: ['samples'] }
const PATIENTS: Record<string, L> = { dentist: l('مرضى عيادة الأسنان', 'Dental patients'), ward: l('مرضى القسم', 'Ward patients'), consult: l('مرضى القسم', 'Ward patients'), doctor: l('مرضى القسم', 'Ward patients'), resident: l('مرضى القسم', 'Ward patients'), unurse: l('مرضى الوحدة', 'Unit patients'), physio: l('طلبات العلاج الطبيعي', 'Physiotherapy orders'), diet: l('طلبات التغذية', 'Nutrition orders'), infect: l('حالات العزل', 'Isolation cases') }
const research = go('findings', 'الأبحاث', 'Research', 'study')
const MORE: Record<string, Entry[]> = {
  ...Object.fromEntries('uresearch resco dkeeper accsec outcheck biostat ethsec dpreview privacy epi gdean gtrain vtrain'.split(' ').map((k) => [k, [research]])), 'head@n99': [research], 'head@n97': [research], 'spec@n97': [research], 'head@n87': [research], 'bodyhead@b:ethics': [research],
  'minister@top': [go('decision', 'موقف اليوم', 'Today’s position', 'now'), go('staff', 'القوى العاملة', 'Workforce', 'staff'), go('tree', 'هيكل {ministry}', '{ministry.a} structure', 'tree')],
  desk: [refer], accounts: [cover], stat: [go('kpis', 'التقارير الدورية', 'Periodic reports', 'between', { t: 'net', tab: 'reports' })], structure: [go('tree', 'هيكل {ministry}', '{ministry.a} structure', 'tree')], 'spec@n100': [plan, money], 'spec@n109': [go('staff', 'العجز والتكليف', 'Shortage and placement', 'staff')],
  'head@n36': [plan], 'head@n5': [plan, money], hhead: [stock], uhead: [stock], under: [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap')], 'head@n1': [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap')], store: [stock], engineer: [stock],
}
/** What a whole body or a private facility reaches from its desks. */
const BY_PLACE: Record<string, Entry[]> = { 'b:drug': [track], 'b:proc': [track], 'b:amb': [go('sos', 'بلاغات الإسعاف', 'Ambulance calls', 'amb')], p: [track] }
const LICENSED = ['doctor', 'nurse', 'pharm', 'lab', 'rad', 'allied', 'visitor']
/** Everything this person can reach from their page, in the order of the headings. */
/** Everyone with a scope of their own finds the reports in the menu. */
const REPORTERS = ['exec', 'middle', 'upper', 'minister', 'aide', 'office', 'auditor', 'body']
export function menuOf(s: State): Entry[] {
  const j = jobOf(s.job), c = capNow(s), all = j ? (Object.keys(HEADS) as Head[]).flatMap((h) => j.menu[h] ?? []) : []
  if (!c) return all
  if (c.pid) return [...all, go('cover', 'من يدفع عني؟', 'Who pays for me?', 'payer'), go('legal', 'المسئولية الطبية', 'Medical liability', 'liab')]
  const post = parse(c.id).post.id, off = HIDE[post] ?? [], more = [...(MORE[c.id] ?? []), ...(MORE[post] ?? []), ...(BY_PLACE[c.place] ?? BY_PLACE[c.place.split(':')[0]] ?? [])], common = [newReq, letters, lic, ...(REPORTERS.includes(c.kind) ? [go('overview', 'التقارير والإحصائيات', 'Reports and statistics', 'reports')] : [])]
  return [...more, ...all.filter((x) => !off.includes(x.to) && !more.some((m) => m.to === x.to)), ...(c.kind === 'watch' ? [] : common.filter((x) => ![...more, ...all].some((y) => y.name.en === x.name.en || (y.to === x.to && x.to !== 'hub')) && (x !== lic || LICENSED.includes(c.kind))))].map((x) => (x.to === 'hospital' && PATIENTS[post] ? { ...x, name: PATIENTS[post] } : x))
}
/** The example that fits the post, when it differs from the job. */
const EXAMPLE: Record<string, string[]> = { dentist: ['tour'], 'head@n36': ['plan'], 'head@n5': ['plan'], 'head@n1': ['placement'], 'spec@n100': ['money'], store: ['money'], cpharm: ['critical'], hpharm: ['critical'], nurse: ['critical', 'chest'], pharm: ['money', 'rescue'], uhead: ['money'], minister: ['state', 'machines'], under: ['letter', 'placement'], dhead: ['letter'], stat: ['letter'], accounts: ['fraud'], desk: ['chest'], visitor: ['rescue', 'offline'] }
export const examplesOf = (s: State): string[] => { const c = capNow(s); return (c && !c.pid && (EXAMPLE[c.id] ?? EXAMPLE[parse(c.id).post.id])) || (jobOf(s.job)?.stories ?? []) }
deep(JOB_GROUPS)
export const JOBS_ALL = JOB_GROUPS.flatMap((g) => g.jobs)
export const jobOf = (id: JobId | null) => JOBS_ALL.find((x) => x.id === id)
export const groupOf = (s: Pick<State, 'job' | 'group'>) => JOB_GROUPS.find((g) => (s.job ? g.jobs.some((j) => j.id === s.job) : g.id === s.group))
/** Every story once, under the people it is about. */
export const STORY_GROUPS: Record<GroupId, string[]> = { citizen: ['tour', 'wedding', 'physio', 'school'], health: ['rescue', 'emergency', 'chest', 'critical', 'offline', 'nutrition', 'antibiotic', 'oncology'], office: ['fraud', 'degree', 'money', 'employee', 'convoy'], lead: ['shortage', 'heat', 'state', 'machines', 'letter', 'placement', 'plan'], oversee: ['transfer', 'doses', 'voices', 'gaps', 'audit3', 'thesis', 'reminder'] }
/** Only managers and decision makers see the talent and team views. With no job chosen, the demo shows everything. */
export const manages = (s: State) => !s.job || s.job === 'manager' || s.job === 'decision' || !!capNow(s)?.lead
/** Ticks belong to the person signed in, or to the role when nobody is. */
export const stepKey = (s: Pick<State, 'acct' | 'job'>): string => s.acct ?? s.job ?? ''
/** The three steps for the person signed in: those of the post first, then those of the job. Whoever has no unit below starts with the team instead of a directive. */
export function stepsOf(s: State): Step[] {
  const c = capNow(s), xs = (c && !c.pid && (START[c.id] ?? START[parse(c.id).post.id])) || (jobOf(s.job)?.start ?? [])
  if (!c || !c.lead) return xs
  const r = rightsOf(c.id)
  return xs.map((x) => (x !== orders || (r.order && below(s, c.body, Date.now()).length) ? x : r.circ ? circular : team))
}
/** The person came in through their role, so the screen is already set for them. */
export const inRole = (s: State) => !!s.job && s.via === 'roles'

/** One follow-up for the main actions that are not a step of the role. */
export const FOLLOW: Record<string, Omit<Entry, 'i'>> = {
  request: { name: l('تابع طلبك', 'Follow your request'), to: 'me', run: [{ t: 'me', tab: 'home' }] }, paper: { name: l('تحقق من الوثيقة', 'Check the document'), to: 'checkdoc' },
  rx: { name: l('اصرف الروشتة', 'Dispense the prescription'), to: 'rx' }, sample: { name: l('تابع العينة', 'Follow the sample'), to: 'samples' }, orders: { name: l('افتح ملف المريض', 'Open the patient’s record'), to: 'hospital', run: [{ t: 'hosp', tab: 'sum' }] }, refer: { name: l('تابع الإحالات', 'Follow the referrals'), to: 'refer' },
  alert: { name: l('شاهد التنبيه عند الطبيب', 'See the alert at the doctor'), to: 'doctor' }, message: { name: l('شاهد رسالة المريض', 'See the patient’s message'), to: 'sms' }, bill: { name: l('تابع المطالبات', 'Follow the claims'), to: 'cover' }, work: { name: l('افتح المعاملة التالية', 'Open the next request'), to: 'hub', run: [{ t: 'hub', tab: 'mine', sel: null }] },
  proof: { name: l('افتح السجل المختوم', 'Open the sealed log'), to: 'log' }, approve: { name: l('افتح قائمة الاعتماد', 'Open the approval list'), to: 'master', run: [{ t: 'md', tab: 'review' }] },
}
const FOLLOWS: Record<string, string> = { docIssue: 'paper', rxGive: 'bill', smTake: 'sample', refBook: 'refer', finish: 'alert', docClose: 'message', billSend: 'bill', txAct: 'work', caseResult: 'proof', hrRule: 'proof', mdDraft: 'approve', examined: 'proof', ordNew: 'proof' }
function followOf(s: State, a: { t: string } & Record<string, unknown>): string | null {
  if (a.t === 'txStart') return s.screen === 'me' ? 'request' : 'work'
  if (a.t === 'order') { const k = ITEMS[a.item as string]?.kind; return k === 'med' ? 'rx' : k === 'lab' ? 'sample' : 'orders' }
  if (a.t === 'orderOp') return a.op === 'result' || a.op === 'critical' ? 'orders' : null
  return FOLLOWS[a.t] ?? null
}

export function roles(s: State, a: { t: string }): State | null {
  const x = a as RoleAction
  if (x.t === 'job') return { ...s, stop: null, job: x.id, group: x.group ?? (x.id ? groupOf({ job: x.id, group: null })!.id : null), screen: 'roles', next: null, see: null, via: null, ...(x.id === 'patient' ? { whom: null, need: null, me: s.user, meTab: 'services' as const } : {}) }
  if (x.t === 'step') { const st = stepsOf(s)[x.n]; return st ? passed({ ...s, see: st.see ?? null, next: null }, st.by ? null : x.n) : s }
  if (x.t === 'tested') return { ...s }
  return x.t === 'leave' ? { ...s, next: null } : null
}
/** Ticks a step and points to the first one still open. */
function passed(s: State, n: number | null): State {
  if (n === null || !s.job) return s
  const key = stepKey(s), had = s.steps[key] ?? [], now = had.includes(n) ? had : [...had, n], left = [1, 2, 0].map((k) => (n + k) % 3).filter((k) => !now.includes(k))
  return { ...s, steps: { ...s.steps, [key]: now }, next: left.length ? { step: left[0] } : { end: true } }
}
/** After every action: a step it completes gets its tick, and one next button is offered. */
export function journey(prev: State, next: State, a: { t: string }): State {
  if (a.t === 'nav') return { ...next, next: null, see: null, via: prev.screen === 'roles' || prev.screen === 'services' || prev.screen === 'about' ? prev.screen : next.via }
  if (next === prev || next.stop || (next.toast && next.toast !== prev.toast && next.toast.tone === 'red') || next.story || a.t === 'step' || a.t === 'job') return next
  const x = a as { t: string } & Record<string, unknown>, n = stepsOf(next).findIndex((y) => y.by?.(x))
  if (n >= 0 && next.via === 'roles' && !next.steps[stepKey(next)]?.includes(n)) return passed(next, n)
  const key = followOf(next, x)
  return key ? { ...next, next: { key } } : next
}
