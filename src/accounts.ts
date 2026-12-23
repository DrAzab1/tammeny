import type { Role } from './flow'
import { DEPTS } from './hospital'
import type { Rank } from './letters'
import { nodeOf } from './org'
import { isLead, leadOf, make, nameOfPerson, parse, placeName, tierOf, titleOf, userOf } from './people'
import { affiliationAt, facOf, govOfDistrict } from './places'
import type { Tier } from './posts'
import type { JobId } from './roles'
import { l, type L } from './rules'
import type { State } from './state'

// Who is signed in. An account is one post in one unit, or one citizen. Everything it may do follows from that.
// Sign-in is a simulation: no password is asked for, typed or stored.
export type Kind = 'patient' | 'doctor' | 'nurse' | 'pharm' | 'lab' | 'rad' | 'allied' | 'visitor' | 'desk' | 'stock' | 'office' | 'exec' | 'middle' | 'upper' | 'aide' | 'minister' | 'insurer' | 'auditor' | 'structure'
export type Door = 'ask' | 'give' | 'work' | 'lead'
export interface AccountState { acct: string | null; door: Door | null; pass: string | null }
/** `quiet` keeps the page: it is used when a user is changed in the middle of the work. */
export type AccountAction = { t: 'door'; door: Door | null } | { t: 'sign'; id: string; quiet?: boolean } | { t: 'signOut' } | { t: 'passOff' }
export const seedAccounts = (): AccountState => ({ acct: null, door: null, pass: null })

/** What one account stands for in every part of the platform. */
export interface Cap { id: string; kind: Kind; job: JobId; tier: Tier | null; place: string; roles: Role[]; org: string; rank: Rank; dept: string | null; body: string; emp: string | null; pid: string | null; lead: boolean }

const DESK: Record<string, Role[]> = { desk: ['hospital', 'emp'], records: ['hospital', 'emp'], accounts: ['hospital', 'pay', 'emp'] }
const KIND: Record<string, Kind> = {
  minister: 'minister', auditor: 'auditor', structure: 'structure', reviewer: 'insurer', visitor: 'visitor', desk: 'desk', records: 'desk', accounts: 'desk', store: 'stock', engineer: 'stock',
  ward: 'doctor', consult: 'doctor', doctor: 'doctor', resident: 'doctor', famdoc: 'doctor', dentist: 'doctor', charge: 'nurse', nurse: 'nurse', unurse: 'nurse', pharm: 'pharm', upharm: 'pharm', chemist: 'lab', blood: 'lab', radtech: 'rad', physio: 'allied', diet: 'allied', infect: 'allied', social: 'allied',
}
const TIER_KIND: Record<Tier, Kind> = { authority: 'minister', aides: 'aide', upper: 'upper', middle: 'middle', exec: 'exec', staff: 'office' }
/** Departments of the structure that take a step of their own in the requests. */
const UNIT_ROLE: Record<number, Role> = { 2: 'prevent', 4: 'profs', 6: 'minister', 12: 'quality', 24: 'it', 27: 'hr', 28: 'audit', 29: 'legal', 42: 'license', 57: 'council', 94: 'takleef', 100: 'budget', 101: 'buy', 102: 'fund', 109: 'hr' }
const UNIT_ORG: Record<number, string> = { 1: 'curative', 2: 'preventive', 3: 'primary', 9: 'smc', 10: 'mental', 24: 'digital', 28: 'audit' }
/** Employee files that belong to a demo user. */
const FILES: Record<string, string> = { 'uhead@f:tun': 'W-01', 'nurse@f:mal/obgyn': 'W-02', 'charge@f:mal/obgyn': 'W-03', 'pharm@f:mal': 'W-05', 'famdoc@f:del': 'W-06', 'radtech@f:min': 'W-07', 'spec@n109': 'W-08', 'spec@n38': 'W-09', 'charge@f:pss': 'W-10', 'chemist@f:mal': 'W-11', 'auditor@n28': 'W-12' }

