import { BIG } from './profile/structure'
import type { Cap } from './accounts'
import type { Step, TxType } from './flow'
import { typeOf } from './catalog'
import { holder, type Tx } from './flow'
import { nodeOf } from './org'
import { seatOf, startsWork } from './work'
import { SAME } from './profile/main/accounts'
import { bossOf, deputyOf, leadOf, make, pairOf, parse, peopleAt, placeOf as siteOf } from './people'
import { UN } from './profile/main/units'
import { deskOfRole } from './profile/main/bodywork'
import { privOf } from './profile/sample/sites'

// One part, such as "the health unit", is several people. This table says which of them does the work,
// so a request reaches the post that handles it and nobody else.
const list = (rows: string): Record<string, string[]> => Object.fromEntries(rows.trim().split('\n').map((r) => { const [types, posts] = r.split(':'); return types.trim().split(' ').map((x) => [x, posts.trim().split(' ')] as const) }).flat())
const UNIT = list(`
unitvisit birthfix death: unurse
homevisit: famdoc visitor
dental: dentist
refer labtest scan explain refill palliative pregnancy planning refuniv refteach: famdoc
childvacc newborn screen: unurse
tele: famdoc`)
const HOSPITAL = list(`
clinic transport: desk
donate: blood
tele explain sick second state disability: consult doctor
refer bed death newborn: ward consult doctor
oplist: consult
labtest: chemist
scan: radtech
approval estimate: accounts
birthfix copy fix delegate report: records
mental addiction: psych
rehab: physio
palliative: doctor
device: prosth audio
incident infection capa auditrec accevent: quality
exclude: hhead
devfix: engineer
ambcall: doctor
gap shift: hhead hdep
repair move expiry: hhead hdep`)
/** The steps where the same request goes to a different post: "type.step". */
const STEP: Record<string, string[]> = { 'homevisit.0': ['famdoc'], 'homevisit.1': ['visitor'], 'device.0': ['consult'], 'labtest.2': ['labdoc'], 'scan.2': ['raddoc'] }

