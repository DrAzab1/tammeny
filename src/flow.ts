import { count } from './count'
import { isStop, type Stop } from './controls'
import { amountsOf, funded, type Fund, type Goods, type Wanted } from './money'
import { l, type L } from './rules'
/** Requests made by a visitor are numbered after this, so no sample request can share a number. */
export const FIRST_NO = 5000
export { LIMITS } from './profile/limits'
import { LIMITS } from './profile/limits'
export { ROLES } from './profile/main/steps'
import { ROLES, type Role } from './profile/main/steps'
import { deskOfRole } from './profile/main/bodywork'
export type { Role } from './profile/main/steps'

// One engine runs every request: who holds it now, what they may do, by when, and what stops it.
// Roles, limits, deadlines and steps are illustrative and must be matched to the real regulations.
export const R = (ar: string, en: string) => l(ar, en)
export const VERBS = {
  check: R('مراجعة', 'Check'), approve: R('اعتماد', 'Approve'), decide: R('قرار', 'Decide'), act: R('تنفيذ', 'Carry out'), visit: R('معاينة', 'Inspect'), receive: R('استلام وفحص', 'Receive and inspect'), pay: R('صرف', 'Pay'), issue: R('إصدار', 'Issue'), attach: R('إرفاق القرار', 'Attach the decision'),
} as const
export type Verb = keyof typeof VERBS
/** These must never be done by someone who already had a hand in the same request. */
const INDEPENDENT: Verb[] = ['approve', 'decide', 'pay', 'receive']
export const EVIDENCE: Verb[] = ['visit', 'receive', 'attach']
/** Steps with a name of their own, for work defined by a department. */
export const STEP_NAMES = new Map<string, L[]>()
export const stepName = (type: string, i: number, verb: Verb): L => STEP_NAMES.get(type)?.[i] ?? VERBS[verb]
export interface Step { role: Role; verb: Verb; days: number; over?: number; coi?: boolean }
export interface TxType { id: string; side: 'patient' | 'staff'; group: string; name: L; steps: Step[]; cuts: string[]; money?: boolean; invoice?: boolean; secret?: boolean
  /** Facility types that give it, and whether finishing it issues a document. Set on services added as data. */
  offers?: string[]; doc?: boolean
  /** The posts that may ask for it. Without it, the usual rules decide. */
  from?: string[] }

export interface Trail { ts: number; role: Role | 'system'; what: L; verb?: Verb }
export interface Tx {
  id: string; no: string; type: string; by: Role; pid?: string; item?: string; title: string; amount?: number; vendor?: string; steps: Step[]; at: number
  status: 'open' | 'returned' | 'done' | 'refused' | /** Ended by something in the person's life, not by a decision. */ 'closed'; ts: number; due: number; escalated: boolean; files: { name: string; hash: string }[]; invoice?: string; trail: Trail[]
  /** Where the service is given, and the body it belonged to. Fixed once the request is closed. */
  fac?: string; body?: string
  /** The department that asked, when it is not a facility. */
  unit?: string
  /** The account of the member of staff who asked. */
  owner?: string
  /** The health unit of the person it is for, so a step of the unit goes there while the hospital does its own. */
  home?: string
  /** Accounts that may not work on it: whoever asked, in any capacity, and staff who are relatives of the patient. */
  bar?: string[]
  /** Asked for while staying away from home: the reason, and the unit where the person is registered. */
  /** The approved budget line it draws on, what it buys, and the item in the yearly plan. `why` is written when the item is outside the plan. */
  line?: string; goods?: Goods; buy?: string; why?: string
  /** Pounds paid. Until then an approved request is a commitment on its line. */
  paid?: number
  /** For a complaint or the review it opens: the service it is about, and what the person said after the answer. */
  about?: string; solved?: boolean
  /** The record it is about, such as "site:pv1", and what the steps wrote on it. */
  on?: string; data?: Record<string, string | number>
  /** Who did each step, by its number. */
  did?: Record<number, string>
  /** What was written again and again on one step: a reading, a session, a visit. */
  rows?: { ts: number; at: number; by: string; data: Record<string, string | number> }[]
  /** What the clinician decided about a request that started from afar, the hour of the call, and the safe way to reach the person. */
  met?: 'far' | 'place'; call?: number; reach?: 'call' | 'text' | 'meet'
  away?: { why: 'holiday' | 'family' | 'work' | 'study' | 'care' | 'other'; home: string }
}
export interface StartInput extends Wanted { title: string; /** The account that asks, so two people may ask for the same thing. */ owner?: string; vendor?: string; pid?: string; item?: string; fac?: string; unit?: string; about?: string; on?: string; /** The written reason when something is unusual for the person. */ unusual?: string; data?: Record<string, string | number>; /** When and how the person wants to be reached. */ call?: number; reach?: Tx['reach'] }
export interface ActInput { note?: string; file?: { name: string; hash: string }; invoice?: string; invoiceAmount?: number; coi?: 'none' | 'conflict'; qty?: number; batch?: string; expiry?: number; data?: Record<string, string | number> }

