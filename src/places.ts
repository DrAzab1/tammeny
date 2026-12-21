import type { TxType } from './flow'
import { l, type L } from './rules'

// Where a service is given. Every place is chosen from a list and stored as an id, never typed.
// Governorate > health directorate > district > facility. The body a facility belongs to is a separate
// attribute with its own dated history, so moving it never rewrites what happened before.
// Facilities, districts and dates are illustrative.
const DAY = 86_400_000
const rows = (x: string) => x.trim().split('\n').map((r) => r.split('|').map((y) => y.trim()))

export const GOVS: { id: string; name: L }[] = rows(`
alx | الإسكندرية | Alexandria
asw | أسوان | Aswan
ast | أسيوط | Assiut
ism | الإسماعيلية | Ismailia
lxr | الأقصر | Luxor
red | البحر الأحمر | Red Sea
beh | البحيرة | Beheira
giz | الجيزة | Giza
dak | الدقهلية | Dakahlia
suz | السويس | Suez
shr | الشرقية | Sharqia
ghr | الغربية | Gharbia
fay | الفيوم | Faiyum
cai | القاهرة | Cairo
qal | القليوبية | Qalyubia
mnf | المنوفية | Menoufia
mny | المنيا | Minya
nvl | الوادي الجديد | New Valley
bns | بني سويف | Beni Suef
pts | بورسعيد | Port Said
ssn | جنوب سيناء | South Sinai
dam | دمياط | Damietta
shg | سوهاج | Sohag
nsn | شمال سيناء | North Sinai
qna | قنا | Qena
kfs | كفر الشيخ | Kafr El Sheikh
mat | مطروح | Matrouh`).map(([id, ar, en]) => ({ id, name: l(ar, en) }))
export const govName = (id: string): L => GOVS.find((x) => x.id === id)!.name
/** One directorate in each governorate, so it is worked out and never asked for. */
export const directorate = (gov: string): L => l(`مديرية الشئون الصحية ب${govName(gov).ar}`, `${govName(gov).en} health directorate`)

/** One stored level with two names: a medical zone in Cairo and Alexandria, a health district elsewhere. */
export const districtLabel = (gov: string): L => (gov === 'cai' || gov === 'alx' ? l('المنطقة الطبية', 'Medical zone') : l('الإدارة الصحية', 'Health district'))
export interface District { id: string; gov: string; name: L }
const NAMED: District[] = rows(`
min | mny | المنيا | Minya
mlw | mny | ملوي | Mallawi
drm | mny | دير مواس | Deir Mawas
psd | pts | بورسعيد | Port Said
psf | pts | بورفؤاد | Port Fouad`).map(([id, gov, ar, en]) => ({ id, gov, name: l(ar, en) }))
export const DISTRICTS: District[] = [...NAMED, ...GOVS.filter((g) => !NAMED.some((x) => x.gov === g.id)).map((g) => ({ id: `${g.id}-1`, gov: g.id, name: g.id === 'cai' || g.id === 'alx' ? l('منطقة طبية توضيحية 1', 'Sample medical zone 1') : l('إدارة صحية توضيحية 1', 'Sample health district 1') }))]
export const districtName = (id: string): L => DISTRICTS.find((x) => x.id === id)!.name

