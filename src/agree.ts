import { face, placeOfBody } from './accounts'
import { DAY, did, halt, no } from './kit'
import { leadOf } from './people'
import { bodyOf, live, N, relations, type Rel, type RelType, type Req } from './relations'
import { l, type L } from './rules'
import type { State } from './state'

// The agreement behind each relation: why it exists, who answers on each side, and who settles a disagreement.
// Purposes, arbiters and days are proposals. The legal basis stays empty until its owner fills it.
export interface Agreement { purpose?: L; owners: [L, L]; days: number; basis: string; arbiter?: string; settle: number; stop: L; review: number; fields: L[] }
/** One exchange of data. Both sides keep the same line. */
export interface Swap { id: string; rel: string; from: string; to: string; ts: number; fields: L[] }
export interface AgreeState { swaps: Swap[] }
export type AgreeAction = { t: 'dataSend'; rel: string; as: string; extra?: string }
export const seedAgree = (): AgreeState => ({ swaps: [] })

const SETTLE = 5, YEAR = 365 * DAY, FOLLOW = N(54), OFFICE = N(6)
const STOP: Record<RelType, L> = {
  technical: l('يستمر العمل بآخر توجيه معتمد، والعاجل بالهاتف.', 'Work follows the last approved directive. Urgent matters go by phone.'), admin: l('تستمر الخدمة، وتُسجَّل الطلبات ورقيًا حتى العودة.', 'Services continue, and requests are kept on paper until it returns.'),
  coord: l('تتولى الجهة الفاصلة التنسيق مؤقتًا.', 'The arbiter coordinates for the time being.'), oversight: l('تُحفظ المستندات كما هي حتى تُستأنف المراجعة.', 'Documents are kept as they are until the review resumes.'),
  funding: l('تُصرف الالتزامات القائمة فقط، ولا ارتباط جديد.', 'Only existing commitments are paid. No new ones are made.'), contract: l('يُستخدم المخزون، ثم الشراء العاجل بموافقة.', 'Stock is used first, then urgent purchase with approval.'),
}
/** id | purpose | arbiter | data fields. `te-1` covers that sector in every directorate. */
const ROWS: Record<string, { why: L; by: string; fields?: L[] }> = {
  'te-1': { why: l('جودة الخدمة العلاجية في المستشفيات', 'Quality of hospital care'), by: FOLLOW }, 'te-2': { why: l('الوقاية من الأمراض ومتابعة البلاغات', 'Disease prevention and follow-up of reports'), by: FOLLOW }, 'te-3': { why: l('خدمة أولية قريبة من كل أسرة', 'Primary care close to every family'), by: FOLLOW },
  ad: { why: l('إدارة العاملين والموارد في المحافظة', 'Staff and resources in the governorate'), by: FOLLOW, fields: [l('أعداد العاملين', 'Staff numbers'), l('حالة المباني', 'State of buildings')] },
  cd1: { why: l('استقبال المرضى وتبادل الفرق والأسرّة', 'Receiving patients, and sharing teams and beds'), by: FOLLOW, fields: [l('الأسرّة المتاحة', 'Beds available'), l('ملخص حالة المريض المحوَّل', 'Summary of the referred patient')] },
  cd2: { why: l('توافر الدواء وسلامته', 'Medicine supply and safety'), by: OFFICE, fields: [l('الصنف والرصيد', 'Item and stock'), l('الأعراض الجانبية دون أسماء', 'Side effects, without names')] },
  cd3: { why: l('اعتماد المنشآت وسلامة المرضى', 'Facility accreditation and patient safety'), by: OFFICE }, cd4: { why: l('خطة صحية ضمن خطة الدولة', 'A health plan inside the state plan'), by: OFFICE }, cd5: { why: l('موافقات القروض قبل توقيعها', 'Loan approvals before signing'), by: OFFICE },
  cd6: { why: l('تنسيق الخدمات بين المحافظة والوزارة', 'Coordinating services between governorate and Ministry'), by: OFFICE, fields: [l('المنشآت العاملة', 'Working facilities'), l('أماكن العجز', 'Areas of shortage')] },
  fu1: { why: l('إتاحة الموازنة ومتابعة صرفها', 'Releasing the budget and following its use'), by: OFFICE }, fu2: { why: l('سداد خدمات المؤمَّن عليهم', 'Paying for insured patients’ services'), by: OFFICE, fields: [l('الخدمة وسعرها', 'Service and price'), l('رقم الموافقة', 'Approval number')] },
  fu3: { why: l('تمويل أنشطة معتمدة في الخطة', 'Funding activities approved in the plan'), by: OFFICE }, fu4: { why: l('قرض لأنشطة معتمدة في الخطة', 'A loan for activities approved in the plan'), by: OFFICE }, fu5: { why: l('خبرة فنية وتدريب', 'Technical advice and training'), by: OFFICE, fields: [l('نتائج التدريب المجمعة', 'Combined training results')] },
  ct1: { why: l('توريد الأصناف المطلوبة في موعدها', 'Supplying the items needed on time'), by: OFFICE, fields: [l('الصنف والكمية', 'Item and quantity'), l('مكان التسليم وموعده', 'Delivery place and date')] },
  ov1: { why: l('سلامة إجراءات التعاقد', 'Sound contracting procedures'), by: OFFICE }, ov2: { why: l('صحة الحسابات والصرف', 'Correct accounts and payments'), by: OFFICE },
  old1: { why: l('تبعية إدارية سابقة', 'A former administrative line'), by: OFFICE, fields: [l('أعداد العاملين', 'Staff numbers')] },
  t: { why: l('متابعة الجودة الفنية في المستوى التالي', 'Technical quality at the next level'), by: FOLLOW }, m: { why: l('إدارة العاملين والموارد بالمستوى التالي', 'Staff and resources at the next level'), by: FOLLOW, fields: [l('أعداد العاملين', 'Staff numbers'), l('ساعات العمل', 'Working hours')] },
}
const rowOf = (r: Rel) => ROWS[r.id] ?? ROWS[r.id.split(':')[0]] ?? ROWS[r.id.split('-').slice(0, r.id.startsWith('te-') ? 2 : 1).join('-')]
/** The post that answers for a side. An outside body names a liaison officer. */
export function postOf(s: State, id: string): L {
  const p = placeOfBody(id), b = bodyOf(s, id)
  if (!p || b.type === 'state' || b.type === 'oversight' || b.type === 'donor') return l(`مسئول الاتصال · ${b.name.ar}`, `Liaison officer · ${b.name.en}`)
  if (b.type === 'directorate') return l(`مدير ${b.name.ar}`, `Director, ${b.name.en}`)
  const t = face(s, leadOf(p)).title
  return t.ar.includes(b.name.ar) ? t : l(`${t.ar} · ${b.name.ar}`, `${t.en} · ${b.name.en}`)
}
export function agreement(s: State, r: Rel, now: number): Agreement {
  const x = rowOf(r), by = r.arbiter ?? x?.by
  return { purpose: r.purpose ? l(r.purpose, r.purpose) : x?.why, owners: [postOf(s, r.a), postOf(s, r.b)], days: r.days, basis: r.basis, arbiter: by && by !== r.a && by !== r.b ? by : undefined, settle: SETTLE, stop: STOP[r.type], review: r.from + (Math.floor((now - r.from) / YEAR) + 1) * YEAR, fields: r.flows.includes('data') ? (x?.fields ?? []) : [] }
}
export const isFull = (x: Agreement): boolean => !!x.purpose && !!x.arbiter && x.owners.every((o) => !!o.ar) && x.days > 0 && x.settle > 0
export const recorded = (s: State, now: number): Rel[] => s.rels.filter((r) => live(r, now))
export function tally(s: State, now: number) {
  const xs = recorded(s, now).map((r) => agreement(s, r, now)), n = (f: (x: Agreement) => boolean) => xs.filter(f).length
  return { all: xs.length, full: n(isFull), basis: n((x) => !!x.basis), owners: n((x) => x.owners.every((o) => !!o.ar)) }
}

