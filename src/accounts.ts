import type { Role } from './flow'
import { DEPTS } from './hospital'
import type { Rank } from './letters'
import { nodeOf } from './org'
import { AUTHORITIES, isLead, leadOf, make, nameOfPerson, parse, placeName, realPerson, tierOf, titleOf, userOf } from './people'
import { affiliationAt, facOf, govName, govOfDistrict } from './places'
import type { Tier } from './posts'
import type { JobId } from './profile/main/roles'
import { l, type L } from './rules'
import type { State } from './state'
export { SAME, DEMO } from './profile/main/accounts'
import { UNIT_ROLE, UNIT_ORG, FILES, SAME, DEMO } from './profile/main/accounts'
import { PLAYS, DEPT_POST, ORG_LEAD, ORG_STAFF } from './profile/main/players'
import { UN } from './profile/main/units'
import { tries, type First, type FirstAction } from './firstTask'
import { BIG } from './profile/structure'

// Who is signed in. An account is one post in one unit, or one citizen. Everything it may do follows from that.
// Sign-in is a simulation: no password is asked for, typed or stored.
export type Kind = 'patient' | 'doctor' | 'nurse' | 'pharm' | 'lab' | 'rad' | 'allied' | 'visitor' | 'desk' | 'stock' | 'office' | 'exec' | 'middle' | 'upper' | 'aide' | 'minister' | 'insurer' | 'auditor' | 'structure' | 'body' | 'watch'
export type Door = 'ask' | 'give' | 'work' | 'lead' | 'body'
export interface AccountState { acct: string | null; door: Door | null; pass: string | null; /** The last sign-in asked for an account that does not exist. */ lost?: boolean; /** The one thing to try after signing in. */ first?: First }
/** `quiet` keeps the page: it is used when a user is changed in the middle of the work. */
export type AccountAction = FirstAction | { t: 'door'; door: Door | null } | { t: 'sign'; id: string; quiet?: boolean } | { t: 'signOut' } | { t: 'passOff' }
export const seedAccounts = (): AccountState => ({ acct: null, door: null, pass: null })

/** What one account stands for in every part of the platform. */
export interface Cap { id: string; kind: Kind; job: JobId; tier: Tier | null; place: string; roles: Role[]; org: string; rank: Rank; dept: string | null; body: string; emp: string | null; pid: string | null; lead: boolean }

