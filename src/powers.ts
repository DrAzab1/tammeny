import { nodeOf } from './org'
import { leadOf, limitOf, parse } from './people'
import { l, type L } from './rules'

// What each level of the Ministry may do. The reducer, the menus and the page of levels all read this one table.
// The figures and the rights are our proposal, for the Ministry to review.
export type LevelId = 'minister' | 'aide' | 'sector' | 'central' | 'general' | 'unit' | 'dir' | 'dep' | 'dist' | 'fac' | 'ward' | 'staff'
export interface Rights {
  name: L; sees: L
  /** Signs the unit's letters and approves requests, up to a limit. */
  sign: boolean
  circ: L | null
  /** Issues directives to the units below. */
  order: boolean
  plan: 'ok' | 'do' | 'see' | null
  /** Opens the national map, the priorities and the overview. */
  map: boolean
  /** Decides placements, or only asks for them. */
  people: 'ok' | 'ask' | null
  /** Gives a written delegation. */
  give: boolean
  like: string
}
const R = (name: L, sees: L, like: string, x: Partial<Rights> = {}): Rights => ({ name, sees, like, sign: false, circ: null, order: false, plan: null, map: false, people: null, give: false, ...x })
export const LEVELS: Record<LevelId, Rights> = {
  minister: R(l('الوزير', 'The Minister'), l('كل القطاعات والمحافظات', 'All sectors and governorates'), 'minister@top', { sign: true, circ: l('الوزارة كلها', 'The whole Ministry'), order: true, plan: 'ok', map: true, people: 'ok', give: true }),
  aide: R(l('نواب ومساعدو ومعاونو ومستشارو الوزير', 'Deputies, assistants, aides and advisors'), l('الملفات المسندة إليهم', 'The files assigned to them'), 'advisor@top', { plan: 'see', map: true }),
  sector: R(l('رئيس قطاع', 'Head of sector'), l('القطاع وكل ما يتبعه', 'The sector and all below it'), 'head@n1', { sign: true, circ: l('القطاع وما يتبعه', 'The sector and below'), order: true, plan: 'do', map: true, people: 'ok', give: true }),
  central: R(l('رئيس إدارة مركزية', 'Head of central administration'), l('الإدارة المركزية وما يتبعها', 'The administration and all below it'), 'head@n13', { sign: true, circ: l('الإدارة المركزية وما يتبعها', 'The administration and below'), order: true, plan: 'do', map: true, people: 'ok', give: true }),
  general: R(l('مدير عام', 'Director general'), l('الإدارة العامة وإداراتها', 'The general department and its units'), 'head@n57', { sign: true, order: true, plan: 'do', people: 'ok' }),
  unit: R(l('مدير إدارة بالديوان', 'Department manager at headquarters'), l('إدارته فقط', 'The department only'), 'head@n112', { sign: true, plan: 'see', people: 'ask' }),
  dir: R(l('مدير مديرية أو رئيس هيئة', 'Directorate director or authority head'), l('منشآت المحافظة أو الهيئة', 'Facilities of the governorate or authority'), 'under@gov:dma', { sign: true, circ: l('المديرية وما يتبعها', 'The directorate and below'), order: true, plan: 'see', map: true, people: 'ok', give: true }),
  dep: R(l('وكلاء المديرية ومديرو إداراتها', 'Directorate deputies and managers'), l('مجاله داخل المحافظة', 'The field, within the governorate'), 'depcare@gov:dma', { people: 'ok' }),
  dist: R(l('مدير إدارة صحية', 'Health district manager'), l('وحدات ومراكز الإدارة', 'Units and centres of the district'), 'dhead@ds:a1', { sign: true, order: true, people: 'ask' }),
  fac: R(l('مدير مستشفى أو وحدة', 'Hospital or unit manager'), l('مؤشرات المنشأة، دون ملفات المرضى', 'Facility indicators, not patient records'), 'hhead@f:mal', { sign: true, circ: l('المنشأة', 'The facility'), people: 'ask' }),
  ward: R(l('رئيس قسم أو مشرف', 'Department head or supervisor'), l('قسمه وفريقه', 'The department and its team'), 'ward@f:mal/obgyn'),
  staff: R(l('العاملون', 'Staff'), l('ما أُحيل إليه فقط', 'Only what is assigned to them'), 'spec@n100'),
}
const BY_POST: Record<string, LevelId> = { minister: 'minister', vice: 'aide', assistant: 'aide', aide: 'aide', advisor: 'aide', bodyhead: 'dir', under: 'dir', depcare: 'dep', depprev: 'dep', dprim: 'dep', dpharm: 'dep', dnurse: 'dep', dhr: 'dep', dhead: 'dist', hhead: 'fac', uhead: 'fac', hdep: 'ward', ward: 'ward', matron: 'ward', charge: 'ward' }
export function levelOfUser(id: string): LevelId {
  if (id.startsWith('pt:')) return 'staff'
  const { post, place } = parse(id)
  return post.id === 'head' ? nodeOf(+place.slice(1)).level : BY_POST[post.id] ?? 'staff'
}
export const rightsOf = (id: string): Rights => LEVELS[levelOfUser(id)]
export const moneyOf = (k: LevelId) => limitOf(LEVELS[k].like)
/** The Minister's office works for the Minister, so both sign from the same box. */
export const heads = (id: string, place: string) => id === leadOf(place) || (place === 'top' && id === 'head@n6')
