import { capNow, type Cap } from './accounts'
import type { Stop } from './controls'
import { holder, start, type ActInput, type Tx } from './flow'
import { DAY, did, halt, no, swap, tell } from './kit'
import { nameOfPerson, parse } from './people'
import { affiliationAt, facOf, govName, isSample } from './places'
import { typeOf } from './catalog'
import { ACC_YEARS, ASSESSORS, BEDS, FIX_DAYS, FUND_DAYS, INSPECT_DAYS, itemsFor, PRELIM_YEARS, REG_YEARS, WAIT_DAYS, YEAR } from './profile/main/facility'
import { PRIV, type SiteKind } from './profile/sample/sites'
import { l, type L } from './rules'
import type { State } from './state'
export { seedFacility } from './profile/sample/facility'

// One register for every facility: licence, manager, inspections, violations, accreditation, fund and contract.
// Nothing is overwritten. Each change is a new line, and what is true today is read from the last one.
export type EvKind = 'lic' | 'licStop' | 'licEnd' | 'service' | 'mgr' | 'price' | 'fund' | 'reg' | 'acc' | 'accStop' | 'deal' | 'dealEnd'
export interface SiteEv { id: string; site: string; k: EvKind; ts: number; to?: number; no?: string; note?: L; ref?: string; tx?: string; prelim?: boolean }
export interface Mark { item: string; ok: boolean; proof?: string }
export interface SiteVisit { id: string; site: string; ts: number; by: string; kind: 'yearly' | 're' | 'quality'; marks: Mark[]; sign: string | null; sent: boolean; viol?: string }
export interface Viol { id: string; site: string; item: string; ts: number; visit: string; told?: number; proof?: string; tx?: string; end?: number; pub?: number }
export type OptKey = 'renew' | 'tele' | 'deliver'
export interface FacilityState { siteEvs: SiteEv[]; siteVisits: SiteVisit[]; viols: Viol[]; siteDates: Record<string, number>; siteOpts: Record<OptKey, boolean>; siteAt: string | null }
export type FacilityAction = { t: 'site'; id: string | null }
  | { t: 'siteVisit'; site: string; marks: Mark[]; sign: string | null; coi?: 'none' | 'conflict' }
  | { t: 'violTold'; id: string; proof: string } | { t: 'violPub'; id: string }
  | { t: 'visitPlan'; site: string; at: number } | { t: 'siteOpt'; k: OptKey; on: boolean }

export interface Site { id: string; name: L; gov: string; kind?: SiteKind; beds: number; body?: string }
export const sitesOf = (s: State): Site[] => [...PRIV.map((p) => ({ id: p.id, name: p.name, gov: p.gov, kind: p.kind, beds: p.beds })), ...s.facs.filter((f) => isSample(f.gov)).map((f) => ({ id: f.id, name: f.name, gov: f.gov, beds: 0, body: affiliationAt(f, Date.now()).body }))]
export const siteOf = (s: State, id: string): Site | undefined => sitesOf(s).find((x) => x.id === id)
export const isPriv = (id: string) => PRIV.some((p) => p.id === id)
/** The facility a request is about: the private one, or the public one that asked. */
export const siteOfTx = (x: Tx): string | null => x.on?.startsWith('site:') ? x.on.slice(5) : x.unit?.startsWith('p:') ? x.unit.slice(2) : x.unit?.startsWith('b:') ? null : x.fac ?? null

