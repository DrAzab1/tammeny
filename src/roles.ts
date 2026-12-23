import { capNow } from './accounts'
import type { IconName } from './Icon'
import { ITEMS } from './hospital'
import { rightsOf } from './powers'
import { below } from './relations'
import { l, type L } from './rules'
import type { Action, Screen, State } from './state'

// Who is using the platform. Each job sees one page: three steps to start with, its own services, and an example.
export type JobId = 'patient' | 'doctor' | 'nurse' | 'pharm' | 'lab' | 'rad' | 'visitor' | 'admin' | 'insurer' | 'manager' | 'decision' | 'aide' | 'audit' | 'gov' | 'privacy'
export type GroupId = 'citizen' | 'health' | 'office' | 'lead' | 'oversee'
export type Via = 'roles' | 'services' | 'about'
/** What the app offers after an action: the next step of the role, or one natural follow-up. */
export type Next = { step: number } | { end: true } | { key: string } | null
export interface RoleState { job: JobId | null; group: GroupId | null; steps: Partial<Record<JobId, number[]>>; next: Next; see: string | null; via: Via | null }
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
const letters = go('letters', 'البريد', 'Mail', 'letters')
const refer = go('refer', 'الإحالات', 'Referrals', 'refer'), cover = go('cover', 'التغطية والمطالبات', 'Cover and claims', 'cover', hub('hospital')), samples = go('samples', 'العينات', 'Samples', 'samples')
const between = go('between', 'الجهات والعلاقات', 'Bodies and relations', 'between', { t: 'net', tab: 'map' }), plan = go('plan', 'الخطة والتمويل', 'Plan and funding', 'plan', { t: 'pl', tab: 'tree' }), legal = go('legal', 'الأساس القانوني', 'Legal basis', 'legal'), log = go('log', 'السجل المختوم', 'Sealed log', 'log'), controls = go('controls', 'اختبر الضوابط', 'Test the controls', 'controls'), flows = go('flows', 'سير العمل', 'Workflows', 'flows')
const team = step('راجع فريقك', 'Review your team', 'hr', [{ t: 'hr', view: 'board' }])
const openings = go('lock', 'الفتح الطارئ للملفات', 'Emergency openings', 'openings')
const circular = step('أصدر تعميمًا داخليًا', 'Issue an internal circular', 'letters', [], { by: does('circNew') })
const orders = step('أصدر توجيهًا', 'Issue a directive', 'between', [{ t: 'net', tab: 'orders', sel: null }], { by: does('ordNew') }), test = step('اختبر ضابطًا', 'Test a control', 'controls', [], { by: does('tested') })
/** An emergency opening for the auditor to look at, made only when there is none yet. */
const opened = (s: State): Action[] => (s.cases.some((c) => c.kind === 'tip' && c.text.en.startsWith('Review emergency access')) ? [] : [...(s.acct ? [{ t: 'sign', id: 'doctor@f:mal/er', quiet: true } as Action] : []), hosp('er', 'p4', 'sum'), { t: 'glass', why: 'مريض فاقد الوعي (مثال)' }, ...(s.acct ? [{ t: 'sign', id: s.acct, quiet: true } as Action] : [])])

