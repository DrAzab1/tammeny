import type { Stage } from '../../plan'
import { l, type L } from '../../rules'

// How the plan and the funding are organised.
export const OWN = { plan: 38, follow: 39, cost: 40, budget: 100, world: 36, legal: 29, audit: 28, minister: 6 }
export const STAGES: { id: Stage; name: L; by: number; days: number }[] = [
  { id: 'identified', name: l('تحديد الفرصة', 'Identified'), by: OWN.world, days: 14 }, { id: 'presented', name: l('عرض المقترح', 'Presented'), by: OWN.world, days: 30 }, { id: 'negotiating', name: l('تفاوض', 'Negotiating'), by: OWN.world, days: 45 }, { id: 'legal', name: l('مراجعة قانونية', 'Legal review'), by: OWN.legal, days: 15 },
  { id: 'approvals', name: l('الموافقات', 'Approvals'), by: OWN.minister, days: 30 }, { id: 'signed', name: l('توقيع', 'Signed'), by: OWN.world, days: 7 }, { id: 'disbursing', name: l('صرف', 'Disbursing'), by: OWN.budget, days: 365 }, { id: 'closed', name: l('إغلاق', 'Closed'), by: OWN.follow, days: 0 },
]
export const AREAS: Record<string, L> = { primary: l('رعاية أولية', 'Primary care'), prevention: l('وقاية', 'Prevention'), hospital: l('مستشفيات', 'Hospitals'), training: l('تدريب', 'Training') }

export const PROGRAM = l('برنامج الرعاية الصحية', 'Health care programme'), CAPITAL = l('الباب السادس · تجهيزات', 'Chapter 6 · equipment'), RUN = l('الباب الثاني · سلع وخدمات', 'Chapter 2 · goods and services')
