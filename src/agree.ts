import { face, placeOfBody } from './accounts'
import { DAY, did, halt, no } from './kit'
import { leadOf } from './people'
import { bodyOf, live, relations, type Rel, type RelType, type Req } from './relations'
import { l, type L } from './rules'
import type { State } from './state'
export { SHARED } from './profile/main/agreements'
import { ROWS } from './profile/main/agreements'
import { UN } from './profile/main/units'

// The agreement behind each relation: why it exists, who answers on each side, and who settles a disagreement.
// Purposes, arbiters and days are proposals. The legal basis stays empty until its owner fills it.
export interface Agreement { purpose?: L; owners: [L, L]; days: number; basis: string; arbiter?: string; settle: number; stop: L; review: number; fields: L[] }
/** One exchange of data. Both sides keep the same line. */
export interface Swap { id: string; rel: string; from: string; to: string; ts: number; fields: L[] }
export interface AgreeState { swaps: Swap[] }
export type AgreeAction = { t: 'dataSend'; rel: string; as: string; extra?: string }
export const seedAgree = (): AgreeState => ({ swaps: [] })

const SETTLE = 5, YEAR = 365 * DAY
const STOP: Record<RelType, L> = {
  technical: l('يستمر العمل بآخر توجيه معتمد، والعاجل بالهاتف.', 'Work follows the last approved directive. Urgent matters go by phone.'), admin: l('تستمر الخدمة، وتُسجَّل الطلبات ورقيًا حتى العودة.', 'Services continue, and requests are kept on paper until it returns.'),
  coord: l('تتولى الجهة الفاصلة التنسيق مؤقتًا.', 'The arbiter coordinates for the time being.'), oversight: l('تُحفظ المستندات كما هي حتى تُستأنف المراجعة.', 'Documents are kept as they are until the review resumes.'),
  funding: l('تُصرف الالتزامات القائمة فقط، ولا ارتباط جديد.', 'Only existing commitments are paid. No new ones are made.'), contract: l('يُستخدم المخزون، ثم الشراء العاجل بموافقة.', 'Stock is used first, then urgent purchase with approval.'),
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
  return by ?? UN.office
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
