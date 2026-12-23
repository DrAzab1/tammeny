import type { Kpi } from '../../kpi'
import { l } from '../../rules'

// Indicators and their targets.
/** Each indicator is the time between two recorded stamps, per visit; the median and the 90th percentile are reported. */
export const KPIS: Kpi[] = [
  { id: 'door2doc', name: l('زمن انتظار المريض حتى أول تشخيص', 'Patient wait until the first diagnosis'), from: 'arrive', to: 'dx', target: 30 },
  { id: 'triage', name: l('زمن الانتظار حتى الفرز', 'Wait until triage'), from: 'arrive', to: 'triage', target: 10 },
  { id: 'lab', name: l('زمن إنجاز التحليل', 'Laboratory turnaround time'), from: 'labIn', to: 'labOut', target: 60 },
  { id: 'pharm', name: l('زمن الانتظار في الصيدلية', 'Waiting time at the pharmacy'), from: 'pharmIn', to: 'dispensed', target: 15 },
  { id: 'stay', name: l('مدة الزيارة كاملة', 'Total visit time'), from: 'arrive', to: 'exit', target: 120 },
]
