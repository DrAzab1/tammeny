import type { IconName } from './Icon'
import { areaSum } from './areas'
import { REPORTS, reportProblems } from './catalog'
import { badFiles, placeOfParty, type Attach } from './letters'
import { say } from './say'
import { isStop, type Stop } from './controls'
import { decided, seedCards, type Decision, type DraftCard } from './decide'
import { count } from './count'
import { DAY, did, halt, no, swap } from './kit'
import { NODES, nodeOf } from './org'
import { directorate, DISTRICTS, SAMPLE_GOVS } from './places'
import { l, type L } from './rules'
import type { State } from './state'

// One registry of bodies and the relations between them. Directives, reports, requests and reviews travel along the
// relations that are recorded, so changing a relation changes the route without touching this code.
// Every outside body, date and number is illustrative and editable.
export type BodyType = 'ministry' | 'directorate' | 'district' | 'facility' | 'authority' | 'state' | 'oversight' | 'donor'
export const BODY_TYPES: Record<BodyType, L> = { ministry: l('قطاع أو إدارة بالوزارة', 'Ministry department'), directorate: l('مديرية صحية', 'Health directorate'), district: l('إدارة صحية', 'Health district'), facility: l('منشأة', 'Facility'), authority: l('هيئة صحية', 'Health authority'), state: l('جهة حكومية', 'Government body'), oversight: l('جهة رقابية', 'Oversight body'), donor: l('جهة تمويل', 'Donor or lender') }
export type Reach = 'central' | 'directorate' | 'district' | 'facility' | 'external'
export const REACH: Record<Reach, L> = { central: l('الوزارة', 'Ministry'), directorate: l('المديريات', 'Directorates'), district: l('الإدارات الصحية', 'Districts'), facility: l('المنشآت', 'Facilities'), external: l('جهات خارجية', 'Outside bodies') }
export const reachOf = (t: BodyType): Reach => (t === 'ministry' ? 'central' : t === 'directorate' || t === 'district' || t === 'facility' ? t : 'external')
export interface Body { id: string; type: BodyType; name: L; gov?: string }
export type RelType = 'technical' | 'admin' | 'coord' | 'oversight' | 'funding' | 'contract'
export const REL_TYPES: Record<RelType, { name: L; i: IconName }> = { technical: { name: l('إشراف فني', 'Technical'), i: 'doctorJob' }, admin: { name: l('إشراف إداري', 'Administrative'), i: 'decision' }, coord: { name: l('تنسيق', 'Coordination'), i: 'coord' }, oversight: { name: l('رقابة', 'Oversight'), i: 'oversee' }, funding: { name: l('تمويل', 'Funding'), i: 'money' }, contract: { name: l('توريد وتعاقد', 'Contract'), i: 'supply' } }
export type Flow = 'requests' | 'reports' | 'data' | 'money' | 'orders'
export const FLOWS: Record<Flow, L> = { requests: l('طلبات', 'Requests'), reports: l('تقارير', 'Reports'), data: l('بيانات', 'Data'), money: l('أموال', 'Money'), orders: l('توجيهات', 'Directives') }
/** `a` supervises, funds or supplies `b`. `basis` is the legal reference: empty until the owner fills it. */
export interface Rel { id: string; a: string; b: string; type: RelType; from: number; to?: number; basis: string; flows: Flow[]; days: number; purpose?: string; arbiter?: string }

export type RowSt = 'new' | 'ack' | 'given' | 'done' | 'ok'
export const ROW_ST: Record<RowSt, [string, L]> = { new: ['yellow', l('لم يؤكد الاستلام', 'Not acknowledged')], ack: ['blue', l('تم الاستلام', 'Acknowledged')], given: ['blue', l('كُلّف به', 'Assigned')], done: ['yellow', l('ينتظر التحقق', 'To be verified')], ok: ['green', l('تم التحقق', 'Verified')] }
export interface Row { body: string; up: string; st: RowSt; proof?: string; ts: number }
export interface Order { id: string; no: string; from: string; text: L; ts: number; due: number; rows: Row[]
  /** The decision behind it. Without one it is information only, and nobody is asked to carry it out. */
  card?: Decision; info?: boolean }
/** One reporting model: facilities enter or the platform fills, each level adds up its parts, and the level above accepts or returns. */
type By<T> = Record<string, T>
export interface Roll { id: string; def: string; ends: number; only: string[]; vals: By<By<number>>; last: By<By<number>>; sent: By<number>; ok: By<number>; back: By<string>; why: By<string>; files: By<Attach[]>; flags: By<{ said: number; sum: number }> }
export type ReqKind = 'transfer' | 'loan' | 'share' | 'short' | 'supply' | 'visit' | 'plan' | 'money' | 'lend'
export interface Req { id: string; no: string; kind: ReqKind; from: string; to: string; text: string; ts: number; due: number; hold: string; since: number; st: 'open' | 'done' | 'refused'; trail: { ts: number; who: L; what: L; arb?: boolean }[]
  /** Set when the time passed: who settles it, and since when. */
  arb?: { body: string; ts: number } }