// ---- A request that passes its time goes to the arbiter, with what each side did ----
/** Days each side has held it: [the one who asked, the one who was asked]. */
export function heldBy2(q: Req, now: number): [number, number] {
  const out: [number, number] = [0, 0], xs = q.trail.filter((x) => !x.arb), end = q.arb?.ts ?? now
  xs.forEach((x, i) => { out[i % 2 ? 0 : 1] += Math.max(0, (xs[i + 1]?.ts ?? end) - x.ts) })
  return [Math.round(out[0] / DAY), Math.round(out[1] / DAY)]
}
export function arbiterFor(s: State, q: Req, now: number): string {
  const r = relations(s).find((x) => live(x, now) && [x.a, x.b].includes(q.from) && [x.a, x.b].includes(q.to)), by = r && agreement(s, r, now).arbiter
  return by ?? OFFICE
}
export function reqTick(s: State, now: number): State {
  const late = s.reqs.filter((q) => q.st === 'open' && q.due < now && !q.arb)
  if (!late.length) return s
  const up = (q: Req): Req => { const by = arbiterFor(s, q, now), n = bodyOf(s, by).name; return { ...q, hold: by, since: now, due: now + SETTLE * DAY, arb: { body: by, ts: now }, trail: [...q.trail, { ts: now, who: l('النظام', 'System'), what: l(`فات الموعد. انتقل إلى ${n.ar} ومعه سجل الطرفين`, `The time passed. It went to ${n.en} with both sides’ record`), arb: true }] } }
  return { ...s, reqs: s.reqs.map((q) => (late.includes(q) ? up(q) : q)), log: [...s.log, ...late.map((q) => ({ ts: now, who: l('النظام', 'System'), what: l(`${q.no}: إحالة إلى الجهة الفاصلة`, `${q.no}: sent to the arbiter`) }))] }
}
// ---- Data: only what the purpose needs, written down on both sides ----
export function agree(s: State, a: { t: string }, now: number): State | null {
  const x = a as AgreeAction
  if (x.t !== 'dataSend') return null
  const r = relations(s).find((y) => y.id === x.rel && live(y, now)), who = bodyOf(s, x.as).name
  if (!r || ![r.a, r.b].includes(x.as)) return s
  const { fields } = agreement(s, r, now), to = r.a === x.as ? r.b : r.a, other = bodyOf(s, to).name
  if (!fields.length) return halt(s, now, who, no('access', 'لا بيانات متفق عليها في هذه العلاقة', 'No data is agreed in this relation'))
  if (x.extra) return halt(s, now, who, no('access', 'هذا الحقل ليس في الاتفاق، فلا يُرسل', 'This field is not in the agreement, so it is not sent'))
  const out = did(s, now, who, `إرسال بيانات متفق عليها إلى ${other.ar}`, `Agreed data sent to ${other.en}`, { swaps: [{ id: `sw${s.seq + 1}`, rel: r.id, from: x.as, to, ts: now, fields }, ...s.swaps] })
  return { ...out, log: [...out.log, { ts: now, who: other, what: l(`استلام بيانات من ${who.ar}`, `Data received from ${who.en}`) }] }
}