const last = (s: State, site: string, ks: EvKind[], ts: number) => s.siteEvs.filter((e) => e.site === site && ks.includes(e.k) && e.ts <= ts).sort((a, b) => b.ts - a.ts)[0] as SiteEv | undefined
export type St = 'none' | 'valid' | 'prelim' | 'expired' | 'stopped' | 'state'
export const ST: Record<St, [string, L]> = { none: ['gray', l('لا يوجد', 'None')], valid: ['green', l('سارٍ', 'Valid')], prelim: ['yellow', l('مبدئي', 'Provisional')], expired: ['red', l('منتهٍ', 'Expired')], stopped: ['red', l('موقوف', 'Suspended')], state: ['blue', l('منشأة حكومية', 'Public facility')] }
export interface Now { st: St; ev?: SiteEv }
const read = (ev: SiteEv | undefined, ts: number, off: EvKind[]): Now => !ev ? { st: 'none' } : off.includes(ev.k) ? { st: 'stopped', ev } : ev.to && ev.to < ts ? { st: 'expired', ev } : { st: ev.prelim ? 'prelim' : 'valid', ev }
export const licAt = (s: State, id: string, ts: number): Now => (isPriv(id) ? read(last(s, id, ['lic', 'licStop', 'licEnd'], ts), ts, ['licStop', 'licEnd']) : { st: 'state' })
export const accAt = (s: State, id: string, ts: number): Now => read(last(s, id, ['acc', 'accStop'], ts), ts, ['accStop'])
export const regAt = (s: State, id: string, ts: number): Now => read(last(s, id, ['reg'], ts), ts, [])
export const fundAt = (s: State, id: string, ts: number): Now => read(last(s, id, ['fund'], ts), ts, [])
export const dealAt = (s: State, id: string, ts: number): Now => read(last(s, id, ['deal', 'dealEnd'], ts), ts, ['dealEnd'])
export const mgrAt = (s: State, id: string, ts: number) => last(s, id, ['mgr'], ts)
export const good = (x: Now) => x.st === 'valid' || x.st === 'prelim' || x.st === 'state'
export const lastVisit = (s: State, id: string): SiteVisit | undefined => s.siteVisits.filter((v) => v.site === id).sort((a, b) => b.ts - a.ts)[0]
export const openViols = (s: State, id: string) => s.viols.filter((v) => v.site === id && !v.end)
export const violTx = (s: State, v: Viol): Tx | undefined => s.tx.find((x) => x.id === v.tx) ?? s.tx.find((x) => x.type === 'violation' && siteOfTx(x) === v.site && !s.viols.some((y) => y.tx === x.id))

/** The latest day for the next routine visit: a year after the last one, or after the licence. */
export function dueBy(s: State, id: string): number | null {
  const from = lastVisit(s, id)?.ts ?? last(s, id, ['lic'], Infinity)?.ts
  return from === undefined ? null : from + INSPECT_DAYS * DAY
}
/** Risk that orders the visits: open violations first, then how close the year is to its end, then what is done there. */
export const riskOf = (s: State, id: string, now: number): number => openViols(s, id).length * 100 + Math.max(0, Math.round((now - ((dueBy(s, id) ?? now + YEAR * DAY) - INSPECT_DAYS * DAY)) / DAY / 10)) + (['hospital', 'center'].includes(siteOf(s, id)?.kind ?? '') ? 20 : 0)
export const schedule = (s: State, gov: string | null, now: number) => PRIV.filter((p) => (!gov || p.gov === gov) && dueBy(s, p.id) !== null).map((p) => ({ id: p.id, due: dueBy(s, p.id)!, at: s.siteDates[p.id], risk: riskOf(s, p.id, now) })).sort((a, b) => b.risk - a.risk)

/** What anybody may read about a facility: final decisions only. A decision under appeal is not shown. */
export function publicOf(s: State, id: string, now: number) {
  const appeal = s.tx.find((x) => x.type === 'accappeal' && siteOfTx(x) === id && holder(x)), hide = appeal ? s.siteEvs.filter((e) => e.site === id && (e.k === 'acc' || e.k === 'accStop')).sort((a, b) => b.ts - a.ts)[0] : undefined
  const t = hide ? { ...s, siteEvs: s.siteEvs.filter((e) => e !== hide) } : s
  return { lic: licAt(s, id, now), acc: accAt(t, id, now), viols: s.viols.filter((v) => v.site === id && v.pub), visit: lastVisit(s, id)?.ts }
}