export interface Find { id: string; text: string; ts: number; plan?: { act: string; owner: string; due: number }; proof?: string; st: 'open' | 'plan' | 'fixed' | 'closed' | 'rejected'; against?: { why: string; ts: number } }
export const FIND_ST: Record<Find['st'], [string, L]> = { open: ['red', l('تنتظر خطة تصحيح', 'Needs a plan')], plan: ['yellow', l('خطة قيد التنفيذ', 'Plan under way')], fixed: ['blue', l('تنتظر التحقق', 'To be verified')], closed: ['green', l('مغلقة', 'Closed')], rejected: ['red', l('رفضتها الإدارة', 'Rejected by the department')] }
export interface Review { id: string; no: string; by: string; dept: string; title: L; ts: number; docs: { id: string; name: string; due: number; given?: string }[]; finds: Find[] }
export type NetTab = 'map' | 'orders' | 'reports' | 'reqs' | 'reviews' | 'edit' | 'cards' | 'shared'
export interface NetState { ext: Body[]; rels: Rel[]; orders: Order[]; rolls: Roll[]; reqs: Req[]; reviews: Review[]; net: { tab: NetTab; body: string; rel: string | null; sel: string | null } }
export type NetAction = { t: 'net'; tab?: NetTab; body?: string; rel?: string | null; sel?: string | null }
  | { t: 'ordNew'; from: string; text: string; to: string[]; card?: DraftCard } | { t: 'ordOp'; id: string; body: string; op: 'ack' | 'give' | 'done' | 'ok' | 'back'; as: string; proof?: string }
  | { t: 'rollSet'; id: string; body: string; v: number; field?: string } | { t: 'rollSend'; id: string; body: string; said?: number; why?: string; files?: Attach[] }
  | { t: 'rollRule'; id: string; body: string; ok: boolean; note: string; as: string }
  | { t: 'reqNew'; kind: ReqKind; from: string; to: string; text: string } | { t: 'reqOp'; id: string; op: 'ask' | 'reply' | 'done' | 'refuse'; as: string; text: string }
  | { t: 'revNew'; by: string; dept: string; title: string } | { t: 'revDoc'; id: string; name: string } | { t: 'revGive'; id: string; doc: string; text: string }
  | { t: 'revFind'; id: string; text: string } | { t: 'revReject'; id: string; find: string; why: string } | { t: 'revPlan'; id: string; find: string; act: string; owner: string; days: number } | { t: 'revFix'; id: string; find: string; proof: string } | { t: 'revClose'; id: string; find: string; as: string }

// ---- Registry ----
export const N = (n: number) => `n${n}`
const FIXED: Body[] = [...NODES.map((x): Body => ({ id: N(x.n), type: 'ministry', name: x.name })), ...SAMPLE_GOVS.map((g): Body => ({ id: `dr-${g.id}`, type: 'directorate', name: directorate(g.id), gov: g.id })),
  ...DISTRICTS.map((d): Body => ({ id: `ds-${d.id}`, type: 'district', gov: d.gov, name: d.name }))]
/** Affiliation bodies already in the structure under another id. The first two run through the directorate. */
const ALREADY: Record<string, string> = { curative: '', primary: '', smc: N(9), mental: N(10) }
type Reg = Pick<State, 'facs' | 'bodies' | 'ext'>
export const registry = (s: Reg): Body[] => [...FIXED, ...s.facs.map((f): Body => ({ id: `f-${f.id}`, type: 'facility', name: f.name, gov: f.gov })), ...s.bodies.filter((b) => !(b.id in ALREADY)).map((b): Body => ({ id: `b-${b.id}`, type: 'authority', name: b.name })), ...s.ext]
export const bodyOf = (s: Reg, id: string): Body => registry(s).find((b) => b.id === id) ?? { id, type: 'state', name: l(id, id) }

/** Every relation: the recorded ones, plus those that follow from where a facility is and which body it belongs to. */
export function relations(s: Pick<State, 'rels' | 'facs'>): Rel[] {
  const out = [...s.rels]
  for (const d of DISTRICTS) if (s.facs.some((f) => f.district === d.id)) out.push({ id: `t:${d.id}`, a: `dr-${d.gov}`, b: `ds-${d.id}`, type: 'technical', from: 0, basis: '', flows: ['orders', 'reports'], days: 3 }, { id: `m:${d.id}`, a: `dr-${d.gov}`, b: `ds-${d.id}`, type: 'admin', from: 0, basis: '', flows: ['requests', 'data'], days: 3 })
  for (const f of s.facs) {
    out.push({ id: `t:${f.id}`, a: `ds-${f.district}`, b: `f-${f.id}`, type: 'technical', from: f.aff[0].from, basis: '', flows: ['orders', 'reports'], days: 2 })
    const aff = [...f.aff].sort((x, y) => x.from - y.from)
    aff.forEach((x, i) => out.push({ id: `m:${f.id}:${i}`, a: (ALREADY[x.body] ?? `b-${x.body}`) || `ds-${f.district}`, b: `f-${f.id}`, type: 'admin', from: x.from, to: aff[i + 1]?.from, basis: x.no ?? '', flows: ['requests', 'data', 'money'], days: 5 }))
  }
  return out
}
export const live = (r: Rel, now: number) => r.from <= now && (!r.to || r.to > now)
export const relsOf = (s: State, body: string, now: number, past = false) => relations(s).filter((r) => (r.a === body || r.b === body) && (past ? !!r.to && r.to <= now : live(r, now)))
export const parents = (s: State, body: string, type: RelType, now: number) => relations(s).filter((r) => r.b === body && r.type === type && live(r, now)).map((r) => r.a)
/** Who a body may send a directive to: whoever it, or the sector above it, supervises technically. */
export function below(s: State, body: string, now: number): string[] {
  if (body === N(6)) return SAMPLE_GOVS.map((g) => `dr-${g.id}`)
  const up = new Set([body])
  let n = NODES.find((x) => N(x.n) === body)
  while (n?.parent) { up.add(N(n.parent)); n = nodeOf(n.parent) }
  return [...new Set(relations(s).filter((r) => r.type === 'technical' && up.has(r.a) && live(r, now)).map((r) => r.b))]
}
/** The next level down that has work in it: districts with facilities, then the facilities. */
export const partsOf = (s: State, body: string, now: number) => below(s, body, now).filter((b) => b.startsWith('f-') || s.facs.some((f) => `ds-${f.district}` === b || `dr-${f.gov}` === b))

