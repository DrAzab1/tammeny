import { capNow, type Cap } from './accounts'
import { facClaims } from './claims'
import type { Stop } from './controls'
import { accAt, dealAt, good, siteOfTx, sitesOf } from './facility'
import type { ActInput, StartInput, Tx } from './flow'
import { DAY, did, halt, no, tell } from './kit'
import { nameOfPerson } from './people'
import { affiliationAt, facOf } from './places'
import { deskOfRole } from './profile/main/bodywork'
import { STATE_DAYS, STAYS, SYS, type Sys } from './profile/main/payer'
import { TRIP_PRICE } from './profile/sample/payer'
import { l, type L } from './rules'
import type { State } from './state'
export { seedPayer } from './profile/sample/payer'

// Who pays for a person on a date, and what each body owes for a journey across several bodies.
// A row is never changed after it ends: moving a person closes one row and opens the next on the same moment.
export interface PayRow { id: string; pid: string; sys: Sys; from: number; to?: number; why: string; tx?: string }
export interface StateDec { id: string; no: string; pid: string; amount: number; place: string; from: number; to: number; used: { ts: number; n: number; what: string }[]; tx: string; panel: string[] }
/** One stay in one body. The sender and the receiver each keep their own visit number. */
export interface TripVisit { no: string; sentNo: string; pid: string; from: string; at: string; ts: number; payer: Sys; cost: number; bed?: string; plan?: string; back?: number; tx: string }
export interface Fate { assets?: 'move' | 'stay'; staff?: 'move' | 'stay'; members?: 'move' | 'stay' }
export interface Entry { gov: string; from: number; tx: string; report?: string }
export interface Frozen { id: string; tx: string; no: string; type: string; ts: number; rows: { name: L; v: number; to: 'payer' | 'cover' | 'sites' | 'dash' }[] }
export interface PriceRow { item: string; price: number; from: number; tx?: string }
export interface PayerState { payRows: PayRow[]; stateDecs: StateDec[]; tripVisits: TripVisit[]; fates: Record<string, Fate>; entries: Entry[]; frozen: Frozen[]; caps: Record<string, number>; priceRows: PriceRow[]; alts: Record<string, string> }
export type PayerAction = { t: 'payAdd'; pid: string; sys: Sys; from: number; to?: number } | { t: 'payMove'; pid: string; sys: Sys; from: number; why: string }
  | { t: 'grantUse'; id: string; n: number; what: string } | { t: 'fateSet'; place: string; k: keyof Fate; v: 'move' | 'stay' }