const DAY = 86_400_000, stop = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
const UP: Role[] = ['head', 'sector', 'minister', 'gov']
/** Inside a body around the Ministry a matter moves up to the head of that body first, never to a Ministry manager. */
const upFrom = (r: Role): Role[] => { const at = deskOfRole(r)?.at; return at && at !== 'priv' ? [`b_h_${at}` as Role, 'gov'] : UP }
/** "head.approve.2", with ">100000" for a step that only big amounts need and "!" for a conflict declaration. */
export function parseStep(x: string): Step {
  const m = /^(\w+)\.(\w+)\.(\d+)(?:>(\d+))?(!)?$/.exec(x)
  if (!m || !(m[1] in ROLES) || !(m[2] in VERBS)) throw new Error(`bad step ${x}`)
  return { role: m[1] as Role, verb: m[2] as Verb, days: +m[3], over: m[4] ? +m[4] : undefined, coi: !!m[5] || undefined }
}
export const hands = (x: Tx): Role[] => [x.by, ...x.trail.slice(1).filter((e) => e.verb).map((e) => e.role as Role)]

/** Who must act now. If the natural person already touched this request, it moves up by itself. */
export function holder(x: Tx): Role | null {
  if (x.status === 'returned') return x.by
  if (x.status !== 'open') return null
  const st = x.steps[x.at], used = hands(x)
  return INDEPENDENT.includes(st.verb) && !/^[dp]_/.test(st.role) && !STEP_NAMES.has(x.type) && used.includes(st.role) ? (upFrom(st.role).find((r) => !used.includes(r)) ?? 'gov') : st.role
}
export const isLateTx = (x: Tx, now: number) => holder(x) !== null && now > x.due

export function start(type: TxType, by: Role, p: StartInput, all: Tx[], id: string, no: string, now: number, fund: Fund): Tx | Stop {
  const title = p.title.trim(), vendor = p.vendor?.trim()
  if (!title) return stop('reason', 'اكتب المطلوب باختصار', 'Say briefly what is needed')
  if ((by === 'citizen') !== (type.side === 'patient')) return stop('access', 'هذا النوع ليس من صلاحيتك', 'You cannot start this type')
  if (all.some((x) => x.type === type.id && x.by === by && x.pid === p.pid && x.title === title && (!p.owner || !x.owner || x.owner === p.owner) && holder(x))) return stop('dup', 'الطلب نفسه مفتوح بالفعل', 'The same request is already open')
  let steps = type.steps, split = false, from: { line?: string; buy?: string; why?: string; goods?: Goods } = {}
  const amount = type.money ? p.amount : undefined
  if (type.money) {
    if (!amount || !Number.isFinite(amount) || amount <= 0) return stop('limit', 'اكتب المبلغ', 'Enter the amount')
    const got = funded(fund, type.id, p, title, all)
    if (isStop(got)) return got
    from = got
    const near = vendor ? all.filter((x) => x.vendor === vendor && x.status !== 'refused' && now - x.ts < 30 * DAY).reduce((n, x) => n + x.amount!, 0) : 0
    split = amount <= LIMITS.head && near > 0 && near + amount > LIMITS.head
    // An item outside the yearly plan is approved one level higher than its amount asks for.
    const size = split ? near + amount : amount, rank = got.why ? (size <= LIMITS.head ? LIMITS.head + 1 : LIMITS.sector + 1) : size
    steps = steps.filter((x) => !x.over || rank > x.over)
    if (split) steps = [{ role: 'gov', verb: 'check', days: 2 }, ...steps]
  }
  return {
    id, no, type: type.id, by, pid: p.pid, item: p.item, ...(p.on ? { on: p.on } : {}), ...(p.data ? { data: p.data } : {}), title, amount, vendor, ...from, steps, at: 0, status: 'open', ts: now, due: now + steps[0].days * DAY, escalated: false, files: [],
    trail: [{ ts: now, role: by, what: l(`طلب: ${title}`, `Request: ${title}`) }, ...(from.why ? [{ ts: now, role: by, what: l(`خارج خطة الشراء: ${from.why}`, `Outside the purchase plan: ${from.why}`) }] : []), ...(split ? [{ ts: now, role: 'system' as const, what: l('اشتباه في تجزئة شراء، فأُضيفت مراجعة الحوكمة واعتماد أعلى', 'Possible split purchase. Governance review and higher approval added') }] : [])],
  }
}