const DESK: Record<string, Role[]> = { desk: ['hospital', 'emp'], records: ['hospital', 'emp'], accounts: ['hospital', 'pay', 'emp'] }
const KIND: Record<string, Kind> = {
  minister: 'minister', auditor: 'auditor', structure: 'structure', reviewer: 'insurer', upre: 'insurer', visitor: 'visitor', desk: 'desk', records: 'desk', accounts: 'desk', store: 'stock', engineer: 'stock',
  ward: 'doctor', consult: 'doctor', doctor: 'doctor', resident: 'doctor', famdoc: 'doctor', dentist: 'doctor', charge: 'nurse', nurse: 'nurse', unurse: 'nurse', pharm: 'pharm', cpharm: 'pharm', ivpharm: 'pharm', oncpharm: 'pharm', drugpharm: 'pharm', anaes: 'doctor', oncnurse: 'nurse', midwife: 'nurse', psych: 'allied', hpharm: 'pharm', upharm: 'pharm', chemist: 'lab', blood: 'lab', radtech: 'rad', physio: 'allied', diet: 'allied', infect: 'allied', social: 'allied', path: 'lab', labdoc: 'lab', histo: 'lab', raddoc: 'rad', rttech: 'rad', medphys: 'rad', speech: 'allied', resp: 'allied', occther: 'allied', audio: 'allied', optic: 'allied', prosth: 'allied', toxdoc: 'doctor',
}
const TIER_KIND: Record<Tier, Kind> = { state: 'watch', authority: 'minister', aides: 'aide', upper: 'upper', middle: 'middle', exec: 'exec', staff: 'office' }
/** Bodies whose head runs facilities, and so follows the same indicators as a Ministry manager. */
const RUNS = ['b:hio', 'b:gothi', 'b:cco', 'b:eha']
/** Every post also carries its own name as a part, so work can be sent to that post alone, and a department to its staff. */
const rolesOf = (id: string): Role[] => { const { post, place } = parse(id); return post.id === 'watch' ? partsOf(id) : [...partsOf(id), ...(post.at || post.id === 'bodyhead' ? [] : [`p_${post.id}` as const]), ...(post.seat === 'node' ? [`d_${place.slice(1)}` as const] : [])] }
function partsOf(id: string): Role[] {
  const { post, place } = parse(id), n = +place.slice(1)
  if (post.id === 'minister') return ['minister']
  if (post.id === 'structure') return ['master', 'gov', 'emp']
  if (post.id === 'auditor') return ['audit']
  if (post.seat === 'node') { const own = UNIT_ROLE[n]; return post.id === 'head' ? [...(own ? [own] : []), nodeOf(n).level === BIG ? 'sector' : 'head'] : [...(own ? [own] : []), 'emp'] }
  if (post.id === 'reviewer') return ['insurer']
  if (post.id === 'bodyhead') return [`b_h_${place.slice(2)}`, ...(place === 'b:uhia' ? ['insurer' as const] : []), 'head']
  if (post.id === 'upre') return ['insurer']
  if (post.at) return [`b_${post.id}`]
  if (post.id === 'governor') return ['governor']
  if (['pcare', 'inspector', 'examiner'].includes(post.id)) return post.id === 'pcare' ? ['pcare', 'head'] : ['pcare', 'emp']
  if (post.id === 'dhr') return ['hr', 'head']
  if (post.id === 'pharm' || post.id === 'upharm') return ['pharm', 'emp']
  if (post.id === 'store') return ['store', 'emp']
  if (post.id === 'engineer') return ['tech', 'emp']
  if (DESK[post.id]) return DESK[post.id]
  if (post.id === 'uhead') return ['head', 'unit']
  if (post.id === 'hhead' || post.id === 'hdep') return ['head', 'hospital']
  if (post.seat === 'unit') return ['unit', 'hospital', 'emp']
  if (post.seat === 'hosp') return ['hospital', 'emp']
  return isLead(id) ? ['head'] : ['emp']
}
function orgOf(s: State, place: string): string {
  const [k, x] = place.split(':'), dir = (g: string) => (g === 'dmb' ? 'dirB' : 'dirA')
  if (k === 'gov') return dir(x)
  if (k === 'ds') return x === 'a1' ? 'disA1' : x === 'a2' ? 'disA2' : dir(govOfDistrict(x))
  if (k === 'b') return x
  if (k === 'p' || k === 'st') return place
  if (k === 'f') { const f = facOf(s, x), b = f ? affiliationAt(f, Date.now()).body : 'curative'; return ['curative', 'primary', 'preventive'].includes(b) ? orgOf(s, `ds:${f?.district ?? 'a1'}`) : b }
  for (let n: number | null = place === 'top' ? 6 : +place.slice(1); n; n = nodeOf(n).parent) if (UNIT_ORG[n]) return UNIT_ORG[n]
  return 'minister'
}
/** The same unit in the list of bodies and relations. */
export const bodyId = (place: string): string => { const [k, x] = place.split(':'); return place === 'top' ? UN.office : k === 'gov' ? `dr-${x}` : x ? `${k}-${x}` : place }
export const placeOfBody = (b: string): string | null => (/^n\d+$/.test(b) ? b : b.startsWith('dr-') ? `gov:${b.slice(3)}` : /^(ds|f|b|p)-/.test(b) ? b.replace('-', ':') : null)

export function capOf(s: State, id: string): Cap {
  if (id.startsWith('pt:')) return { id, kind: 'patient', job: 'patient', tier: null, place: '', roles: ['citizen'], org: '', rank: 'staff', dept: null, body: '', emp: null, pid: id.slice(3), lead: false }
  const p = parse(id), tier = tierOf(id)
  const body = !!p.post.at || (p.post.id === 'bodyhead' && !RUNS.includes(p.place))
  return { id, kind: KIND[p.post.id] ?? (body ? 'body' : TIER_KIND[tier]), job: body ? 'body' : p.post.job, tier, place: p.place, roles: rolesOf(id), org: orgOf(s, p.place), rank: isLead(id) ? 'manager' : 'staff', dept: p.dept && DEPTS[p.dept] ? p.dept : null, body: bodyId(p.place), emp: FILES[id] ?? null, pid: null, lead: isLead(id) }
}
export const capNow = (s: State): Cap | null => (s.acct ? capOf(s, s.acct) : null)
/** Name, post, unit and username, for the sign-in list and the header. */
export function face(s: State, id: string): { name: L; title: L; unit: L; user: string } {
  if (id.startsWith('pt:')) { const p = s.patients.find((x) => x.id === id.slice(3))!, mine = s.kin.some((k) => k.a === p.id && k.rel === 'child'); return { name: p.name, title: mine ? l('ولي أمر', 'Parent') : l('مريض', 'Patient'), unit: p.place, user: fileNo(p.id) } }
  const p = parse(id)
  return { name: nameOfPerson(id), title: titleOf(id), unit: p.post.id === 'governor' ? officeOf(p.place) : placeName(p.place), user: userOf(id) }
}
/** The governor sits in the governorate, not in the health directorate that works under it. */
export const officeOf = (place: string): L => { const g = govName(place.slice(4)); return l(g.ar.startsWith('ال') ? `ديوان ${g.ar}` : `ديوان {governorate.a} ${g.ar}`, `${g.en} {governorate} office`) }
/** An invented file number. It never comes from the national ID. */
export const fileNo = (pid: string) => { let h = 7; for (const c of pid) h = (h * 131 + c.charCodeAt(0)) % 900_000; return `p-${100_000 + h}` }

