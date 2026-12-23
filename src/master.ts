import { registerType } from './catalog'
import { controlOf, type Stop } from './controls'
import { count } from './count'
import { holder, ROLES, type Role, type Step, type TxType } from './flow'
import { ccFor, ORGS, registerOrg, type Letter } from './letters'
import { SEAT } from './org'
import { syncSites } from './people'
import { affiliationAt, bodyName, facOf, govName, govOfDistrict, type Fac, type Listed } from './places'
import { addLink, bodyOf, linkProblem, registry, REL_TYPES, type NewBody, type NewLink } from './relations'
import { l, type L } from './rules'
import type { State } from './state'

// Master data: services, facilities and the body each facility belongs to. One person enters, a different person
// approves, and every step goes to the sealed log. A transfer adds a dated line and never overwrites the old one.
export interface NewService { ar: string; en: string; side: 'patient' | 'staff'; group: string; owner: number; offers: string[]; days: number; doc: boolean }
export interface NewFacility { ar: string; en: string; type: string; gov: string; district: string; body: string; services: string[] }
/** `at` is the effective date; 0 means today. */
export interface Transfer { facs: string[]; to: string; at: number; no: string }
export interface NewListed { list: 'type' | 'body'; ar: string; en: string }
type Data = { kind: 'service'; p: NewService } | { kind: 'facility'; p: NewFacility } | { kind: 'transfer'; p: Transfer } | { kind: 'list'; p: NewListed } | { kind: 'body'; p: NewBody } | { kind: 'link'; p: NewLink }
export type Draft = Data & { id: string; by: number; ts: number; status: 'review' | 'ok' | 'refused'; checked?: number; note?: string; settled?: boolean }
export type MdTab = 'facs' | 'service' | 'facility' | 'transfer' | 'list' | 'review'
export interface MasterState { drafts: Draft[]; services: { type: TxType; owner: number }[]; md: { tab: MdTab; sel: string | null } }
export type MasterAction = { t: 'md'; tab?: MdTab; sel?: string | null } | { t: 'mdDraft'; draft: Data } | { t: 'mdRule'; id: string; ok: boolean; note?: string } | { t: 'mdDue'; id: string }

export const seedMaster = (): MasterState => ({ drafts: [], services: [], md: { tab: 'facs', sel: 'mal' } })
/** The people of the master data unit, by number and not by name. */
export const clerk = (n: number): L => l(`${ROLES.master.ar} · الموظف ${n}`, `${ROLES.master.en} · employee ${n}`)
const stop = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
/** What "one facility, several, or all of one affiliation in one governorate" comes to. */
export const allOf = (s: { facs: Fac[] }, body: string, gov: string, now: number) => s.facs.filter((f) => f.gov === gov && affiliationAt(f, now).body === body).map((f) => f.id)

export function title(s: State, x: Data): L {
  if (x.kind === 'service') return l(`خدمة جديدة: ${x.p.ar}`, `New service: ${x.p.en}`)
  if (x.kind === 'facility') return l(`منشأة جديدة: ${x.p.ar}`, `New facility: ${x.p.en}`)
  if (x.kind === 'list') return x.p.list === 'type' ? l(`نوع منشأة جديد: ${x.p.ar}`, `New facility type: ${x.p.en}`) : l(`جهة تبعية جديدة: ${x.p.ar}`, `New affiliation body: ${x.p.en}`)
  if (x.kind === 'body') return l(`جهة جديدة: ${x.p.ar}`, `New body: ${x.p.en}`)
  if (x.kind === 'link') return l(`علاقة ${REL_TYPES[x.p.type].name.ar}: ${bodyOf(s, x.p.a).name.ar} ← ${bodyOf(s, x.p.b).name.ar}`, `${REL_TYPES[x.p.type].name.en} relation: ${bodyOf(s, x.p.a).name.en} → ${bodyOf(s, x.p.b).name.en}`)
  return l(`نقل تبعية ${count(x.p.facs.length, 'facility', true).ar} إلى ${bodyName(s, x.p.to).ar} بالقرار ${x.p.no}`, `Transfer ${count(x.p.facs.length, 'facility').en} to ${bodyName(s, x.p.to).en}, decision ${x.p.no}`)
}