// ---- Services that several bodies share: one leads, every other one has a named part ----
export interface Shared { id: string; name: L; lead: string; parts: Record<string, L>; unit: 'minute' | 'day'; line: { at: number; body: string; what: L }[] }
const st = (at: number, body: string, ar: string, en: string) => ({ at, body, what: l(ar, en) })
export const SHARED: Shared[] = [
  { id: 'bed', name: l('سرير رعاية مركزة', 'An intensive care bed'), lead: N(67), unit: 'minute', parts: { 'f-tun': l('تطلب وترسل ملخص الحالة', 'Asks, and sends the case summary'), 'f-min': l('يؤكد السرير ويستقبل', 'Confirms the bed and receives'), 'dr-dma': l('توفر النقل', 'Provides transport'), [N(60)]: l('تتابع إشغال الأسرّة', 'Follows bed use') },
    line: [st(0, 'f-tun', 'طلب سرير ومعه ملخص الحالة', 'A bed is requested with the case summary'), st(3, N(67), 'عرض الأسرّة المتاحة في المحافظة', 'Beds free in the governorate are listed'), st(14, 'f-min', 'تأكيد السرير وحجزه', 'The bed is confirmed and held'), st(25, 'dr-dma', 'خروج سيارة الإسعاف', 'The ambulance leaves'), st(70, 'f-min', 'وصول المريض وتسجيله', 'The patient arrives and is registered')] },
  { id: 'med', name: l('دواء ناقص', 'A missing medicine'), lead: N(55), unit: 'day', parts: { 'f-tun': l('تبلّغ عن النقص وتصرف البديل', 'Reports it and dispenses the alternative'), 'ds-a1': l('تنقل رصيدًا من وحدة قريبة', 'Moves stock from a nearby unit'), 'x-drug': l('ترد بموعد التوافر', 'Answers with a supply date'), [N(101)]: l('تتعاقد على الكمية', 'Contracts for the quantity') },
    line: [st(0, 'f-tun', 'بلاغ بنقص الدواء', 'The shortage is reported'), st(1, 'ds-a1', 'نقل رصيد من وحدة قريبة', 'Stock is moved from a nearby unit'), st(2, N(55), 'طلب إلى هيئة الدواء', 'A request goes to the drug authority'), st(4, 'x-drug', 'رد بموعد التوافر', 'A supply date is given'), st(5, N(101), 'شراء الكمية من البند المعتمد', 'The quantity is bought from the approved line'), st(12, 'f-tun', 'استلام الدواء وصرفه', 'The medicine is received and dispensed')] },
  { id: 'move', name: l('منشأة تنتقل تبعيتها', 'A facility that changes hands'), lead: N(54), unit: 'day', parts: { 'dr-dma': l('تسلّم الملفات والعهد', 'Hands over files and assets'), 'b-eha': l('تستلم وتدير', 'Receives and runs it'), [N(29)]: l('تراجع القرار', 'Checks the decision'), [N(110)]: l('تنقل ملفات العاملين', 'Moves the staff files') },
    line: [st(0, N(54), 'إعداد طلب النقل', 'The transfer is prepared'), st(5, N(29), 'مراجعة القرار', 'The decision is checked'), st(12, 'dr-dma', 'جرد وتسليم الملفات والعهد', 'Files and assets are counted and handed over'), st(20, N(110), 'نقل ملفات العاملين', 'Staff files are moved'), st(30, 'b-eha', 'بدء الإدارة، والسجلات السابقة باقية', 'The new body starts, and past records stay')] },
]