const during = (r: PayRow, ts: number) => r.from <= ts && (r.to === undefined || r.to > ts)
export const payRowAt = (s: Pick<State, 'payRows'>, pid: string, ts: number): PayRow | undefined => s.payRows.filter((r) => r.pid === pid && during(r, ts)).sort((a, b) => b.from - a.from)[0]
/** One system for each person on each date. Nobody is left with none: paying directly is a system too. */
export const payerAt = (s: Pick<State, 'payRows'>, pid: string, ts: number): Sys => payRowAt(s, pid, ts)?.sys ?? 'cash'
export const payRowsOf = (s: Pick<State, 'payRows'>, pid: string) => s.payRows.filter((r) => r.pid === pid).sort((a, b) => a.from - b.from)
/** The system that pays today, and those that have ended. One that starts later is in neither. */
export const payNow = (s: Pick<State, 'payRows'>, pid: string, now: number) => { const xs = payRowsOf(s, pid), on = xs.filter((r) => r.from <= now && (r.to === undefined || r.to > now)); return { live: on.at(-1), past: xs.filter((r) => r.to !== undefined && r.to <= now).reverse() } }
const clash = (s: State, r: Omit<PayRow, 'id' | 'why'>) => s.payRows.some((y) => y.pid === r.pid && y.sys !== 'cash' && y.from < (r.to ?? Infinity) && (y.to ?? Infinity) > r.from && y.from !== y.to)
/** Closes what is open at that moment and opens the next, so there is no gap and no overlap. */
export function moved(s: State, pid: string, sys: Sys, from: number, why: string, tx?: string, to?: number): State {
  const rows = s.payRows.filter((r) => !(r.pid === pid && r.from >= from)).map((r) => (r.pid === pid && (r.to === undefined || r.to > from) ? { ...r, to: from } : r))
  const c = s.covers[pid], covers = sys === 'uhi' ? { ...s.covers, [pid]: { plan: c?.plan ?? 'base', until: to ?? from + 365 * DAY } } : c && c.until > from ? { ...s.covers, [pid]: { ...c, until: from } } : s.covers
  return { ...s, covers, payRows: [...rows, { id: `py-${pid}-${s.payRows.length}`, pid, sys, from, ...(to ? { to } : {}), why, ...(tx ? { tx } : {}) }, ...(to ? [{ id: `py-${pid}-${s.payRows.length + 1}`, pid, sys: 'cash' as const, from: to, why: 'انتهت المدة' }] : [])] }
}
export const left = (g: StateDec) => g.amount - g.used.reduce((n, u) => n + u.n, 0)
export const stateDecOf = (s: State, pid: string, now: number) => s.stateDecs.find((g) => g.pid === pid && g.from <= now && g.to > now)
export const visitsOf = (s: State, pid: string) => s.tripVisits.filter((v) => v.pid === pid).sort((a, b) => a.ts - b.ts)
/** What each system owes to each body for the visits recorded, never typed. */
export function owed(s: State, f: { at?: string; payer?: Sys } = {}): { at: string; payer: Sys; n: number; sum: number }[] {
  const by = new Map<string, { at: string; payer: Sys; n: number; sum: number }>()
  for (const v of s.tripVisits) if ((!f.at || v.at === f.at) && (!f.payer || v.payer === f.payer)) { const k = `${v.at}|${v.payer}`, x = by.get(k) ?? { at: v.at, payer: v.payer, n: 0, sum: 0 }; by.set(k, { ...x, n: x.n + 1, sum: x.sum + v.cost }) }
  return [...by.values()]
}
/** The price that was in force on the day of the service. */
export const priceOn = (s: State, item: string, ts: number) => s.priceRows.filter((p) => p.item === item && p.from <= ts).sort((a, b) => b.from - a.from)[0]?.price ?? 0
/** May this person be treated there under the contract? Treatment that began before the contract ended goes on. */
export function dealFor(s: State, site: string, pid: string, now: number): 'ok' | 'old' | 'no' {
  const d = dealAt(s, site, now); if (good(d)) return 'ok'
  const end = d.ev?.ts ?? 0
  return facClaims(s).some((b) => b.fac === site && b.pid === pid && b.ts <= end) || s.charts[pid]?.orders.some((o) => o.ts <= end && !['done', 'rejected'].includes(o.status) && s.patients.find((p) => p.id === pid)?.fac === site) ? 'old' : 'no'
}
/** Everything that needs a written destiny before the day a governorate moves. */
export const toPlace = (s: State, gov: string, now: number) => s.facs.filter((f) => f.gov === gov && affiliationAt(f, now).body !== 'eha')
const KEYS: (keyof Fate)[] = ['assets', 'staff', 'members']
export const unplaced = (s: State, gov: string, now: number) => toPlace(s, gov, now).flatMap((f) => KEYS.filter((k) => !s.fates[f.id]?.[k]).map((k) => ({ place: f.id, k })))
export const trainees = (s: State, place: string) => s.tx.filter((x) => x.type === 'board' && x.status !== 'refused' && x.at > 0 && x.data?.place === place).length

