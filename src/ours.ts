import type { Cap } from './accounts'
import { activeMeds, DEPTS } from './hospital'
import { clinOf } from './emr'
import { l, type L } from './rules'
import type { State } from './state'
import { chartOf } from './platform'

export interface MyFig { id: string; name: L; of: number; xs: string[] }
/** The people this clinician treats now: those in their department, or everyone on medicines there for a pharmacist. */
export function myPatients(s: State, c: Cap): string[] {
  if (!['doctor', 'nurse', 'pharm'].includes(c.kind) || c.lead || !c.dept) return []
  const at = (id: string) => s.charts[id]?.at, on = s.patients.filter((p) => !p.died && s.charts[p.id])
  return (c.kind === 'pharm' ? on.filter((p) => { const w = at(p.id); return !!w && DEPTS[w].kind === 'care' && activeMeds(chartOf(s, p.id)).length > 0 && (w === 'unit') === (c.dept === 'unit' || c.id.startsWith('upharm')) }) : on.filter((p) => at(p.id) === c.dept)).map((p) => p.id)
}
/** Each figure opens its list by name, because this person treats them. Nothing here is downloaded. */
export function myFigures(s: State, c: Cap): MyFig[] {
  const xs = myPatients(s, c), last = (id: string) => clinOf(s, id).vit.at(-1), pick = (id: string, name: L, all: string[], ok: (x: string) => boolean): MyFig => ({ id, name, of: all.length, xs: all.filter(ok) })
  const read = xs.filter((x) => last(x)?.sys)
  return !xs.length ? [] : [
    pick('high', l('ضغطهم 140/90 أو أعلى', 'Pressure 140/90 or above'), read, (x) => { const v = last(x)!; return v.sys! >= 140 || (v.dia ?? 0) >= 90 }),
    pick('none', l('بلا قياس مسجل', 'With no recorded reading'), xs, (x) => !last(x)),
    pick('many', l('على 5 أدوية أو أكثر', 'On 5 medicines or more'), xs, (x) => activeMeds(chartOf(s, x)).length >= 5),
    pick('allergy', l('لديهم حساسية مسجلة', 'With a recorded allergy'), xs, (x) => chartOf(s, x).allergies.length > 0),
  ]
}
/** Who needs something from this clinician, and what. An allergy alone is information, not a task. */
export function followUps(xs: MyFig[]): { pid: string; why: L[] }[] {
  const out = new Map<string, L[]>(), WHY: Record<string, L> = { high: l('آخر ضغط مرتفع', 'Last pressure high'), none: l('بلا قياس', 'No reading'), many: l('راجع أدويته', 'Review the medicines') }
  for (const x of xs) if (WHY[x.id]) for (const pid of x.xs) out.set(pid, [...(out.get(pid) ?? []), WHY[x.id]])
  return [...out].map(([pid, why]) => ({ pid, why }))
}
