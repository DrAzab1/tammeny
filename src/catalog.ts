import type { Attach } from './letters'
import { INVOICED, parseStep, type TxType } from './flow'
import { OWNER } from './org'
import { l, type L } from './rules'

/** Steps the platform makes unnecessary. Each one still needs a legal check before it is really dropped. */
export const CUTS: Record<string, L> = {
  id: l('صور البطاقة وشهادة الميلاد', 'Copies of ID and birth certificate'), stamp: l('الأختام والتوقيعات الورقية المتكررة', 'Repeated paper stamps and signatures'), trip: l('الذهاب إلى مكتب آخر', 'A trip to another office'),
  retype: l('كتابة البيانات نفسها مرة أخرى', 'Typing the same data again'), carry: l('تسليم الملف باليد', 'Carrying the file by hand'), repeat: l('إعادة تحاليل موجودة', 'Repeating tests already on file'), queue: l('الوقوف في طابور من أجل موعد أو استفسار', 'Queueing to book or ask'), book: l('الدفاتر الورقية', 'Paper ledgers'),
}
export const GROUPS: Record<string, L> = {
  visit: l('كشف ومواعيد', 'Visits and bookings'), test: l('تحاليل وأشعة', 'Tests and imaging'), med: l('أدوية', 'Medicines'), family: l('الأم والطفل والأسرة', 'Mother, child and family'), money: l('تأمين وتكلفة', 'Insurance and costs'),
  paper: l('تقارير وشهادات', 'Reports and certificates'), prevent: l('وقاية وتطعيم', 'Prevention and vaccines'), support: l('دعم وتأهيل', 'Support and rehabilitation'), voice: l('صوتك مسموع', 'Your voice'),
  buy: l('مشتريات ومخازن', 'Procurement and stores'), finance: l('مالية', 'Finance'), hr: l('شئون العاملين', 'Staff affairs'), license: l('تراخيص', 'Licensing'), quality: l('جودة ورقابة', 'Quality and oversight'), public: l('صحة عامة', 'Public health'),
  legal: l('قانونية واتفاقيات', 'Legal and agreements'), tech: l('أنظمة وبيانات', 'Systems and data'), lead: l('قيادة ومتابعة', 'Leadership and follow-up'),
}

