import { l, type L } from './rules'
import type { Action, Screen, State } from './state'

// Who is using the platform. Each job sees its own services, always under the same headings and in the same order.
export type JobId = 'patient' | 'doctor' | 'nurse' | 'pharm' | 'lab' | 'rad' | 'visitor' | 'admin' | 'insurer' | 'manager' | 'decision' | 'audit' | 'gov'
export type RoleAction = { t: 'job'; id: JobId | null }
export interface Entry { i: string; name: L; to: Screen; run?: Action[] }
export type Head = 'today' | 'patients' | 'team' | 'requests' | 'file'
export const HEADS: Record<Head, L> = { today: l('عملي اليوم', 'My work today'), patients: l('المرضى', 'Patients'), team: l('المتابعة', 'Follow-up'), requests: l('الطلبات', 'Requests'), file: l('ملفي', 'My file') }
export interface Job { id: JobId; i: string; name: L; menu: Partial<Record<Head, Entry[]>> }

const go = (i: string, ar: string, en: string, to: Screen, ...run: Action[]): Entry => ({ i, name: l(ar, en), to, run })
const at = (dept: string): Action => ({ t: 'hosp', dept, tab: 'ask' }), hub = (role: State['role'], tab: State['tab'] = 'mine'): Action => ({ t: 'hub', role, tab, sel: null })
const mine = (me: string) => [go('🪪', 'ملفي الوظيفي', 'My employee file', 'hr', { t: 'hr', me, view: 'me' })]
const refer = go('🔁', 'الإحالات', 'Referrals', 'refer'), cover = go('🛡️', 'التغطية والمطالبات', 'Cover and claims', 'cover', hub('hospital')), samples = go('🧪', 'العينات', 'Samples', 'samples'), letters = go('✉️', 'المخاطبات', 'Correspondence', 'letters')
const between = go('🕸️', 'الجهات والعلاقات', 'Bodies and relations', 'between', { t: 'net', tab: 'map' }), plan = go('🎯', 'الخطة والتمويل', 'Plan and funding', 'plan', { t: 'pl', tab: 'tree' }), log = go('🔏', 'السجل المختوم', 'Sealed log', 'log'), controls = go('🧱', 'جرّب أن تكسرها', 'Try to break it', 'controls'), flows = go('🧭', 'سير العمل', 'Workflows', 'flows')

