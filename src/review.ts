import { bodyOf } from './fit'
import { capNow } from './accounts'
import { REGIMEN } from './clinical'
import { REVIEW } from './config'
import { isStop, type Stop } from './controls'
import { isOpenOrder, ITEMS, note, orderStep, warnings, type Order } from './hospital'
import { did, halt, nameOf, no, tell } from './kit'
import { nameOfPerson, parse } from './people'
import { chartOf } from './platform'
import { l, type L } from './rules'
import type { State } from './state'

// The clinical pharmacist reads a prescription before anyone prepares it. The review sits beside the doctor's order and never changes it.
const HR = 3_600_000
export interface RvLine { k: 'ask' | 'answer' | 'ok' | 'no' | 'urgent'; by: string; at: number; text: string }
export interface Rv { st: 'wait' | 'ask' | 'ok' | 'no'; due: number; by?: string; urgent?: boolean; lines: RvLine[] }
/** `rvAll`: every prescription is reviewed, not only those of the wards and the risky ones. */
export interface RvState { rv: Record<string, Rv>; rvAll: boolean }
export type RvAction = { t: 'rvOp'; pid: string; id: string; op: 'ok' | 'ask' | 'no'; text: string } | { t: 'rvAnswer'; pid: string; id: string; text: string } | { t: 'rvUrgent'; pid: string; id: string; text: string } | { t: 'rvSet'; all: boolean } | { t: 'rxMake'; pid: string; id: string }
export const seedRv = (): RvState => ({ rv: {}, rvAll: false })
export const REVIEWERS = ['cpharm', 'hpharm']
export const isReviewer = (id: string | null) => !!id && !id.startsWith('pt:') && REVIEWERS.includes(parse(id).post.id)
const key = (pid: string, id: string) => `${pid}:${id}`
const isMed = (o: Order) => ITEMS[o.item].kind === 'med' && ITEMS[o.item].to === 'pharm'
/** Automatic warnings on this prescription. Its own order is not a repeat of itself. */
export const rvWarnings = (s: State, pid: string, o: Order, now: number) => warnings(o.item, chartOf(s, pid), bodyOf(s.patients.find((p) => p.id === pid), now), now).filter((w) => w.control !== 'repeat')
const needs = (s: State, pid: string, o: Order, now: number) => isMed(o) && (s.rvAll || REVIEW.wards.includes(o.from) || !!REGIMEN[o.item]?.high || rvWarnings(s, pid, o, now).length > 0)
export function rvOf(s: State, pid: string, o: Order, now: number): Rv | null {
  return s.rv[key(pid, o.id)] ?? (isOpenOrder(o) && needs(s, pid, o, now) ? { st: 'wait', due: o.ts + REVIEW.hours * HR, lines: [] } : null)
}
export const rvLate = (r: Rv, now: number) => r.st === 'wait' && r.due < now
export interface RvRow { pid: string; o: Order; r: Rv }
/** Everything in the review list, oldest deadline first. */
export const rvRows = (s: State, now: number): RvRow[] => s.patients.flatMap((p) => (s.charts[p.id]?.orders ?? []).flatMap((o) => { const r = rvOf(s, p.id, o, now); return r ? [{ pid: p.id, o, r }] : [] })).sort((a, b) => a.r.due - b.r.due)
export const RV_ST: Record<Rv['st'], [string, L]> = { wait: ['yellow', l('بانتظار مراجعة الصيدلي الإكلينيكي', 'Waiting for clinical pharmacist review')], ask: ['blue', l('سؤال إلى الطبيب', 'Question to the doctor')], ok: ['green', l('وافق الصيدلي الإكلينيكي', 'Clinical pharmacist approved')], no: ['red', l('رفضها الصيدلي الإكلينيكي', 'Clinical pharmacist refused')] }
/** What still stops this person from preparing or dispensing it. */
export function rvBlock(s: State, pid: string, o: Order, now: number): Stop | null {
  const r = rvOf(s, pid, o, now), me = capNow(s)?.id
  if (!r) return null
  if (r.st !== 'ok' && !r.urgent) return no('clinpharm', RV_ST.wait[1].ar, RV_ST.wait[1].en)
  return r.by && r.by === me ? no('clinpharm', 'من راجع الروشتة لا يصرفها', 'Whoever reviewed the prescription does not dispense it') : null
}

