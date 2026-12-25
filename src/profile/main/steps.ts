import { dep, sectorName } from '../../org'
import { l } from '../../rules'

// Demo data and settings used by flow.ts.
const R = l
export const ROLES = {
  citizen: R('المواطن', 'Citizen'), emp: R('موظف الإدارة الطالبة', 'Requesting employee'), head: R('مدير الإدارة', 'Department head'), sector: R('رئيس {sector} المختص', '{Sector} head'), minister: dep(6),
  budget: dep(100), buy: dep(101), tech: R('اللجنة الفنية', 'Technical committee'), store: R('المخازن', 'Stores'), pay: R('الحسابات والصرف', 'Accounts and payment'), legal: dep(29),
  hr: dep(27), it: dep(24), gov: R('لجنة الحوكمة (مقترحة)', 'Governance committee (proposed)'), audit: dep(28),
  governor: R('{governor}', '{Governor}'), pcare: R('إدارة العلاج الحر {directorate.by}', 'Private care department, {directorate}'),
  unit: R('الوحدة الصحية', 'Health unit'), hospital: R('المستشفى', 'Hospital'), pharm: R('الصيدلية', 'Pharmacy'), insurer: R('التأمين الصحي', 'Health insurance'), council: dep(57), fund: dep(102),
  license: dep(42), prevent: dep(2), quality: dep(12), takleef: dep(94), profs: R(`رئيس ${sectorName(4).ar}`, `Head of the ${sectorName(4).en}`),
  master: R('وحدة البيانات الأساسية (مقترحة)', 'Master data unit (proposed)'),
} as const