export type TxOp = 'ok' | 'return' | 'refuse'
export function act(x: Tx, role: Role, op: TxOp, p: ActInput, all: Tx[], now: number, fund?: Fund): Tx | Stop {
  const h = holder(x), say = p.note?.trim()
  if (!h) return stop('access', 'هذه المعاملة مغلقة', 'This request is closed')
  const st = x.steps[x.at]
  if (role !== h) return hands(x).includes(role) && role === st.role ? stop('sod', `سبق أن شاركت في هذه المعاملة. القرار لدى ${ROLES[h].ar}`, `You already had a part in this request. The decision is with: ${ROLES[h].en}`) : stop('access', `المعاملة الآن لدى ${ROLES[h].ar}`, `The request is now with: ${ROLES[h].en}`)
  const mark = (y: Partial<Tx>, what: L, verb?: Verb): Tx => ({ ...x, ...y, trail: [...x.trail, { ts: now, role, what: say ? l(`${what.ar}: ${say}`, `${what.en}: ${say}`) : what, verb }] })
  if (x.status === 'returned') return op === 'ok' ? mark({ status: 'open', due: now + st.days * DAY, escalated: false }, l('استكمال وإعادة تقديم', 'Completed and sent again')) : mark({ status: 'refused' }, l('سحب الطلب', 'Request withdrawn'))
  if (op !== 'ok') {
    if (!say) return stop('reason', 'اكتب السبب، فالرفض والإرجاع دون سبب غير مسموح', 'Write the reason. Refusing or returning without one is not allowed')
    return op === 'return' ? mark({ status: 'returned', due: now + 3 * DAY, escalated: false }, l('إرجاع للاستكمال', 'Returned for completion')) : mark({ status: 'refused' }, l('رفض', 'Refused'), st.verb)
  }
  // The money is committed by the last approval, so the line is read again at that moment.
  if (fund && x.line && st.verb === 'approve' && !x.steps.slice(x.at + 1).some((y) => y.verb === 'approve')) {
    const { left } = amountsOf({ ...fund, tx: all }, x.line)
    if (x.amount! > left) return stop('budget', `المتاح في البند ${count(Math.max(0, left), 'pound').ar} فقط`, `Only ${count(Math.max(0, left), 'pound').en} is left on the line`)
  }
  if (st.coi && p.coi === 'conflict') return mark({ steps: x.steps.map((y, i) => (i === x.at ? { role: 'gov', verb: 'decide', days: y.days } : y)) }, l('تنحّى لتعارض المصالح، وانتقل القرار إلى الحوكمة', 'Stepped aside for a conflict of interest. Governance will decide'))
  if (st.coi && p.coi !== 'none') return stop('coi', 'يلزم إقرار عدم تعارض المصالح أولًا', 'Declare any conflict of interest first')
  if (EVIDENCE.includes(st.verb)) {
    if (!p.file) return stop('evidence', 'هذه الخطوة تحتاج إلى صورة أو محضر', 'This step needs a photo or a report')
    const other = all.find((y) => y.id !== x.id && y.files.some((f) => f.hash === p.file!.hash))
    if (other) return stop('evidence', `قُدّم المستند نفسه من قبل في ${other.no}`, `The same document was already used in ${other.no}`)
  }
  const invoice = p.invoice?.trim().toUpperCase()
  if (st.verb === 'pay' && INVOICED.has(x.type)) {
    if (!invoice) return stop('invoice', 'اكتب رقم الفاتورة', 'Enter the invoice number')
    const other = all.find((y) => y.id !== x.id && y.invoice === invoice && y.vendor === x.vendor)
    if (other) return stop('invoice', `الفاتورة ${invoice} صُرفت من قبل في ${other.no}`, `Invoice ${invoice} was already paid in ${other.no}`)
    if (p.invoiceAmount !== undefined && p.invoiceAmount > x.amount!) return stop('invoice', `الفاتورة أكبر من المعتمد (${x.amount!.toLocaleString('en')})`, `The invoice is above the approved amount (${x.amount!.toLocaleString('en')})`)
  }
  const last = x.at === x.steps.length - 1, verb = stepName(x.type, x.at, st.verb)
  return mark({ at: last ? x.at : x.at + 1, status: last ? 'done' : 'open', due: last ? x.due : now + x.steps[x.at + 1].days * DAY, escalated: false, files: p.file ? [...x.files, p.file] : x.files, invoice: invoice || x.invoice, paid: st.verb === 'pay' && x.amount ? (p.invoiceAmount ?? x.amount) : x.paid }, l(`تم: ${verb.ar}`, `Done: ${verb.en}`), st.verb)
}
/** Filled by the catalogue, so paying rules stay in one place. */
export const INVOICED = new Set<string>()