export const JOB_GROUPS: { name: L; jobs: Job[] }[] = [
  { name: l('المواطن', 'Citizen'), jobs: [{ id: 'patient', i: '🙋', name: l('مواطن أو مريض', 'Citizen or patient'), menu: {} }] },
  { name: l('مقدم الخدمة الصحية', 'Health worker'), jobs: [
    { id: 'doctor', i: '🩺', name: l('طبيب', 'Doctor'), menu: { today: [go('🏥', 'مرضى الوحدة', 'Unit patients', 'hospital', { t: 'hosp', dept: 'unit', pid: 'p2', tab: 'ask' }), go('📟', 'المتابعة عن بعد', 'Remote follow-up', 'doctor')], patients: [refer, go('💊', 'الروشتات', 'Prescriptions', 'rx'), samples], requests: [cover, letters], file: mine('W-01') } },
    { id: 'nurse', i: '💉', name: l('تمريض', 'Nurse'), menu: { today: [go('🏥', 'مرضى القسم', 'Ward patients', 'hospital', { t: 'hosp', dept: 'obgyn', pid: 'p3', tab: 'sum' })], patients: [samples, refer], requests: [letters], file: mine('W-02') } },
    { id: 'pharm', i: '💊', name: l('صيدلي', 'Pharmacist'), menu: { today: [go('💊', 'روشتات تنتظر الصرف', 'Prescriptions to dispense', 'rx'), go('📦', 'تجهيز الأدوية', 'Packing', 'unit')], patients: [go('🏥', 'طلبات الأقسام', 'Ward orders', 'hospital', at('pharm'))], requests: [letters], file: mine('W-05') } },
    { id: 'lab', i: '🧪', name: l('معمل', 'Laboratory'), menu: { today: [samples], patients: [go('🏥', 'طلبات الأقسام', 'Ward orders', 'hospital', at('lab'))], requests: [letters], file: mine('W-11') } },
    { id: 'rad', i: '🩻', name: l('أشعة', 'Radiology'), menu: { today: [go('🏥', 'طلبات الأشعة', 'Imaging orders', 'hospital', at('rad'))], patients: [cover], requests: [letters], file: mine('W-07') } },
    { id: 'visitor', i: '🏡', name: l('رائدة صحية', 'Community health visitor'), menu: { today: [go('🏡', 'زيارات اليوم', 'Today’s visits', 'login')], patients: [samples, refer], requests: [go('📋', 'مستلزماتي', 'My supplies', 'unit')], file: mine('W-06') } },
  ] },
  { name: l('الموظف الإداري', 'Administrative employee'), jobs: [
    { id: 'admin', i: '🗂️', name: l('موظف إداري', 'Administrative employee'), menu: { today: [go('📥', 'معاملاتي', 'My requests to handle', 'hub', hub('emp'))], requests: [go('📝', 'معاملة جديدة', 'New request', 'hub', hub('emp', 'new')), letters, go('🔎', 'التحقق من وثيقة', 'Check a document', 'checkdoc')], file: mine('W-08') } },
    { id: 'insurer', i: '🛡️', name: l('مراجع التأمين', 'Insurance reviewer'), menu: { today: [go('✅', 'الموافقات والمطالبات', 'Approvals and claims', 'cover', hub('insurer')), go('🔖', 'مطالبات الزيارات', 'Home visit claims', 'claims')], requests: [letters] } },
  ] },
  { name: l('الإدارة', 'Management'), jobs: [
    { id: 'manager', i: '👔', name: l('رئيس قسم أو مدير', 'Department head or manager'), menu: { today: [go('📥', 'تنتظر قراري', 'Waiting for me', 'hub', hub('head')), letters], team: [go('👥', 'فريقي', 'My team', 'hr', { t: 'hr', me: 'W-10', view: 'board' }), go('🧑‍⚕️', 'العجز والتكليف', 'Shortage and placement', 'staff'), between, go('📊', 'مؤشرات الأداء', 'Indicators', 'kpis')], requests: [flows], file: mine('W-10') } },
    { id: 'decision', i: '🏛️', name: l('متخذ القرار', 'Decision maker'), menu: { today: [go('🧭', 'أولويات التدخل', 'Where to act', 'ministry'), go('📈', 'لوحة عامة', 'Overview', 'overview')], team: [go('🗺️', 'الخريطة الصحية', 'Health map', 'healthmap'), go('📊', 'مؤشرات الأداء', 'Indicators', 'kpis'), between, plan], requests: [go('📥', 'تنتظر قراري', 'Waiting for me', 'hub', hub('minister')), letters] } },
  ] },
  { name: l('الرقابة', 'Oversight'), jobs: [
    { id: 'audit', i: '🔎', name: l('المراجعة الداخلية', 'Internal audit'), menu: { today: [go('🔎', 'البلاغات والعينات', 'Reports and samples', 'audit'), go('🗒️', 'ملاحظات المراجعات', 'Review findings', 'between', { t: 'net', tab: 'reviews' })], team: [log, controls], requests: [letters], file: mine('W-12') } },
    { id: 'gov', i: '⚖️', name: l('الحوكمة', 'Governance'), menu: { today: [flows, controls], team: [log, go('🔐', 'أمن المعلومات', 'Security', 'security'), between], requests: [go('🧾', 'البيانات الأساسية', 'Master data', 'master', { t: 'hub', role: 'master' })] } },
  ] },
]
export const JOBS_ALL = JOB_GROUPS.flatMap((g) => g.jobs)
export const jobOf = (id: JobId | null) => JOBS_ALL.find((x) => x.id === id)
/** Only managers and decision makers see the talent and team views. With no job chosen, the demo shows everything. */
export const manages = (s: State) => !s.job || s.job === 'manager' || s.job === 'decision'
export function roles(s: State, a: { t: string }): State | null {
  const x = a as RoleAction
  if (x.t !== 'job') return null
  return x.id === 'patient' ? { ...s, stop: null, job: x.id, screen: 'me', meTab: 'services', whom: null, need: null, me: s.user } : { ...s, stop: null, job: x.id, screen: 'roles' }
}