export const JOB_GROUPS: { id: GroupId; i: IconName; name: L; line: L; jobs: Job[] }[] = [
  { id: 'citizen', i: 'citizen', name: l('مواطن أو مريض', 'Citizen or patient'), line: l('احجز، وتابع ملفك، واطلب وثيقة', 'Book, follow your record, request a document'), jobs: [
    { id: 'patient', i: 'citizen', name: l('مواطن أو مريض', 'Citizen or patient'), stories: ['tour', 'wedding'],
      start: [step('افتح ملفك', 'Open your record', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'record' }]), step('احجز خدمة', 'Book a service', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'services' }], { by: does('txStart') }), step('اطلب وثيقة', 'Request a document', 'me', [{ t: 'whom', whom: 'self' }, { t: 'me', tab: 'home' }], { by: does('docIssue', 'docMissing') })],
      menu: { today: [go('me', 'خدماتي', 'My services', 'me', { t: 'whom', whom: null }, { t: 'me', tab: 'services' }), go('papers', 'مواعيدي ووثائقي', 'Dates and documents', 'me', { t: 'me', tab: 'home' })], file: [go('heart', 'ملفي', 'My record', 'me', { t: 'whom', whom: 'self' }, { t: 'me', tab: 'record' }), go('privacy', 'خصوصيتي', 'My privacy', 'me', { t: 'whom', whom: 'self' }, { t: 'me', tab: 'privacy' })], team: [go('family', 'قياس بجهاز الأسرة', 'Measure at home', 'family'), go('physio', 'تمارين العلاج الطبيعي', 'Physiotherapy exercises', 'physio'), go('sms', 'رسائلي', 'My messages', 'sms')] } },
  ] },
  { id: 'health', i: 'health', name: l('مقدم خدمة صحية', 'Health worker'), line: l('مرضاك وطلباتهم في مكان واحد', 'Your patients and their orders in one place'), jobs: [
    { id: 'doctor', i: 'doctorJob', name: l('طبيب', 'Doctor'), stories: ['chest', 'emergency'],
      start: [step('افتح ملف مريض', 'Open a patient’s record', 'hospital', [hosp('unit', 'p2', 'sum')]), step('اطلب تحليلًا أو اكتب روشتة', 'Order a test or a prescription', 'hospital', [hosp('unit', 'p2', 'ask')], { by: does('order') }), step('راجع تنبيهات المتابعة عن بعد', 'Review remote follow-up alerts', 'doctor')],
      menu: { today: [go('hospital', 'مرضى الوحدة', 'Unit patients', 'hospital', hosp('unit', 'p2', 'ask')), go('doctor', 'المتابعة عن بعد', 'Remote follow-up', 'doctor')], patients: [refer, go('rx', 'الروشتات', 'Prescriptions', 'rx'), samples], requests: [cover, letters], file: mine('W-01') } },
    { id: 'nurse', i: 'nurse', name: l('تمريض', 'Nurse'), stories: ['chest'],
      start: [step('افتح مرضى القسم', 'Open the ward patients', 'hospital', [hosp('obgyn', 'p3', 'sum')]), step('سجّل العلامات الحيوية', 'Record vital signs', 'hospital', [{ t: 'emr', view: 'file', tab: 'vit' }], { by: does('vitals') }), step('أعطِ الجرعات المستحقة', 'Give the due doses', 'hospital', [{ t: 'emr', view: 'file', tab: 'meds' }], { by: does('dose') })],
      menu: { today: [go('hospital', 'مرضى القسم', 'Ward patients', 'hospital', hosp('obgyn', 'p3', 'sum'))], patients: [samples, refer], requests: [letters], file: mine('W-02') } },
    { id: 'pharm', i: 'pharm', name: l('صيدلي', 'Pharmacist'), stories: ['rescue'],
      start: [step('افتح الروشتات المنتظرة', 'Open waiting prescriptions', 'rx'), step('اصرف روشتة', 'Dispense a prescription', 'rx', [], { by: does('rxGive') }), step('راجع دواءً ناقصًا', 'Review a missing medicine', 'unit')],
      menu: { today: [go('rx', 'روشتات تنتظر الصرف', 'Prescriptions to dispense', 'rx'), go('unit', 'تجهيز الأدوية', 'Packing', 'unit')], patients: [go('hospital', 'طلبات الأقسام', 'Ward orders', 'hospital', at('pharm'))], requests: [letters], file: mine('W-05') } },
    { id: 'lab', i: 'lab', name: l('معمل', 'Laboratory'), stories: ['chest'],
      start: [step('استلم عينة', 'Receive a sample', 'samples', [], { see: 'S-0998', by: (a) => a.t === 'smStep' && a.k === 'received' }), step('سجّل النتيجة', 'Record the result', 'samples', [], { see: 'S-0998', by: (a) => a.t === 'smStep' && a.k === 'result' }), step('راجع عينة بها خطوة ناقصة', 'Review a sample with a missing step', 'samples', [], { see: 'S-0997' })],
      menu: { today: [samples], patients: [go('hospital', 'طلبات الأقسام', 'Ward orders', 'hospital', at('lab'))], requests: [letters], file: mine('W-11') } },
    { id: 'rad', i: 'rad', name: l('أشعة', 'Radiology'), stories: ['chest'],
      start: [step('افتح الطلبات', 'Open the orders', 'hospital', [hosp('rad', 'p3', 'ask')]), step('سجّل النتيجة', 'Record the result', 'hospital', [hosp('rad', 'p3', 'ask')], { by: (a) => a.t === 'orderOp' && (a.op === 'result' || a.op === 'critical') }), step('راجع التغطية', 'Check the cover', 'cover', [hub('hospital')])],
      menu: { today: [go('hospital', 'طلبات الأشعة', 'Imaging orders', 'hospital', at('rad'))], patients: [cover], requests: [letters], file: mine('W-07') } },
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
      menu: { today: [go('cover', 'الموافقات والمطالبات', 'Approvals and claims', 'cover', hub('insurer')), go('claims', 'مطالبات الزيارات', 'Home visit claims', 'claims')], requests: [letters] } },
  ] },
  { id: 'lead', i: 'lead', name: l('مدير أو متخذ قرار', 'Manager or decision maker'), line: l('المؤشرات والخطة والموارد', 'Indicators, plan and resources'), jobs: [
    { id: 'manager', i: 'manager', name: l('رئيس قسم أو مدير', 'Department head or manager'), stories: ['placement', 'degree'],
      start: [step('راجع ما ينتظر اعتمادك', 'Review what awaits your approval', 'hub', [hub('head')]), step('افتح المؤشرات', 'Open the indicators', 'kpis'), orders],
      menu: { today: [go('hub', 'تنتظر قراري', 'Waiting for me', 'hub', hub('head')), letters], team: [go('hr', 'فريقي', 'My team', 'hr', { t: 'hr', me: 'W-10', view: 'board' }), go('staff', 'العجز والتكليف', 'Shortage and placement', 'staff'), between, go('kpis', 'مؤشرات الأداء', 'Indicators', 'kpis')], requests: [flows], file: mine('W-10') } },
    { id: 'aide', i: 'manager', name: l('معاون الوزير', 'Aide to the Minister'), stories: ['plan'],
      start: [step('اقرأ ما أُحيل إليك', 'Read what was referred to you', 'letters'), step('تابع الوحدات في نطاقك', 'Follow the units in your scope', 'between', [{ t: 'net', tab: 'map' }]), step('افتح المؤشرات', 'Open the indicators', 'kpis')],
      menu: { today: [letters, go('ministry', 'أولويات التدخل', 'Where to act', 'ministry')], team: [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap'), go('kpis', 'مؤشرات الأداء', 'Indicators', 'kpis'), between, plan], requests: [go('tree', 'هيكل الوزارة', 'Ministry structure', 'tree')] } },
    { id: 'decision', i: 'decision', name: l('متخذ القرار', 'Decision maker'), stories: ['plan', 'letter'],
      start: [step('افتح الخريطة الصحية', 'Open the health map', 'healthmap'), step('راجع فجوة التمويل', 'Review the funding gap', 'plan', [{ t: 'pl', tab: 'gap' }]), orders],
      menu: { today: [go('ministry', 'أولويات التدخل', 'Where to act', 'ministry'), go('overview', 'لوحة عامة', 'Overview', 'overview')], team: [go('healthmap', 'الخريطة الصحية', 'Health map', 'healthmap'), between, plan, legal], requests: [go('hub', 'تنتظر قراري', 'Waiting for me', 'hub', hub('minister')), letters] } },
  ] },
  { id: 'oversee', i: 'oversee', name: l('رقابة ومراجعة', 'Oversight and audit'), line: l('تابع المخالفات واختبر الضوابط', 'Follow violations and test the controls'), jobs: [
    { id: 'audit', i: 'auditJob', name: l('المراجعة الداخلية', 'Internal audit'), stories: ['fraud'],
      start: [step('افتح البلاغات', 'Open the reports', 'audit'), step('راجع حالة فتح طارئ لملف', 'Review an emergency record opening', 'audit', [], { prep: opened }), test],
      menu: { today: [go('audit', 'البلاغات والعينات', 'Reports and samples', 'audit'), go('findings', 'ملاحظات المراجعات', 'Review findings', 'between', { t: 'net', tab: 'reviews' })], team: [log, controls, legal], requests: [letters], file: mine('W-12') } },
    { id: 'privacy', i: 'lock', name: l('خصوصية البيانات', 'Data privacy'), stories: ['transfer'],
      start: [step('افتح مراجعات الفتح الطارئ', 'Open the emergency openings', 'openings'), step('سجّل نتيجة المراجعة', 'Record the outcome', 'openings', [], { by: does('endRule') }), test],
      menu: { today: [openings], team: [controls, legal], requests: [letters] } },
    { id: 'gov', i: 'gov', name: l('الحوكمة', 'Governance'), stories: ['transfer', 'placement'],
      start: [step('راجع سير عمل', 'Review a workflow', 'flows'), step('راجع الجهات والعلاقات', 'Review bodies and relations', 'between', [{ t: 'net', tab: 'map' }]), test],
      menu: { today: [flows, controls], team: [log, go('security', 'أمن المعلومات', 'Security', 'security'), between, legal], requests: [go('master', 'البيانات الأساسية', 'Master data', 'master', { t: 'hub', role: 'master' })] } },
  ] },
]
export const JOBS_ALL = JOB_GROUPS.flatMap((g) => g.jobs)
export const jobOf = (id: JobId | null) => JOBS_ALL.find((x) => x.id === id)
export const groupOf = (s: Pick<State, 'job' | 'group'>) => JOB_GROUPS.find((g) => (s.job ? g.jobs.some((j) => j.id === s.job) : g.id === s.group))
/** Every story once, under the people it is about. */
export const STORY_GROUPS: Record<GroupId, string[]> = { citizen: ['tour', 'wedding', 'physio'], health: ['rescue', 'emergency', 'chest', 'offline'], office: ['fraud', 'degree'], lead: ['letter', 'placement', 'plan'], oversee: ['transfer'] }
/** Only managers and decision makers see the talent and team views. With no job chosen, the demo shows everything. */
export const manages = (s: State) => !s.job || s.job === 'manager' || s.job === 'decision' || !!capNow(s)?.lead
/** The three steps for the person signed in. Whoever has no unit below starts with the team instead of a directive. */
export function stepsOf(s: State): Step[] {
  const xs = jobOf(s.job)?.start ?? [], c = capNow(s)
  if (!c || s.job !== 'manager') return xs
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
  const had = s.steps[s.job] ?? [], now = had.includes(n) ? had : [...had, n], left = [1, 2, 0].map((k) => (n + k) % 3).filter((k) => !now.includes(k))
  return { ...s, steps: { ...s.steps, [s.job]: now }, next: left.length ? { step: left[0] } : { end: true } }
}
/** After every action: a step it completes gets its tick, and one next button is offered. */
export function journey(prev: State, next: State, a: { t: string }): State {
  if (a.t === 'nav') return { ...next, next: null, see: null, via: prev.screen === 'roles' || prev.screen === 'services' || prev.screen === 'about' ? prev.screen : next.via }
  if (next === prev || next.stop || (next.toast && next.toast !== prev.toast && next.toast.tone === 'red') || next.story || a.t === 'step' || a.t === 'job') return next
  const x = a as { t: string } & Record<string, unknown>, n = stepsOf(next).findIndex((y) => y.by?.(x))
  if (n >= 0 && next.via === 'roles' && !next.steps[next.job!]?.includes(n)) return passed(next, n)
  const key = followOf(next, x)
  return key ? { ...next, next: { key } } : next
}