function rolesOf(id: string): Role[] {
  const { post, place } = parse(id), n = +place.slice(1)
  if (post.id === 'minister') return ['minister']
  if (post.id === 'structure') return ['master', 'gov', 'emp']
  if (post.id === 'auditor') return ['audit']
  if (post.seat === 'node') { const own = UNIT_ROLE[n]; return post.id === 'head' ? [...(own ? [own] : []), nodeOf(n).level === 'sector' ? 'sector' : 'head'] : [...(own ? [own] : []), 'emp'] }
  if (post.id === 'reviewer') return ['insurer']
  if (post.id === 'bodyhead') return place === 'b:uhia' ? ['insurer', 'head'] : ['head']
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
  if (k === 'f') { const f = facOf(s, x), b = f ? affiliationAt(f, Date.now()).body : 'curative'; return ['curative', 'primary', 'preventive'].includes(b) ? orgOf(s, `ds:${f?.district ?? 'a1'}`) : b }
  for (let n: number | null = place === 'top' ? 6 : +place.slice(1); n; n = nodeOf(n).parent) if (UNIT_ORG[n]) return UNIT_ORG[n]
  return 'minister'
}
/** The same unit in the list of bodies and relations. */
export const bodyId = (place: string): string => { const [k, x] = place.split(':'); return place === 'top' ? 'n6' : k === 'gov' ? `dr-${x}` : x ? `${k}-${x}` : place }
export const placeOfBody = (b: string): string | null => (/^n\d+$/.test(b) ? b : b.startsWith('dr-') ? `gov:${b.slice(3)}` : /^(ds|f|b)-/.test(b) ? b.replace('-', ':') : null)

export function capOf(s: State, id: string): Cap {
  if (id.startsWith('pt:')) return { id, kind: 'patient', job: 'patient', tier: null, place: '', roles: ['citizen'], org: '', rank: 'staff', dept: null, body: '', emp: null, pid: id.slice(3), lead: false }
  const p = parse(id), tier = tierOf(id)
  return { id, kind: KIND[p.post.id] ?? TIER_KIND[tier], job: p.post.job, tier, place: p.place, roles: rolesOf(id), org: orgOf(s, p.place), rank: isLead(id) ? 'manager' : 'staff', dept: p.dept && DEPTS[p.dept] ? p.dept : null, body: bodyId(p.place), emp: FILES[id] ?? null, pid: null, lead: isLead(id) }
}
export const capNow = (s: State): Cap | null => (s.acct ? capOf(s, s.acct) : null)
/** Name, post, unit and username, for the sign-in list and the header. */
export function face(s: State, id: string): { name: L; title: L; unit: L; user: string } {
  if (id.startsWith('pt:')) { const p = s.patients.find((x) => x.id === id.slice(3))!, mine = s.kin.some((k) => k.a === p.id && k.rel === 'child'); return { name: p.name, title: mine ? l('ولي أمر', 'Parent') : l('مريض', 'Patient'), unit: p.place, user: fileNo(p.id) } }
  const p = parse(id)
  return { name: nameOfPerson(id), title: titleOf(id), unit: placeName(p.place), user: userOf(id) }
}
/** An invented file number. It never comes from the national ID. */
export const fileNo = (pid: string) => { let h = 7; for (const c of pid) h = (h * 131 + c.charCodeAt(0)) % 900_000; return `p-${100_000 + h}` }

/** People with more than one capacity: they choose after sign-in and can switch at any time. */
export const SAME: string[][] = [['hhead@f:mal', 'consult@f:mal'], ['spec@n100', 'pt:g1']]
export const capsOf = (id: string) => SAME.find((g) => g.includes(id)) ?? [id]
/** The short lists on the sign-in page. */
export const DEMO: Record<Door, string[]> = {
  ask: ['pt:p1', 'pt:g1', 'pt:p3', 'pt:f1'],
  give: ['famdoc@f:tun', 'dentist@f:tun', 'unurse@f:tun', 'visitor@f:tun', 'ward@f:mal/obgyn', 'consult@f:mal', 'doctor@f:mal/er', 'nurse@f:mal/obgyn', 'pharm@f:mal', 'chemist@f:mal', 'radtech@f:min', 'desk@f:mal', 'accounts@f:mal'],
  work: ['spec@n100', 'spec@n109', 'gspec@gov:dma', 'stat@ds:a1', 'reviewer@b:uhia', 'auditor@n28', 'structure@n107', 'privacy@f:mal'],
  lead: ['minister@top', 'vice@top', 'assistant@top', 'aide@top', 'advisor@top', 'head@n5', 'head@n1', 'under@gov:dma', 'head@n13', 'head@n57', 'head@n36', 'head@n109', 'head@n112', 'dhead@ds:a1', 'hhead@f:mal', 'uhead@f:tun'],
}
/** The entry each person belongs to: those who treat patients, those who hold a leading post, and everyone else by place. */
export function doorOf(id: string): Door {
  if (id.startsWith('pt:')) return 'ask'
  const { post } = parse(id)
  return post.id === 'privacy' ? 'work' : post.care ? 'give' : post.tier !== 'staff' ? 'lead' : post.seat === 'hosp' || post.seat === 'unit' ? 'give' : 'work'
}
export const DEMO_ALL = Object.values(DEMO).flat()