const dayStart = (ts: number) => new Date(ts).setHours(0, 0, 0, 0), same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
/** Why this entry cannot be accepted now. Asked when it is entered and again when it is approved. */
function problem(s: State, x: Data, types: TxType[], now: number, self?: string): Stop | null {
  if (x.kind === 'link') return linkProblem(s, x.p, now)
  if (x.kind !== 'transfer' && (!x.p.ar.trim() || !x.p.en.trim())) return stop('reason', 'اكتب الاسم بالعربية والإنجليزية', 'Write the name in Arabic and English')
  const twin = (names: L[]) => x.kind !== 'transfer' && names.some((n) => same(n.ar, x.p.ar) || same(n.en, x.p.en))
  if (x.kind === 'service') {
    if (twin(types.map((y) => y.name))) return stop('dup', 'توجد خدمة بهذا الاسم بالفعل', 'A service with this name already exists')
    if (!x.p.offers.length) return stop('reason', 'اختر نوع المنشآت التي تقدم الخدمة', 'Choose the facility types that give the service')
    if (!Number.isInteger(x.p.days) || x.p.days < 1 || x.p.days > 60) return stop('deadline', 'مهلة الطلب بين يوم واحد و60 يومًا', 'The deadline is between 1 and 60 days')
  }
  if (x.kind === 'facility') {
    if (s.facs.some((f) => f.gov === x.p.gov && (same(f.name.ar, x.p.ar) || same(f.name.en, x.p.en)))) return stop('dup', 'توجد منشأة بهذا الاسم في {governorate} نفسها', 'A facility with this name already exists in the {governorate}')
    if (govOfDistrict(x.p.district) !== x.p.gov) return stop('access', 'الإدارة لا تتبع هذه {governorate}', 'The district is not in this {governorate}')
    return bodyProblem(s, x.p.body, [x.p.gov])
  }
  if (x.kind === 'body') return twin(registry(s).map((y) => y.name)) ? stop('dup', 'توجد جهة بهذا الاسم بالفعل', 'A body with this name already exists') : null
  if (x.kind === 'list') return twin((x.p.list === 'type' ? s.facTypes : s.bodies).map((y) => y.name)) ? stop('dup', 'الاسم موجود في القائمة بالفعل', 'The name is already on the list') : null
  if (x.kind === 'transfer') {
    const facs = x.p.facs.map((id) => facOf(s, id))
    if (!facs.length || facs.some((f) => !f)) return stop('reason', 'اختر منشأة واحدة على الأقل', 'Choose at least one facility')
    if (!x.p.no.trim()) return stop('reason', 'اكتب رقم القرار', 'Write the decision number')
    if (!Number.isFinite(x.p.at) || x.p.at < dayStart(now)) return stop('reason', 'لا يسري النقل بأثر رجعي، حتى لا تتغير سجلات سابقة', 'A transfer cannot take effect in the past, so earlier records never change')
    if (facs.some((f) => affiliationAt(f!, x.p.at).body === x.p.to)) return stop('dup', 'إحدى المنشآت تتبع هذه الجهة بالفعل', 'One of the facilities already belongs to this body')
    if (facs.some((f) => f!.aff.some((a) => a.from > now)) || s.drafts.some((d) => d.id !== self && d.kind === 'transfer' && d.status === 'review' && d.p.facs.some((id) => x.p.facs.includes(id)))) return stop('dup', 'يوجد نقل آخر لم ينتهِ لإحدى هذه المنشآت', 'Another transfer is still open for one of these facilities')
    return bodyProblem(s, x.p.to, facs.map((f) => f!.gov))
  }
  return null
}
function bodyProblem(s: State, id: string, govs: string[]): Stop | null {
  const b = s.bodies.find((x) => x.id === id), out = b?.only && govs.find((g) => !b.only!.includes(g))
  if (!b) return stop('reason', 'اختر جهة التبعية من القائمة', 'Choose the body from the list')
  return out ? stop('access', `${b.name.ar} لا تعمل في ${govName(out).ar} بعد`, `${b.name.en} does not work in ${govName(out).en} yet`) : null
}

/** A service entered as data becomes an ordinary request type: same engine, same deadlines, same controls. */
export function toType(id: string, p: NewService): TxType {
  const seat = (Object.entries(SEAT).find(([, n]) => n === p.owner)?.[0] ?? 'sector').replace('audit', 'gov') as Role, first = p.days > 1 ? 1 : 0, last = p.doc ? 'issue' : 'act'
  const provider: Role = p.offers.some((x) => x === 'unit' || x === 'office') ? 'unit' : 'hospital'
  const steps: Step[] = p.side === 'patient' ? [{ role: provider, verb: 'check', days: first }, { role: provider, verb: last, days: p.days - first }] : [{ role: 'head', verb: 'approve', days: first }, { role: seat === 'head' ? 'sector' : seat, verb: last, days: p.days - first }]
  return { id, side: p.side, group: p.group, name: l(p.ar.trim(), p.en.trim()), steps, cuts: ['id', 'trip'], offers: p.offers, doc: p.doc }
}