const LICENCE = ['licclinic', 'lichosp', 'liclab', 'licrad', 'pharmlic']
const DECIDES = ['decide', 'approve', 'issue']
/** Whether this person inspected in the same request. */
const sawIt = (x: Tx, c: Cap) => x.steps.slice(0, x.at).some((st, i) => st.verb === 'visit' && (x.did?.[i] ? x.did[i] === c.id : c.roles.includes(st.role)))
/** Checks that stand before a step. Null means the step may go ahead. */
export function facilityStop(s: State, x: Tx, c: Cap | null, p: ActInput, now: number): Stop | null {
  const st = x.steps[x.at], site = siteOfTx(x), at = site ? siteOf(s, site) : undefined
  if (x.status !== 'open' || !st) return null
  if (c && (LICENCE.includes(x.type) || ['accdecide', 'violation', 'renew', 'facility'].includes(x.type)) && DECIDES.includes(st.verb) && sawIt(x, c)) return no('examiner', 'من عاين المنشأة لا يصدر القرار', 'Whoever inspected the facility does not decide')
  if (x.type === 'violation') {
    const v = s.viols.find((y) => violTx(s, y)?.id === x.id)
    if (st.verb === 'act' && !p.file) return no('viol', 'أرفق ما يثبت إزالة المخالفة', 'Attach proof that the violation was fixed')
    if (st.verb === 'visit' && c && v && s.siteVisits.find((y) => y.id === v.visit)?.by === c.id) return no('examiner', 'إعادة المرور لمفتش غير الذي سجل المخالفة', 'Another inspector makes the second visit')
  }
  if (!site || !at) return null
  if (LICENCE.includes(x.type) && at.kind && st.verb === 'visit') {
    const [min, max] = BEDS[at.kind] ?? [0, 1000], beds = Number(p.data?.beds ?? at.beds)
    if (beds < min || beds > max) return no('licvalid', `عدد الأسرّة لا يناسب هذا النوع: ${beds}`, `The number of beds does not fit this kind: ${beds}`)
  }
  if ((LICENCE.includes(x.type) || (x.type === 'renew' && isPriv(site))) && ['decide', 'issue'].includes(st.verb) && !good(fundAt(s, site, now))) return no('fund', 'لا ترخيص ولا تجديد دون شهادة صندوق سارية', 'No licence or renewal without a valid fund certificate')
  if (x.type === 'renew' && st.verb === 'decide' && s.siteOpts.renew && openViols(s, site).length) return no('viol', 'توجد مخالفة مفتوحة، والإعداد يوقف التجديد', 'A violation is open, and the setting stops the renewal')
  if ((x.type === 'contract' && st.verb !== 'issue') || (x.type === 'claimpay' && st.verb === 'act')) {
    if (!good(accAt(s, site, now))) return no('accfirst', 'لا تعاقد ولا سداد دون اعتماد سارٍ', 'No contract or payment without a valid accreditation')
    if (!good(licAt(s, site, now))) return no('licvalid', 'ترخيص المنشأة غير سارٍ', 'The facility licence is not valid')
  }
  if (x.type === 'accvisit' && x.at === 0 && p.data?.assessor && ASSESSORS.find((a) => a.id === p.data!.assessor)?.tied.includes(site)) return no('assessor', 'المقيّم درّب هذه المنشأة أو له صلة بها', 'This assessor trained the facility or has a link to it')
  if (x.type === 'accreg' && isPriv(site) && !good(licAt(s, site, now))) return no('licvalid', 'الترخيص يسبق التسجيل للاعتماد', 'The licence comes before accreditation')
  return null
}
/** The first assessor with no link to the facility. */
export const freeAssessor = (site: string | null) => ASSESSORS.find((a) => !site || !a.tied.includes(site))!