// ---- Reports that add themselves up ----
export const defOf = (r: Roll) => REPORTS.find((d) => d.id === r.def)!
export const topOf = (r: Roll) => placeOfParty(defOf(r).to)!
/** The parts of a body that owe this report. */
export const partsIn = (s: State, r: Roll, body: string, now: number): string[] => partsOf(s, body, now).filter((b) => (b.startsWith('f-') ? r.only.includes(b) : partsIn(s, r, b, now).length > 0))
/** A figure the platform already holds is read from its own records. It is never typed a second time. */
const atFac = (s: State, r: Roll, body: string, field: string): number => (r.def === 'primary' ? areaSum(s, field as 'reg' | 'seen' | 'ok', { fac: body.slice(2) }) : r.vals[body]?.[field] ?? 0)
export const totalOf = (s: State, r: Roll, body: string, now: number, field = defOf(r).fields[0].id): number => (body.startsWith('f-') ? atFac(s, r, body, field) : partsIn(s, r, body, now).reduce((n, b) => n + totalOf(s, r, b, now, field), 0))
export const valuesOf = (s: State, r: Roll, body: string, now: number): Record<string, number> => Object.fromEntries(defOf(r).fields.map((f) => [f.id, totalOf(s, r, body, now, f.id)]))
export const problemsOf = (s: State, r: Roll, body: string, why: string, now: number): L[] => { const v = valuesOf(s, r, body, now); return reportProblems(r.def, v, r.last[body] ?? {}, v, why) }
/** Who accepts or returns it: the level above. */
export const readerOf = (r: Roll, body: string): string => (body.startsWith('ds-') ? `dr-${DISTRICTS.find((d) => `ds-${d.id}` === body)!.gov}` : topOf(r))
/** Each level has two more days than the one below it. */
export const dueOf = (r: Roll, body: string) => r.ends + (body.startsWith('f-') ? 2 : body.startsWith('ds-') ? 4 : 6) * DAY
export const lateRoll = (r: Roll, body: string, now: number) => !r.sent[body] && dueOf(r, body) < now

export const REQS: Record<ReqKind, { name: L; between: 'directorates' | 'authorities' | 'state'; from?: string; to?: string; days: number }> = {
  transfer: { name: l('استقبال مريض محوَّل', 'Receive a referred patient'), between: 'directorates', days: 1 }, loan: { name: l('ندب فريق مؤقتًا', 'Temporary staff loan'), between: 'directorates', days: 5 }, share: { name: l('استخدام جهاز أو أسرّة', 'Share a device or beds'), between: 'directorates', days: 3 },
  short: { name: l('نقص دواء', 'Medicine shortage'), between: 'authorities', from: N(55), to: 'x-drug', days: 3 }, supply: { name: l('توريد مستلزمات', 'Supply request'), between: 'authorities', from: N(101), to: 'x-proc', days: 10 }, visit: { name: l('زيارة اعتماد', 'Accreditation visit'), between: 'authorities', from: N(52), to: 'x-acc', days: 20 },
  plan: { name: l('تقديم الخطة', 'Plan submission'), between: 'state', from: N(38), to: 'x-plan', days: 30 }, money: { name: l('طلب موازنة', 'Budget request'), between: 'state', from: N(100), to: 'x-fin', days: 30 }, lend: { name: l('موافقة على قرض', 'Loan approval'), between: 'state', from: N(36), to: 'x-plan', days: 30 },
}
export const newReq = (s: State, now: number, kind: ReqKind, from: string, to: string, text: string): Req => ({ id: `rq${s.seq + s.reqs.length + 1}`, no: `R-${101 + s.reqs.length}`, kind, from, to, text, ts: now, due: now + REQS[kind].days * DAY, hold: to, since: now, st: 'open', trail: [{ ts: now, who: bodyOf(s, from).name, what: l('أرسل الطلب', 'Sent the request') }] })

/** What is open right now between the two ends of a relation. */
export interface Item { x: L; late: boolean; tab: NetTab; sel: string }
export function liveItems(s: State, r: Rel, now: number): Item[] {
  const ends = [r.a, r.b], out: Item[] = []
  for (const q of s.reqs) if (q.st === 'open' && ends.includes(q.from) && ends.includes(q.to)) out.push({ x: l(`${q.no} · ${REQS[q.kind].name.ar}`, `${q.no} · ${REQS[q.kind].name.en}`), late: q.due < now, tab: 'reqs', sel: q.id })
  if (r.type === 'technical') {
    const above = (id: string) => { if (id === r.a) return true; let n = NODES.find((x) => N(x.n) === id); while (n?.parent) { if (N(n.parent) === r.a) return true; n = nodeOf(n.parent) } return false }
    for (const o of s.orders) for (const w of o.rows) if (w.body === r.b && above(w.up) && w.st !== 'ok') out.push({ x: l(`توجيه ${o.no}: ${ROW_ST[w.st][1].ar}`, `Directive ${o.no}: ${ROW_ST[w.st][1].en}`), late: o.due < now, tab: 'orders', sel: o.id })
    for (const p of s.rolls) if (!p.sent[r.b] && (topOf(p) === r.a || !r.a.startsWith('n')) && partsIn(s, p, r.a, now).includes(r.b)) out.push({ x: l(`تقرير مستحق: ${defOf(p).name.ar}`, `Report due: ${defOf(p).name.en}`), late: lateRoll(p, r.b, now), tab: 'reports', sel: p.id })
  }
  if (r.type === 'oversight') for (const v of s.reviews) if (v.by === r.a && v.dept === r.b && (v.finds.some((f) => f.st !== 'closed') || v.docs.some((d) => !d.given))) out.push({ x: l(`مراجعة ${v.no}`, `Review ${v.no}`), late: v.docs.some((d) => !d.given && d.due < now), tab: 'reviews', sel: v.id })
  return out
}