/** Services that only some kinds of facility give, when the route alone does not say it. */
const OFFERS: Record<string, string[]> = { dental: ['unit', 'center'] }
export const TYPES: TxType[] = []
/** id | Arabic | English | steps | removed steps */
function add(side: TxType['side'], group: string, rows: string, p: Partial<TxType> = {}) {
  for (const row of rows.trim().split('\n')) {
    const [id, ar, en, steps, cuts] = row.split('|').map((x) => x.trim())
    TYPES.push({ id, side, group, name: l(ar, en), steps: steps.split(' ').map(parseStep), cuts: cuts.split(' '), ...(OFFERS[id] ? { offers: OFFERS[id] } : {}), ...p })
    if (p.invoice) INVOICED.add(id)
  }
}
add('patient', 'visit', `
clinic | حجز موعد في عيادة | Book a clinic | hospital.check.1 hospital.issue.1 | queue id
unitvisit | حجز في الوحدة الصحية | Book at the health unit | unit.issue.1 | queue book
dental | كشف أو علاج أسنان | Dental visit | unit.issue.1 | queue book
tele | استشارة عن بعد | Remote consultation | hospital.check.1 hospital.act.1 | trip queue
second | رأي طبي ثانٍ | Second opinion | hospital.check.2 council.decide.5 | carry repeat
homevisit | زيارة منزلية لكبار السن | Home visit for older people | unit.check.1 unit.act.3 | trip
refer | تحويل لمستشفى أعلى | Referral to a higher hospital | unit.check.1 hospital.decide.1 | carry stamp
bed | سرير رعاية مركزة أو حضّانة | Intensive care or neonatal bed | hospital.decide.0 hospital.act.0 | trip queue
oplist | قائمة انتظار العمليات | Surgery waiting list | hospital.check.3 council.decide.7 hospital.issue.3 | queue carry
transport | نقل مريض غير طارئ | Non-emergency transport | hospital.check.1 hospital.act.1 | trip`)
add('patient', 'test', `
labtest | طلب تحليل معملي | Request a test | unit.check.1 hospital.act.1 | repeat queue
scan | طلب فحص أشعة | Request a scan | unit.check.1 hospital.act.3 | repeat queue
explain | شرح النتيجة بلغة بسيطة | Explain my result plainly | unit.act.1 | trip`)
add('patient', 'med', `
refill | صرف علاج الأمراض المزمنة الشهري | Monthly refill | unit.check.1 pharm.issue.1 | queue stamp
deliver | توصيل الدواء إلى المنزل | Home delivery | pharm.check.1 pharm.act.2 | trip queue
missing | الإبلاغ عن دواء ناقص | Missing medicine | pharm.check.1 pharm.act.2 | trip
sideeffect | الإبلاغ عن الأعراض الجانبية للأدوية | Report a side effect | pharm.check.1 quality.decide.3 | trip`)
add('patient', 'family', `
pregnancy | متابعة حمل | Antenatal care | unit.check.1 unit.act.7 | book queue
childvacc | تطعيمات الأطفال | Child vaccination | unit.check.1 unit.act.2 | book id
planning | تنظيم الأسرة | Family planning | unit.act.2 | queue
newborn | فحص حديثي الولادة | Newborn screening | unit.act.2 hospital.check.3 | book
birthfix | تصحيح إخطار ميلاد | Correct a birth notification | hospital.check.1 unit.issue.1 | trip id`)
add('patient', 'money', `
enrol | الاشتراك في التأمين الصحي | Join health insurance | insurer.check.2 insurer.issue.1 | id stamp
approval | الموافقة المسبقة على العلاج | Treatment approval | hospital.check.1 insurer.decide.2 | carry stamp
state | العلاج على نفقة الدولة | State-funded treatment | hospital.check.1 council.decide.3 fund.issue.2 | trip carry stamp repeat
appeal | اعتراض على قرار تأمين | Appeal an insurance decision | insurer.check.2 council.decide.5 | trip
estimate | تكلفة الخدمة قبل البدء | Cost before you start | hospital.issue.1 | queue`)
add('patient', 'money', `
refund | استرداد مصروفات العلاج | Refund of expenses | insurer.check.3 council.decide.5 pay.pay.5 | id carry`, { money: true, invoice: true })
add('patient', 'paper', `
report | طلب تقرير طبي | Medical report | hospital.check.1 council.approve.2 hospital.issue.1 | trip stamp
copy | نسخة من ملفي | Copy of my record | hospital.issue.1 | trip queue
fix | تصحيح بيانات في ملفي | Correct my record | hospital.check.2 quality.decide.3 | trip
sick | إجازة مرضية | Sick leave | hospital.check.1 council.decide.2 hospital.issue.1 | carry stamp
disability | الكشف الطبي لإثبات الإعاقة | Disability assessment | hospital.check.3 council.decide.14 hospital.issue.2 | repeat carry
delegate | تفويض أحد الأقارب في إدارة الملف | Let a relative manage my record | hospital.check.1 hospital.issue.1 | trip
death | إخطار وفاة | Death notification | hospital.check.0 unit.issue.1 | trip carry`)
add('patient', 'prevent', `
travel | تطعيمات السفر | Travel vaccines | prevent.check.1 prevent.issue.1 | queue
screen | فحص مبكر (سكر، ضغط، أورام) | Early screening | unit.act.3 | repeat
outbreak1 | الإبلاغ عن مرض معدٍ | Report an infectious disease | prevent.check.0 prevent.act.1 | trip
water | بلاغ عن طعام أو مياه ملوثة | Report unsafe food or water | prevent.check.1 prevent.visit.2 | trip`)
add('patient', 'support', `
mental | دعم نفسي بسرية | Confidential mental health support | hospital.act.1 | queue
addiction | علاج الإدمان بسرية | Confidential addiction treatment | hospital.act.1 | queue`, { secret: true })
add('patient', 'support', `
rehab | علاج طبيعي وتأهيل | Physiotherapy and rehabilitation | hospital.check.2 hospital.act.5 | carry
device | طرف صناعي أو سماعة أذن | Prosthesis or hearing aid | hospital.check.3 council.decide.7 hospital.act.14 | carry repeat
palliative | رعاية تلطيفية في المنزل | Palliative care at home | unit.check.1 hospital.act.2 | trip
donate | التبرع بالدم | Donate blood | hospital.issue.1 | queue`)
add('patient', 'voice', `
complaint | شكوى من خدمة صحية | Complain about a service | quality.check.2 gov.decide.5 | trip
praise | شكر أو اقتراح | Thanks or a suggestion | quality.check.5 | trip`)
add('patient', 'voice', `
whistle | بلاغ سري عن فساد | Confidential corruption report | audit.check.2 gov.decide.10 | trip`, { secret: true })

