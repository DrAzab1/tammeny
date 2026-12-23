import { areaSum, control, LOW_STRIPS, pct, tooFew, unvisited, type AreaRec } from './areas'
import type { Stop } from './controls'
import { count } from './count'
import { holder, isLateTx } from './flow'
import { DAY, did, halt, no, swap } from './kit'
import { KPIS, measure, type Result } from './kpi'
import { amounts, carried } from './money'
import { facOf, isSample } from './places'
import { bodyOf, defOf, type Order } from './relations'
import { l, type L } from './rules'
import type { State } from './state'

// A decision names its problem, the figure that shows it, what was weighed, who answers, the money, a target and a review date.
// Without a figure it goes out as information only.
/** Shares and medians of fewer than this many visits are not shown. */
export const FEW = 10
/** Days after which a figure that has not moved is reported. An assumed value. */
export const STILL = 14
export const REVIEW_IN = [30, 60, 90]
export type Verdict = 'go' | 'amend' | 'stop'
export const VERDICTS: Record<Verdict, L> = { go: l('استمرار', 'Continue'), amend: l('تعديل', 'Amend'), stop: l('إيقاف', 'Stop') }
export interface Decision {
  problem: string; ind: string; was: number; target: number
  opts: { name: string; cost: number }[]; pick: number; why: string
  /** The body whose head answers for the result. */
  post: string
  line: string; review: number
  judged: { ts: number; at: number; say: Verdict; why: string }[]
}
export interface DraftCard extends Pick<Decision, 'problem' | 'ind' | 'opts' | 'pick' | 'why' | 'post' | 'line' | 'target'> { days: number }
/** A service that a facility has stopped, from the day it stopped to the day it came back. */
export interface Pause { id: string; fac: string; type: string; why: string; ts: number; back?: number }
export interface DecideState { pauses: Pause[] }
export type DecideAction = { t: 'ordJudge'; id: string; as: string; say: Verdict; why: string; target?: number; days?: number } | { t: 'ordDue'; id: string } | { t: 'svcStop'; fac: string; type: string; why: string } | { t: 'svcBack'; id: string }

// ---- What a decision can be measured by. Each one is counted from the records at the moment it is read. ----
export const shortAreas = (s: State): AreaRec[] => { const f = new Set(carried(s).filter((b) => b.qty < LOW_STRIPS).map((b) => b.place)); return s.areas.filter((x) => !tooFew(x) && f.has(x.fac)) }
export interface Wait { fac: string; r: Result }
/** The middle wait until the first diagnosis in each facility with enough visits, the longest first. */
export const waits = (s: State): Wait[] => [...new Set(s.stamps.map((x) => x.unit))].filter((u) => { const f = facOf(s, u); return !!f && isSample(f.gov) }).map((fac) => ({ fac, r: measure(s.stamps, KPIS[0], fac) })).filter((x) => x.r.n >= FEW).sort((a, b) => b.r.median - a.r.median)
export const lateComplaints = (s: State, now: number) => s.tx.filter((x) => x.type === 'complaint' && isLateTx(x, now))
export const stopped = (s: State): Pause[] => s.pauses.filter((x) => !x.back)
export const pausedAt = (s: State, fac: string, type: string) => stopped(s).some((x) => x.fac === fac && x.type === type)
const rolls = (s: State, def: string, f: string) => s.rolls.filter((r) => defOf(r).id === def).flatMap((r) => Object.values(r.vals)).reduce((n, v) => n + (v[f] ?? 0), 0)
export interface Measure { id: string; name: L; lower: boolean; pct?: boolean; now: (s: State, at: number) => number }
const FIXED: Measure[] = [
  { id: 'strips', name: l('مناطق تنقصها شرائط السكر', 'Areas short of glucose strips'), lower: true, now: (s) => shortAreas(s).length },
  { id: 'villages', name: l('قرى بلا زيارة منذ 30 يومًا', 'Villages unvisited for 30 days'), lower: true, now: (s, at) => unvisited(s, at) },
  { id: 'wait', name: l('أطول انتظار حتى التشخيص (دقيقة)', 'Longest wait until diagnosis (minutes)'), lower: true, now: (s) => waits(s)[0]?.r.median ?? 0 },
  { id: 'late', name: l('شكاوى تجاوزت موعدها', 'Complaints past their date'), lower: true, now: (s, at) => lateComplaints(s, at).length },
  { id: 'stops', name: l('خدمات متوقفة', 'Services stopped'), lower: true, now: (s) => stopped(s).length },
  { id: 'bp', name: l('مرضى ضغطهم منضبط', 'Patients with controlled pressure'), lower: false, pct: true, now: (s) => control(s) },
  { id: 'miss', name: l('أسر فاتها القياس', 'Families that missed a reading'), lower: true, pct: true, now: (s) => pct(areaSum(s, 'miss'), areaSum(s, 'fam')) },
  { id: 'inf', name: l('حالات العدوى المبلغ عنها', 'Infections reported'), lower: true, now: (s) => rolls(s, 'safety', 'inf') },
  { id: 'out', name: l('أصناف نفدت في المنشآت', 'Items run out in facilities'), lower: true, now: (s) => rolls(s, 'stock', 'out') },
]
export const measures = (s: State): Measure[] => [...FIXED, ...s.acts.filter((a) => a.st === 'approved').map((a): Measure => ({ id: a.id, name: a.ind.name, lower: a.ind.target < a.ind.base, now: (x) => x.acts.find((y) => y.id === a.id)?.ind.at ?? 0 }))]
export const measureOf = (s: State, id: string) => measures(s).find((x) => x.id === id)
export const value = (m: Measure, n: number) => `${n.toLocaleString('en')}${m.pct ? '%' : ''}`