/** Letters and requests that are still open follow the facility to its new body on the effective date. Closed ones never change. */
export function settle(s: State, now: number): State {
  const due = s.drafts.filter((d) => d.kind === 'transfer' && d.status === 'ok' && !d.settled && d.p.at <= now)
  return due.reduce((st, d) => {
    if (d.kind !== 'transfer') return st
    const lines: L[] = [], to = d.p.to, name = bodyName(st, to), said = (from: string) => l(`نُقل من ${bodyName(st, from).ar} إلى ${name.ar} بالقرار ${d.p.no}`, `Moved from ${bodyName(st, from).en} to ${name.en}, decision ${d.p.no}`)
    const old = (id: string) => { const f = facOf(st, id)!; return f.aff[f.aff.findIndex((a) => a.no === d.p.no && a.body === to) - 1]?.body ?? f.aff[0].body }
    const letters = st.letters.map((x): Letter => {
      if (!x.fac || !d.p.facs.includes(x.fac) || !['draft', 'approval', 'returned', 'sent', 'received', 'assigned', 'answer', 'asked'].includes(x.status)) return x
      const was = old(x.fac), side = x.to === was ? 'to' : x.from === was ? 'from' : null
      if (!side) return x
      const what = said(was), other = side === 'to' ? x.from : x.to
      lines.push(l(`خطاب ${x.no ?? 'مسودة'}: ${what.ar}`, `Letter ${x.no ?? 'draft'}: ${what.en}`))
      const trail = [...x.trail, { ts: now, who: l('النظام', 'System'), what }]
      if (other === to) return { ...x, status: 'closed', due: null, trail: [...trail, { ts: now, who: l('النظام', 'System'), what: l('إغلاق: صار الطرفان جهة واحدة', 'Closed: both parties are now one body') }] }
      const y = { ...x, [side]: to }
      return { ...y, cc: ccFor(y.from, y.to), status: side === 'to' && ['received', 'assigned', 'answer', 'asked'].includes(x.status) ? 'sent' : x.status, trail, ...(side === 'to' ? { pend: undefined, hold: x.no ? [{ party: to, since: now, due: x.due }] : [] } : {}) }
    })
    const tx = st.tx.map((x) => {
      if (!x.fac || !d.p.facs.includes(x.fac) || !holder(x)) return x
      const what = said(x.body ?? old(x.fac))
      lines.push(l(`معاملة ${x.no}: ${what.ar}`, `Request ${x.no}: ${what.en}`))
      return { ...x, body: to, trail: [...x.trail, { ts: now, role: 'system' as const, what }] }
    })
    const start = l(`سريان نقل التبعية بالقرار ${d.p.no}: ${count(d.p.facs.length, 'facility').ar}`, `Transfer in effect, decision ${d.p.no}: ${count(d.p.facs.length, 'facility').en}`)
    return { ...st, letters, tx, drafts: st.drafts.map((y) => (y.id === d.id ? { ...y, settled: true } : y)), log: [...st.log, ...[start, ...lines].map((what) => ({ ts: now, who: l('النظام', 'System'), what }))], touched: [...new Set([...st.touched, 'letters', 'map'])] }
  }, s)
}

/** Puts approved services and bodies where the rest of the app looks names up. Safe to repeat. */
export function register(s: Pick<State, 'services' | 'bodies'>): void {
  for (const x of s.services) registerType(x.type, x.owner)
  for (const b of s.bodies) registerOrg(b.id, b.name)
}

