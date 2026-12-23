import type { TxType } from './flow'
import LISTS from './data/lists.json'
import { dep, sectorName } from './org'
import { REF } from './ref'
import { l, type L } from './rules'

// Where a service is given. Every place is chosen from a list and stored as an id, never typed.
// Governorate > health directorate > district > facility. The body a facility belongs to is a separate
// attribute with its own dated history, so moving it never rewrites what happened before.
// Real names come from data/reference.json and carry no operational data. Sample places are invented.
const DAY = 86_400_000
const rows = (x: string) => x.trim().split('\n').map((r) => r.split('|').map((y) => y.trim()))

/** Invented places. Every story, claim, shortage, letter and sample patient lives here, never in a real place. */
export const SAMPLE_GOVS: { id: string; name: L }[] = [{ id: 'dma', name: l('محافظة توضيحية', 'Sample governorate') }, { id: 'dmb', name: l('محافظة توضيحية ثانية', 'Second sample governorate') }]
const EN: Record<string, string> = {"alx": "Alexandria", "asw": "Aswan", "ast": "Assiut", "ism": "Ismailia", "lxr": "Luxor", "red": "Red Sea", "beh": "Beheira", "giz": "Giza", "dak": "Dakahlia", "suz": "Suez", "shr": "Sharqia", "ghr": "Gharbia", "fay": "Faiyum", "cai": "Cairo", "qal": "Qalyubia", "mnf": "Menoufia", "mny": "Minya", "nvl": "New Valley", "bns": "Beni Suef", "pts": "Port Said", "ssn": "South Sinai", "dam": "Damietta", "shg": "Sohag", "nsn": "North Sinai", "qna": "Qena", "kfs": "Kafr El Sheikh", "mat": "Matrouh"}
/** Sample places first, then the 27 governorates. */
export const GOVS: { id: string; name: L }[] = [...SAMPLE_GOVS, ...Object.entries(LISTS.governorates).map(([id, ar]) => ({ id, name: l(ar, EN[id]) }))]
export const isSample = (gov: string) => SAMPLE_GOVS.some((x) => x.id === gov)
export const govName = (id: string): L => GOVS.find((x) => x.id === id)!.name
/** One directorate in each governorate, so it is worked out and never asked for. */
export const directorate = (gov: string): L => l(`مديرية الشئون الصحية ب${govName(gov).ar}`, `${govName(gov).en} health directorate`)

/** One stored level with two names: a medical zone in Cairo and Alexandria, a health district elsewhere. */
export const districtLabel = (gov: string): L => (gov === 'cai' || gov === 'alx' ? l('المنطقة الطبية', 'Medical zone') : l('الإدارة الصحية', 'Health district'))
export interface District { id: string; gov: string; name: L }
/** Districts of the sample governorates. Real districts are read from the reference list when a place list opens. */
export const DISTRICTS: District[] = rows(`
a1 | dma | إدارة صحية توضيحية | Sample health district
a2 | dma | إدارة صحية توضيحية ثانية | Second sample health district
a3 | dma | إدارة صحية توضيحية ثالثة | Third sample health district
b1 | dmb | إدارة صحية توضيحية رابعة | Fourth sample health district
b2 | dmb | إدارة صحية توضيحية خامسة | Fifth sample health district`).map(([id, gov, ar, en]) => ({ id, gov, name: l(ar, en) }))
export const districtsOf = (gov: string): District[] => (isSample(gov) ? DISTRICTS.filter((x) => x.gov === gov) : (REF.now?.districts ?? []).filter((x) => x.gov === gov))
/** A real district id starts with its governorate: "asw.0". */
export const govOfDistrict = (id: string) => DISTRICTS.find((x) => x.id === id)?.gov ?? id.split('.')[0]
export const districtName = (id: string): L => [...DISTRICTS, ...(REF.now?.districts ?? [])].find((x) => x.id === id)?.name ?? govName(govOfDistrict(id))