// ---- The state of a decision ----
export const decisions = (s: State): (Order & { card: Decision })[] => s.orders.filter((o): o is Order & { card: Decision } => !!o.card)
export const ended = (c: Decision) => c.judged.at(-1)?.say === 'stop'
export const dueReview = (c: Decision, now: number) => !ended(c) && c.review <= now
export function progress(s: State, c: Decision, now: number): { at: number; moved: boolean; met: boolean } {
  const m = measureOf(s, c.ind), at = ended(c) ? c.judged.at(-1)!.at : m ? m.now(s, now) : c.was, lower = m?.lower ?? c.target < c.was
  return { at, moved: lower ? at < c.was : at > c.was, met: lower ? at <= c.target : at >= c.target }
}
export const still = (s: State, o: Order & { card: Decision }, now: number) => !ended(o.card) && now - o.ts > STILL * DAY && !progress(s, o.card, now).moved
/** The complete card, or what is missing from it. */
export function decided(s: State, p: DraftCard, to: string[], now: number): Decision | Stop {
  const m = measureOf(s, p.ind), opts = p.opts.map((x) => ({ name: x.name.trim(), cost: x.cost })).filter((x) => x.name), y = s.lines.find((x) => x.id === p.line)
  if (!m) return no('evidence', 'القرار دون مؤشر يصدر للعلم فقط', 'A decision with no indicator goes out as information only')
  if (!p.problem.trim() || !p.why.trim()) return no('reason', 'اكتب المشكلة وسبب الاختيار', 'Write the problem and the reason for the choice')
  if (opts.length < 2 || !opts[p.pick] || opts.some((x) => !Number.isFinite(x.cost) || x.cost < 0)) return no('evidence', 'اكتب بديلين على الأقل وتكلفة كل منهما', 'Write at least two options, each with its cost')
  if (!to.includes(p.post)) return no('verify', 'اختر مسئولًا واحدًا من الجهات المكلفة', 'Choose one accountable post among the bodies assigned')
  if (!y || s.acts.find((a) => a.id === y.act)?.st !== 'approved') return no('budget', 'اختر بندًا لنشاط معتمد', 'Choose a line of an approved activity')
  const left = amounts(s, y, s.tx).left, was = m.now(s, now)
  if (opts[p.pick].cost > left) return no('budget', `المتاح في البند ${count(Math.max(0, left), 'pound').ar} فقط`, `Only ${count(Math.max(0, left), 'pound').en} is left on the line`)
  if (!Number.isFinite(p.target) || (m.lower ? p.target >= was : p.target <= was)) return no('evidence', `المستهدف أفضل من القيمة الحالية: ${value(m, was)}`, `The target must be better than today: ${value(m, was)}`)
  if (!(p.days >= 7 && p.days <= 365)) return no('deadline', 'موعد المراجعة بين 7 أيام وسنة', 'The review date is between 7 days and a year')
  return { problem: p.problem.trim(), ind: m.id, was, target: p.target, opts, pick: p.pick, why: p.why.trim(), post: p.post, line: y.id, review: now + p.days * DAY, judged: [] }
}

