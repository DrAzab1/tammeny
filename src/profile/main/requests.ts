import type { ReqKind } from '../../relations'
import { l, type L } from '../../rules'

// Demo data and settings used by relations.ts.
export const REQS: Record<ReqKind, { name: L; between: 'directorates' | 'authorities' | 'state'; from?: string; to?: string; days: number }> = {
  transfer: { name: l('استقبال مريض محوَّل', 'Receive a referred patient'), between: 'directorates', days: 1 }, loan: { name: l('ندب فريق مؤقتًا', 'Temporary staff loan'), between: 'directorates', days: 5 }, share: { name: l('استخدام جهاز أو أسرّة', 'Share a device or beds'), between: 'directorates', days: 3 },
  short: { name: l('نقص دواء', 'Medicine shortage'), between: 'authorities', from: 'n55', to: 'x-drug', days: 3 }, supply: { name: l('توريد مستلزمات', 'Supply request'), between: 'authorities', from: 'n101', to: 'x-proc', days: 10 }, visit: { name: l('زيارة اعتماد', 'Accreditation visit'), between: 'authorities', from: 'n52', to: 'x-acc', days: 20 },
  plan: { name: l('تقديم الخطة', 'Plan submission'), between: 'state', from: 'n38', to: 'x-plan', days: 30 }, money: { name: l('طلب موازنة', 'Budget request'), between: 'state', from: 'n100', to: 'x-fin', days: 30 }, lend: { name: l('موافقة على قرض', 'Loan approval'), between: 'state', from: 'n36', to: 'x-plan', days: 30 },
}