export const capsOf = (id: string) => SAME.find((g) => g.includes(id)) ?? [id]
/** The entry each person belongs to: those who treat patients, those who hold a leading post, and everyone else by place. */
export function doorOf(id: string): Door {
  if (id.startsWith('pt:')) return 'ask'
  const { post } = parse(id)
  return post.seat === 'body' || post.seat === 'priv' ? 'body' : post.id === 'privacy' ? 'work' : post.care ? 'give' : post.tier !== 'staff' ? 'lead' : post.seat === 'hosp' || post.seat === 'unit' ? 'give' : 'work'
}
export const DEMO_ALL = Object.values(DEMO).flat()

export const playerOf = (r: Role) => PLAYS[r]
export const workerIn = (dept: string) => DEPT_POST[dept] ?? make('doctor', 'f:mal', dept)
export const writerFor = (org: string, rank: Rank): string | null => (rank === 'staff' && ORG_STAFF[org]) || ORG_LEAD[org] || (/^(n\d|gov:|ds:|f:|b:|p:)/.test(org) ? leadOf(org) : null) || (org in AUTHORITIES ? leadOf(`b:${org}`) : null)
export const fileOwner = (emp: string) => Object.keys(FILES).find((k) => FILES[k] === emp) ?? null

/** Signing in sets every screen for this person: their part, their body, their department and their own file. */
export function signIn(s: State, id: string): State {
  const c = capOf(s, id), here = c.dept ?? s.dept, at = s.patients.find((p) => s.charts[p.id]?.at === here)?.id
  return { ...s, stop: null, acct: id, lost: undefined, pass: null, door: null, job: c.job, group: null, role: c.roles[0], sel: null, person: parse2(id), rank: c.rank, ...(c.org ? { org: c.org } : {}), dept: here, first: { ts: Date.now(), hide: s.first?.hide ?? [] }, ...(c.dept && at ? { hospPid: at } : {}), ...(c.emp ? { hr: { ...s.hr, me: c.emp, view: 'me' as const } } : {}), ...(c.pid ? { user: c.pid, me: c.pid, whom: null, need: null, meTab: 'services' as const } : {}), ...(c.body && c.kind !== 'minister' ? { net: { ...s.net, body: c.body } } : {}) }
}
const parse2 = (id: string) => (id.startsWith('pt:') ? 1 : Math.min(2, parse(id).k))
/** A colleague in the same post, for work that two different people must do. */
export const colleague = (id: string, k: number) => { const p = parse(id); return make(p.post.id, p.place, p.dept, k) }

export function accounts(s: State, a: { t: string }): State | null {
  const x = a as AccountAction
  if (x.t === 'try') return tries(s, x)
  if (x.t === 'door') return { ...s, stop: null, acct: null, job: null, group: null, door: x.door, lost: undefined, pass: null, screen: 'roles', next: null, see: null, via: null }
  if (x.t === 'sign' && !realPerson(x.id)) return { ...s, stop: null, acct: null, job: null, group: null, door: null, pass: null, screen: 'roles', next: null, see: null, via: null, lost: true }
  if (x.t === 'sign') return x.quiet ? { ...signIn(s, x.id), sel: s.sel, via: s.via, hospPid: s.hospPid, next: null } : { ...signIn(s, x.id), screen: 'roles', next: null, see: null, via: null }
  if (x.t === 'signOut') return { ...s, stop: null, acct: null, job: null, group: null, door: null, pass: null, screen: 'home', next: null, see: null, via: null }
  return x.t === 'passOff' ? { ...s, pass: null } : null
}
