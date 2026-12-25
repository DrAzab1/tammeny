import { capNow, type Cap } from './accounts'
import type { Stop } from './controls'
import { accAt, dealAt, siteOfTx } from './facility'
import { facClaims } from './claims'
import type { ActInput, StartInput, Tx } from './flow'
import { DAY, halt, no, tell } from './kit'
import { govOfDistrict } from './places'
import { pracName, pracOf } from './practice'
import { platform } from './platform'
import { CARS, CAUSES, PANELS, REPORT_DAYS, RESULTS } from './profile/main/liability'
import { l, type L } from './rules'
import type { State } from './state'
export { seedLiab } from './profile/sample/liability'

// A medical error complaint is an ordinary request. What only the committee may read is kept beside it, never inside it:
// the name of the practitioner, the cause and who wrote the report.
export interface Err { named?: string; visit: string; panel?: string; by?: string; result?: string; cause?: string; reported?: number; appeal?: string; settle?: string; waived?: boolean; paid?: number }
export interface Lesson { id: string; ts: number; cause: string; kind: string }
/** A trip has two signatures with their times: the crew hands over, the hospital receives. No question about cover. */
export interface AmbTrip { tx: string; no: string; dist: string; car: string; called: number; there?: number; gave?: { ts: number; by: string }; took?: { ts: number; by: string }; to: string }
export interface LiabState { errs: Record<string, Err>; lessons: Lesson[]; trips: AmbTrip[] }
export type LiabAction = { t: 'errNew'; visit: string; named?: string; text: string } | { t: 'errAppeal'; id: string; why: string }

const LIAB = ['ldesk', 'lsub', 'lsettle', 'lappeal', 'bodyhead', 'lfund']
export const onPanel = (c: Cap | null) => !!c && c.place === 'b:liab' && LIAB.includes(c.id.split('@')[0])
/** The practitioner's name, for whoever is competent and for nobody else. */
export function namedOf(s: State, c: Cap | null, id: string): L | null {
  const e = s.errs[id], x = s.tx.find((y) => y.id === id), p = e?.named ? pracOf(s, e.named) : undefined
  if (!e || !p || !c) return null
  return onPanel(c) || (c.pid && c.pid === x?.pid) || p.accts.includes(c.id) ? pracName(p) : null
}
export const reportBy = (x: Tx) => x.ts + REPORT_DAYS * DAY
/** Where the complaint stands and until when, in the complainant's words. */
export function errAt(s: State, x: Tx): { where: L; until: number | null } {
  const e = s.errs[x.id], open = x.status === 'open'
  if (open) return { where: [l('عند الأمانة الفنية', 'With the technical office'), l('عند اللجنة الفرعية', 'With the subcommittee'), l('التقرير ينتظر الاعتماد', 'The report awaits approval'), l('جارٍ إبلاغك بالتقرير', 'You are being told the report')][x.at] ?? l('قيد النظر', 'Under review'), until: x.at < 2 ? reportBy(x) : x.due }
  const after = [e?.settle, e?.appeal].map((id) => s.tx.find((y) => y.id === id)).find((y) => y?.status === 'open')
  return after ? { where: after.type === 'liabappeal' ? l('التظلم عند اللجنة العليا', 'Your appeal is with the high committee') : l('تسوية بين الطرفين', 'A settlement between both sides'), until: after.due } : { where: x.status === 'refused' ? l('حُفظت بسبب مكتوب', 'Closed with a written reason') : e?.paid ? l('سدد الصندوق التعويض', 'The fund paid the compensation') : l('صدر التقرير', 'The report is issued'), until: null }
}
export const freePanel = (fac: string) => PANELS.find((p) => !p.tied.includes(fac))!
const caseOf = (s: State, x: Tx) => s.tx.find((y) => y.id === String(x.data?.case ?? ''))
export const errVisits = (s: State, pid: string) => s.visits.filter((v) => v.pid === pid).sort((a, b) => b.ts - a.ts)
/** The nearest car with nobody in it: the same district, then the same governorate, then any. */
export function nearCar(s: State, dist: string): string | null {
  const busy = s.trips.filter((t) => !t.took).map((t) => t.car), xs = CARS.filter((c) => !busy.includes(c.id))
  return (xs.find((c) => c.dist === dist) ?? xs.find((c) => govOfDistrict(c.dist) === govOfDistrict(dist)) ?? xs[0])?.id ?? null
}
/** The papers of a dispute, read from the register and the claims. Both sides see the same list. */
export function disputeFile(s: State, x: Tx, now: number): { name: L; v: L }[] {
  const site = siteOfTx(x) ?? x.fac ?? 'mal', d = dealAt(s, site, now), a = accAt(s, site, now), xs = facClaims(s).filter((b) => b.fac === site), day = (n?: number) => (n ? new Date(n).toISOString().slice(0, 10) : '—')
  return [{ name: l('العقد حتى', 'Contract until'), v: l(day(d.ev?.to), day(d.ev?.to)) }, { name: l('الاعتماد حتى', 'Accreditation until'), v: l(day(a.ev?.to), day(a.ev?.to)) }, { name: l('مطالبات مسجلة', 'Claims on record'), v: l(String(xs.length), String(xs.length)) }, { name: l('أُعيدت للتصحيح', 'Returned for correction'), v: l(String(xs.filter((b) => b.status === 'back').length), String(xs.filter((b) => b.status === 'back').length)) }]
}