/** Starting lists. Both can be extended from the master data screen. */
export interface Listed { id: string; name: L; only?: string[] }
export const FAC_TYPES: Listed[] = rows(`
hospital | مستشفى | Hospital
center | مركز طبي | Medical centre
unit | وحدة صحية | Health unit
office | مكتب صحة | Health office`).map(([id, ar, en]) => ({ id, name: l(ar, en) }))
/** The bodies a facility can belong to. Each one is also a party in Correspondence, under the same id. */
export const BODIES: Listed[] = [
  ...rows(`
curative | قطاع الطب العلاجي (المديرية) | Curative medicine sector (directorate)
primary | قطاع الرعاية الصحية الأولية (المديرية) | Primary health care sector (directorate)
smc | أمانة المراكز الطبية المتخصصة | Secretariat of specialised medical centres
mental | الأمانة العامة للصحة النفسية | General secretariat of mental health
hio | الهيئة العامة للتأمين الصحي | Health Insurance Organisation
gothi | الهيئة العامة للمستشفيات والمعاهد التعليمية | Teaching hospitals and institutes organisation
cco | المؤسسة العلاجية | Curative care organisation`).map(([id, ar, en]) => ({ id, name: l(ar, en) })),
  // Only where universal health insurance has started. To be confirmed before any real use.
  { id: 'eha', name: l('هيئة الرعاية الصحية', 'Healthcare Authority'), only: ['pts', 'ism', 'suz', 'lxr', 'asw', 'ssn'] },
]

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
export function gives(f: Fac, type: TxType): boolean { const x = offersOf(type); return (!x || x.includes(f.type)) && (type.side !== 'patient' || f.services.includes(type.group)) }
/** The closest facility that gives the service: the person's own, then the same district, then the same governorate. */
export function nearest(facs: Fac[], home: string | undefined, type: TxType): Fac | undefined {
  const h = facs.find((x) => x.id === home), far = (f: Fac) => (f.id === h?.id ? 0 : f.district === h?.district ? 1 : f.gov === h?.gov ? 2 : 3)
  return facs.filter((f) => gives(f, type)).sort((a, b) => far(a) - far(b))[0] ?? h
}

export function seedPlaces(now: number): Places {
  const start = now - 3000 * DAY, all = ['visit', 'test', 'med', 'family', 'money', 'paper', 'prevent', 'support', 'voice'], office = ['family', 'paper', 'prevent', 'voice']
  const f = (id: string, ar: string, en: string, type: string, district: string, body: string, then?: Affiliation): Fac =>
    ({ id, name: l(ar, en), type, gov: DISTRICTS.find((x) => x.id === district)!.gov, district, services: type === 'office' ? office : all, aff: [{ body, from: start }, ...(then ? [then] : [])] })
  const joined = { body: 'eha', from: now - 200 * DAY, no: '112/2026 (توضيحي)' }
  return {
    facTypes: FAC_TYPES, bodies: BODIES,
    facs: [
      f('min', 'مستشفى المنيا', 'Minya Hospital', 'hospital', 'min', 'curative'),
      f('mal', 'مستشفى ملوي', 'Mallawi Hospital', 'hospital', 'mlw', 'curative'),
      f('dei', 'مستشفى دير مواس', 'Deir Mawas Hospital', 'hospital', 'drm', 'curative'),
      f('tun', 'وحدة تونا الجبل', 'Tuna El-Gebel unit', 'unit', 'mlw', 'primary'),
      f('ash', 'وحدة الأشمونين', 'Al-Ashmunein unit', 'unit', 'mlw', 'primary'),
      f('del', 'وحدة دلجا', 'Delga unit', 'unit', 'drm', 'primary'),
      f('mlo', 'مكتب صحة ملوي', 'Mallawi health office', 'office', 'mlw', 'primary'),
      f('pss', 'مستشفى بورسعيد', 'Port Said Hospital', 'hospital', 'psd', 'curative', joined),
      f('psu', 'وحدة بورفؤاد', 'Port Fouad unit', 'unit', 'psf', 'primary', joined),
      f('a', 'مستشفى (أ) العام', 'General hospital (A)', 'hospital', 'cai-1', 'gothi'),
      f('b', 'مستشفى (ب) المركزي', 'Central hospital (B)', 'hospital', 'cai-1', 'cco'),
      f('c', 'مركز طب الأسرة (ج)', 'Family health centre (C)', 'center', 'cai-1', 'smc'),
      f('ax1', 'مستشفى توضيحي 1 · الإسكندرية', 'Sample hospital 1 · Alexandria', 'hospital', 'alx-1', 'hio'),
      f('ax2', 'مستشفى توضيحي 2 للصحة النفسية · الإسكندرية', 'Sample mental health hospital 2 · Alexandria', 'hospital', 'alx-1', 'mental'),
    ],
  }
}
/** Facilities of a governorate counted under the body each had on that date. */
export function facsByBody(facs: Fac[], gov: string, ts: number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const f of facs) if (f.gov === gov) { const b = affiliationAt(f, ts).body; out[b] = (out[b] ?? 0) + 1 }
  return out
}
