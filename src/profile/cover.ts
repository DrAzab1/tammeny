import type { Plan } from '../cover'
import { l } from '../rules'
import { pick } from './id'

// What each cover pays for, and the amount that needs approval first. Proposed values.
export const PLANS: Record<string, Plan> = {
  base: { name: l('التغطية الأساسية', 'Basic cover'), out: ['mri', 'cDental'], limit: pick(1000, 400) },
  wide: { name: l('التغطية الموسعة', 'Extended cover'), out: [], limit: pick(5000, 2000) },
}