const postsAt = (x: Tx, i: number): string[] | null => {
  const r = x.steps[i]?.role, desk = deskOfRole(r)
  if (desk) return [desk.post]
  if (r === 'pcare' && x.type === 'violation') return ['pcare']
  if (r === 'pcare') return x.steps[i].verb === 'check' ? ['examiner', 'pcare'] : x.steps[i].verb === 'visit' ? ['inspector'] : ['pcare']
  return r === 'unit' ? (STEP[`${x.type}.${i}`] ?? UNIT[x.type] ?? null) : r === 'hospital' ? (STEP[`${x.type}.${i}`] ?? HOSPITAL[x.type] ?? ['desk']) : null
}
/** The posts that carry out the step this request waits for. Null when the whole part shares it. */
export const postsFor = (x: Tx): string[] | null => (holder(x) && holder(x) === x.steps[x.at]?.role ? postsAt(x, x.at) : null)
/** Where the request was made: a department at headquarters, or the facility it is about. */
const placeOf = (x: Tx) => x.unit ?? (x.fac ? `f:${x.fac}` : null)
/** The private facility a request is about. */
export const siteId = (x: Tx): string | null => (x.on?.startsWith('site:pv') ? x.on.slice(5) : x.unit?.startsWith('p:') ? x.unit.slice(2) : null)
/** A step at a facility stays with the facility, even when a body or its owner asked. */
export const doneAt = (x: Tx) => { const h = holder(x); return x.fac && x.pid && (h === 'unit' || h === 'hospital') ? nearOf(x)[h === 'unit' ? 'unit' : 'hosp'] : x.fac && x.unit && /^[bp]:/.test(x.unit) ? `f:${x.fac}` : placeOf(x) }
/** The one person who holds a step that belongs to a body or a private facility. */
const deskFor = (x: Tx): string | null => { const y = deskOfRole(holder(x)); return !y ? null : make(y.post, y.at === 'priv' ? `p:${siteId(x) ?? 'pv1'}` : `b:${y.at}`) }
/** The sector above a place: up the structure for a department, primary care for a health unit, curative care for the rest. */
const sectorFor = (at: string): string => {
  if (/^n\d+$/.test(at)) for (let n: number | null = +at.slice(1); n; n = nodeOf(n).parent) if (nodeOf(n).level === BIG) return `n${n}`
  if (/^n\d+$/.test(at)) return UN.permanent
  return at.startsWith('f:') && parse(leadOf(at)).post.id === 'uhead' ? UN.primary : UN.curative
}
/** The governorate that decides on a facility: the one it stands in. */
export const govOfTx = (x: Tx): string | null => (siteId(x) ? `gov:${privOf(siteId(x)!).gov}` : x.fac ? `gov:${siteOf(x.fac).gov}` : x.unit?.startsWith('gov:') ? x.unit : null)
/** The places closest to the facility a request names, for steps that a post elsewhere takes. */
export const nearOf = (x: Tx) => { const f = siteOf(x.fac ?? 'mal'); return { gov: `gov:${f.gov}`, dist: `ds:${f.dist}`, hosp: `f:${pairOf(f.id, false)}`, unit: `f:${f.unit ? f.id : String(x.data?.unit ?? x.home ?? pairOf(f.id, true))}` } }
/** The same person in every capacity: one who works here and is a patient there. */
const selves = (id: string) => SAME.find((g) => g.includes(id)) ?? [id]
/** Steps that judge. Whoever asked for something for themselves never takes one of them. */
const JUDGES = ['check', 'approve', 'decide', 'pay']
/** Whether this account must leave the step to someone else. A department that starts its own work still studies it, but never approves it. */
export function barred(id: string, x: Tx): boolean {
  if (x.status !== 'open') return false
  const st = x.steps[x.at], own = !!x.owner && selves(x.owner).includes(id)
  if (own && JUDGES.includes(st.verb)) return st.verb !== 'check' || /^e\d/.test(x.type) || PERSONAL.includes(x.type)
  return !!x.pid && st.role !== 'citizen' && (!!x.bar?.includes(id) || (selves(id).length > 1 && selves(id).includes(`pt:${x.pid}`)))
}
/** Who takes the step when its usual holder must not: the deputy, a colleague, or the one above. */
function standIn(id: string, x: Tx): string { const up = [deputyOf(id), bossOf(id), bossOf(id) && bossOf(bossOf(id)!)].find((y) => y && !barred(y, x)); return up ?? make('structure', UN.structure) }
/** A step of a department belongs to its staff, and an approval to its head. A step of a post belongs to that post in the same place. */
function worksAt(c: Cap, x: Tx, h: string): boolean {
  const st = x.steps[x.at], seat = seatOf(h, x, nearOf(x), st.verb)!, [post, at] = seat.split('@'), [place, dept] = at.split('/')
  return c.place === place && (h[0] === 'd' ? (post === 'head' ? c.lead : !c.lead || !x.steps.slice(x.at + 1).some((y) => y.role === h && ['approve', 'decide'].includes(y.verb))) : parse(c.id).post.id === post && (!dept || c.dept === dept))
}
/** Whether this waiting request is this person's own work. */
export function isMine(c: Cap, x: Tx): boolean {
  if (barred(c.id, x)) return false
  const usual = holder(x) && x.owner ? seatFor(x) : null
  return usual && barred(usual, x) && standIn(usual, x) === c.id ? true : usualMine(c, x)
}
function usualMine(c: Cap, x: Tx): boolean {
  const h = holder(x)
  if (!h || !c.roles.includes(h) || c.pid) return !!h && c.roles.includes(h)
  const desk = deskFor(x)
  if (desk) return desk === c.id
  if (/^[dp]_/.test(h)) return worksAt(c, x, h)
  const posts = postsFor(x), at = doneAt(x)
  if (h === 'governor' || h === 'pcare') return (!posts || posts.includes(parse(c.id).post.id)) && (govOfTx(x) ?? c.place) === c.place
  if (posts) return posts.includes(parse(c.id).post.id) && (!at || at === c.place)
  return (h !== 'head' && h !== 'sector') || !at || (h === 'head' ? at : sectorFor(at)) === c.place
}
/** The head who approves it: the direct one, where the request was made. */
export const headFor = (x: Tx): string | null => { const id = seatFor(x); return id && barred(id, x) ? standIn(id, x) : id }
const seatFor = (x: Tx): string | null => { const at = placeOf(x), h = holder(x), desk = deskFor(x); return desk ? desk : h && /^[dp]_/.test(h) ? seatOf(h, x, nearOf(x), x.steps[x.at].verb) : h === 'minister' ? 'minister@top' : h === 'governor' ? make('governor', govOfTx(x) ?? 'gov:dma') : h === 'pcare' ? make(postsFor(x)?.[0] ?? 'pcare', govOfTx(x) ?? 'gov:dma') : !at ? null : h === 'head' ? leadOf(at) : h === 'sector' ? leadOf(sectorFor(at)) : null }
/** Parts that many people share, so holding one of them is no reason to see every request. */
const WIDE = ['emp', 'head', 'sector', 'unit', 'hospital', 'minister']
/** Whether a department stands under this place in the structure. */
const climbs = (unit: string, place: string) => { for (let n: number | null = +unit.slice(1); n; n = nodeOf(n).parent) if (`n${n}` === place) return true; return false }
/** Matters of the whole country, which the top may follow wherever they began. */
const NATIONAL = ['shortage', 'outbreak', 'recall']
/** Requests this person may follow without acting: their own, those their unit works on, and for a manager those of the place. */
export function nearMe(c: Cap, x: Tx): boolean {
  if (x.owner === c.id) return true
  if (c.kind === 'minister') return !x.pid && (!!x.unit?.startsWith('n') || NATIONAL.includes(x.type))
  if (!x.pid && x.unit && /^n\d+$/.test(x.unit) && !typeOf(x.type).secret && (c.kind === 'aide' || (c.lead && climbs(x.unit, c.place)))) return true
  if (c.lead && !x.pid && c.place.startsWith('b:') && x.steps.some((st) => deskOfRole(st.role)?.at === c.place.slice(2))) return true
  if (c.lead && !x.pid && c.place.startsWith('gov:') && govOfTx(x) === c.place && !typeOf(x.type).secret) return true
  if (placeOf(x) === c.place && ((c.lead && parse(c.id).post.id !== 'ward') || x.steps.some((_, i) => postsAt(x, i)?.includes(parse(c.id).post.id)))) return true
  return !x.pid && c.roles.some((r) => !WIDE.includes(r) && x.steps.some((st) => st.role === r))
}