export function liabStop(s: State, x: Tx, c: Cap | null, p: ActInput): Stop | null {
  const st = x.steps[x.at], d = { ...x.data, ...p.data }
  if (x.status !== 'open' || !st || !c) return null
  if (x.type === 'mederr') {
    const fac = x.fac ?? 'mal'
    if (x.at === 0 && d.panel && PANELS.find((y) => y.id === d.panel)?.tied.includes(fac)) return no('coi', 'لأحد أعضاء اللجنة صلة بهذه المنشأة', 'A member of this committee is linked to the facility')
    if (x.at === 1 && (!p.note?.trim() || !RESULTS.some(([k]) => k === d.result) || !CAUSES.some(([k]) => k === d.cause))) return no('reason', 'اكتب تقريرًا مسببًا ونتيجته وسببه', 'Write a reasoned report, its result and its cause')
  }
  if (x.type === 'liabappeal') { const e = s.errs[String(d.case ?? '')]; if (e?.by && e.by === c.id) return no('sod', 'لا ينظر التظلم من كتب التقرير', 'The writer of the report does not hear the appeal') }
  if (x.type === 'settle2' && d.case) {
    const e = s.errs[String(d.case)], w = e?.named ? pracOf(s, e.named) : undefined
    if (st.verb === 'decide' && (d.yes1 !== 'yes' || d.yes2 !== 'yes')) return no('consent', 'يلزم موافقة مكتوبة من الطرفين', 'Both written consents are needed')
    if (st.verb === 'decide' && !(Number(d.amount) > 0)) return no('evidence', 'اكتب مبلغ التعويض', 'Write the compensation')
    if (st.verb === 'act' && w && !(w.fund && w.fund > caseOf(s, x)!.ts)) return no('fund', 'لا اشتراك سارٍ للممارس يوم الشكوى', 'The practitioner had no valid membership on that day')
  }
  if (x.type === 'ambcall') {
    if (x.at === 0 && !nearCar(s, String(d.where ?? 'a1'))) return no('checklist', 'لا سيارة متاحة الآن. حوّل البلاغ لأقرب فرع.', 'No car is free. Pass the call to the nearest branch.')
    if (x.at === 1 && !p.note?.trim()) return no('evidence', 'اكتب حالة المريض عند التسليم', 'Write the patient’s condition at handover')
  }
  return null
}
export const liabFill = (type: string, p: StartInput): StartInput => (type === 'ambcall' && !p.data?.where ? { ...p, data: { ...p.data, where: 'a1' } } : p)

