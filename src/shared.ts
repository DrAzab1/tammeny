import type { Tx } from './flow'
import { l, type L } from './rules'
import type { Action, Screen } from './state'

/** The records a request reads from, each written once and kept in one place: the patient's file, the device, the facility, the licence. */
export function recordsOf(x: Pick<Tx, 'pid' | 'on' | 'goods'>): { name: L; to: Screen; first?: Action }[] {
  const [kind, id] = (x.on ?? '').split(/:(.*)/)
  return [
    ...(x.pid ? [{ name: l('ملف المريض', 'Patient record'), to: 'hospital' as Screen, first: { t: 'hosp', pid: x.pid } as Action }] : []),
    ...(kind === 'dev' ? [{ name: l('سجل الجهاز', 'Device record'), to: 'track' as Screen }] : []),
    ...(kind === 'site' ? [{ name: l('ملف المنشأة', 'Facility file'), to: 'sites' as Screen, first: { t: 'site', id } as Action }] : []),
    ...(kind === 'prac' ? [{ name: l('سجل الترخيص', 'Licence record'), to: 'pracs' as Screen }] : []),
    ...(x.goods ? [{ name: l('رصيد المخزن', 'Store balance'), to: 'stock' as Screen }] : []),
  ]
}