export function network(s: State, a: { t: string }, now: number): State | null {
  const x = a as NetAction, name = (id: string) => bodyOf(s, id).name, stopped = (z: Stop, who: L) => halt(s, now, who, z)
  switch (x.t) {
    case 'net': return { ...s, stop: null, net: { tab: x.tab ?? s.net.tab, body: x.body ?? s.net.body, rel: x.rel === undefined ? (x.body ? null : s.net.rel) : x.rel, sel: x.sel === undefined ? s.net.sel : x.sel } }
    case 'ordNew': {
      const text = x.text.trim(), can = below(s, x.from, now), to = x.to.filter((b) => can.includes(b)), who = name(x.from)
      if (x.to.length !== to.length) return stopped(no('access', 'إحدى الجهات لا تتبعك فنيًا. اختر من القائمة.', 'You do not supervise one of these. Choose from the list.'), who)
      if (!text || !to.length) return stopped(no('reason', 'اكتب التوجيه واختر جهة واحدة على الأقل', 'Write the directive and choose at least one body'), who)
      const card = x.card ? decided(s, x.card, to, now) : undefined
      if (card && isStop(card)) return stopped(card, who)
      const o: Order = { id: `or${s.seq + 1}`, no: `D-${18 + s.orders.length}`, ...(card ? { card } : { info: true }), from: x.from, text: l(text, text), ts: now, due: now + 7 * DAY, rows: to.map((body) => ({ body, up: x.from, st: 'new', ts: now })) }
      return did({ ...s, net: { ...s.net, tab: 'orders', sel: o.id } }, now, who, `${card ? 'قرار' : 'للعلم'} ${o.no} إلى ${count(to.length, 'party', true).ar}`, `${card ? 'Decision' : 'Information'} ${o.no} to ${count(to.length, 'party').en}`, { orders: [o, ...s.orders] })
    }
    case 'ordOp': {
      const o = s.orders.find((y) => y.id === x.id || (x.id === '@' && y === s.orders[0])), row = o?.rows.find((r) => r.body === x.body), who = name(x.as)
      if (!o || !row) return s
      const put = (p: Partial<Row>, more: Row[] = []) => ({ orders: swap(s.orders, o.id, { rows: [...o.rows.map((r) => (r === row ? { ...r, ...p, ts: now } : r)), ...more] }) }), mine = name(row.body)
      if (x.op === 'ok' || x.op === 'back') {
        if (row.st !== 'done') return s
        if (x.as === row.body) return stopped(no('verify', `من نفّذ لا يتحقق من عمله. التحقق لدى ${name(row.up).ar}.`, `Whoever did the work does not verify it. ${name(row.up).en} does.`), who)
        if (x.as !== row.up) return stopped(no('access', `التحقق لدى المستوى الأعلى: ${name(row.up).ar}`, `The level above verifies: ${name(row.up).en}`), who)
        return x.op === 'ok' ? did(s, now, who, `توجيه ${o.no}: تحقق من تنفيذ ${mine.ar}`, `Directive ${o.no}: verified at ${mine.en}`, put({ st: 'ok' })) : did(s, now, who, `توجيه ${o.no}: إعادة إلى ${mine.ar}`, `Directive ${o.no}: sent back to ${mine.en}`, put({ st: 'ack' }))
      }
      if (x.as !== row.body) return stopped(no('access', `هذه الخطوة لدى ${mine.ar}`, `This step belongs to ${mine.en}`), who)
      if (x.op === 'ack') return row.st === 'new' ? did(s, now, who, `توجيه ${o.no}: تأكيد الاستلام`, `Directive ${o.no}: acknowledged`, put({ st: o.info ? 'ok' : 'ack' })) : s
      if (o.info) return s
      if (x.op === 'give') {
        const next = partsOf(s, row.body, now).filter((b) => !o.rows.some((r) => r.body === b))
        if (row.st !== 'ack' || !next.length) return s
        return did(s, now, who, `توجيه ${o.no}: تكليف ${count(next.length, 'party', true).ar}`, `Directive ${o.no}: assigned to ${count(next.length, 'party').en}`, put({ st: 'given' }, next.map((body) => ({ body, up: row.body, st: 'new', ts: now }))))
      }
      if (row.st !== 'ack' && row.st !== 'given') return s
      const open = o.rows.find((r) => r.up === row.body && r.st !== 'ok')
      if (open) return stopped(no('evidence', `لم يكتمل التنفيذ في ${name(open.body).ar}. تحقق منه أولًا.`, `${name(open.body).en} has not finished. Verify it first.`), who)
      if (!x.proof?.trim()) return stopped(no('evidence', 'اكتب دليل التنفيذ في سطر واحد', 'Write the evidence in one line'), who)
      return did(s, now, who, `توجيه ${o.no}: نُفّذ. الدليل: ${x.proof.trim()}`, `Directive ${o.no}: done. Evidence: ${say(x.proof.trim()).en}`, put({ st: 'done', proof: x.proof.trim() }))
    }
    case 'rollSet': {
      const r = s.rolls.find((y) => y.id === x.id), who = name(x.body)
      if (!r || !x.body.startsWith('f-')) return s
      const f = defOf(r).fields.find((y) => y.id === (x.field ?? defOf(r).fields[0].id))!, title = defOf(r).name
      if (f.auto) return stopped(no('report', `"${f.name.ar}" من المنصة ولا تُعدَّل`, `"${f.name.en}" comes from the platform and cannot be changed`), who)
      if (!Number.isInteger(x.v) || x.v < 0) return stopped(no('report', 'الرقم عدد صحيح لا يقل عن صفر', 'The number is a whole number, zero or more'), who)
      return did(s, now, who, `${title.ar}، ${f.name.ar}: ${x.v}`, `${title.en}, ${f.name.en}: ${x.v}`, { rolls: swap(s.rolls, r.id, { vals: { ...r.vals, [x.body]: { ...r.vals[x.body], [f.id]: x.v } }, sent: { ...r.sent, [x.body]: now } }) })
    }
    case 'rollSend': {
      const r = s.rolls.find((y) => y.id === x.id), who = name(x.body)
      if (!r || r.sent[x.body]) return s
      const def = defOf(r), sum = totalOf(s, r, x.body, now), wait = partsIn(s, r, x.body, now).filter((b) => !r.sent[b]), why = x.why?.trim() ?? ''
      if (x.said !== undefined && x.said !== sum) return halt({ ...s, rolls: swap(s.rolls, r.id, { flags: { ...r.flags, [x.body]: { said: x.said, sum } } }) }, now, who, no('report', `مجموع الأجزاء ${sum}، والمكتوب ${x.said}. أرسل المحسوب.`, `The parts add up to ${sum}, not ${x.said}. Send that.`))
      if (wait.length) return stopped(no('report', `لم يصل رقم ${name(wait[0]).ar}. اطلبه أولًا.`, `The number from ${name(wait[0]).en} has not arrived. Ask for it first.`), who)
      const bad = problemsOf(s, r, x.body, why, now)
      if (bad.length) return stopped(no('report', bad.map((b) => b.ar).join('. '), bad.map((b) => b.en).join('. ')), who)
      const file = badFiles(x.files ?? [], false, def.to)
      if (file) return stopped(file, who)
      const flags = { ...r.flags }, back = { ...r.back }
      delete flags[x.body]; delete back[x.body]
      return did(s, now, who, `رفع ${def.name.ar}: ${sum}`, `${def.name.en} sent up: ${sum}`, { rolls: swap(s.rolls, r.id, { sent: { ...r.sent, [x.body]: now }, flags, back, why: why ? { ...r.why, [x.body]: why } : r.why, files: x.files?.length ? { ...r.files, [x.body]: x.files } : r.files }) })
    }
    case 'rollRule': {
      const r = s.rolls.find((y) => y.id === x.id), who = name(x.as)
      if (!r || !r.sent[x.body] || r.ok[x.body] || x.body.startsWith('f-')) return s
      const reader = readerOf(r, x.body), title = defOf(r).name, note = x.note.trim()
      if (x.as === x.body) return stopped(no('verify', `من أعد التقرير لا يقبله. القبول لدى ${name(reader).ar}.`, `Whoever sent the report does not accept it. ${name(reader).en} does.`), who)
      if (x.as !== reader) return stopped(no('access', `المراجعة لدى ${name(reader).ar}`, `The review is with: ${name(reader).en}`), who)
      if (x.ok) return did(s, now, who, `قبول ${title.ar} من ${name(x.body).ar}`, `${title.en} from ${name(x.body).en} accepted`, { rolls: swap(s.rolls, r.id, { ok: { ...r.ok, [x.body]: now } }) })
      if (!note) return stopped(no('reason', 'اكتب الملاحظات التي تطلب تعديلها', 'Write the changes you advise'), who)
      const sent = { ...r.sent }
      delete sent[x.body]
      return did(s, now, who, `إعادة ${title.ar} إلى ${name(x.body).ar}: ${note}`, `${title.en} returned to ${name(x.body).en}: ${say(note).en}`, { rolls: swap(s.rolls, r.id, { sent, back: { ...r.back, [x.body]: note } }) })
    }
    case 'reqNew': {
      const k = REQS[x.kind], who = name(x.from), text = x.text.trim()
      if (x.from === x.to || !x.to) return stopped(no('reason', 'اختر جهة أخرى', 'Choose another body'), who)
      if (k.between === 'directorates' && [x.from, x.to].some((b) => bodyOf(s, b).type !== 'directorate')) return stopped(no('access', 'هذا الطلب بين مديريتين', 'This request is between two directorates'), who)
      if (!text) return stopped(no('reason', 'اكتب المطلوب في سطر واحد', 'Write what you need in one line'), who)
      const q = newReq(s, now, x.kind, x.from, x.to, text)
      return did({ ...s, net: { ...s.net, tab: 'reqs', sel: q.id } }, now, who, `${q.no}: ${k.name.ar} إلى ${name(x.to).ar}`, `${q.no}: ${k.name.en} to ${name(x.to).en}`, { reqs: [q, ...s.reqs] })
    }
    case 'reqOp': {
      const q = s.reqs.find((y) => y.id === x.id || (x.id === '@' && y === s.reqs[0])), who = name(x.as), text = x.text.trim()
      if (!q || q.st !== 'open') return s
      const step = (p: Partial<Req>, ar: string, en: string) => did(s, now, who, `${q.no}: ${ar}`, `${q.no}: ${en}`, { reqs: swap(s.reqs, q.id, { ...p, trail: [...q.trail, { ts: now, who, what: l(ar, en) }] }) })
      if (x.as !== q.hold) return stopped(x.as === q.from ? no('sod', `من طلب لا يرد على طلبه. الطلب لدى ${name(q.hold).ar}.`, `Whoever asked does not answer. ${name(q.hold).en} has the request.`) : no('access', `الطلب لدى ${name(q.hold).ar}`, `${name(q.hold).en} has the request`), who)
      if (q.arb) {
        if (!text) return stopped(no('reason', 'اكتب القرار وسببه في سطر واحد', 'Write the decision and its reason in one line'), who)
        return x.op === 'done' || x.op === 'refuse' ? step({ st: x.op === 'done' ? 'done' : 'refused' }, `قرار الجهة الفاصلة: ${text}`, `The arbiter decided: ${say(text).en}`) : s
      }
      if (x.op === 'done' && x.as === q.to) return step({ st: 'done' }, text ? `تمت الموافقة: ${text}` : 'تمت الموافقة', text ? `Agreed: ${say(text).en}` : 'Agreed')
      if (!text) return stopped(no('reason', 'اكتب السبب أو الرد في سطر واحد', 'Write the reason or the answer in one line'), who)
      if (x.op === 'reply' && x.as === q.from) return step({ hold: q.to, since: now }, `رد: ${text}`, `Answered: ${say(text).en}`)
      if (x.as !== q.to) return s
      return x.op === 'ask' ? step({ hold: q.from, since: now }, `طلب استكمال: ${text}`, `Asked for more: ${say(text).en}`) : x.op === 'refuse' ? step({ st: 'refused' }, `اعتذار: ${text}`, `Declined: ${say(text).en}`) : s
    }
    case 'revNew': {
      const t = x.title.trim(), who = name(x.by)
      if (!relations(s).some((r) => r.type === 'oversight' && r.a === x.by && r.b === x.dept && live(r, now))) return stopped(no('access', 'لا توجد علاقة رقابة مسجلة مع هذه الإدارة', 'No oversight relation is recorded with this department'), who)
      if (!t) return stopped(no('reason', 'اكتب موضوع المراجعة', 'Write what the review is about'), who)
      const v: Review = { id: `rv${s.seq + 1}`, no: `A-${10 + s.reviews.length}`, by: x.by, dept: x.dept, title: l(t, t), ts: now, docs: [], finds: [] }
      return did({ ...s, net: { ...s.net, tab: 'reviews', sel: v.id } }, now, who, `فتح مراجعة ${v.no} مع ${name(v.dept).ar}`, `Review ${v.no} opened with ${name(v.dept).en}`, { reviews: [v, ...s.reviews] })
    }
    case 'revDoc': case 'revGive': case 'revFind': case 'revReject': case 'revPlan': case 'revFix': case 'revClose': {
      const v = s.reviews.find((y) => y.id === x.id || (x.id === '@' && y === s.reviews[0]))
      if (!v) return s
      const by = name(v.by), dept = name(v.dept), save = (p: Partial<Review>) => ({ reviews: swap(s.reviews, v.id, p) })
      if (x.t === 'revDoc') return x.name.trim() ? did(s, now, by, `${v.no}: طلب مستند: ${x.name.trim()}`, `${v.no}: document requested: ${say(x.name.trim()).en}`, save({ docs: [...v.docs, { id: `dc${s.seq + 1}`, name: x.name.trim(), due: now + 5 * DAY }] })) : stopped(no('reason', 'اكتب اسم المستند', 'Write the document’s name'), by)
      if (x.t === 'revGive') return x.text.trim() ? did(s, now, dept, `${v.no}: تسليم مستند`, `${v.no}: document handed over`, save({ docs: v.docs.map((d) => (d.id === x.doc ? { ...d, given: x.text.trim() } : d)) })) : stopped(no('evidence', 'اكتب رقم المستند المرفق', 'Write the number of the attached document'), dept)
      if (x.t === 'revFind') return x.text.trim() ? did(s, now, by, `${v.no}: ملاحظة: ${x.text.trim()}`, `${v.no}: finding: ${say(x.text.trim()).en}`, save({ finds: [...v.finds, { id: `fd${s.seq + 1}`, text: x.text.trim(), ts: now, st: 'open' }] })) : stopped(no('reason', 'اكتب الملاحظة في سطر واحد', 'Write the finding in one line'), by)
      const f = v.finds.find((y) => y.id === x.find || (x.find === '@' && y === v.finds.at(-1)))
      if (!f || f.st === 'closed') return s
      const put = (p: Partial<Find>) => save({ finds: swap(v.finds, f.id, p) })
      if (x.t === 'revReject') return f.st !== 'open' ? s : x.why.trim() ? did(s, now, dept, `${v.no}: رفض الملاحظة: ${x.why.trim()}`, `${v.no}: finding rejected: ${say(x.why.trim()).en}`, put({ st: 'rejected', against: { why: x.why.trim(), ts: now } })) : stopped(no('reason', 'اكتب سبب الرفض. تبقى الملاحظة ظاهرة', 'Write the reason. The finding stays visible'), dept)
      if (x.t === 'revPlan') return x.act.trim() && x.owner.trim() && x.days > 0 ? did(s, now, dept, `${v.no}: خطة تصحيح: ${x.act.trim()}، المسئول: ${x.owner.trim()}`, `${v.no}: corrective plan: ${say(x.act.trim()).en}, owner: ${say(x.owner.trim()).en}`, put({ plan: { act: x.act.trim(), owner: x.owner.trim(), due: now + x.days * DAY }, st: 'plan' })) : stopped(no('reason', 'اكتب الإجراء والمسئول والموعد', 'Write the action, the owner and the date'), dept)
      if (x.t === 'revFix') return !f.plan ? stopped(no('evidence', 'سجّل خطة التصحيح أولًا', 'Record the corrective plan first'), dept) : x.proof.trim() ? did(s, now, dept, `${v.no}: نُفّذ التصحيح: ${x.proof.trim()}`, `${v.no}: correction done: ${say(x.proof.trim()).en}`, put({ st: 'fixed', proof: x.proof.trim() })) : stopped(no('evidence', 'اكتب دليل التنفيذ في سطر واحد', 'Write the evidence in one line'), dept)
      if (x.as !== v.by) return stopped(x.as === v.dept ? no('verify', `الملاحظة تخص إدارتك. الإغلاق لدى ${by.ar}.`, `The finding is about you. ${by.en} closes it.`) : no('access', `الإغلاق لدى ${by.ar}`, `Only ${by.en} closes it`), name(x.as))
      if (f.st !== 'fixed') return stopped(no('evidence', 'لا دليل على التنفيذ بعد. انتظر رد الإدارة.', 'There is no evidence yet. Wait for the department.'), by)
      return did(s, now, by, `${v.no}: التحقق من التصحيح وإغلاق الملاحظة`, `${v.no}: correction verified, finding closed`, put({ st: 'closed' }))
    }
    default: return null
  }
}

