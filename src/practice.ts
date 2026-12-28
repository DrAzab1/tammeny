import { capNow, type Cap } from './accounts'
import type { Stop } from './controls'
import { mgrAt, siteOf, siteOfTx } from './facility'
import { type ActInput, type StartInput, type Tx } from './flow'
import type { Job } from './hr'
import { DAY, did, halt, no, swap } from './kit'
import { nameOfPerson, parse, placeName } from './people'
import { ACTS_CPD, PASS_HOURS, POINTS_BY, POINTS_FROM, RENEW_YEARS, TRAIN_AT, WARN_AT } from './profile/main/practice'
import { l, type L } from './rules'
import type { State } from './state'
export { seedPractice } from './profile/sample/practice'

// One file for each practitioner, whatever the place. A licence that ends or is suspended is read here by every
// facility at the moment of work, so there is nothing to send and nothing to forget.
export interface Prac {
  id: string; name: L; job: Job; spec: L; accts: string[]; emp?: string; works: string[]
  /** Registered at the Ministry, entered on the syndicate roll, and first licensed. Missing dates mean not yet. */
  reg?: number; roll?: number; first?: number; until?: number; exam?: number; foreign?: boolean; eq?: number; fund?: number
  stops: { ts: number; end?: number; tx: string }[]; cpd: { act: string; n: number; ts: number }[]; sys?: { site: string; ts: number }[]
}
export interface Rota { id: string; prac: string; place: string; day: number; why?: string }
export interface PracticeState { pracs: Prac[]; rota: Rota[]; pracPass: { prac: string; ts: number; why: string }[]; pracAt: string | null }
export type PracticeAction = { t: 'prac'; id: string | null } | { t: 'rotaSet'; prac: string; place: string; day: number; why?: string } | { t: 'pracWhy'; why: string }

export type LicSt = 'valid' | 'soon' | 'expired' | 'stopped' | 'none'
export const LIC: Record<LicSt, [string, L]> = { valid: ['green', l('سارٍ', 'Valid')], soon: ['yellow', l('ينتهي قريبًا', 'Ends soon')], expired: ['red', l('منتهٍ', 'Expired')], stopped: ['red', l('موقوف', 'Suspended')], none: ['gray', l('لم يصدر', 'Not issued')] }
export const pracOf = (s: State, id: string) => s.pracs.find((p) => p.id === id)
export const pracOfAcct = (s: State, acct: string) => s.pracs.find((p) => p.accts.includes(acct))
export const pracOfEmp = (s: State, emp: string) => s.pracs.find((p) => p.emp === emp)
export const pracName = (p: Prac): L => (p.accts[0] ? nameOfPerson(p.accts[0]) : p.name)
export const leftDays = (p: Prac, ts: number) => Math.ceil(((p.until ?? 0) - ts) / DAY)
export function licence(p: Prac, ts: number): LicSt {
  if (p.stops.some((x) => x.ts <= ts && (!x.end || x.end > ts))) return 'stopped'
  return !p.until || (p.first ?? Infinity) > ts ? 'none' : p.until < ts ? 'expired' : leftDays(p, ts) <= WARN_AT[0] ? 'soon' : 'valid'
}
export const mayWork = (p: Prac, ts: number) => ['valid', 'soon'].includes(licence(p, ts))
export const band = (p: Prac, ts: number): number | null => (licence(p, ts) === 'soon' ? [...WARN_AT].reverse().find((n) => leftDays(p, ts) <= n) ?? null : null)
export const pointsOf = (p: Prac, now: number) => p.cpd.filter((x) => x.ts > now - RENEW_YEARS * 365 * DAY).reduce((a, x) => a + x.n, 0)
/** Physicians only: a dentist, a pharmacist or a nurse is not asked for points yet. */
export const needsPoints = (p: Prac) => p.job === 'doctor' && !p.accts.some((a) => a.startsWith('dentist@')) && (p.first ?? 0) >= POINTS_FROM
/** The points a renewal needs in that year. */
export const pointsDue = (now: number): number => { const y = new Date(now).getUTCFullYear(); return POINTS_BY.find(([k]) => k >= y)?.[1] ?? POINTS_BY.at(-1)![1] }
/** The next end date: five years at a time from the first registration, never from the day of the request. */
export function nextEnd(p: Prac, now: number): number { const d = new Date(p.reg ?? now); do d.setUTCFullYear(d.getUTCFullYear() + RENEW_YEARS); while (d.getTime() <= Math.max(now, p.until ?? 0)); return d.getTime() }