export function liabTick(prev: State, next: State, now: number): State {
  if (prev.tx === next.tx) return next
  let s = next
  const err = (id: string, p: Partial<Err>) => { s = { ...s, errs: { ...s.errs, [id]: { ...(s.errs[id] ?? { visit: '' }), ...p } } } }
  for (const x of next.tx) {
    const old = prev.tx.find((y) => y.id === x.id)
    if (old === x) continue
    if (x.type === 'mederr' && !old && x.data?.visit && !s.errs[x.id]) { const v = s.visits.find((y) => y.id === x.data!.visit); if (v) { err(x.id, { visit: v.id }); s = { ...s, tx: s.tx.map((y) => (y.id === x.id ? { ...y, fac: v.fac, pid: y.pid ?? v.pid } : y)) } } }
    const d = x.data ?? {}, done = x.status === 'done' && old?.status !== 'done', step = !!old && (x.at > old.at || done)
    if (x.type === 'mederr' && step) {
      if (old.at === 0) { err(x.id, { panel: String(d.panel ?? freePanel(x.fac ?? 'mal').id) }); s = { ...s, tx: s.tx.map((y) => (y.id === x.id ? { ...y, due: reportBy(x) } : y)) } }
      if (old.at === 1) { const { cause, ...rest } = d; err(x.id, { by: x.did?.[1], result: String(d.result), cause: String(cause), reported: now }); s = { ...s, tx: s.tx.map((y) => (y.id === x.id ? { ...y, data: rest } : y)) } }
      if (old.at === 2 && s.errs[x.id]?.cause && s.errs[x.id].result !== 'risk') s = { ...s, lessons: [...s.lessons, { id: `ls-${s.lessons.length + 1}`, ts: now, cause: s.errs[x.id].cause!, kind: s.facs.find((f) => f.id === x.fac)?.type ?? '' }] }
    }
    if (x.type === 'settle2' && d.case) { if (!old || !s.errs[String(d.case)]?.settle) err(String(d.case), { settle: x.id }); if (step && old!.steps[old!.at].verb === 'decide') err(String(d.case), { waived: d.waive === 'yes' }); if (done) err(String(d.case), { paid: Number(d.amount) }) }
    if (x.type === 'liabappeal' && d.case && !old) err(String(d.case), { appeal: x.id })
    if (x.type === 'ambcall' && step) {
      if (old.at === 0) { const car = nearCar(s, String(d.where ?? 'a1')); if (car) s = { ...s, trips: [...s.trips, { tx: x.id, no: x.no, dist: String(d.where ?? 'a1'), car, called: x.ts, to: x.fac ?? 'mal' }] } }
      const by = x.did?.[old.at] ?? ''
      if (old.at === 1) s = { ...s, trips: s.trips.map((t) => (t.tx === x.id ? { ...t, there: now, gave: { ts: now, by } } : t)) }
      if (done) s = { ...s, trips: s.trips.map((t) => (t.tx === x.id ? { ...t, took: { ts: now, by } } : t)) }
    }
  }
  return s
}
export function liability(s: State, a: { t: string }, now: number): State | null {
  const x = a as LiabAction, c = capNow(s), who = l('مقدم الشكوى', 'The complainant'), stop = (r: Stop) => halt(s, now, who, r)
  switch (x.t) {
    case 'errNew': {
      const pid = c?.pid ?? s.me, v = errVisits(s, pid).find((y) => y.id === x.visit)
      if (!v) return stop(no('evidence', 'اختر الزيارة التي تشتكي منها', 'Choose the visit you complain about'))
      if (!x.text.trim()) return stop(no('reason', 'اكتب ما حدث', 'Write what happened'))
      const r = platform(s, { t: 'txStart', type: 'mederr', p: { title: x.text.trim().slice(0, 80), pid, data: { visit: v.id } } } as { t: string }, now)!
      const y = r.tx.find((z) => !s.tx.some((w) => w.id === z.id))
      return y && !r.stop ? tell({ ...r, tx: r.tx.map((z) => (z.id === y.id ? { ...z, fac: v.fac } : z)), errs: { ...r.errs, [y.id]: { visit: v.id, ...(x.named ? { named: x.named } : {}) } } }, 'green', 'قُيدت شكواك. التقرير خلال 30 يومًا.', 'Your complaint is recorded. The report comes within 30 days.') : r
    }
    case 'errAppeal': {
      const y = s.tx.find((z) => z.id === x.id && z.type === 'mederr'), e = s.errs[x.id]
      if (!y || (c?.pid && y.pid !== c.pid)) return stop(no('access', 'هذه الشكوى ليست لك', 'This complaint is not yours'))
      if (y.status !== 'done') return stop(no('checklist', 'التظلم بعد صدور التقرير', 'An appeal comes after the report'))
      if (e?.waived) return stop(no('checklist', 'نصت التسوية على عدم التظلم', 'The settlement says there is no appeal'))
      if (e?.appeal) return stop(no('dup', 'تظلمك مسجل بالفعل', 'Your appeal is already recorded'))
      if (!x.why.trim()) return stop(no('reason', 'اكتب سبب التظلم', 'Write the reason for the appeal'))
      const r = platform({ ...s, acct: null, role: 'b_lappeal' as never }, { t: 'txStart', type: 'liabappeal', p: { title: x.why.trim().slice(0, 80), pid: y.pid, data: { case: y.id } } } as { t: string }, now)!, z = r.tx.find((w) => !s.tx.some((q) => q.id === w.id))
      return { ...r, acct: s.acct, role: s.role, ...(z ? { errs: { ...r.errs, [y.id]: { ...(r.errs[y.id] ?? { visit: '' }), appeal: z.id } } } : {}) }
    }
    default: return null
  }
}