const put = (s: State, e: Omit<SiteEv, 'id'>): State => ({ ...s, siteEvs: [...s.siteEvs, { ...e, id: `e${s.siteEvs.length + 1}` }] })
/** A check code anyone can compare. It is made from the record itself. */
export const codeOf = (e: { id: string; site: string; ts: number }) => { let h = 5381; for (const c of `${e.id}:${e.site}:${Math.floor(e.ts / DAY)}`) h = (h * 33 + c.charCodeAt(0)) % 2_176_782_336; return `AC-${h.toString(36).toUpperCase().padStart(6, '0')}` }
/** What a finished request writes in the register. */
function finished(s: State, x: Tx, now: number): State {
  const site = siteOfTx(x), until = x.data?.until ? Date.parse(String(x.data.until)) : NaN, end = Number.isNaN(until) ? {} : { to: until }, ref = { tx: x.id, ts: now }
  if (!site || !siteOf(s, site)) return s
  switch (x.type) {
    case 'licclinic': case 'lichosp': case 'liclab': case 'licrad': case 'pharmlic': case 'renew': return isPriv(site) ? put(s, { ...ref, site, k: 'lic', no: `L-${1000 + s.siteEvs.length}`, ...end }) : s
    case 'licchange': return put(s, { ...ref, site, k: 'service', note: l(x.title, x.title) })
    case 'pvprice': return put(s, { ...ref, site, k: 'price', note: l(x.title, x.title) })
    case 'pvmanager': return put(s, { ...ref, site, k: 'mgr', ...(x.data?.who ? { ref: String(x.data.who) } : {}), note: l(x.title, x.title) })
    case 'pvclose': return put(s, { ...ref, site, k: 'licStop', note: l(x.title, x.title) })
    case 'fundjoin': return put(s, { ...ref, site, k: 'fund', no: `F-${1000 + s.siteEvs.length}`, to: now + FUND_DAYS * DAY })
    case 'accreg': return put(s, { ...ref, site, k: 'reg', to: now + REG_YEARS * YEAR * DAY })
    case 'accdecide': return x.data?.result === 'defer' ? s : put(s, { ...ref, site, k: 'acc', to: now + (x.data?.result === 'prelim' ? PRELIM_YEARS : ACC_YEARS) * YEAR * DAY, ...(x.data?.result === 'prelim' ? { prelim: true } : {}) })
    case 'accfollow': return put(s, { ...ref, site, k: 'accStop', note: l(x.title, x.title) })
    case 'contract': return put(s, { ...ref, site, k: 'deal', to: now + YEAR * DAY, note: l(x.title, x.title) })
    case 'exclude': return put(s, { ...ref, site, k: 'dealEnd', note: l('العلاج الجاري يستمر حتى نهايته', 'Treatment under way continues to its end') })
    default: return s
  }
}
/** After any action: visits that were waiting for the network are sent, findings open a request, and finished requests reach the register. */
export function facilityTick(prev: State, next: State, now: number): State {
  let s = next
  if (s.sim.online && s.siteVisits.some((v) => !v.sent)) {
    for (const v of s.siteVisits.filter((y) => !y.sent)) for (const m of v.marks.filter((y) => !y.ok)) s = { ...s, viols: [...s.viols, { id: `vl${s.viols.length + 1}`, site: v.site, item: m.item, ts: v.ts, visit: v.id, ...(v.sign ? { told: v.ts, proof: v.sign } : {}) }] }
    s = { ...s, siteVisits: s.siteVisits.map((v) => (v.sent ? v : { ...v, sent: true })) }
  }
  // The deadline starts only when the facility has been told.
  if (s.viols !== prev.viols) for (const v of s.viols) if (v.told && !v.tx && !v.end && !prev.viols.some((y) => y.id === v.id && y.told)) {
    const id = `vx${s.seq}-${v.id}`, name = itemsFor(siteOf(s, v.site)?.kind).find((i) => i.id === v.item)?.name ?? l(v.item, v.item)
    const x = start(typeOf('violation'), 'pcare', { title: `${name.ar} (${v.id})`, on: `site:${v.site}` }, s.tx, id, `M-2026/${v.id.toUpperCase()}`, now, s)
    if (!('control' in x)) s = { ...s, tx: [{ ...x, unit: `p:${v.site}`, fac: 'mal', due: v.told + FIX_DAYS * DAY }, ...s.tx], viols: swap(s.viols, v.id, { tx: id }) }
  }
  if (next.tx === prev.tx) return s
  for (const x of next.tx) {
    const old = prev.tx.find((y) => y.id === x.id)
    if (!old || old === x) continue
    if (x.type === 'violation' && old.steps[old.at].verb === 'visit' && x.at > old.at) {
      const v = s.viols.find((y) => violTx(s, y)?.id === x.id), by = capNow(next)?.id ?? 'pcare@gov:dma'
      if (v) s = { ...s, siteVisits: [...s.siteVisits, { id: `sv${s.siteVisits.length + 1}`, site: v.site, ts: now, by, kind: 're', marks: [{ item: v.item, ok: true, proof: x.files.at(-1)?.name }], sign: l('مدير المنشأة', 'Facility manager').ar, sent: true, viol: v.id }], viols: swap(s.viols, v.id, { tx: x.id }) }
    }
    if (x.status !== 'done' || old.status === 'done') continue
    if (x.type === 'violation') { const v = s.viols.find((y) => violTx(s, y)?.id === x.id); if (v) s = { ...s, viols: swap(s.viols, v.id, { end: now, tx: x.id }) } }
    else s = finished(s, x, now)
  }
  return s
}

