import type { District, Listed } from '../../places'
import LISTS from './data/lists.json'
import { dep, sectorName } from '../../org'
import { l, type L } from '../../rules'
const rows = (x: string) => x.trim().split('\n').map((r) => r.split('|').map((y) => y.trim()))
/** Areas whose districts are called medical zones. */
export const ZONED = ['cai', 'alx']

// Areas, districts, kinds of facility and the bodies they belong to.
/** Invented places. Every story, claim, shortage, letter and sample patient lives here, never in a real place. */
export const SAMPLE_GOVS: { id: string; name: L }[] = [{ id: 'dma', name: l('{governorate.a} توضيحية', 'Sample {governorate}') }, { id: 'dmb', name: l('{governorate.a} توضيحية ثانية', 'Second sample {governorate}') }]
export const EN: Record<string, string> = {"alx": "Alexandria", "asw": "Aswan", "ast": "Assiut", "ism": "Ismailia", "lxr": "Luxor", "red": "Red Sea", "beh": "Beheira", "giz": "Giza", "dak": "Dakahlia", "suz": "Suez", "shr": "Sharqia", "ghr": "Gharbia", "fay": "Faiyum", "cai": "Cairo", "qal": "Qalyubia", "mnf": "Menoufia", "mny": "Minya", "nvl": "New Valley", "bns": "Beni Suef", "pts": "Port Said", "ssn": "South Sinai", "dam": "Damietta", "shg": "Sohag", "nsn": "North Sinai", "qna": "Qena", "kfs": "Kafr El Sheikh", "mat": "Matrouh"}
/** Districts of the sample governorates. Real districts are read from the reference list when a place list opens. */
export const DISTRICTS: District[] = rows(`
a1 | dma | إدارة صحية توضيحية | Sample health district
a2 | dma | إدارة صحية توضيحية ثانية | Second sample health district
a3 | dma | إدارة صحية توضيحية ثالثة | Third sample health district
b1 | dmb | إدارة صحية توضيحية رابعة | Fourth sample health district
b2 | dmb | إدارة صحية توضيحية خامسة | Fifth sample health district`).map(([id, gov, ar, en]) => ({ id, gov, name: l(ar, en) }))
export const TYPE_EN: Record<string, string> = {"hospital": "Hospital", "hospital-general": "General hospital", "hospital-central": "Central hospital", "hospital-fever": "Fever hospital", "hospital-chest": "Chest hospital", "hospital-eye": "Eye hospital", "hospital-women": "Women’s and maternity hospital", "hospital-children": "Children’s hospital", "hospital-skin": "Skin hospital", "hospital-urology": "Urology hospital", "hospital-neuro": "Neurology and neurosurgery hospital", "hospital-emergency": "Emergency hospital", "hospital-university": "University hospital", "hospital-specialty": "Specialised hospital", "hospital-day": "Day surgery hospital", "hospital-mental": "Mental health hospital", "hospital-teaching": "Teaching hospital", "oncology-centre": "Oncology centre", "institute": "Teaching and research institute", "unit": "Family medicine unit", "family-centre": "Family medicine centre", "office": "Health office"}
export const MORE_EN = ["", "", "Urban health centre", "Maternal and child care centre", "Polyclinic", "Medical point", "Mobile clinic", "", "Joint laboratory", "Public health and food laboratory", "Quarantine centre (air, sea, land, river)", "Travellers’ vaccination centre", "Endemic disease clinic", "Leprosy clinic", "Chest dispensary", "Skin and venereal clinic", "General medical council", "Branch medical council", "Elderly care centre", "Dialysis centre", "Regional blood bank", "National blood transfusion centre", "Ambulance point", "Ambulance unit", "Ambulance centre (branch)", "Health insurance polyclinic", "Health insurance students’ clinic", "Health insurance medical zone", "Health insurance branch", "Nursing institute", "Technical health institute", "Family planning training centre", "Medical supply and stock control"]
/** The bodies a facility can belong to. Each one is also a party in Correspondence, under the same id. Sectors and secretariats are named by the approved structure. */
export const BODIES: Listed[] = [
  { id: 'curative', name: sectorName(1) }, { id: 'primary', name: sectorName(3) }, { id: 'preventive', name: sectorName(2) }, { id: 'smc', name: dep(9) }, { id: 'mental', name: dep(10) },
  { id: 'hio', name: l(LISTS.bodies.hio, 'Health Insurance Organisation') }, { id: 'gothi', name: l(LISTS.bodies.gothi, 'Teaching hospitals and institutes organisation') }, { id: 'cco', name: l(LISTS.bodies.cco, 'Curative care organisation') },
  // Only where universal health insurance has started. To be confirmed before any real use.
  { id: 'eha', name: l(LISTS.bodies.eha, 'Healthcare Authority'), only: ['dmb', 'pts', 'ism', 'suz', 'lxr', 'asw', 'ssn'] },
  { id: 'univ', name: l(LISTS.bodies.univ, 'Supreme Council of Universities') },
]
/** Sample units without a clinic for the service, so the closest unit is not always the answer. */
export const LACKS: Record<string, string[]> = { ash: ['dental'], psu: ['dental'] }
/** The approximate centre of the sample visiting area. */
export const VILLAGE = { lat: 27.77, lon: 30.74 }
