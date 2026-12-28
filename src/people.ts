import { DEPTS } from './hospital'
import { LEVELS, NODES, nodeOf } from './org'
import { affiliationAt, BODIES, directorate, districtName, districtsOf, type Fac, govName, govOfDistrict, GOVS, isSample, ZONED, kindOfType, seedPlaces } from './places'
import { POSTS, postById, type Cls, type Post, type Tier } from './posts'
import { REF, type Ref } from './ref'
import { l, type L } from './rules'
import { M, W, F, KNOWN, ONLY_WOMEN, WOMEN } from './profile/main/names'
import { HEADS, LEVEL_LIMITS, PLAIN, RUNG_NAMES, SELF_NAMED, UNIT_NAMES } from './profile/structure'
import { UN } from './profile/main/units'
import { BODY_DEFS, BRANCHES, ROOTS, type Root } from './profile/main/bodies'
import { PRIV, privOf } from './profile/sample/sites'
import type { Level } from './org'

// Every person is worked out from one id: "post@place/department#number". The whole Ministry exists without storing a staff list.
// Names are made up, and only for headquarters and the sample governorates. A real directorate, district or facility shows its posts with no holder.
// Places: top, n13 (approved structure), gov:dma, ds:a1, f:mal, b:gothi.
/** Facilities as they stand now, kept in step with the master data (transfers and additions). */
const SITES = new Map<string, Fac>(seedPlaces(0).facs.map((f) => [f.id, f]))
export const syncSites = (facs: Fac[]) => { for (const f of facs) SITES.set(f.id, f); PAIRS.clear() }
interface Site { id: string; name: L; gov: string; dist: string; body: string; unit: boolean; kind: string }
/** Real facilities by id, built once for each loaded list. */
let index: { of: Ref; at: Map<string, Site> } | null = null
function real(): Map<string, Site> {
  const r = REF.now
  if (!r) return new Map()
  if (index?.of !== r) index = { of: r, at: new Map(r.facs.map((x) => [x.id, { id: x.id, name: l(x.name, x.name), gov: x.gov, dist: x.district, body: x.body, unit: kindOfType(x.type) !== 'hospital', kind: x.type }])) }
  return index.at
}
export function placeOf(id: string): Site {
  const f = SITES.get(id)
  if (f) return { id, name: f.name, gov: f.gov, dist: f.district, body: affiliationAt(f, Date.now()).body, unit: kindOfType(f.type) !== 'hospital', kind: f.type }
  return real().get(id) ?? { id, name: l(id, id), gov: 'dma', dist: 'a1', body: 'curative', unit: false, kind: 'hospital' }
}
/** The closest facility of the other kind: a general hospital for a unit, and a health unit for a hospital. Same district first, then same governorate. */
const PAIRS = new Map<string, string>()
export function pairOf(id: string, unit: boolean): string {
  const key = `${id}${unit}`, known = PAIRS.get(key)
  if (known) return known
  const found = findPair(id, unit)
  PAIRS.set(key, found)
  return found
}
function findPair(id: string, unit: boolean): string {
  const f = placeOf(id), far = (x: Site) => (x.dist === f.dist ? 0 : 1) + (x.kind === 'hospital-mental' || x.kind === 'office' ? 2 : 0)
  return f.unit === unit ? id : [...SITES.keys()].map(placeOf).filter((x) => x.unit === unit && x.gov === f.gov).sort((a, b) => far(a) - far(b))[0]?.id ?? (unit ? 'tun' : 'mal')
}
/** Which office a facility reports to: the directorate, the district, a secretariat of the Ministry or an authority. */
const over = (body: string) => (body === 'curative' ? 'dir' : body === 'primary' || body === 'preventive' ? 'dist' : body === 'smc' ? UN.centres : body === 'mental' ? UN.mental : `b:${body}`)
const sitesOf = (ok: (f: Site) => boolean): Site[] => [...[...SITES.keys()].map(placeOf), ...real().values()].filter(ok)
/** Real places carry no names of people. */
export const named = (place: string): boolean => { const [k, x] = place.split(':'); return k === 'gov' ? isSample(x) : k === 'ds' ? isSample(govOfDistrict(x)) : k === 'f' ? isSample(placeOf(x).gov) : true }
export interface Person { id: string; post: Post; place: string; dept?: string; k: number }
export const parse = (id: string): Person => {
  const m = /^(\w+)@([\w.:]+)(?:\/(\w+))?(?:#(\d+))?$/.exec(id)!, post = postById(m[1])
  return { id, post, place: m[2], dept: m[3] ?? post.dept, k: +(m[4] ?? 1) }
}
/** Whether an id written in an old link or an old saved state still names a post in a place that exists. */
export function realPerson(id: string): boolean {
  if (id.startsWith('pt:')) return id.length > 3
  const m = /^(\w+)@([\w.:]+)(?:\/(\w+))?(?:#(\d+))?$/.exec(id), post = m && postById(m[1])
  if (!post) return false
  try { return !!placeName(m[2])?.ar && (!post.at || m[2] === `b:${post.at}` || (post.at === 'priv' && m[2].startsWith('p:'))) } catch { return false }
}
export const make = (post: string, place: string, dept?: string, k = 1) => `${post}@${place}${dept && dept !== postById(post).dept ? `/${dept}` : ''}${k > 1 ? `#${k}` : ''}`

/** Authorities that report to the Minister and own facilities. */
export const AUTHORITIES: Record<string, L> = Object.fromEntries([...BODIES.filter((b) => ['hio', 'gothi', 'cco', 'eha'].includes(b.id)).map((b) => [b.id, b.name]), ['uhia', l('{body.ins}', '{body.ins}')], ...BODY_DEFS.filter((b) => !['hio', 'gothi', 'cco', 'eha', 'uhia'].includes(b.id)).map((b) => [b.id, b.name])])
const defOf = (id: string) => BODY_DEFS.find((b) => b.id === id)
/** Whether a body reports to the Minister. The others answer to the Presidency, the Cabinet or another ministry. */
export const underTop = (id: string) => defOf(id)?.over === 'top'
const INNER = Object.keys(AUTHORITIES).filter(underTop)
export const hash = (x: string) => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return (h ^ (h >>> 13)) >>> 0 }
const cut = (x: string): [string, string] => { const i = x.search(/ [A-Z]/); return [x.slice(0, i), x.slice(i + 1)] }
export function nameOfPerson(id: string): L {
  const p = parse(id)
  if (p.post.id === 'minister') return l('معالي {leader}', '{Leader}')
  if (p.place.startsWith('st:')) return SEATS[p.place.slice(3)]
  if (!named(p.place)) return l('شاغل الوظيفة غير مسجل', 'No holder recorded')
  if (KNOWN[id]) return KNOWN[id]
  if (id === 'consult@f:mal') return nameOfPerson('hhead@f:mal') // one person, two capacities
  const h = hash(id), her = isWoman(id), [a, b] = cut((her ? W : M)[h % (her ? W : M).length]), second = (h >>> 5) % M.length, [c, d] = cut(M[!her && second === h % M.length ? (second + 1) % M.length : second]), [e, f] = cut(F[(h >>> 9) % F.length]), dr = p.post.id !== 'governor' && (p.post.family === 'doctor' || p.post.family === 'pharmacy' || ['top', 'gov', 'dist', 'hosp', 'unit', 'body'].includes(p.post.seat) && p.post.family === 'lead')
  return l(`${dr ? 'د. ' : ''}${a} ${c} ${e}`, `${dr ? 'Dr. ' : ''}${b} ${d} ${f}`)
}
export function isWoman(id: string): boolean { const p = parse(id), n = hash(id) >>> 3; if (KNOWN[id]) return WOMEN.includes(id); return p.post.id !== 'minister' && (ONLY_WOMEN.includes(p.post.id) || (p.post.family === 'nursing' ? n % 4 !== 0 : n % 5 < 2)) }

export const isLead = (id: string) => ['authority', 'upper', 'middle', 'exec'].includes(tierOf(id))
const levelOf = (p: Person) => nodeOf(+p.place.slice(1)).level
/** What the structure administrator changed in the ladder. */
export const EDITS: { now: Record<string, { tier: Tier; cls: Cls }> } = { now: {} }
/** The ladder has one row for each post. The head of a unit is four rows, one for each level of the structure. */
export const rungOf = (id: string) => { const p = parse(id); return p.post.id === 'head' ? `head.${levelOf(p)}` : p.post.id }
const RUNG_TIER: Record<Level, [Tier, Cls]> = { sector: ['upper', 'leading'], central: ['upper', 'leading'], general: ['middle', 'leading'], unit: ['middle', 'supervisory'] }
export const RUNGS: { id: string; name: L; tier: Tier; cls: Cls }[] = POSTS.flatMap((p) => p.id === 'head' ? (Object.keys(RUNG_NAMES) as Level[]).map((k) => ({ id: `head.${k}`, name: RUNG_NAMES[k]!, tier: RUNG_TIER[k][0], cls: RUNG_TIER[k][1] })) : [{ id: p.id, name: p.name, tier: p.tier, cls: p.cls }])
export const rung = (id: string) => ({ ...RUNGS.find((x) => x.id === id)!, ...EDITS.now[id] })
export const tierOf = (id: string): Tier => rung(rungOf(id)).tier
export const clsOf = (id: string): Cls => rung(rungOf(id)).cls
export function limitOf(id: string): number { const p = parse(id); return p.post.id === 'head' ? LEVEL_LIMITS[levelOf(p)] : p.post.limit }

/** Two offices that read the totals. The office is named, never a person. */
export const SEATS: Record<string, L> = { pres: l('رئاسة الجمهورية', 'Presidency of the Republic'), cab: l('رئاسة مجلس الوزراء', 'Cabinet presidency') }
/** The place in one line: the department, the facility or the directorate. */
export function placeName(place: string): L {
  const [k, x] = place.split(':')
  if (place === 'top') return l('ديوان عام {ministry}', '{ministry.a} headquarters')
  if (k === 'st') return SEATS[x]
  if (k === 'gov') return directorate(x)
  if (k === 'ds') { const g = govOfDistrict(x), n = districtName(x); return isSample(g) ? n : ZONED.includes(g) ? l(`منطقة ${n.ar} الطبية`, `Medical zone · ${n.en}`) : l(`إدارة ${n.ar} الصحية`, `Health district · ${n.en}`) }
  if (k === 'f') return placeOf(x).name
  if (k === 'b') return AUTHORITIES[x]
  if (k === 'p') return privOf(x).name
  if (k === 'root') return ROOTS[x as Root]
  const n = nodeOf(+place.slice(1))
  return SELF_NAMED.includes(n.n) || PLAIN.includes(n.n) ? n.name : UNIT_NAMES[n.level](n.name)
}
/** Where that is in the country, for a facility or a district. */
export function whereabouts(place: string): L | null {
  const [k, x] = place.split(':')
  if (k === 'ds') return govName(govOfDistrict(x))
  if (k !== 'f') return null
  const p = placeOf(x), g = govName(p.gov), d = districtName(p.dist)
  return l(`${g.ar} › ${d.ar}`, `${g.en} › ${d.en}`)
}
export function titleOf(id: string): L {
  const p = parse(id), her = isWoman(id)
  if (p.post.id === 'head') {
    const n = nodeOf(+p.place.slice(1))
    return SELF_NAMED.includes(n.n) ? n.name : HEADS[n.level]
  }
  if (p.post.id === 'bodyhead') return defOf(p.place.slice(2))?.head ?? p.post.name
  if (p.post.id === 'nurse' && her) return l('ممرضة', 'Nurse')
  if (p.post.id === 'ward') return l(`رئيس قسم ${DEPTS[p.dept!].name.ar}`, `Head of ${DEPTS[p.dept!].name.en}`)
  return p.post.name
}
const CODE: Record<string, string> = { minister: 'min', vice: 'dep', assistant: 'asst', aide: 'aide', advisor: 'adv', under: 'dir', hhead: 'dir', dhead: 'dir', uhead: 'dir', bodyhead: 'dir', spec: 'sp', clerk: 'reg', auditor: 'aud', structure: 'str', reviewer: 'rev', famdoc: 'doctor', unurse: 'nurse', upharm: 'pharm' }
const HEAD_CODE = { sector: 'sh', central: 'ch', general: 'gm', unit: 'dm' } as const
const WARD_NO = Object.keys(DEPTS)
/** The username is built from the unit, the post and a serial, so it is never typed by hand and nobody shares one. */
export const userOf = (id: string): string => {
  const p = parse(id), at = p.place === 'top' ? '0' : p.place.replace(/^(n|st:|gov:|ds:|f:|b:|p:)/, ''), code = p.post.id === 'head' ? (SELF_NAMED.includes(+p.place.slice(1)) ? 'pu' : HEAD_CODE[levelOf(p)]) : CODE[p.post.id] ?? p.post.id
  return `${at}.${code}.${String((p.dept && p.dept !== p.post.dept ? (WARD_NO.indexOf(p.dept) + 1) * 4 : 0) + p.k).padStart(2, '0')}`
}
export const byUser = (u: string, from: string[]) => from.find((id) => userOf(id) === u.trim().toLowerCase())

const TOP = 'minister@top', WARDS = ['er', 'ward', 'icu', 'obgyn', 'or', 'opd', 'nicu', 'dialysis']
export const wardsOf = (fac: string): string[] => { const k = placeOf(fac).kind.replace('hospital-', ''); return k === 'mental' ? ['psych', 'er', 'opd'] : k === 'women' ? ['obgyn', 'nicu', 'or', 'opd'] : k === 'eye' ? ['opd', 'or'] : k === 'fever' || k === 'chest' ? ['er', 'ward', 'icu', 'opd'] : WARDS }

/** The specialists who answer to the medical director. */
const CLINICAL = ['labdoc', 'raddoc', 'path', 'toxdoc', 'medphys']
/** One superior for each person, up to the Minister. */
export function bossOf(id: string): string | null {
  const { post, place, dept } = parse(id), [k, x] = place.split(':')
  if (post.id === 'minister') return null
  if (post.seat === 'top') return TOP
  if (post.seat === 'state') return null
  if (post.seat === 'node') { if (post.id !== 'head') return make('head', place); const up = nodeOf(+place.slice(1)).parent; return up ? make('head', `n${up}`) : TOP }
  if (post.seat === 'body') return post.id !== 'bodyhead' ? make('bodyhead', place) : underTop(x) ? TOP : null
  if (post.seat === 'priv') return post.id === 'owner' ? null : make('owner', place)
  if (post.id === 'governor') return null // local administration: outside the Ministry's line
  if (post.id === 'inspector' || post.id === 'examiner') return make('pcare', place)
  if (post.seat === 'gov') return post.id === 'under' ? TOP : make('under', place)
  if (post.seat === 'dist') return post.id === 'dhead' ? make('under', `gov:${govOfDistrict(x)}`) : make('dhead', place)
  const f = placeOf(x), up = over(f.body)
  if (post.id === 'hhead' || post.id === 'uhead') return up === 'dir' ? make('depcare', `gov:${f.gov}`) : up === 'dist' ? make('dhead', `ds:${f.dist}`) : up[0] === 'n' ? make('head', up) : make('bodyhead', up)
  if (k === 'f' && post.seat === 'unit') return make('uhead', place)
  if (['consult', 'doctor', 'resident'].includes(post.id)) return make('ward', place, dept)
  if (post.id === 'charge') return make('matron', place)
  if (post.id === 'cpharm' || post.id === 'pharm') return make('hpharm', place)
  if (post.id === 'nurse') return make('charge', place, dept)
  if (CLINICAL.includes(post.id)) return make('meddir', place)
  return make('hhead', place)
}
/** Who works directly under this person. The exact reverse of bossOf. */
export function teamOf(id: string): string[] {
  const { post, place, dept } = parse(id), [, x] = place.split(':')
  switch (post.id) {
    case 'minister': return ['vice', 'assistant', 'aide', 'advisor'].map((p) => make(p, 'top')).concat(NODES.filter((n) => !n.parent).map((n) => make('head', `n${n.n}`)), GOVS.map((g) => make('under', `gov:${g.id}`)), INNER.map((b) => make('bodyhead', `b:${b}`)))
    case 'head': { const n = +place.slice(1), kids = NODES.filter((y) => y.parent === n).map((y) => make('head', `n${y.n}`)); return [...kids, make('spec', place), make('spec', place, undefined, 2), make('clerk', place), ...POSTS.filter((y) => y.only === n).map((y) => make(y.id, place)), ...(n === 9 || n === 10 ? ofBody(`n${n}`) : [])] }
    case 'bodyhead': return [...peopleAt(place).filter((y) => y !== id), ...ofBody(place)]
    case 'owner': return [make('pvmgr', place)]
    case 'under': return [...['depcare', 'depprev', 'dprim', 'dpharm', 'dnurse', 'dhr', 'pcare', 'gspec'].map((p) => make(p, place)), ...districtsOf(x).map((d) => make('dhead', `ds:${d.id}`))]
    case 'pcare': return ['inspector', 'examiner'].map((p) => make(p, place))
    case 'depcare': return facs((f) => f.gov === x && over(f.body) === 'dir')
    case 'dhead': return [...['dprev', 'visits', 'stat'].map((p) => make(p, place)), ...facs((f) => f.dist === x && over(f.body) === 'dist')]
    case 'hhead': return [make('hdep', place), make('meddir', place), ...wardsOf(x).map((w) => make('ward', place, w)), ...['matron', 'hpharm', 'chemist', 'radtech', 'blood', 'physio', 'diet', 'infect', 'quality', 'privacy', 'social', 'desk', 'records', 'accounts', 'store', 'engineer', 'admit', 'ptexp', 'cashier', 'fhr', 'fbuy', 'flaw', 'plant', 'hsafe', 'clean', 'waste', 'porter', 'morgue', 'guard'].map((p) => make(p, place))]
    case 'meddir': return CLINICAL.map((p) => make(p, place))
    case 'ward': return [make('consult', place, dept), make('doctor', place, dept), make('resident', place, dept), make('resident', place, dept, 2)]
    case 'hpharm': return [make('cpharm', place), make('pharm', place)]
    case 'matron': return wardsOf(x).map((w) => make('charge', place, w))
    case 'charge': return [make('nurse', place, dept), make('nurse', place, dept, 2), make('nurse', place, dept, 3)]
    case 'uhead': return ['famdoc', 'dentist', 'unurse', 'upharm', 'visitor'].map((p) => make(p, place)).concat(make('visitor', place, undefined, 2))
    default: return []
  }
}
const facs = (ok: (f: Site) => boolean) => sitesOf(ok).map((f) => make(f.unit ? 'uhead' : 'hhead', `f:${f.id}`))
const ofBody = (b: string) => facs((f) => over(f.body) === b)
/** The one leading post of a unit. */
export const leadOf = (place: string): string => { const [k, x] = place.split(':'); return place === 'top' ? TOP : make(k === 'gov' ? 'under' : k === 'ds' ? 'dhead' : k === 'b' ? 'bodyhead' : k === 'p' ? 'owner' : k === 'f' ? (placeOf(x).unit ? 'uhead' : 'hhead') : 'head', place) }
/** Everyone above this person, nearest first. */
export function chainOf(id: string): string[] { const b = bossOf(id); return b ? [b, ...chainOf(b)] : [] }
/** Who signs when this person is away: a named deputy, a colleague in the same post, or the superior. */
export function deputyOf(id: string): string | null {
  const { post, place, dept } = parse(id)
  if (post.id === 'minister') return make('vice', 'top')
  if (post.id === 'under') return make('depcare', place)
  if (post.id === 'hhead') return make('hdep', place)
  if (post.id === 'ward') return make('consult', place, dept)
  if (post.id === 'uhead') return make('famdoc', place)
  if (post.id === 'head') return teamOf(id)[0]
  if (!bossOf(id)) return null
  const twin = teamOf(bossOf(id)!).find((x) => x !== id && parse(x).post.id === post.id)
  return twin ?? bossOf(id)
}

/** The sign-in lists: the posts found at a place, and the departments of a hospital. */
export function peopleAt(place: string, dept?: string): string[] {
  const k = place.split(':')[0], seat = place === 'top' ? 'top' : k === 'st' ? 'state' : k === 'gov' ? 'gov' : k === 'ds' ? 'dist' : k === 'b' ? 'body' : k === 'p' ? 'priv' : k === 'f' ? (placeOf(place.slice(2)).unit ? 'unit' : 'hosp') : 'node'
  return POSTS.filter((p) => p.seat === seat && (!p.only || place === `n${p.only}`) && (p.id !== 'reviewer' || place === 'b:uhia') && (seat !== 'body' || !p.at || place === `b:${p.at}`) && (seat !== 'hosp' || (dept ? p.dept === 'ward' : p.dept !== 'ward'))).map((p) => make(p.id, place, dept))
}

/** The units directly under a unit: Ministry › sector › central administration › general department, and directorate › district › facility. */
export function unitsUnder(place: string): string[] {
  const [k, x] = place.split(':')
  if (place === 'top') return [...NODES.filter((n) => !n.parent).map((n) => `n${n.n}`), ...GOVS.map((g) => `gov:${g.id}`), ...INNER.map((b) => `b:${b}`)]
  if (k === 'root') return x === 'top' ? ['top'] : BODY_DEFS.filter((b) => b.over === x).map((b) => `b:${b.id}`)
  if (k === 'gov') return districtsOf(x).map((d) => `ds:${d.id}`)
  if (k === 'ds') return sitesOf((f) => f.dist === x && ['dir', 'dist'].includes(over(f.body))).map((f) => `f:${f.id}`)
  return k[0] === 'n' ? NODES.filter((n) => n.parent === +place.slice(1)).map((n) => `n${n.n}`) : []
}
export function unitAbove(place: string): string | null {
  const [k, x] = place.split(':')
  if (place === 'top') return null
  if (k === 'ds') return `gov:${govOfDistrict(x)}`
  if (k === 'f') { const f = placeOf(x), up = over(f.body); return up === 'dir' || up === 'dist' ? `ds:${f.dist}` : up }
  if (k === 'b' && !underTop(x)) return defOf(x)?.over === 'free' ? null : `root:${defOf(x)?.over}`
  if (k === 'p') return `gov:${privOf(x).gov}`
  if (k === 'root') return null
  const up = k[0] === 'n' ? nodeOf(+place.slice(1)).parent : null
  return up ? `n${up}` : 'top'
}
/** The number a unit uses in its own registers. Departments keep their number in the approved structure. */
export function boxNo(place: string): string {
  const [k, x] = place.split(':')
  if (place === 'top') return '0'
  return k === 'gov' ? `M${GOVS.findIndex((g) => g.id === x) + 1}` : k === 'ds' ? `D-${x}` : k === 'f' ? `F-${x}` : k === 'b' ? `H${Object.keys(AUTHORITIES).indexOf(x) + 1}` : k === 'p' ? `P-${PRIV.findIndex((y) => y.id === x) + 1}` : place.slice(1)
}
export const levelName = (place: string): L => { const [k, x] = place.split(':'); return place === 'top' ? l('{ministry}', '{ministry.a}') : k === 'gov' ? l('{directorate.a} شئون صحية', 'Health {directorate}') : k === 'ds' ? (['cai', 'alx'].includes(govOfDistrict(x)) ? l('منطقة طبية', 'Medical zone') : l('إدارة صحية', 'Health district')) : k === 'f' ? l('منشأة', 'Facility') : k === 'b' ? l('هيئة', 'Authority') : k === 'p' ? l('منشأة خاصة', 'Private facility') : k === 'root' ? l('سلطة الإشراف', 'Supervising authority') : LEVELS[nodeOf(+place.slice(1)).level] }

/** What the structure starts from: the Presidency, the Cabinet, the Ministry and higher education. */
export const STARTS = BRANCHES.map((r) => (r === 'top' ? 'top' : `root:${r}`))
