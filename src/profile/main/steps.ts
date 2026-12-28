import { dep, NODES, sectorName } from '../../org'
import { POSTS } from '../posts'
import { l, type L } from '../../rules'
import { BODY_DEFS, BODY_POSTS, PRIV_POSTS } from './bodies'
import { BODY_ROLE_NAMES } from './bodywork'

// Demo data and settings used by flow.ts.
const R = l
const OWN = {
  citizen: R('المواطن', 'Citizen'), emp: R('موظف الإدارة الطالبة', 'Requesting employee'), head: R('مدير الإدارة', 'Department head'), sector: R('رئيس {sector} المختص', '{Sector} head'), minister: dep(6),
  budget: dep(100), buy: dep(101), tech: R('اللجنة الفنية', 'Technical committee'), store: R('المخازن', 'Stores'), pay: R('الحسابات والصرف', 'Accounts and payment'), legal: dep(29),
  hr: dep(27), it: dep(24), gov: R('لجنة الحوكمة (مقترحة)', 'Governance committee (proposed)'), audit: dep(28),
  governor: R('{governor}', '{Governor}'), pcare: R('إدارة العلاج الحر {directorate.by}', 'Private care department, {directorate}'),
  unit: R('الوحدة الصحية', 'Health unit'), hospital: R('المستشفى', 'Hospital'), pharm: R('الصيدلية', 'Pharmacy'), insurer: R('التأمين الصحي', 'Health insurance'), council: dep(57), fund: dep(102),
  license: dep(42), prevent: dep(2), quality: dep(12), takleef: dep(94), profs: R(`رئيس ${sectorName(4).ar}`, `Head of the ${sectorName(4).en}`),
  master: R('وحدة البيانات الأساسية (مقترحة)', 'Master data unit (proposed)'),
} as const
/** Each post of a body around the Ministry is a part of its own, so nobody there decides twice. */
export type Role = keyof typeof OWN | `b_${string}` | `d_${string}` | `p_${string}`
const SHORT = Object.fromEntries(BODY_DEFS.map((b) => [b.id, b]))
export const ROLES: Record<Role, L> = { ...OWN, ...Object.fromEntries(NODES.map((n) => [`d_${n.n}`, n.name])), ...Object.fromEntries(POSTS.filter((p) => !p.at).map((p) => [`p_${p.id}`, p.name])), ...Object.fromEntries(BODY_ROLE_NAMES().map(([r, b]) => { const n = r.startsWith('b_h_') ? SHORT[b].head : [...BODY_POSTS, ...PRIV_POSTS].find((p) => `b_${p.id}` === r)!.name; return [r, b === 'priv' ? n : l(`${n.ar} · ${SHORT[b].short.ar}`, `${n.en}, ${SHORT[b].short.en}`)] })) }