export function review(s: State, a: { t: string }, now: number): State | null {
  const x = a as RvAction
  if (!['rvOp', 'rvAnswer', 'rvUrgent', 'rvSet', 'rxMake'].includes(x.t)) return null
  const me = capNow(s)?.id ?? null, w = me ? nameOfPerson(me) : l('زائر', 'Visitor'), refuse = (id: string, ar: string, en: string) => halt(s, now, w, no(id, ar, en))
  if (x.t === 'rvSet') return !me || parse(me).post.id !== 'hpharm' ? refuse('access', 'مدير الصيدلية وحده يغيّر هذا الإعداد', 'Only the head pharmacist changes this setting') : did(s, now, w, x.all ? 'مراجعة كل الروشتات' : 'مراجعة الأقسام والأدوية الخطرة فقط', x.all ? 'Review every prescription' : 'Review wards and risky medicines only', { rvAll: x.all })
  const ch = chartOf(s, x.pid), rows = ch.orders.filter((y) => { const r = isMed(y) && rvOf(s, x.pid, y, now); return x.t === 'rxMake' ? y.status === 'new' && isMed(y) : r && (x.t !== 'rvAnswer' || r.st === 'ask') }), o = x.id === '@' ? rows.at(-1) : ch.orders.find((y) => y.id === x.id)
  if (!me || !o) return s
  const r = rvOf(s, x.pid, o, now), n = ITEMS[o.item].name, p = nameOf(s, x.pid), k = key(x.pid, o.id), text = x.t === 'rxMake' ? '' : x.text.trim()
  if (x.t === 'rxMake') {
    const stop = rvBlock(s, x.pid, o, now), hard = rvWarnings(s, x.pid, o, now).find((y) => y.hard)
    if (stop) return halt(s, now, w, stop)
    if (hard) return refuse(hard.control, hard.msg.ar, hard.msg.en)
    const c = o.status === 'new' ? orderStep(ch, o.id, 'accept', 'pharm', s.person, '', now) : ch
    return isStop(c) ? halt(s, now, w, c) : did(s, now, w, `تجهيز ${n.ar} · ${p.ar}`, `${n.en} prepared · ${p.en}`, { charts: { ...s.charts, [x.pid]: c } })
  }
  if (!r) return s
  const put = (q: Partial<Rv>, line: RvLine['k'], ar: string, en: string, more: Partial<State> = {}) => did(s, now, w, `${ar}: ${n.ar} · ${p.ar}`, `${en}: ${n.en} · ${p.en}`, { ...more, rv: { ...s.rv, [k]: { ...r, ...q, lines: [...r.lines, { k: line, by: me, at: now, text }] } } })
  if (x.t === 'rvOp') {
    if (!isReviewer(me)) return refuse('access', 'المراجعة للصيدلي الإكلينيكي', 'The clinical pharmacist does this review')
    if (r.st === 'ok' || r.st === 'no') return s
    if (x.op !== 'ok' && !text) return refuse('reason', x.op === 'ask' ? 'اكتب السؤال والتعديل المقترح' : 'اكتب سبب الرفض', x.op === 'ask' ? 'Write the question and the change you suggest' : 'Write why it is refused')
    if (x.op === 'ask') return tell(put({ st: 'ask' }, 'ask', 'سؤال إلى الطبيب', 'Question to the doctor'), 'green', 'وصل السؤال إلى الطبيب', 'The doctor has your question')
    if (x.op === 'no') return tell(put({ st: 'no', by: me }, 'no', 'رفض الصيدلي الإكلينيكي', 'Refused by the clinical pharmacist', isOpenOrder(o) ? { charts: { ...s.charts, [x.pid]: note({ ...ch, orders: ch.orders.map((y) => (y.id === o.id ? { ...y, status: 'rejected' as const } : y)) }, 'pharm', l(`رفض ${n.ar}: ${text}`, `${n.en} refused: ${text}`), now) } } : {}), 'yellow', 'وصل السبب إلى الطبيب', 'The doctor has the reason')
    const hard = rvWarnings(s, x.pid, o, now).find((y) => y.hard)
    return hard ? refuse(hard.control, hard.msg.ar, hard.msg.en) : tell(put({ st: 'ok', by: me }, 'ok', 'موافقة الصيدلي الإكلينيكي', 'Approved by the clinical pharmacist'), 'green', 'يمكن للصيدلية تجهيز الدواء الآن', 'The pharmacy can prepare it now')
  }
  if (capNow(s)!.kind !== 'doctor' || (s.dept !== o.from && s.dept !== ch.at)) return refuse('access', 'الرد من الطبيب المعالج', 'The treating doctor answers')
  if (!text) return refuse('reason', x.t === 'rvAnswer' ? 'اكتب الرد' : 'اكتب سبب الاستعجال', x.t === 'rvAnswer' ? 'Write the answer' : 'Write why it is urgent')
  if (x.t === 'rvAnswer') return r.st !== 'ask' ? s : tell(put({ st: 'wait', due: now + REVIEW.hours * HR }, 'answer', 'رد الطبيب', 'Answer from the doctor'), 'green', 'عادت الروشتة إلى المراجعة', 'The prescription is back in review')
  return r.st === 'ok' || r.urgent || !isOpenOrder(o) ? s : tell(put({ st: 'wait', urgent: true, due: now + REVIEW.afterHours * HR }, 'urgent', 'دواء عاجل قبل المراجعة', 'Urgent medicine before review'), 'yellow', 'يُصرف الآن، ويُراجع بعد الإعطاء', 'It can be dispensed now and is reviewed afterwards')
}
