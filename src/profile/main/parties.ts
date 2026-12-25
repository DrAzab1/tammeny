import type { Party } from '../../letters'
import { dep, sectorName } from '../../org'
import { l } from '../../rules'
import { BODY_DEFS } from './bodies'

// The parties that write to each other.
export const ORGS: Record<string, Party> = {
  minister: { name: dep(6), kind: l('ديوان', 'HQ'), parent: null },
  primary: { name: sectorName(3), kind: l('{sector.a}', '{Sector}'), parent: 'minister' },
  curative: { name: sectorName(1), kind: l('{sector.a}', '{Sector}'), parent: 'minister' },
  audit: { name: dep(28), kind: l('إدارة', 'Department'), parent: 'minister' },
  uhia: { name: l('{body.ins}', '{body.ins}'), kind: l('هيئة مستقلة', 'Separate authority'), parent: null },
  digital: { name: dep(24), kind: l('إدارة', 'Department'), parent: 'minister' },
  dirA: { name: l('{directorate.a} {governorate} التوضيحية', 'Sample {directorate}'), kind: l('{directorate.a}', '{Directorate}'), parent: 'minister' },
  dirB: { name: l('{directorate.a} {governorate} التوضيحية الثانية', 'Second sample {directorate}'), kind: l('{directorate.a}', '{Directorate}'), parent: 'minister' },
  disA1: { name: l('إدارة صحية توضيحية', 'Sample health district'), kind: l('إدارة صحية', 'District'), parent: 'dirA' },
  disA2: { name: l('إدارة صحية توضيحية ثانية', 'Second sample health district'), kind: l('إدارة صحية', 'District'), parent: 'dirA' },
}
export const PLACE: Record<string, string> = { minister: 'top', primary: 'n3', curative: 'n1', preventive: 'n2', audit: 'n28', digital: 'n24', smc: 'n9', mental: 'n10', dirA: 'gov:dma', dirB: 'gov:dmb', disA1: 'ds:a1', disA2: 'ds:a2', ...Object.fromEntries(BODY_DEFS.map((x) => x.id).map((b) => [b, `b:${b}`])) }