export function decide(s: State, a: { t: string }, now: number): State | null {
  const x = a as DecideAction
  switch (x.t) {
    case 'ordJudge': {
      const o = s.orders.find((y) => y.id === x.id || (x.id === '@' && y === s.orders[0])), c = o?.card, who = bodyOf(s, x.as).name, why = x.why.trim(), stop = (r: Stop) => halt(s, now, who, r)
      if (!o || !c || ended(c)) return s
      if (x.as !== o.from) return stop(no('access', `المراجعة لدى من أصدر القرار: ${bodyOf(s, o.from).name.ar}`, `Whoever issued it reviews it: ${bodyOf(s, o.from).name.en}`))
      if (c.review > now) return stop(no('deadline', 'لم يحن موعد المراجعة بعد', 'The review date has not come yet'))
      if (!why) return stop(no('reason', 'اكتب سبب القرار في سطر واحد', 'Write the reason in one line'))
      const m = measureOf(s, c.ind), at = progress(s, c, now).at, target = x.say === 'amend' ? x.target : c.target, days = x.days ?? 30
      if (x.say === 'amend' && (target === undefined || !Number.isFinite(target) || target === c.target)) return stop(no('evidence', 'اكتب المستهدف الجديد', 'Write the new target'))
      return did(s, now, who, `مراجعة القرار ${o.no}: ${VERDICTS[x.say].ar}. ${m?.name.ar ?? ''}: ${at}`, `Decision ${o.no} reviewed: ${VERDICTS[x.say].en}. ${m?.name.en ?? ''}: ${at}`, { orders: swap(s.orders, o.id, { card: { ...c, target: target!, review: x.say === 'stop' ? c.review : now + days * DAY, judged: [...c.judged, { ts: now, at, say: x.say, why }] } }) })
    }
    case 'ordDue': { const o = s.orders.find((y) => y.id === x.id || (x.id === '@' && y === s.orders[0])); return o?.card && !ended(o.card) ? { ...s, orders: swap(s.orders, o.id, { card: { ...o.card, review: Math.min(o.card.review, now) } }) } : s }
    case 'svcStop': {
      const f = facOf(s, x.fac), why = x.why.trim(), who = f?.name ?? l(x.fac, x.fac)
      if (!f || !isSample(f.gov) || pausedAt(s, x.fac, x.type)) return s
      if (!why) return halt(s, now, who, no('reason', 'اكتب سبب توقف الخدمة', 'Write why the service stopped'))
      return did(s, now, who, `توقفت خدمة: ${why}`, `A service stopped: ${why}`, { pauses: [{ id: `ps${s.seq + 1}`, fac: x.fac, type: x.type, why, ts: now }, ...s.pauses] })
    }
    case 'svcBack': { const p = s.pauses.find((y) => y.id === x.id && !y.back); return p ? did(s, now, facOf(s, p.fac)!.name, 'عادت الخدمة', 'The service is back', { pauses: swap(s.pauses, p.id, { back: now }) }) : s }
    default: return null
  }
}

// ---- Sample data, all of it invented ----
export const seedDecide = (now: number): DecideState => ({ pauses: [{ id: 'ps0', fac: 'del', type: 'dental', why: 'عطل في جهاز الأسنان', ts: now - 6 * DAY }] })
/** The decision cards of the sample directives, and two older decisions whose review has come or is near. */
export function seedCards(orders: Order[], now: number): Order[] {
  const card = (problem: string, ind: string, was: number, target: number, a: [string, number], b: [string, number], why: string, line: string, days: number): Decision => ({ problem, ind, was, target, opts: [{ name: a[0], cost: a[1] }, { name: b[0], cost: b[1] }], pick: 0, why, post: 'dr-dma', line, review: now + days * DAY, judged: [] })
  const old = (id: string, no: string, ar: string, en: string, days: number, c: Decision): Order => ({ id, no, from: 'n6', text: l(ar, en), ts: now - days * DAY, due: now - (days - 7) * DAY, card: c, rows: [{ body: 'dr-dma', up: 'n6', st: 'ok', ts: now - (days - 6) * DAY, proof: 'تقرير متابعة' }] })
  const C: Record<string, Decision> = {
    ors1: card('ارتفاع حالات العدوى المبلغ عنها', 'inf', 29, 20, ['جرد المستلزمات واستكمال الناقص', 90_000], ['شراء كمية إضافية لكل المنشآت', 900_000], 'النقص في منشآت محددة', 'ln16', 25),
    ors2: card('أدوية طوارئ غير متوفرة في بعض المستشفيات', 'out', 60, 30, ['مراجعة الأرصدة ونقل الفائض', 40_000], ['شراء عاجل', 600_000], 'يوجد فائض في مستشفيات قريبة', 'ln15', 25),
  }
  return [...orders.map((o) => (C[o.id] ? { ...o, card: C[o.id] } : o)),
    old('ors3', 'D-19', 'تشغيل غرف العمليات مساءً يومين في الأسبوع', 'Run operating rooms two evenings a week', 48, card('طول انتظار العمليات', 'ac7', 72, 45, ['تشغيل مسائي في المستشفيات الحالية', 700_000], ['تجهيز غرف جديدة', 9_000_000], 'أسرع وأقل تكلفة', 'ln10', -3)),
    old('ors4', 'D-18', 'أيام فحص مبكر في الوحدات', 'Screening days in health units', 60, card('قلة عدد من خضعن للفحص المبكر', 'ac4', 110, 200, ['أيام فحص أسبوعية في الوحدات', 1_200_000], ['حملة سنوية واحدة', 2_000_000], 'أقرب إلى مكان السكن', 'ln5', 18))]
}
export const waitingFor = (s: State, role: string) => s.tx.filter((x) => holder(x) === role)