/** Starting lists. Both can be extended from the master data screen. */
export interface Listed { id: string; name: L; only?: string[] }
const TYPE_EN: Record<string, string> = {"hospital": "Hospital", "hospital-general": "General hospital", "hospital-central": "Central hospital", "hospital-fever": "Fever hospital", "hospital-chest": "Chest hospital", "hospital-eye": "Eye hospital", "hospital-women": "Women’s and maternity hospital", "hospital-children": "Children’s hospital", "hospital-skin": "Skin hospital", "hospital-urology": "Urology hospital", "hospital-neuro": "Neurology and neurosurgery hospital", "hospital-emergency": "Emergency hospital", "hospital-university": "University hospital", "hospital-specialty": "Specialised hospital", "hospital-day": "Day surgery hospital", "hospital-mental": "Mental health hospital", "hospital-teaching": "Teaching hospital", "oncology-centre": "Oncology centre", "institute": "Teaching and research institute", "unit": "Family medicine unit", "family-centre": "Family medicine centre", "office": "Health office"}
const MORE_EN = ["", "", "Urban health centre", "Maternal and child care centre", "Polyclinic", "Medical point", "Mobile clinic", "", "Joint laboratory", "Public health and food laboratory", "Quarantine centre (air, sea, land, river)", "Travellers’ vaccination centre", "Endemic disease clinic", "Leprosy clinic", "Chest dispensary", "Skin and venereal clinic", "General medical council", "Branch medical council", "Elderly care centre", "Dialysis centre", "Regional blood bank", "National blood transfusion centre", "Ambulance point", "Ambulance unit", "Ambulance centre (branch)", "Health insurance polyclinic", "Health insurance students’ clinic", "Health insurance medical zone", "Health insurance branch", "Nursing institute", "Technical health institute", "Family planning training centre", "Medical supply and stock control"]
/** The type list of the reference file, then the extra types an administrator can choose when adding a facility. */
export const FAC_TYPES: Listed[] = [...Object.entries(LISTS.facilityTypes).map(([id, ar]) => ({ id, name: l(ar, TYPE_EN[id]) })), ...LISTS.otherFacilityTypes.flatMap((ar, i) => (MORE_EN[i] ? [{ id: `x${i}`, name: l(ar, MORE_EN[i]) }] : []))]
/** What a type counts as when a service asks "which facilities give this?" */
export const kindOfType = (t: string) => (/^hospital|^institute$|^oncology/.test(t) ? 'hospital' : t === 'family-centre' ? 'center' : t)
/** The bodies a facility can belong to. Each one is also a party in Correspondence, under the same id. Sectors and secretariats are named by the approved structure. */
export const BODIES: Listed[] = [
  { id: 'curative', name: sectorName(1) }, { id: 'primary', name: sectorName(3) }, { id: 'preventive', name: sectorName(2) }, { id: 'smc', name: dep(9) }, { id: 'mental', name: dep(10) },
  { id: 'hio', name: l(LISTS.bodies.hio, 'Health Insurance Organisation') }, { id: 'gothi', name: l(LISTS.bodies.gothi, 'Teaching hospitals and institutes organisation') }, { id: 'cco', name: l(LISTS.bodies.cco, 'Curative care organisation') },
  // Only where universal health insurance has started. To be confirmed before any real use.
  { id: 'eha', name: l(LISTS.bodies.eha, 'Healthcare Authority'), only: ['dmb', 'pts', 'ism', 'suz', 'lxr', 'asw', 'ssn'] },
  { id: 'univ', name: l(LISTS.bodies.univ, 'Supreme Council of Universities') },
]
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
export function offersOf(type: TxType): string[] | null {
  if (type.offers) return type.offers
  if (type.side !== 'patient') return null
  const who = new Set(type.steps.map((x) => x.role))
  return who.has('hospital') ? ['hospital', 'center'] : who.has('unit') ? ['unit', 'office', 'center'] : null
}
/** Sample units without a clinic for the service, so the closest unit is not always the answer. */
const LACKS: Record<string, string[]> = { ash: ['dental'], psu: ['dental'] }
export function gives(f: Fac, type: TxType): boolean { if (LACKS[f.id]?.includes(type.id)) return false; const x = offersOf(type); return (!x || x.includes(f.type) || x.includes(kindOfType(f.type))) && (type.side !== 'patient' || f.services.includes(type.group)) }
/** The closest facility that gives the service: the person's own, then the same district, then the same governorate. */
export function nearest(facs: Fac[], home: string | undefined, type: TxType): Fac | undefined {
  const h = facs.find((x) => x.id === home), far = (f: Fac) => (f.id === h?.id ? 0 : f.district === h?.district ? 1 : f.gov === h?.gov ? 2 : 3)
  return facs.filter((f) => gives(f, type)).sort((a, b) => far(a) - far(b))[0] ?? h
}

