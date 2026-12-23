import type { LevelId, Rights } from '../../powers'
import { l } from '../../rules'
import * as main from '../main/rights'

// Two levels at headquarters, so the sector and the small department do not exist here.
const { sector, unit, ...rest } = main.LEVELS
void sector; void unit
export const LEVELS = { ...rest, central: { ...rest.central, name: l('رئيس فرع', 'Branch head'), sees: l('الفرع وأقسامه', 'The branch and its departments'), circ: l('الفرع وأقسامه', 'The branch and its departments'), like: 'head@n1' }, general: { ...rest.general, name: l('رئيس قسم إداري', 'Department head'), sees: l('القسم فقط', 'The department only') } } as Record<LevelId, Rights>
