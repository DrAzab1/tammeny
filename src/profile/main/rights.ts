import type { LevelId, Rights } from '../../powers'
import { l, type L } from '../../rules'

// What each level may do. Proposed values.
export const R = (name: L, sees: L, like: string, x: Partial<Rights> = {}): Rights => ({ name, sees, like, sign: false, circ: null, order: false, plan: null, map: false, people: null, give: false, ...x })
export const LEVELS: Record<LevelId, Rights> = {
  minister: R(l('{leader}', '{Leader}'), l('كل {sectors} و{governorates}', 'All {sectors} and {governorates}'), 'minister@top', { sign: true, circ: l('{ministry} كلها', 'The whole {ministry.a}'), order: true, plan: 'ok', map: true, people: 'ok', give: true }),
  aide: R(l('نواب ومساعدو ومعاونو ومستشارو {leader}', 'Deputies, assistants, aides and advisors'), l('الملفات المسندة إليهم', 'The files assigned to them'), 'advisor@top', { plan: 'see', map: true }),
  sector: R(l('رئيس {sector.a}', 'Head of {sector}'), l('{sector} وكل ما يتبعه', 'The {sector} and all below it'), 'head@n1', { sign: true, circ: l('{sector} وما يتبعه', 'The {sector} and below'), order: true, plan: 'do', map: true, people: 'ok', give: true }),
  central: R(l('رئيس إدارة مركزية', 'Head of central administration'), l('الإدارة المركزية وما يتبعها', 'The administration and all below it'), 'head@n13', { sign: true, circ: l('الإدارة المركزية وما يتبعها', 'The administration and below'), order: true, plan: 'do', map: true, people: 'ok', give: true }),
  general: R(l('مدير عام', 'Director general'), l('الإدارة العامة وإداراتها', 'The general department and its units'), 'head@n57', { sign: true, order: true, plan: 'do', people: 'ok' }),
  unit: R(l('مدير إدارة بالديوان', 'Department manager at headquarters'), l('إدارته فقط', 'The department only'), 'head@n112', { sign: true, plan: 'see', people: 'ask' }),
  dir: R(l('مدير {directorate.a} أو رئيس هيئة', '{Directorate} director or authority head'), l('منشآت {governorate} أو الهيئة', 'Facilities of the {governorate} or authority'), 'under@gov:dma', { sign: true, circ: l('{directorate} وما يتبعها', 'The {directorate} and below'), order: true, plan: 'see', map: true, people: 'ok', give: true }),
  governor: R(l('{governor}', '{Governor}'), l('تراخيص المنشآت {governorate.by}', 'Facility licences in the {governorate}'), 'governor@gov:dma', { sign: true }),
  dep: R(l('وكلاء {directorate} ومديرو إداراتها', '{Directorate} deputies and managers'), l('مجاله داخل {governorate}', 'The field, within the {governorate}'), 'depcare@gov:dma', { people: 'ok' }),
  dist: R(l('مدير إدارة صحية', 'Health district manager'), l('وحدات ومراكز الإدارة', 'Units and centres of the district'), 'dhead@ds:a1', { sign: true, order: true, people: 'ask' }),
  fac: R(l('مدير مستشفى أو وحدة', 'Hospital or unit manager'), l('مؤشرات المنشأة، دون ملفات المرضى', 'Facility indicators, not patient records'), 'hhead@f:mal', { sign: true, circ: l('المنشأة', 'The facility'), people: 'ask' }),
  ward: R(l('رئيس قسم أو مشرف', 'Department head or supervisor'), l('قسمه وفريقه', 'The department and its team'), 'ward@f:mal/obgyn'),
  staff: R(l('العاملون', 'Staff'), l('ما أُحيل إليه فقط', 'Only what is assigned to them'), 'spec@n100'),
}
export const BY_POST: Record<string, LevelId> = { minister: 'minister', vice: 'aide', assistant: 'aide', aide: 'aide', advisor: 'aide', bodyhead: 'dir', under: 'dir', governor: 'governor', pcare: 'dep', depcare: 'dep', depprev: 'dep', dprim: 'dep', dpharm: 'dep', dnurse: 'dep', dhr: 'dep', dhead: 'dist', hhead: 'fac', uhead: 'fac', hdep: 'ward', ward: 'ward', matron: 'ward', charge: 'ward' }