const BUY = 'head.approve.2 budget.check.2 sector.approve.3>100000 minister.approve.5>1000000'
add('staff', 'buy', `
purchase | شراء أجهزة أو مستلزمات | Buy equipment or supplies | ${BUY} tech.decide.7! buy.act.5 store.receive.3 pay.pay.5 | carry stamp retype book
repair | صيانة جهاز | Repair a device | ${BUY} buy.act.3 hospital.receive.2 pay.pay.5 | carry stamp
service | تعاقد خدمة (نظافة، أمن) | Service contract | ${BUY} tech.decide.7! legal.check.3 buy.act.5 quality.receive.5 pay.pay.5 | carry stamp`, { money: true, invoice: true })
add('staff', 'buy', `
issue | صرف من المخزن | Issue from stores | head.approve.1 store.issue.1 | book stamp
move | نقل رصيد بين مخزنين | Move stock between stores | store.check.1 sector.approve.1 hospital.receive.2 | carry book
count | جرد مفاجئ | Surprise stock count | store.act.2 gov.check.3 | book
expiry | أصناف قارب انتهاء صلاحيتها | Items near expiry | store.check.1 sector.decide.2 hospital.receive.3 | book
scrap | تكهين جهاز | Write off a device | tech.visit.5 head.approve.2 sector.approve.3 store.act.5 | carry stamp`)
add('staff', 'finance', `
advance | سلفة مؤقتة | Temporary advance | head.approve.1 budget.check.1 pay.pay.2 | stamp carry
travel2 | بدل سفر وانتقال | Travel allowance | head.approve.2 budget.check.1 pay.pay.3 | retype stamp`, { money: true })
add('staff', 'finance', `
transferb | نقل بند في الموازنة | Move a budget line | head.approve.2 budget.check.3 sector.approve.3 | carry
settle | تسوية سلفة | Settle an advance | budget.check.2 pay.act.2 | carry stamp`)
add('staff', 'hr', `
leave | إجازة | Leave | head.approve.1 hr.act.1 | stamp carry
second2 | انتداب أو نقل | Secondment or transfer | head.approve.3 hr.check.3 sector.approve.5 hr.act.2 | carry stamp
hire | طلب تعيين أو تعاقد | Hiring request | head.approve.3 budget.check.3 hr.check.5 sector.approve.5 hr.act.10 | retype carry
grievance | تظلم من نتيجة التكليف | Appeal a placement result | takleef.check.3 gov.decide.5 | trip carry
promote | ترقية | Promotion | hr.check.5 sector.decide.7! hr.act.3 | carry retype
train | تدريب | Training | head.approve.2 hr.act.5 | stamp
appraise | تقييم أداء | Performance review | head.check.7 sector.approve.5 hr.act.3 | retype
shift | جدول النوبات | Duty roster | head.check.2 hospital.approve.2 | retype
investigate | إحالة لتحقيق | Refer for investigation | head.check.2 legal.act.10 sector.decide.5! | carry
clear | إخلاء طرف | Clearance on leaving | store.check.1 it.act.1 pay.check.1 hr.issue.1 | trip stamp`)
add('staff', 'license', `
facility | ترخيص منشأة طبية | License a medical facility | license.check.3 quality.visit.10 legal.check.3 sector.approve.5 license.issue.2 | id carry stamp trip
practice | ترخيص مزاولة المهنة | Licence to practise | license.check.3 council.decide.7 license.issue.2 | id stamp trip
advert | الموافقة على إعلان طبي | Approve a medical advert | license.check.2 council.decide.3! license.issue.1 | carry
renew | تجديد ترخيص | Renew a licence | license.check.2 quality.visit.7 license.issue.1 | id retype`)
add('staff', 'quality', `
inspect | تفتيش على منشأة | Inspect a facility | quality.visit.3 head.check.2 sector.decide.3 | carry book
capa | خطة تصحيح بعد التفتيش | Correction plan after inspection | hospital.act.14 quality.visit.7 gov.approve.3 | carry
incident | حادثة سلامة مريض | Patient safety incident | quality.check.1 hospital.act.5 gov.decide.5 | carry
infection | بلاغ عدوى داخل مستشفى | Hospital infection alert | quality.check.0 hospital.act.1 prevent.check.2 | carry
auditrec | متابعة توصية مراجعة | Follow an audit recommendation | hospital.act.14 audit.check.5 gov.approve.3 | carry`)
add('staff', 'public', `
outbreak | استجابة لتفشي مرض | Outbreak response | prevent.check.0 sector.decide.0 prevent.act.2 | carry
gap | سد عجز خدمة أساسية بخطة دائمة | Close a basic service gap for good | head.check.3 hr.check.5 budget.check.5 sector.approve.5 hospital.act.30 | carry retype`)
add('staff', 'legal', `
opinion | رأي قانوني | Legal opinion | legal.check.5 legal.issue.2 | carry
protocol | بروتوكول تعاون | Cooperation agreement | head.check.3 legal.check.5 minister.approve.7 | carry stamp
case | قضية أو إنذار | Court case or notice | legal.act.7 sector.check.3 | carry
grant | منحة أو جهة دولية | Grant or international partner | head.check.5 legal.check.5 budget.check.3 minister.approve.7 | carry
research | أخلاقيات بحث علمي | Research ethics | council.decide.14! gov.check.3 | carry retype`)
add('staff', 'tech', `
accessreq | صلاحية على النظام | System access | head.approve.1 it.act.1 | stamp
accessoff | سحب صلاحية | Remove access | it.act.0 | carry
bug | بلاغ عطل | Report a fault | it.act.1 | carry
change | تعديل في النظام | System change | it.check.3 gov.approve.3 it.act.5 | carry
share | مشاركة بيانات مع جهة | Share data with a party | legal.check.3 gov.decide.5! it.act.2 | carry`)
add('staff', 'lead', `
decision | قرار وزاري | Ministerial decision | legal.check.3 gov.check.2 minister.approve.3 | carry stamp
committee | تشكيل لجنة | Form a committee | legal.check.2 sector.approve.3 | carry stamp
meeting | محضر اجتماع وتكليفات | Minutes and action points | sector.approve.2 head.act.7 gov.check.3 | retype carry
project | مشروع جديد | New project | budget.check.5 tech.decide.10! minister.approve.7 | carry retype
question | رد على طلب برلماني | Reply to a parliamentary request | head.act.2 legal.check.1 minister.approve.2 | carry
field | تقرير زيارة ميدانية | Field visit report | head.visit.3 sector.check.3 gov.check.5 | retype carry`)
/** Services approved as master data, by id. The list a screen shows comes from the state: see typesOf. */
const ADDED = new Map<string, TxType>()
export function registerType(x: TxType, owner: number): void { ADDED.set(x.id, x); OWNER[x.id] = owner }
export const typeOf = (id: string): TxType => ADDED.get(id) ?? TYPES.find((x) => x.id === id)!
/** Every service that can be requested now: the first catalogue plus what master data has approved. */
export const typesOf = (s: { services: { type: TxType }[] }): TxType[] => [...TYPES, ...s.services.map((x) => x.type)]