// ---- Editing, always through master data: one enters, another approves ----
export interface NewBody { type: BodyType; ar: string; en: string }
export interface NewLink { a: string; b: string; type: RelType; flows: Flow[]; days: number; basis: string; purpose?: string; arbiter?: string }
export function linkProblem(s: State, p: NewLink, now: number): Stop | null {
  if (!p.a || !p.b || p.a === p.b) return no('reason', 'اختر جهتين مختلفتين', 'Choose two different bodies')
  if (!p.flows.length) return no('reason', 'اختر ما ينتقل بين الجهتين', 'Choose what flows between them')
  if (!Number.isInteger(p.days) || p.days < 1 || p.days > 60) return no('deadline', 'مهلة الرد بين يوم واحد و60 يومًا', 'The reply deadline is between 1 and 60 days')
  return relations(s).some((r) => r.a === p.a && r.b === p.b && r.type === p.type && live(r, now)) ? no('dup', 'هذه العلاقة مسجلة بالفعل', 'This relation is already recorded') : null
}
/** A directorate has one administrative parent at a time. The new one closes the old line and never erases it. */
export function addLink(s: State, p: NewLink, id: string, now: number): Rel[] {
  const one = p.type === 'admin' && bodyOf(s, p.b).type === 'directorate'
  return [...s.rels.map((r) => (one && r.type === 'admin' && r.b === p.b && live(r, now) ? { ...r, to: now } : r)), { id, a: p.a, b: p.b, type: p.type, from: now, basis: p.basis.trim(), flows: p.flows, days: p.days, purpose: p.purpose?.trim() || undefined, arbiter: p.arbiter || undefined }]
}

