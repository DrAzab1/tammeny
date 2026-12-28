import type { TxType } from './flow'
import LISTS from './profile/main/data/lists.json'
import { postById } from './posts'
import { REF } from './ref'
import { l, type L } from './rules'
export { SAMPLE_GOVS, DISTRICTS, BODIES } from './profile/places'
import { SAMPLE_GOVS, EN, DISTRICTS, TYPE_EN, MORE_EN, BODIES, LACKS } from './profile/places'
import { PROFILE } from './profile/id'
import { ZONED } from './profile/places'
export { ZONED }
export { seedPlaces } from './profile/sample/places'

// Where a service is given. Every place is chosen from a list and stored as an id, never typed.
// Governorate > health directorate > district > facility. The body a facility belongs to is a separate
// attribute with its own dated history, so moving it never rewrites what happened before.
// Real names come from data/reference.json and carry no operational data. Sample places are invented.
export const DAY = 86_400_000
export const rows = (x: string) => x.trim().split('\n').map((r) => r.split('|').map((y) => y.trim()))

/** Sample places first, then the 27 governorates. */
export const GOVS: { id: string; name: L }[] = [...SAMPLE_GOVS, ...Object.entries(PROFILE === 'main' ? LISTS.governorates : {} as Record<string, string>).map(([id, ar]) => ({ id, name: l(ar, EN[id]) }))]
export const isSample = (gov: string) => SAMPLE_GOVS.some((x) => x.id === gov)
export const govName = (id: string): L => GOVS.find((x) => x.id === id)!.name
/** One directorate in each governorate, so it is worked out and never asked for. */
export const directorate = (gov: string): L => l(`{directorate.a} الشئون الصحية ب${govName(gov).ar}`, `${govName(gov).en} health {directorate}`)

/** One stored level with two names: a medical zone in Cairo and Alexandria, a health district elsewhere. */
export const districtLabel = (gov: string): L => (ZONED.includes(gov) ? l('{zone}', '{zone}') : l('{district}', '{district}'))
export interface District { id: string; gov: string; name: L }
export const districtsOf = (gov: string): District[] => (isSample(gov) ? DISTRICTS.filter((x) => x.gov === gov) : (REF.now?.districts ?? []).filter((x) => x.gov === gov))
/** A real district id starts with its governorate: "asw.0". */
export const govOfDistrict = (id: string) => DISTRICTS.find((x) => x.id === id)?.gov ?? id.split('.')[0]
export const districtName = (id: string): L => [...DISTRICTS, ...(REF.now?.districts ?? [])].find((x) => x.id === id)?.name ?? govName(govOfDistrict(id))

/** Starting lists. Both can be extended from the master data screen. */
export interface Listed { id: string; name: L; only?: string[] }
/** The type list of the reference file, then the extra types an administrator can choose when adding a facility. */
export const FAC_TYPES: Listed[] = [...Object.entries(LISTS.facilityTypes).map(([id, ar]) => ({ id, name: l(ar, TYPE_EN[id]) })), ...LISTS.otherFacilityTypes.flatMap((ar, i) => (MORE_EN[i] ? [{ id: `x${i}`, name: l(ar, MORE_EN[i]) }] : []))]
/** What a type counts as when a service asks "which facilities give this?" */
export const kindOfType = (t: string) => (/^hospital|^institute$|^oncology/.test(t) ? 'hospital' : t === 'family-centre' ? 'center' : t)
/** Facilities of the three sectors have two parents: the sector for the work, the directorate for administration. */
export function parentsOf(body: string, gov: string): { technical: L; admin: L } | null {
  return ['curative', 'primary', 'preventive'].includes(body) ? { technical: BODIES.find((x) => x.id === body)!.name, admin: directorate(gov) } : null
}

export interface Affiliation { body: string; from: number; no?: string }
export interface Fac { id: string; name: L; type: string; gov: string; district: string; services: string[]; aff: Affiliation[] }
export interface Places { facs: Fac[]; facTypes: Listed[]; bodies: Listed[] }

/** The body a facility belonged to on that date. Every record, claim, letter and indicator asks with its own date. */
export function affiliationAt(f: Fac, ts: number): Affiliation {
  return f.aff.filter((x) => x.from <= ts).sort((a, b) => b.from - a.from)[0] ?? f.aff[0]
}
export const facOf = (s: { facs: Fac[] }, id?: string): Fac | undefined => s.facs.find((x) => x.id === id)
const listed = (xs: Listed[], id: string): L => xs.find((x) => x.id === id)?.name ?? l(id, id)
export const bodyName = (s: Pick<Places, 'bodies'>, id: string) => listed(s.bodies, id)
export const typeName = (s: Pick<Places, 'facTypes'>, id: string) => listed(s.facTypes, id)
/** "Governorate › district › facility · affiliation", true on the given date. `body` is used by open items that have moved. */
export function crumb(s: Places, id: string | undefined, ts: number, body?: string): L | null {
  const f = facOf(s, id)
  if (!f) return null
  const b = bodyName(s, body ?? affiliationAt(f, ts).body), g = govName(f.gov), z = districtName(f.district)
  return l(`${g.ar} › ${z.ar} › ${f.name.ar} · ${b.ar}`, `${g.en} › ${z.en} › ${f.name.en} · ${b.en}`)
}

/** Facility types that give this service: set on services added as data, read from the route for the first catalogue. */
const CARE_AT: Record<string, string> = { w_citizen: 'visit' }
/** Answered from afar, so nobody is asked for a place. */
const AFAR = ['m39', 'm75']
/** About any place the person went to. */
const ANYWHERE = ['m33']
export function offersOf(type: TxType): string[] | null {
  if (type.offers) return type.offers
  if (type.side !== 'patient') return null
  const who = type.steps.map((x) => x.role)
  if (ANYWHERE.includes(type.id)) return null
  if (who.includes('hospital')) return ['hospital']
  if (who.includes('unit')) return ['unit', 'office', 'center']
  // Work written as posts: the first post that sits in a facility says where the person goes.
  const seat = who.map(seatOfRole).find((x) => x === 'hosp' || x === 'unit')
  return seat === 'hosp' ? ['hospital'] : seat ? ['unit', 'office', 'center'] : null
}
const seatOfRole = (r: string) => (r.startsWith('p_') ? postById(r.slice(2))?.seat : undefined)
/** A request that no place has to be chosen for: it is answered from afar or by a department. */
export const placeless = (type: TxType): boolean => AFAR.includes(type.id) || (offersOf(type) === null && !ANYWHERE.includes(type.id))
export function gives(f: Fac, type: TxType): boolean { if (LACKS[f.id]?.includes(type.id)) return false; const x = offersOf(type); return (!x || x.includes(f.type) || x.includes(kindOfType(f.type))) && (type.side !== 'patient' || f.services.includes(CARE_AT[type.group] ?? type.group)) }
/** The closest facility that gives the service: the person's own, then the same district, then the same governorate. */
export function nearest(facs: Fac[], home: string | undefined, type: TxType): Fac | undefined {
  const h = facs.find((x) => x.id === home), far = (f: Fac) => (f.id === h?.id ? 0 : f.district === h?.district ? 1 : f.gov === h?.gov ? 2 : 3)
  return facs.filter((f) => gives(f, type)).sort((a, b) => far(a) - far(b))[0] ?? h
}

/** Facilities of a governorate counted under the body each had on that date. */
export function facsByBody(facs: Fac[], gov: string, ts: number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const f of facs) if (f.gov === gov) { const b = affiliationAt(f, ts).body; out[b] = (out[b] ?? 0) + 1 }
  return out
}