const INSPECTS = ['inspector', 'pcare']
export function facility(s: State, a: { t: string }, now: number): State | null {
  const x = a as FacilityAction, c = capNow(s), who = c && !c.pid ? nameOfPerson(c.id) : l('إدارة العلاج الحر', 'Private care department'), stop = (r: Stop) => halt(s, now, who, r)
  const post = c && !c.pid ? parse(c.id).post.id : '', near = (id: string) => !c || (INSPECTS.includes(post) && c.place === `gov:${siteOf(s, id)?.gov}`), closed = () => stop(no('access', 'هذا العمل لإدارة العلاج الحر في محل المنشأة', 'This belongs to the private care department where the facility stands'))
  switch (x.t) {
    case 'site': return { ...s, stop: null, siteAt: x.id }
    case 'siteOpt': return c && c.kind !== 'minister' ? stop(no('access', 'يفتح هذا الإعداد صاحب القرار فقط', 'Only the decision maker changes this setting')) : did(s, now, who, `إعداد: ${x.k} ${x.on ? 'مفتوح' : 'مغلق'}`, `Setting: ${x.k} ${x.on ? 'open' : 'closed'}`, { siteOpts: { ...s.siteOpts, [x.k]: x.on } })
    case 'visitPlan': {
      const due = dueBy(s, x.site)
      if (!near(x.site)) return closed()
      if (due !== null && x.at > Math.max(due, now + DAY)) return stop(no('yearly', 'الموعد بعد مرور سنة على آخر زيارة', 'This date is more than a year after the last visit'))
      return did(s, now, who, `جدولة مرور: ${siteOf(s, x.site)!.name.ar}`, `Visit planned: ${siteOf(s, x.site)!.name.en}`, { siteDates: { ...s.siteDates, [x.site]: x.at } })
    }
    case 'siteVisit': {
      const at = siteOf(s, x.site), need = itemsFor(at?.kind)
      if (!at || !isPriv(x.site) || !near(x.site)) return closed()
      if (x.coi === 'conflict') return stop(no('coi', 'لك صلة بالمنشأة، فيزورها مفتش آخر', 'You have a link to the facility, so another inspector visits'))
      if (x.coi !== 'none') return stop(no('coi', 'يلزم إقرار عدم تعارض المصالح أولًا', 'Declare any conflict of interest first'))
      if (need.some((i) => !x.marks.some((m) => m.item === i.id && m.proof))) return stop(no('evidence', 'كل بند يحتاج إلى نتيجة ودليل', 'Every item needs a result and evidence'))
      const v: SiteVisit = { id: `sv${s.siteVisits.length + 1}`, site: x.site, ts: now, by: c?.id ?? `inspector@gov:${at.gov}`, kind: 'yearly', marks: x.marks, sign: x.sign?.trim() || null, sent: false }
      const r = did(s, now, who, `مرور: ${at.name.ar}`, `Inspection: ${at.name.en}`, { siteVisits: [...s.siteVisits, v] })
      return s.sim.online ? tell(r, 'green', 'سُجّل المرور', 'The visit is recorded') : tell(r, 'yellow', 'حُفظ على الجهاز، ويُرسل عند عودة الإنترنت', 'Saved on the device. It will be sent when the network returns')
    }
    case 'violTold': {
      const v = s.viols.find((y) => y.id === x.id)
      if (!v || !near(v.site)) return closed()
      if (!x.proof.trim()) return stop(no('viol', 'لا تبدأ المهلة قبل إثبات تبليغ المنشأة', 'The deadline starts only after proof of notice'))
      return did(s, now, who, 'إثبات تبليغ مخالفة', 'Notice of a violation proved', { viols: swap(s.viols, v.id, { told: now, proof: x.proof.trim() }) })
    }
    case 'violPub': {
      const v = s.viols.find((y) => y.id === x.id)
      if (!v || !near(v.site)) return closed()
      if (!v.end || now < v.end + WAIT_DAYS * DAY) return stop(no('publish', 'لا تُنشر المخالفة قبل القرار وانتهاء مدة التظلم', 'A violation is not published before the decision and the appeal period'))
      return did(s, now, who, 'نشر مخالفة نهائية', 'A final violation was published', { viols: swap(s.viols, v.id, { pub: now }) })
    }
    default: return null
  }
}
export const siteLine = (s: State, id: string): L => { const x = siteOf(s, id); return x ? l(`${x.name.ar} · ${govName(x.gov).ar}`, `${x.name.en} · ${govName(x.gov).en}`) : l(id, id) }
export { facOf }