export function master(s: State, a: { t: string }, now: number, types: TxType[]): State | null {
  const x = a as MasterAction, seq = s.seq + 1
  if (x.t === 'md') return { ...s, stop: null, md: { tab: x.tab ?? s.md.tab, sel: x.sel === undefined ? s.md.sel : x.sel } }
  if (x.t !== 'mdDraft' && x.t !== 'mdRule' && x.t !== 'mdDue') return null
  const who = s.role === 'master' ? clerk(s.person) : ROLES[s.role]
  const stopped = (r: Stop): State => ({ ...s, seq, stop: r, blocked: [...s.blocked, { ts: now, control: r.control, who }], log: [...s.log, { ts: now, who, what: l(`ضابط "${controlOf(r.control).name.ar}" أوقف إجراء: ${r.msg.ar}`, `Control "${controlOf(r.control).name.en}" stopped an action: ${r.msg.en}`) }] })
  if (s.role !== 'master') return stopped(stop('access', 'البيانات الأساسية تعدّلها وحدتها فقط', 'Only the master data unit changes master data'))

  if (x.t === 'mdDraft') {
    const d = x.draft, clean: Data = d.kind === 'transfer' ? { kind: 'transfer', p: { ...d.p, facs: [...new Set(d.p.facs)], no: d.p.no.trim(), at: !d.p.at || (d.p.at <= now && d.p.at >= dayStart(now)) ? now : d.p.at } } : d
    const bad = problem(s, clean, types, now)
    if (bad) return stopped(bad)
    const draft: Draft = { ...clean, id: `d${seq}`, by: s.person, ts: now, status: 'review' }, n = title(s, clean)
    return { ...s, seq, stop: null, drafts: [draft, ...s.drafts], md: { tab: 'review', sel: draft.id }, log: [...s.log, { ts: now, who, what: l(`إدخال وينتظر الاعتماد: ${n.ar}`, `Entered, waiting for approval: ${n.en}`) }] }
  }
  const d = s.drafts.find((y) => y.id === x.id || (x.id === '@' && y === s.drafts[0]))
  if (!d) return s
  if (x.t === 'mdDue') {
    // Simulation only: the effective date has come.
    if (d.kind !== 'transfer' || d.status !== 'ok' || d.settled) return s
    const facs = s.facs.map((f) => (d.p.facs.includes(f.id) ? { ...f, aff: f.aff.map((y) => (y.no === d.p.no && y.from === d.p.at ? { ...y, from: now } : y)) } : f))
    return settle({ ...s, seq, stop: null, facs, drafts: s.drafts.map((y) => (y === d ? { ...d, p: { ...d.p, at: now } } : y)) }, now)
  }
  if (d.status !== 'review') return s
  if (d.by === s.person) return stopped(stop('sod', 'من أدخل لا يعتمد. الاعتماد من زميل آخر', 'Whoever entered it cannot approve it. A colleague does'))
  const n = title(s, d), base = { ...s, seq, stop: null }
  if (!x.ok) {
    const note = x.note?.trim()
    if (!note) return stopped(stop('reason', 'اكتب سبب الرفض', 'Write the reason for refusing'))
    return { ...base, drafts: s.drafts.map((y) => (y === d ? { ...d, status: 'refused', checked: s.person, note } : y)), log: [...s.log, { ts: now, who, what: l(`رفض: ${n.ar}. السبب: ${note}`, `Refused: ${n.en}. Reason: ${note}`) }] }
  }
  // Entered for today and approved later the same day or after: it takes effect on approval, never before it.
  const at = d.kind === 'transfer' ? Math.max(d.p.at, now) : 0, live: Draft = d.kind === 'transfer' ? { ...d, p: { ...d.p, at } } : d
  const bad = problem(s, live, types, now, d.id)
  if (bad) return stopped(bad)
  let st: State = { ...base, drafts: s.drafts.map((y) => (y === d ? { ...live, status: 'ok', checked: s.person } : y)), log: [...s.log, { ts: now, who, what: l(`اعتماد: ${n.ar}`, `Approved: ${n.en}`) }] }
  if (live.kind === 'service') st = { ...st, services: [...st.services, { type: toType(`sv-${d.id}`, live.p), owner: live.p.owner }] }
  if (live.kind === 'facility') st = { ...st, facs: [...st.facs, { id: `fc-${d.id}`, name: l(live.p.ar.trim(), live.p.en.trim()), type: live.p.type, gov: live.p.gov, district: live.p.district, services: live.p.services, aff: [{ body: live.p.body, from: now }] }] }
  if (live.kind === 'list') {
    const row: Listed = { id: `ls-${d.id}`, name: l(live.p.ar.trim(), live.p.en.trim()) }
    st = live.p.list === 'type' ? { ...st, facTypes: [...st.facTypes, row] } : { ...st, bodies: [...st.bodies, row] }
  }
  if (live.kind === 'body') st = { ...st, ext: [...st.ext, { id: `x-${d.id}`, type: live.p.type, name: l(live.p.ar.trim(), live.p.en.trim()) }] }
  if (live.kind === 'link') st = { ...st, rels: addLink(st, live.p, `rl-${d.id}`, now) }
  if (live.kind === 'transfer') st = settle({ ...st, facs: st.facs.map((f) => (live.p.facs.includes(f.id) ? { ...f, aff: [...f.aff, { body: live.p.to, from: at, no: live.p.no }] } : f)) }, now)
  register(st); syncSites(st.facs)
  return st
}
/** The parties a letter can go to: the model's own, plus the bodies this copy of the app has approved. */
export const partiesOf = (s: Pick<State, 'bodies'>) => Object.keys(ORGS).filter((id) => !id.startsWith('ls-') || s.bodies.some((b) => b.id === id))