/** The shifts of one place as they stand now. Whoever may not work is out of them, and a colleague of the same job covers. */
export function rotaOf(s: State, place: string): { x: Rota; p: Prac; on: boolean; cover?: Prac }[] {
  return s.rota.filter((x) => x.place === place).sort((a, b) => a.day - b.day).map((x) => { const p = pracOf(s, x.prac)!, on = mayWork(p, Math.max(x.day, 0)) || !!x.why; return { x, p, on, ...(on ? {} : { cover: s.pracs.find((y) => y.id !== p.id && y.job === p.job && y.works.includes(place) && mayWork(y, x.day)) }) } })
}
/** Patients now in the department of someone who may not work, and the colleague who takes them. */
export function handed(s: State, p: Prac, now: number): { place: string; n: number; to?: Prac }[] {
  if (mayWork(p, now)) return []
  return p.accts.flatMap((a) => { const x = parse(a), dept = x.dept ?? x.post.dept, at = x.place.slice(2); return x.place.startsWith('f:') && dept ? [{ place: x.place, n: s.patients.filter((y) => s.charts[y.id]?.at === dept).length, to: s.pracs.find((y) => y.id !== p.id && y.job === p.job && y.works.includes(at) && mayWork(y, now)) }] : [] })
}
/** The people who run a facility. A head of ward leads work, not staff files. */
const runs = (c: Cap) => ['hhead', 'hdep', 'uhead', 'matron', 'pvmgr', 'owner'].includes(parse(c.id).post.id)
/** Who may read which files: each body its own field, each place its own staff, and everyone their own. */
export function pracsFor(s: State, c: Cap | null): Prac[] {
  if (!c || c.pid) return []
  const [k, id] = c.place.split(':'), own = s.pracs.filter((p) => p.accts.includes(c.id))
  if (k === 'b') return ['council', 'synd', 'acc', 'liab'].includes(id) ? s.pracs : id === 'drug' ? s.pracs.filter((p) => p.job === 'pharm') : own
  if (['f', 'p'].includes(k)) return runs(c) ? s.pracs.filter((p) => p.works.includes(id)) : own
  if (k === 'gov') return s.pracs.filter((p) => p.works.some((w) => siteOf(s, w)?.gov === id))
  return c.roles.includes('license') || c.roles.includes('profs') || c.roles.includes('council') ? s.pracs : own
}

/** Work that needs a valid licence: a prescription, a signature, a dose, an operation, a result. */
const SIGNS = ['order', 'orderOp', 'orderSet', 'stopMed', 'docDose', 'docRefer', 'dose', 'opNote', 'wake', 'preop', 'vaccGive', 'noteNew', 'leaveHosp', 'rvOp', 'rvAnswer', 'conNew', 'conAnswer', 'stockUse', 'physioSave', 'drawSample']
export const passNow = (s: State, id: string, now: number) => s.pracPass.find((x) => x.prac === id && now - x.ts < PASS_HOURS * 3_600_000)
export function signStop(s: State, c: Cap, t: string, now: number): Stop | null {
  const p = pracOfAcct(s, c.id)
  if (!p || mayWork(p, now) || passNow(s, p.id, now)) return null
  if (!SIGNS.includes(t) && !(t === 'txAct' && parse(c.id).post.id === 'pvmgr')) return null
  const st = LIC[licence(p, now)][1]
  return no('licvalid', `ترخيص المزاولة ${st.ar}. جدّده، أو سجّل سبب الطوارئ`, `The practice licence: ${st.en}. Renew it, or record the emergency`)
}