export function seedNet(now: number): NetState {
  const start = now - 900 * DAY, ago = (d: number) => now - d * DAY
  const r = (id: string, a: string, b: string, type: RelType, flows: Flow[], days: number, from = start, to?: number): Rel => ({ id, a, b, type, from, to, basis: '', flows, days })
  const e = (id: string, type: BodyType, ar: string, en: string): Body => ({ id, type, name: l(ar, en) })
  const q = (no: number, kind: ReqKind, from: string, to: string, text: string, days: number, p: Partial<Req> = {}): Req => ({ id: `rqs${no}`, no: `R-${no}`, kind, from, to, text, ts: ago(days), due: ago(days) + REQS[kind].days * DAY, hold: to, since: ago(days), st: 'open', trail: [{ ts: ago(days), who: l('مقدم الطلب', 'Requester'), what: l('أرسل الطلب', 'Sent the request') }], ...p })
  const w = (body: string, up: string, st: RowSt, days: number, proof?: string): Row => ({ body, up, st, ts: ago(days), proof })
  const sent = (d: number, ...xs: string[]) => Object.fromEntries(xs.map((x) => [x, ago(d)]))
  const roll = (id: string, def: string, ends: number, fields: string[], rows: Record<string, number[]>, p: Partial<Roll>): Roll => { const only = Object.keys(rows).map((k) => `f-${k}`); return { id, def, ends: now + ends * DAY, only, vals: Object.fromEntries(Object.entries(rows).map(([k, v]) => [`f-${k}`, Object.fromEntries(v.map((y, i) => [fields[i], y]))])), last: {}, ok: {}, back: {}, why: {}, files: {}, flags: {}, ...p, sent: { ...sent(1, ...only), ...p.sent } } }
  return {
    ext: [e('x-ins', 'authority', 'هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority'), e('x-acc', 'authority', 'هيئة الاعتماد والرقابة الصحية', 'Accreditation and oversight authority'), e('x-drug', 'authority', 'هيئة الدواء', 'Drug authority'), e('x-proc', 'authority', 'هيئة الشراء الموحد', 'Unified procurement authority'),
      e('x-fin', 'state', 'المالية', 'Finance'), e('x-plan', 'state', 'التخطيط والتعاون الدولي', 'Planning and international cooperation'), e('x-local', 'state', 'الإدارة المحلية (المحافظة)', 'Local administration (governorate)'), e('x-adm', 'oversight', 'الرقابة الإدارية', 'Administrative control'), e('x-aud', 'oversight', 'المحاسبات', 'Central auditing'),
      e('x-d1', 'donor', 'مانح توضيحي (أ)', 'Sample donor (A)'), e('x-d2', 'donor', 'بنك تنموي توضيحي (ب)', 'Sample development bank (B)'), e('x-d3', 'donor', 'شريك فني توضيحي (ج)', 'Sample technical partner (C)')],
    rels: [
      ...SAMPLE_GOVS.flatMap((g) => [...[1, 2, 3].map((n) => r(`te-${n}-${g.id}`, N(n), `dr-${g.id}`, 'technical', ['orders', 'reports'], 7)), r(`ad-${g.id}`, 'x-local', `dr-${g.id}`, 'admin', ['requests', 'money', 'data'], 7)]),
      r('cd1', 'dr-dma', 'dr-dmb', 'coord', ['requests', 'data'], 3), r('cd2', N(55), 'x-drug', 'coord', ['requests', 'data'], 3), r('cd3', N(52), 'x-acc', 'coord', ['requests', 'reports'], 20), r('cd4', N(38), 'x-plan', 'coord', ['requests', 'reports'], 30), r('cd5', N(36), 'x-plan', 'coord', ['requests'], 30), r('cd6', N(54), 'x-local', 'coord', ['requests', 'data'], 7),
      r('fu1', 'x-fin', N(100), 'funding', ['money', 'requests', 'reports'], 30), r('fu2', 'x-ins', N(60), 'funding', ['money', 'data'], 14), r('fu3', 'x-d1', N(36), 'funding', ['money', 'reports'], 30), r('fu4', 'x-d2', N(36), 'funding', ['money', 'reports'], 30), r('fu5', 'x-d3', N(36), 'coord', ['data', 'reports'], 30),
      r('ct1', 'x-proc', N(101), 'contract', ['requests', 'data'], 10), r('ov1', 'x-adm', N(101), 'oversight', ['requests', 'reports'], 5), r('ov2', 'x-aud', N(100), 'oversight', ['requests', 'reports'], 5),
      r('old1', N(54), 'dr-dmb', 'admin', ['requests', 'data'], 7, now - 1500 * DAY, start),
    ],
    orders: seedCards([{ id: 'ors1', no: 'D-21', from: N(79), text: l('مراجعة مخزون مستلزمات مكافحة العدوى', 'Check infection control supplies'), ts: ago(5), due: now + 2 * DAY, rows: [
      w('dr-dma', N(79), 'given', 4), w('dr-dmb', N(79), 'done', 1, 'محضر جرد 12'), w('ds-b1', 'dr-dmb', 'ok', 2, 'محضر جرد 2'), w('ds-a3', 'dr-dma', 'ack', 3), w('ds-a1', 'dr-dma', 'given', 3), w('ds-a2', 'dr-dma', 'new', 4),
      w('f-mal', 'ds-a1', 'done', 1, 'صورة الجرد وتوقيع المخزن'), w('f-tun', 'ds-a1', 'ok', 2, 'محضر جرد 3'), w('f-ash', 'ds-a1', 'ack', 2), w('f-mlo', 'ds-a1', 'ok', 2, 'محضر جرد 5')] },
      { id: 'ors2', no: 'D-20', from: N(6), text: l('مراجعة أرصدة أدوية الطوارئ في كل المستشفيات', 'Check emergency medicine stock in every hospital'), ts: ago(5), due: now + 2 * DAY, rows: [
        w('dr-dma', N(6), 'done', 1, 'محضر جرد 14 مستشفى'), w('dr-dmb', N(6), 'given', 4), w('ds-a1', 'dr-dma', 'ok', 2, 'محضر جرد 2'), w('ds-a2', 'dr-dma', 'ok', 2, 'محضر جرد 3'), w('ds-a3', 'dr-dma', 'ok', 2, 'محضر جرد 5'), w('ds-b1', 'dr-dmb', 'ack', 3), w('ds-b2', 'dr-dmb', 'new', 4)] }], now),
    rolls: [
      roll('rl1', 'visits', -5, ['visits'], { min: [5120], mal: [3860], tun: [940], ash: [1015], mlo: [310], del: [720], dei: [1480], pss: [4100], psu: [1130], a: [6900], b: [3300], c: [1250], ax1: [2800] }, { sent: { ...sent(2, 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') } }),
      roll('rl2', 'primary', -3, [], { tun: [], ash: [], del: [], min: [], pss: [], psu: [], c: [], b: [] }, { last: { 'dr-dma': { ok: 5110 }, 'dr-dmb': { ok: 3300 } }, sent: { ...sent(2, 'ds-a1', 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') }, ok: sent(1, 'ds-a1', 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2') }),
      roll('rl3', 'stock', -6, ['items', 'out', 'exp'], { mal: [90, 6, 4], tun: [30, 2, 2], ash: [30, 3, 2], mlo: [30, 2, 1], del: [80, 9, 2], dei: [100, 8, 3], min: [120, 5, 3], pss: [120, 4, 3], a: [140, 5, 2], b: [110, 4, 4], psu: [40, 2, 1], c: [40, 1, 1], ax1: [90, 5, 2] }, { last: { 'ds-a1': { out: 12, exp: 9 }, 'ds-a2': { out: 20, exp: 4 }, 'dr-dmb': { out: 24, exp: 12 } }, sent: { ...sent(2, 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') }, ok: sent(1, 'ds-a2', 'ds-b1', 'ds-b2', 'dr-dmb') }),
      roll('rl4', 'safety', 0, ['adm', 'inf', 'inc'], { mal: [760, 5, 4], dei: [310, 2, 1], min: [980, 6, 3], pss: [640, 4, 3], a: [820, 5, 3], b: [430, 3, 1], ax1: [320, 2, 1] }, { last: { 'dr-dma': { inf: 12, inc: 9 }, 'dr-dmb': { inf: 14, inc: 8 } } }),
      roll('rl5', 'risk', 6, ['risks', 'plan', 'late'], { mal: [6, 5, 1], tun: [2, 2, 0], ash: [2, 2, 0], mlo: [1, 1, 0], del: [2, 1, 1], dei: [4, 3, 0], min: [9, 6, 2], pss: [5, 4, 0], a: [6, 6, 1], b: [4, 3, 1], psu: [2, 2, 0], c: [2, 2, 0], ax1: [4, 3, 0] }, { last: { 'dr-dma': { plan: 20, late: 4 } } }),
    ],
    reqs: [q(105, 'transfer', 'dr-dma', 'dr-dmb', 'حالة قلب تحتاج إلى قسطرة', 0), q(104, 'loan', 'dr-dmb', 'dr-dma', 'فريق تمريض رعاية مركزة لمدة أسبوعين', 2), q(103, 'short', N(55), 'x-drug', 'نقص ميتفورمين في 3 منشآت', 4, { hold: N(6), since: ago(1), due: now + 4 * DAY, arb: { body: N(6), ts: ago(1) }, trail: [{ ts: ago(4), who: l('مقدم الطلب', 'Requester'), what: l('أرسل الطلب', 'Sent the request') }, { ts: ago(1), who: l('النظام', 'System'), what: l('فات الموعد. انتقل إلى الجهة الفاصلة ومعه سجل الطرفين', 'The time passed. It went to the arbiter with both sides’ record'), arb: true }] }), q(102, 'visit', N(52), 'x-acc', 'زيارة اعتماد لمستشفى الشفاء التوضيحي', 6, { hold: N(52), since: ago(1) }), q(101, 'supply', N(101), 'x-proc', 'مستلزمات تعقيم', 12, { st: 'done' })],
    reviews: [
      { id: 'rvs1', no: 'A-11', by: 'x-aud', dept: N(100), title: l('صرف مستحقات الموردين', 'Supplier payments'), ts: ago(12), docs: [{ id: 'dcs1', name: 'كشف المدفوعات', due: ago(6), given: 'كشف 214' }, { id: 'dcs2', name: 'محاضر الاستلام', due: ago(1) }], finds: [{ id: 'fds1', text: 'فاتورتان دون محضر استلام', ts: ago(4), st: 'open' }, { id: 'fds2', text: 'تأخر تسجيل ثلاث دفعات', ts: ago(4), plan: { act: 'تسجيل الدفعة في يومها', owner: 'مدير الحسابات', due: now + 9 * DAY }, st: 'plan' }] },
      { id: 'rvs2', no: 'A-12', by: 'x-adm', dept: N(101), title: l('إجراءات الشراء المباشر', 'Direct purchase steps'), ts: ago(7), docs: [{ id: 'dcs3', name: 'سجل عروض الأسعار', due: now + 2 * DAY }], finds: [{ id: 'fds3', text: 'عرض سعر واحد في عملية شراء', ts: ago(2), plan: { act: 'ثلاثة عروض على الأقل', owner: 'مدير التعاقدات', due: now + 5 * DAY }, proof: 'نموذج معدل رقم 7', st: 'fixed' }] },
    ],
    net: { tab: 'map', body: 'dr-dma', rel: null, sel: null },
  }
}