const REFS = ['refuniv', 'refteach', 'hioref']
export function payerFill(s: State, type: string, p: StartInput, now: number): StartInput {
  const pid = p.pid ?? (p.data?.who ? String(p.data.who) : undefined)
  return REFS.includes(type) && pid ? { ...p, pid, data: { ...p.data, payer: payerAt(s, pid, now) } } : type === 'hiomove' && pid ? { ...p, pid } : p
}
export function payerStop(s: State, x: Tx, c: Cap | null, p: ActInput, now: number): Stop | null {
  const st = x.steps[x.at], d = { ...x.data, ...p.data }
  if (x.status !== 'open' || !st || !c) return null
  if (['refuniv', 'refteach'].includes(x.type)) {
    if (x.at === 0 && !String(d.bed ?? '').trim()) return no('evidence', 'اكتب رقم السرير المتاح قبل قبول الإحالة', 'Write the available bed before the referral goes on')
    if (x.at === x.steps.length - 1 && !p.note?.trim()) return no('reason', 'اكتب خطة العودة لطبيب الأسرة', 'Write the return plan for the family doctor')
  }
  if (x.type === 'hioref') {
    if (st.verb === 'decide' && (!(Number(d.ceiling) > 0) || !d.until || Date.parse(String(d.until)) <= now)) return no('evidence', 'اكتب سقف التحويل ومدته', 'Write the ceiling and the period')
    if (x.at === x.steps.length - 1 && !p.note?.trim()) return no('reason', 'اكتب نتيجة الخدمة لطبيب العيادة', 'Write the result for the clinic doctor')
  }
  if (x.type === 'hiomove' && x.at === 0 && x.pid && (!d.until || !Date.parse(String(d.until)))) return no('evidence', 'اكتب تاريخ بدء النظام الجديد', 'Write the day the new system starts')
  if (x.type === 'state' && x.at === 0) {
    const sys = x.pid ? payerAt(s, x.pid, now) : 'cash', panel = [d.d1, d.d2, d.d3].map((y) => String(y ?? '').trim()).filter(Boolean)
    if (sys !== 'cash') return no('onesys', `يغطيه ${SYS[sys].ar}`, `Covered by ${SYS[sys].en}`)
    if (new Set(panel).size < 3) return no('evidence', 'تقرير اللجنة بأسماء ثلاثة أطباء مختلفين', 'The committee report needs three different doctors')
  }
  if (x.type === 'state' && x.at === 1 && !(Number(d.amount) > 0)) return no('evidence', 'اكتب مبلغ القرار', 'Write the amount of the decision')
  if (x.type === 'exclude' && st.verb === 'decide') {
    const alt = String(d.alt ?? ''), site = siteOfTx(x)
    if (!alt || alt === site || !good(dealAt(s, alt, now)) || !good(accAt(s, alt, now))) return no('accfirst', 'حدّد بديلًا متعاقدًا ومعتمدًا للمرضى قبل السريان', 'Name a contracted and accredited alternative first')
  }
  if (x.type === 'claimpay' && st.verb === 'act') {
    const site = siteOfTx(x), bad = facClaims(s).find((b) => b.fac === site && b.status === 'pay' && !b.oid)
    if (bad) return no('evidence', `المطالبة ${bad.id} بلا خدمة مسجلة`, `Claim ${bad.id} has no recorded service`)
  }
  if (x.type === 'govjoin') {
    if (st.verb === 'attach' && (!p.file || !d.until)) return no('evidence', 'أرفق قرار الضم وتاريخ النقل', 'Attach the joining decision and the moving date')
    if (st.verb === 'receive') { const n = unplaced(s, String(x.data?.gov ?? ''), now).length; if (n) return no('checklist', `${n} بندًا بلا مصير مكتوب`, `${n} items have no written destiny`) }
  }
  if (x.type === 'places' && st.verb === 'decide' && !(Number(d.n) > 0)) return no('evidence', 'اكتب السعة المعتمدة', 'Write the approved capacity')
  if (x.type === 'board' && x.at === 0) { const at = String(d.place ?? ''), cap = s.caps[at]; if (cap !== undefined && trainees(s, at) >= cap) return no('qualify', `اكتملت سعة التدريب: ${cap}`, `The training capacity is full: ${cap}`) }
  if (x.type === 'ccoprice' && x.at === 0 && (!(Number(d.price) > 0) || !d.until)) return no('evidence', 'اكتب السعر وتاريخ سريانه', 'Write the price and the day it starts')
  return null
}