/** What any member of staff may ask for: their own affairs, and a safety or system report. */
const PERSONAL = 'leave second2 train travel2 advance settle grievance promote clear accessreq bug incident'.split(' ')
const BY_KIND: Partial<Record<Cap['kind'], string[]>> = {
  doctor: ['infection', 'research', 'renewprac'], nurse: ['infection', 'renewprac'], lab: ['infection', 'renewprac'], rad: ['renewprac'], allied: ['infection', 'research', 'renewprac'],
  stock: ['purchase', 'repair', 'issue', 'move', 'count', 'expiry', 'scrap'], pharm: ['purchase', 'issue', 'move', 'expiry', 'renewprac'],
}
/** What the staff of a body or a private facility ask for from their own head. */
const OUTSIDE = ['leave', 'train', 'accessreq', 'bug']
/** Their own affairs are decided inside the body. The head of one asks the Minister, and a private facility asks its owner. */
export function stepsFor(type: TxType, acct: string | null): Step[] {
  const [post, at] = acct?.split('@') ?? [], k = at?.slice(2)
  if (!at || !/^[bp]:/.test(at) || !['leave', 'train', 'accessreq'].includes(type.id)) return type.steps
  const up: Step['role'] = at[0] === 'p' ? 'b_owner' : post === 'bodyhead' ? 'minister' : `b_h_${k}`
  return [{ role: up, verb: 'approve', days: 2 }, ...type.steps.filter((x) => x.role === 'it')]
}
/** The requests this account may start. A manager starts any of them, the Minister only those of that level. */
export function mayAsk(c: Cap, type: TxType): boolean {
  if (type.from) { if (c.pid) return type.side === 'patient'; const p = parse(c.id); return startsWork(type.from, c) || type.from.some((f) => f === p.post.id || f === `${p.post.id}@${p.place}`) }
  if (type.side === 'patient') return true
  if (c.place.startsWith('p:') && ['renew', 'advert'].includes(type.id)) return true
  if (c.kind === 'body' || c.kind === 'insurer' || c.place.startsWith('b:') && !c.lead) return OUTSIDE.includes(type.id) && !c.id.startsWith('owner@') || c.lead && c.place.startsWith('b:') && type.id === 'opinion'
  if (c.kind === 'minister') return ['decision', 'committee', 'project', 'protocol', 'grant', 'investigate'].includes(type.id)
  if (c.lead || c.kind === 'aide' || PERSONAL.includes(type.id) || BY_KIND[c.kind]?.includes(type.id)) return true
  return !c.place.startsWith('f:') && type.steps.some((x) => !WIDE.includes(x.role) && c.roles.includes(x.role))
}
/** The first step of a request that has nobody to do it at its place, in words, or null when each one has a holder. */
export function ownerless(x: Tx): string | null {
  for (let at = x.at; at < x.steps.length; at++) {
    const y = { ...x, at, status: 'open' as const }, id = headFor(y), r = x.steps[at].role, posts = postsAt(y, at), place = doneAt(y)
    const has = (post: string, where: string) => [undefined, 'ward'].some((d) => peopleAt(where, d).some((p) => parse(p).post.id === post))
    if (id && !id.startsWith('pt:')) { const p = parse(id); if (!has(p.post.id, p.place)) return `${at} ${r} ${id}` }
    else if (posts && place?.startsWith('f:') && !posts.some((p) => has(p, place))) return `${at} ${r} ${place}`
  }
  return null
}
/** Staff who are the patient, or a registered relative of the patient. */
export const kinStaff = (s: { kin: { a: string; b: string }[] }, pid: string): string[] => [pid, ...s.kin.flatMap((k) => (k.a === pid ? [k.b] : k.b === pid ? [k.a] : []))].flatMap((p) => selves(`pt:${p}`)).filter((x) => !x.startsWith('pt:'))