// ---- Periodic reports ----
export interface Field { id: string; name: L; auto?: boolean; within?: string }
export interface ReportDef { id: string; name: L; to: string; every: L; fields: Field[] }
const F = (id: string, ar: string, en: string, p: Partial<Field> = {}): Field => ({ id, name: l(ar, en), ...p })
const MONTH = l('كل شهر', 'Monthly'), WEEK = l('كل أسبوع', 'Weekly'), QUARTER = l('كل 3 شهور', 'Quarterly')
export const REPORTS: ReportDef[] = [
  { id: 'primary', name: l('أداء الرعاية الأساسية', 'Primary care performance'), to: 'primary', every: MONTH, fields: [F('reg', 'مسجلين', 'Enrolled', { auto: true }), F('seen', 'تمت زيارتهم', 'Visited', { auto: true, within: 'reg' }), F('ok', 'ضغطهم منضبط', 'BP under control', { within: 'seen' })] },
  { id: 'stock', name: l('رصيد الأدوية والمستلزمات', 'Medicine and supply stock'), to: 'primary', every: WEEK, fields: [F('items', 'أصناف أساسية', 'Essential items', { auto: true }), F('out', 'أصناف ناقصة', 'Out of stock', { within: 'items' }), F('exp', 'قاربت على الانتهاء', 'Near expiry', { within: 'items' })] },
  { id: 'safety', name: l('سلامة المرضى والعدوى', 'Patient safety and infection'), to: 'curative', every: MONTH, fields: [F('adm', 'دخول المستشفى', 'Admissions', { auto: true }), F('inf', 'عدوى مكتسبة', 'Hospital infections', { within: 'adm' }), F('inc', 'حوادث سلامة', 'Safety incidents', { within: 'adm' })] },
  { id: 'risk', name: l('سجل المخاطر والضوابط', 'Risks and controls'), to: 'audit', every: QUARTER, fields: [F('risks', 'مخاطر مسجلة', 'Risks recorded', { auto: true }), F('plan', 'لها خطة', 'With a plan', { within: 'risks' }), F('late', 'خطط متأخرة', 'Plans overdue', { within: 'plan' })] },
]
export interface Report { id: string; def: string; org: string; due: number; status: 'due' | 'sent' | 'ok' | 'back'; last: Record<string, number>; values: Record<string, number>; why?: string; note?: string; files?: Attach[] }