function frozenRows(s: State, type: string, now: number): Frozen['rows'] {
  const paid = facClaims(s).filter((b) => b.status === 'pay')
  if (type === 'perfreport') { const mine = s.facs.filter((f) => affiliationAt(f, now).body === 'eha'); return [
    { name: l('منشآت تديرها الهيئة', 'Facilities it runs'), v: mine.length, to: 'sites' }, { name: l('زيارات مسجلة', 'Visits recorded'), v: s.stamps.filter((x) => x.ev === 'arrive' && mine.some((f) => f.id === x.unit)).length, to: 'dash' },
    { name: l('أجهزة متوقفة', 'Devices out of service'), v: s.faults.filter((f) => !f.back && mine.some((x) => x.id === f.place)).length, to: 'dash' }] }
  return [
    { name: l('مشتركون اليوم', 'Members today'), v: s.patients.filter((p) => payerAt(s, p.id, now) === 'uhi').length, to: 'payer' }, { name: l('منشآت متعاقدة', 'Contracted facilities'), v: sitesOf(s).filter((y) => good(dealAt(s, y.id, now))).length, to: 'sites' },
    { name: l('مطالبات قُبلت', 'Claims accepted'), v: paid.length, to: 'cover' }, { name: l('قيمتها {money.by}', 'Their value in {cur}'), v: paid.reduce((n, b) => n + b.amount, 0), to: 'cover' }, { name: l('مستحق لجهات أخرى {money.by}', 'Owed to other bodies in {cur}'), v: owed(s, { payer: 'uhi' }).reduce((n, y) => n + y.sum, 0), to: 'payer' }]
}
export function payerTick(prev: State, next: State, now: number): State {
  if (prev.tx === next.tx) return next
  let s = next
  for (const x of next.tx) {
    const old = prev.tx.find((y) => y.id === x.id), d = x.data ?? {}
    if (!old || old === x) continue
    const passed = x.at > old.at || (x.status === 'done' && old.status !== 'done') ? old.steps[old.at]?.verb : null, date = d.until ? Date.parse(String(d.until)) : now, last = x.status === 'done' && old.status !== 'done'
    if (REFS.includes(x.type) && passed === 'act' && !last && x.pid) {
      const before = visitsOf(s, x.pid).at(-1), fac = facOf(s, s.patients.find((p) => p.id === x.pid)?.fac), at = deskOfRole(old.steps[old.at].role)?.at ?? 'cco', from = before && !before.back ? before.at : fac ? affiliationAt(fac, now).body : 'moh', n = s.tripVisits.length + 1
      s = { ...s, tripVisits: [...s.tripVisits, { no: `V-${7000 + n * 2}`, sentNo: before && !before.back ? before.no : `V-${6999 + n * 2}`, pid: x.pid, from, at, ts: now, payer: payerAt(s, x.pid, now), cost: TRIP_PRICE[x.type] ?? 0, ...(d.bed ? { bed: String(d.bed) } : {}), tx: x.id }] }
    }
    if (REFS.includes(x.type) && last) s = { ...s, tripVisits: s.tripVisits.map((v) => (v.tx === x.id ? { ...v, back: now, plan: x.trail.at(-1)?.what.ar } : v)) }
    if (x.type === 'govjoin') {
      const gov = String(d.gov ?? '')
      if (passed === 'attach') s = { ...s, entries: [...s.entries, { gov, from: date, tx: x.id }] }
      const e = s.entries.find((y) => y.tx === x.id)
      if (passed === 'receive' && e) s = { ...s, facs: s.facs.map((f) => (f.gov === gov && s.fates[f.id]?.assets === 'move' ? { ...f, aff: [...f.aff, { body: 'eha', from: e.from, no: x.no }] } : f)) }
      if (passed === 'check' && e && x.at > 3) for (const p of s.patients.filter((y) => facOf(s, y.fac)?.gov === gov && payerAt(s, y.id, e.from) === 'hio')) s = moved(s, p.id, 'uhi', e.from, x.no, x.id)
      if (last && e) { const id = `fr-${x.id}`; s = { ...s, entries: s.entries.map((y) => (y === e ? { ...y, report: id } : y)), frozen: [...s.frozen, { id, tx: x.id, no: x.no, type: x.type, ts: now, rows: [{ name: l('منشآت انتقلت', 'Facilities moved'), v: s.facs.filter((f) => f.gov === gov && f.aff.some((a) => a.no === x.no)).length, to: 'sites' }, { name: l('منتفعون انتقلوا', 'Members moved'), v: s.payRows.filter((r) => r.tx === x.id).length, to: 'payer' }] }] } }
    }
    if (!last) continue
    if (x.type === 'hiomove' && x.pid) s = moved(s, x.pid, 'uhi', date, x.no, x.id)
    if (x.type === 'state' && Number(d.amount) > 0 && x.pid) { const to = now + STATE_DAYS * DAY; s = moved(s, x.pid, 'state', now, x.no, x.id, to); s = { ...s, stateDecs: [...s.stateDecs, { id: `gr-${x.id}`, no: x.no, pid: x.pid, amount: Number(d.amount), place: x.fac ?? 'mal', from: now, to, used: [], tx: x.id, panel: [d.d1, d.d2, d.d3].map(String) }] } }
    if (x.type === 'exclude' && siteOfTx(x) && d.alt) s = { ...s, alts: { ...s.alts, [siteOfTx(x)!]: String(d.alt) } }
    if (['insreport', 'perfreport'].includes(x.type)) s = { ...s, frozen: [...s.frozen, { id: `fr-${x.id}`, tx: x.id, no: x.no, type: x.type, ts: now, rows: frozenRows(s, x.type, now) }] }
    if (x.type === 'places' && d.place) s = { ...s, caps: { ...s.caps, [String(d.place)]: Number(d.n) } }
    if (x.type === 'ccoprice' && d.item) s = { ...s, priceRows: [...s.priceRows, { item: String(d.item), price: Number(d.price), from: date, tx: x.id }] }
  }
  return s
}
export function payer(s: State, a: { t: string }, now: number): State | null {
  const x = a as PayerAction, c = capNow(s), who = c && !c.pid ? nameOfPerson(c.id) : l('مسئول القيد', 'Members officer'), stop = (r: Stop) => halt(s, now, who, r)
  switch (x.t) {
    case 'payAdd': {
      if (clash(s, x)) return stop(no('onesys', 'له نظام سارٍ في هذا التاريخ. انقله بدل فتح نظام ثانٍ.', 'A system is in force on that date. Move the person instead.'))
      return did(moved(s, x.pid, x.sys, x.from, 'قيد', undefined, x.to), now, who, `قيد في ${SYS[x.sys].ar}`, `Joined ${SYS[x.sys].en}`, {})
    }
    case 'payMove': {
      if (!x.why.trim()) return stop(no('reason', 'اكتب سبب النقل', 'Write the reason for the move'))
      if (payerAt(s, x.pid, x.from) === x.sys) return stop(no('dup', 'هو في هذا النظام بالفعل', 'The person is already in this system'))
      return did(moved(s, x.pid, x.sys, x.from, x.why.trim()), now, who, `نقل إلى ${SYS[x.sys].ar}`, `Moved to ${SYS[x.sys].en}`, {})
    }
    case 'grantUse': {
      const g = s.stateDecs.find((y) => y.id === x.id); if (!g) return s
      if (c?.place.startsWith('f:') && c.place.slice(2) !== g.place) return stop(no('access', 'القرار لمستشفى آخر', 'The decision names another hospital'))
      if (g.to <= now) return stop(no('deadline', 'انتهت مدة القرار', 'The decision has ended'))
      if (!x.what.trim()) return stop(no('reason', 'اكتب الخدمة', 'Write the service'))
      if (!(x.n > 0) || x.n > left(g)) return stop(no('budget', `المتبقي من القرار ${left(g).toLocaleString('en')} {money.a}`, `{cur} ${left(g).toLocaleString('en')} left in the decision`))
      return tell(did(s, now, who, `صرف ${x.n} من القرار ${g.no}`, `${x.n} used from decision ${g.no}`, { stateDecs: s.stateDecs.map((y) => (y === g ? { ...y, used: [...y.used, { ts: now, n: x.n, what: x.what.trim() }] } : y)) }), 'green', 'سُجل الصرف', 'Recorded')
    }
    case 'fateSet': {
      const f = facOf(s, x.place); if (!f) return s
      if (STAYS.includes(f.type) && x.v === 'move') return stop(no('checklist', 'مكاتب الصحة ومنافذ الوقائي لا تنتقل', 'Health offices and preventive outlets do not move'))
      return did(s, now, who, `مصير مكتوب: ${f.name.ar}`, `Destiny written: ${f.name.en}`, { fates: { ...s.fates, [x.place]: { ...s.fates[x.place], [x.k]: x.v } } })
    }
    default: return null
  }
}