export function climb(x: Tx, now: number): Tx {
  const h = holder(x)
  if (!h || !isLateTx(x, now) || x.escalated) return x
  const up = deskOfRole(h) ? upFrom(h).find((r) => r !== h)! : UP.find((r) => r !== h && (UP.indexOf(h) < 0 || UP.indexOf(r) > UP.indexOf(h))) ?? 'gov'
  return { ...x, escalated: true, trail: [...x.trail, { ts: now, role: 'system', what: l(`فات الموعد لدى ${ROLES[h].ar}. إنذار إلى ${ROLES[up].ar}`, `Overdue with: ${ROLES[h].en}. Alert sent to: ${ROLES[up].en}`) }] }
}

// ---- Each department reviews and approves its own workflow ----
// The model ships a proposed draft for every request type. The owning department edits it, Internal Audit and
// Governance gives an advisory opinion against the controls (it never approves), and the department head then
// approves and publishes it for new requests. A published flowchart is reviewed every six months.
export const REVIEW_EVERY = 182 * 86_400_000
/** The control that guards each kind of step, so the flowchart shows where each control sits. */
export const STEP_CONTROLS: Partial<Record<Verb, string[]>> = { approve: ['sod', 'limit'], decide: ['sod', 'reason'], pay: ['invoice', 'budget'], receive: ['evidence'], visit: ['evidence'], attach: ['evidence'] }
export type FlowStatus = 'draft' | 'review' | 'reviewed' | 'returned' | 'approved'
export interface FlowDraft { steps: Step[]; status: FlowStatus; v: number; note?: string; live?: Step[]; ts?: number }
const DECIDES: Verb[] = ['approve', 'decide']
/** What is wrong with a workflow, in plain words, with the control that requires it. Empty means it may go ahead. */
export function flowProblems(type: TxType, steps: Step[]): { control: string; msg: L }[] {
  const out: { control: string; msg: L }[] = [], p = (control: string, ar: string, en: string) => out.push({ control, msg: l(ar, en) })
  if (!steps.length) p('reason', 'لا بد من خطوة واحدة على الأقل', 'At least one step is needed')
  if (steps.some((x) => !Number.isInteger(x.days) || x.days < 0 || x.days > (/^[bdp]_/.test(x.role) || x.role === 'hospital' ? 100 : 30))) p('deadline', 'مهلة الخطوة أطول من المسموح أو غير صحيحة', 'A step’s deadline is too long or not valid')
  if (steps.some((x) => x.role === 'audit' && x.verb !== 'check')) p('access', 'المراجعة الداخلية تفحص فقط، ولا تعتمد ولا تنفّذ ولا تصرف', 'Internal Audit only checks; it does not approve, carry out or pay')
  const roles = new Set(steps.map((x) => x.role))
  for (const r of roles) {
    const vs = steps.filter((x) => x.role === r).map((x) => x.verb)
    if (vs.includes('pay') && (vs.includes('approve') || vs.includes('receive') || vs.includes('decide'))) p('sod', `${ROLES[r].ar} لا يجمع بين الاعتماد أو الاستلام والصرف`, `${ROLES[r].en} cannot both approve or receive and pay`)
  }
  if (type.money && !steps.some((x) => DECIDES.includes(x.verb))) p('sod', 'يلزم خطوة اعتماد أو قرار من جهة غير الطالبة', 'An approval or decision by someone other than the requester is needed')
  const pay = steps.findIndex((x) => x.verb === 'pay')
  if (type.money && pay < 0) p('budget', 'المعاملة المالية تحتاج إلى خطوة صرف', 'A money request needs a payment step')
  if (pay >= 0 && steps[pay].role !== 'pay') p('sod', 'الصرف من الحسابات والصرف فقط', 'Only Accounts and payment may pay')
  if (pay >= 0 && !steps.slice(0, pay).some((x) => DECIDES.includes(x.verb))) p('sod', 'لا صرف قبل الاعتماد', 'No payment before approval')
  if (type.invoice && type.side === 'staff' && pay >= 0 && !steps.slice(0, pay).some((x) => x.verb === 'receive')) p('evidence', 'لا صرف لفاتورة قبل استلام وفحص', 'No invoice is paid before receipt and inspection')
  return out
}