export function seedPlaces(now: number): Places {
  const start = now - 3000 * DAY, all = ['visit', 'test', 'med', 'family', 'money', 'paper', 'prevent', 'support', 'voice'], office = ['family', 'paper', 'prevent', 'voice']
  const f = (id: string, ar: string, en: string, type: string, district: string, body: string, then?: Affiliation): Fac =>
    ({ id, name: l(ar, en), type, gov: govOfDistrict(district), district, services: type === 'office' ? office : all, aff: [{ body, from: start }, ...(then ? [then] : [])] })
  const joined = { body: 'eha', from: now - 200 * DAY, no: '112/2026 (توضيحي)' }
  return {
    facTypes: FAC_TYPES, bodies: BODIES,
    facs: [
      f('mal', 'مستشفى الأمل التوضيحي', 'Al-Amal Sample Hospital', 'hospital-general', 'a1', 'curative'),
      f('min', 'مستشفى الشفاء التوضيحي', 'Al-Shifa Sample Hospital', 'hospital-general', 'a3', 'curative'),
      f('dei', 'مستشفى الرجاء التوضيحي', 'Al-Ragaa Sample Hospital', 'hospital-central', 'a2', 'curative'),
      f('tun', 'وحدة النور التوضيحية', 'Al-Nour sample unit', 'unit', 'a1', 'primary'),
      f('ash', 'وحدة الزهور التوضيحية', 'Al-Zohour sample unit', 'unit', 'a1', 'primary'),
      f('del', 'وحدة الوادي التوضيحية', 'Al-Wadi sample unit', 'unit', 'a2', 'primary'),
      f('mlo', 'مكتب صحة توضيحي', 'Sample health office', 'office', 'a1', 'preventive'),
      f('pss', 'مستشفى البحر التوضيحي', 'Al-Bahr Sample Hospital', 'hospital-general', 'b1', 'curative', joined),
      f('psu', 'وحدة الشاطئ التوضيحية', 'Al-Shatea sample unit', 'unit', 'b2', 'primary', joined),
      f('a', 'مستشفى (أ) التوضيحي', 'Sample hospital (A)', 'hospital-teaching', 'b1', 'gothi'),
      f('b', 'مستشفى (ب) التوضيحي', 'Sample hospital (B)', 'hospital', 'b1', 'cco'),
      f('c', 'مركز طب أسرة (ج) التوضيحي', 'Sample family medicine centre (C)', 'family-centre', 'b2', 'smc'),
      f('ax1', 'مستشفى الميناء التوضيحي', 'Al-Mina Sample Hospital', 'hospital', 'b2', 'hio'),
      f('ax2', 'مستشفى الهدوء التوضيحي للصحة النفسية', 'Al-Hodoo Sample Mental Health Hospital', 'hospital-mental', 'b2', 'mental'),
    ],
  }
}
/** Facilities of a governorate counted under the body each had on that date. */
export function facsByBody(facs: Fac[], gov: string, ts: number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const f of facs) if (f.gov === gov) { const b = affiliationAt(f, ts).body; out[b] = (out[b] ?? 0) + 1 }
  return out
}