/** The person who normally plays each part, used when another user is needed to go on. */
const PLAYS: Record<Role, string> = {
  citizen: 'pt:g1', emp: 'spec@n100', head: 'head@n36', sector: 'head@n1', minister: 'minister@top', budget: 'spec@n100', buy: 'spec@n101', tech: 'engineer@f:mal', store: 'store@f:mal', pay: 'accounts@f:mal', legal: 'spec@n29', hr: 'spec@n109', it: 'spec@n24', gov: 'structure@n107', audit: 'auditor@n28',
  unit: 'famdoc@f:tun', hospital: 'desk@f:mal', pharm: 'pharm@f:mal', insurer: 'reviewer@b:uhia', council: 'spec@n57', fund: 'spec@n102', license: 'spec@n42', prevent: 'spec@n2', quality: 'spec@n12', takleef: 'spec@n94', profs: 'head@n4', master: 'structure@n107',
}
export const playerOf = (r: Role) => PLAYS[r]
const DEPT_POST: Record<string, string> = { unit: 'famdoc@f:tun', dental: 'dentist@f:tun', vacc: 'unurse@f:tun/vacc', clinic: 'doctor@f:mal/clinic', lab: 'chemist@f:mal', path: 'chemist@f:mal/path', rad: 'radtech@f:min', blood: 'blood@f:mal', pharm: 'pharm@f:mal', physio: 'physio@f:mal', diet: 'diet@f:mal', infect: 'infect@f:mal', social: 'social@f:mal', desk: 'desk@f:mal', records: 'records@f:mal', finance: 'accounts@f:mal', endo: 'nurse@f:mal/endo', obgyn: 'ward@f:mal/obgyn' }
export const workerIn = (dept: string) => DEPT_POST[dept] ?? make('doctor', 'f:mal', dept)
const ORG_LEAD: Record<string, string> = { minister: 'head@n6', primary: 'head@n3', curative: 'head@n1', preventive: 'head@n2', audit: 'head@n28', digital: 'head@n24', smc: 'head@n9', mental: 'head@n10', dirA: 'under@gov:dma', dirB: 'under@gov:dmb', disA1: 'dhead@ds:a1', disA2: 'dhead@ds:a2' }
const ORG_STAFF: Record<string, string> = { minister: 'spec@n6', primary: 'spec@n3', curative: 'spec@n1', preventive: 'spec@n2', audit: 'auditor@n28', digital: 'spec@n24', smc: 'spec@n9', mental: 'spec@n10', dirA: 'gspec@gov:dma', dirB: 'gspec@gov:dmb', disA1: 'stat@ds:a1', disA2: 'stat@ds:a2', uhia: 'reviewer@b:uhia' }
export const writerFor = (org: string, rank: Rank): string | null => (rank === 'staff' && ORG_STAFF[org]) || ORG_LEAD[org] || (/^(n\d|gov:|ds:|f:|b:)/.test(org) ? leadOf(org) : null) || (['uhia', 'hio', 'gothi', 'cco', 'eha'].includes(org) ? leadOf(`b:${org}`) : null)
export const fileOwner = (emp: string) => Object.keys(FILES).find((k) => FILES[k] === emp) ?? null

/** Signing in sets every screen for this person: their part, their body, their department and their own file. */
export function signIn(s: State, id: string): State {
  const c = capOf(s, id), here = c.dept ?? s.dept, at = s.patients.find((p) => s.charts[p.id]?.at === here)?.id
  return { ...s, stop: null, acct: id, pass: null, door: null, job: c.job, group: null, role: c.roles[0], sel: null, person: parse2(id), rank: c.rank, ...(c.org ? { org: c.org } : {}), dept: here, ...(c.dept && at ? { hospPid: at } : {}), ...(c.emp ? { hr: { ...s.hr, me: c.emp, view: 'me' as const } } : {}), ...(c.pid ? { user: c.pid, me: c.pid, whom: null, need: null, meTab: 'services' as const } : {}), ...(c.body && c.kind !== 'minister' ? { net: { ...s.net, body: c.body } } : {}) }
}
const parse2 = (id: string) => (id.startsWith('pt:') ? 1 : Math.min(2, parse(id).k))
/** A colleague in the same post, for work that two different people must do. */
export const colleague = (id: string, k: number) => { const p = parse(id); return make(p.post.id, p.place, p.dept, k) }

export function accounts(s: State, a: { t: string }): State | null {
  const x = a as AccountAction
  if (x.t === 'door') return { ...s, stop: null, acct: null, job: null, group: null, door: x.door, pass: null, screen: 'roles', next: null, see: null, via: null }
  if (x.t === 'sign') return x.quiet ? { ...signIn(s, x.id), sel: s.sel, via: s.via, hospPid: s.hospPid, next: null } : { ...signIn(s, x.id), screen: 'roles', next: null, see: null, via: null }
  if (x.t === 'signOut') return { ...s, stop: null, acct: null, job: null, group: null, door: null, pass: null, screen: 'home', next: null, see: null, via: null }
  return x.t === 'passOff' ? { ...s, pass: null } : null
}