export const NEEDS_PRAC = ['practice', 'renewprac', 'suspend', 'points', 'exam', 'regmatch', 'qualeq', 'board']
export const subject = (s: State, x: Tx) => (x.on?.startsWith('prac:') ? pracOf(s, x.on.slice(5)) : undefined)
/** A practitioner who asks is the subject of the request. */
export const fillStart = (s: State, type: string, p: StartInput): StartInput => { const me = s.acct && !p.on && ['practice', 'renewprac'].includes(type) ? pracOfAcct(s, s.acct) : undefined; return me ? { ...p, on: `prac:${me.id}` } : p }
export function practiceStop(s: State, x: Tx, _c: Cap | null, p: ActInput, now: number): Stop | null {
  const st = x.steps[x.at], me = subject(s, x), who = pracOf(s, String(p.data?.who ?? x.data?.who ?? '')), site = siteOfTx(x)
  if (x.status !== 'open' || !st) return null
  if (x.type === 'pvmanager' && st.verb === 'check' && site) {
    if (!who) return no('licvalid', 'اختر الطبيب المسئول', 'Choose the responsible doctor')
    if (!['doctor', 'pharm'].includes(who.job) || !mayWork(who, now)) return no('licvalid', 'المدير المسئول ممارس بترخيص سارٍ', 'The responsible manager needs a valid licence')
    const other = s.siteEvs.some((e) => e.k === 'mgr' && e.site !== site && mgrAt(s, e.site, now)?.ref === who.id && siteOf(s, e.site)?.kind !== 'clinic')
    if (other && siteOf(s, site)?.kind !== 'clinic') return no('dup', 'يدير منشأة أخرى بالفعل', 'Already manages another facility')
  }
  if (x.type === 'accprac' && x.data?.who && !(who && mayWork(who, now) && (who.works.includes(site ?? '') || !site))) return no('licvalid', 'يُسجل الممارس المرخص في منشأة يعمل بها', 'Only a licensed practitioner is registered, at a place of work')
  if (!me) return null
  if (['practice', 'renewprac'].includes(x.type) && licence(me, now) === 'stopped') return no('licvalid', 'القيد موقوف بقرار، فلا ترخيص قبل انتهائه', 'Registration is suspended, so no licence before it ends')
  if (x.type === 'practice' && st.verb === 'decide') {
    if (me.foreign && !me.eq) return no('qualify', 'المؤهل الأجنبي يحتاج إلى معادلة أولًا', 'A foreign degree needs equivalence first')
    if (!me.exam) return no('qualify', 'لا نتيجة اختبار من المجلس', 'No exam result from the Council')
  }
  if (['practice', 'renewprac'].includes(x.type) && st.verb === 'issue' && !((me.fund ?? 0) > now)) return no('fund', 'لا ترخيص ولا تجديد دون شهادة صندوق سارية', 'No licence or renewal without a valid fund certificate')
  if (x.type === 'renewprac' && x.at === 1 && needsPoints(me) && pointsOf(me, now) < pointsDue(now)) return no('qualify', `النقاط ${pointsOf(me, now)} من ${pointsDue(now)}`, `Points: ${pointsOf(me, now)} of ${pointsDue(now)}`)
  if (x.type === 'points' && x.at === 0) {
    const act = ACTS_CPD.find((a) => a.id === (p.data?.act ?? x.data?.act))
    if (!act?.ok) return no('qualify', 'النشاط ليس من جهة معتمدة', 'The activity is not from an approved provider')
    if (me.cpd.some((y) => y.act === act.id)) return no('dup', 'هذا النشاط محسوب من قبل', 'This activity is already counted')
  }
  if (x.type === 'exam' && st.verb === 'decide' && !['pass', 'fail'].includes(String(p.data?.result))) return no('evidence', 'سجّل نتيجة الاختبار', 'Record the exam result')
  if (x.type === 'qualeq' && x.at === 0 && !String(p.data?.ref ?? '').trim()) return no('evidence', 'اكتب رقم تأكيد جهة الإصدار', 'Write the issuer’s confirmation number')
  if (x.type === 'board' && x.at === 0) {
    const sup = pracOf(s, String(x.data?.sup ?? p.data?.sup ?? ''))
    if (!TRAIN_AT.includes(String(x.data?.place ?? p.data?.place ?? ''))) return no('qualify', 'مكان التدريب غير معتمد', 'The training place is not approved')
    if (!sup || !mayWork(sup, now)) return no('licvalid', 'المشرف يحتاج إلى ترخيص سارٍ', 'The supervisor needs a valid licence')
  }
  return null
}
/** What a decided request changes in the file. A suspension works from the decision itself, before anyone is told. */
export function practiceTick(prev: State, next: State, now: number): State {
  let s = next
  if (next.tx === prev.tx) return s
  for (const x of next.tx) {
    const old = prev.tx.find((y) => y.id === x.id)
    if (!old || old === x) continue
    const p = subject(s, x), end = x.data?.until ? Date.parse(String(x.data.until)) : NaN, set = (q: Partial<Prac>) => { s = { ...s, pracs: swap(s.pracs, p!.id, q) } }
    if (x.type === 'suspend' && p && old.at === 0 && x.at === 1) { set({ stops: [...p.stops, { ts: now, tx: x.id, ...(Number.isNaN(end) ? {} : { end }) }] }); s = { ...s, log: [...s.log, { ts: now, who: l('السجل المهني', 'Professional register'), what: l(`إيقاف ${p.id}: وصل إلى ${p.works.length} منشآت`, `${p.id} suspended: it reached ${p.works.length} facilities`) }] } }
    if (x.status !== 'done' || old.status === 'done') continue
    if (x.type === 'accprac') { const who = pracOf(s, String(x.data?.who ?? '')), site = siteOfTx(x); if (who && site) s = { ...s, pracs: swap(s.pracs, who.id, { sys: [...(who.sys ?? []), { site, ts: now }] }) } }
    if (!p) continue
    if (x.type === 'practice') set({ reg: p.reg ?? now, first: now, until: nextEnd({ ...p, reg: p.reg ?? now }, now) })
    if (x.type === 'renewprac') { const until = nextEnd(p, now); set({ until }); if (p.emp) s = { ...s, quals: s.quals.map((q) => (q.emp === p.emp && q.kind === 'licence' ? { ...q, until } : q)) } }
    if (x.type === 'exam' && x.data?.result === 'pass') set({ exam: now })
    if (x.type === 'regmatch') set({ roll: p.reg })
    if (x.type === 'qualeq') set({ eq: now })
    if (x.type === 'fundjoin') set({ fund: now + 365 * DAY })
    if (x.type === 'points') { const act = ACTS_CPD.find((a) => a.id === x.data?.act); if (act) set({ cpd: [...p.cpd, { act: act.id, n: act.n, ts: now }] }) }
  }
  return s
}
export function practice(s: State, a: { t: string }, now: number): State | null {
  const x = a as PracticeAction, c = capNow(s), who = c && !c.pid ? nameOfPerson(c.id) : l('مدير المنشأة', 'Facility manager')
  switch (x.t) {
    case 'prac': return { ...s, stop: null, pracAt: x.id }
    case 'rotaSet': {
      const p = pracOf(s, x.prac), why = x.why?.trim(), pl = c ? c.place.slice(2) : x.place
      if (!p || pl !== x.place || (c && !runs(c))) return halt(s, now, who, no('access', 'جدول النوبات لمدير المنشأة', 'The duty roster belongs to the facility manager'))
      if (s.rota.some((y) => y.prac === p.id && y.day === x.day)) return halt(s, now, who, no('dup', 'له نوبة في اليوم نفسه', 'Already on duty that day'))
      if (!mayWork(p, x.day) && !why) return halt(s, now, who, no('licvalid', 'لا نوبة بترخيص غير سارٍ', 'No shift without a valid licence'))
      return did(s, now, who, `نوبة: ${p.id}${why ? ` · طوارئ: ${why}` : ''}`, `Shift: ${p.id}${why ? ` · emergency: ${why}` : ''}`, { rota: [...s.rota, { id: `r${s.rota.length + 1}`, prac: p.id, place: x.place, day: x.day, ...(why ? { why } : {}) }] })
    }
    case 'pracWhy': {
      const p = c ? pracOfAcct(s, c.id) : undefined, why = x.why.trim()
      if (!p || mayWork(p, now)) return s
      if (why.length < 5) return halt(s, now, who, no('reason', 'اكتب سبب الطوارئ', 'Write the emergency reason'))
      return did(s, now, who, `استثناء طوارئ لمدة ${PASS_HOURS} ساعة: ${why}`, `Emergency exception for ${PASS_HOURS} hours: ${why}`, { pracPass: [...s.pracPass, { prac: p.id, ts: now, why }] })
    }
    default: return null
  }
}
/** Licences that end soon, for the person and for the manager of each place of work. */
export const dueSoon = (s: State, c: Cap | null, now: number) => pracsFor(s, c).filter((p) => band(p, now) !== null || !mayWork(p, now)).sort((a, b) => (a.until ?? 0) - (b.until ?? 0))
export const worksAt = (s: State, p: Prac): L[] => p.works.map((w) => siteOf(s, w)?.name ?? placeName(`f:${w}`))