/** Numbers are checked before anyone reads them: complete, possible, and explained when they jump. */
export function reportProblems(x: Report, values: Record<string, number>, why: string): L[] {
  const def = REPORTS.find((d) => d.id === x.def)!, out: L[] = []
  for (const f of def.fields) {
    const v = values[f.id]
    if (!Number.isInteger(v) || v < 0) { out.push(l(`"${f.name.ar}" تحتاج إلى رقم صحيح`, `"${f.name.en}" needs a whole number`)); continue }
    if (f.auto && v !== x.values[f.id]) out.push(l(`"${f.name.ar}" من المنصة ولا تُعدَّل`, `"${f.name.en}" comes from the platform and cannot be changed`))
    if (f.within && v > values[f.within]) out.push(l(`"${f.name.ar}" أكبر من "${def.fields.find((y) => y.id === f.within)!.name.ar}"`, `"${f.name.en}" is above "${def.fields.find((y) => y.id === f.within)!.name.en}"`))
    const was = x.last[f.id]
    if (!f.auto && was && Math.abs(v - was) / was > 0.5 && !why.trim()) out.push(l(`"${f.name.ar}" تغيّرت من ${was} إلى ${v}. اكتب السبب`, `"${f.name.en}" went from ${was} to ${v}. Explain why`))
  }
  return out
}

// ---- Directives ----
export interface Directive { id: string; no: string; text: L; ts: number; due: number; to: Record<string, { st: 'new' | 'ack' | 'done' | 'ok'; proof?: string }> }
export function seedReports(now: number): Report[] {
  const D = 86_400_000, r = (id: string, def: string, org: string, days: number, status: Report['status'], last: Report['last'], values: Report['values']): Report => ({ id, def, org, due: now + days * D, status, last, values })
  return [
    r('rp1', 'primary', 'dirA', 3, 'due', { ok: 5200 }, { reg: 11240, seen: 9310 }), r('rp2', 'stock', 'disA1', -2, 'due', { out: 12, exp: 9 }, { items: 180 }), r('rp3', 'safety', 'dirB', 6, 'due', { inf: 14, inc: 8 }, { adm: 2210 }),
    r('rp4', 'primary', 'dirB', 2, 'sent', { ok: 3300 }, { reg: 5240, seen: 4900, ok: 3458 }), r('rp5', 'stock', 'disA2', 1, 'ok', { out: 20, exp: 4 }, { items: 180, out: 17, exp: 5 }), r('rp6', 'risk', 'dirA', 12, 'due', { plan: 20, late: 4 }, { risks: 26 }),
  ]
}
export const seedDirectives = (now: number): Directive[] => [
  { id: 'dv1', no: '2026/41', ts: now - 5 * 86_400_000, due: now + 2 * 86_400_000, text: l('مراجعة أرصدة أدوية الطوارئ في كل المستشفيات', 'Check emergency medicine stock in every hospital'), to: { dirA: { st: 'done', proof: 'محضر جرد 14 مستشفى' }, dirB: { st: 'ok', proof: 'محضر جرد' }, disA1: { st: 'ack' }, disA2: { st: 'new' } } },
]
