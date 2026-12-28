import { INVOICED, parseStep, type TxType } from './flow'
import { NODES, OWNER } from './org'
import { l, type L } from './rules'
export { CUTS, GROUPS, REPORTS } from './profile/main/services'
import { OFFERS, REPORTS, SERVICES } from './profile/main/services'
import { WORK_TYPES, WORKS } from './work'
import { BODY_WORK } from './profile/main/bodywork'


export const TYPES: TxType[] = []
/** id | Arabic | English | steps | removed steps */
function add(side: TxType['side'], group: string, rows: string, p: Partial<TxType> = {}) {
  for (const row of rows.trim().split('\n')) {
    const [id, ar, en, steps, cuts] = row.split('|').map((x) => x.trim())
    TYPES.push({ id, side, group, name: l(ar, en), steps: steps.split(' ').map(parseStep), cuts: cuts.split(' '), ...(OFFERS[id] ? { offers: OFFERS[id] } : {}), ...(BODY_WORK[id] ? { from: BODY_WORK[id].from } : {}), ...p })
    if (p.invoice) INVOICED.add(id)
  }
}
for (const x of SERVICES) add(...x)
TYPES.push(...WORK_TYPES)
for (const w of WORKS) OWNER[w.id] = w.owner
/** Services approved as master data, by id. The list a screen shows comes from the state: see typesOf. */
const ADDED = new Map<string, TxType>()
export function registerType(x: TxType, owner: number): void { ADDED.set(x.id, x); OWNER[x.id] = owner }
export const typeOf = (id: string): TxType => ADDED.get(id) ?? TYPES.find((x) => x.id === id)!
/** Every service that can be requested now: the first catalogue plus what master data has approved. */
/** Two names for one service. The old name stays on old requests, and a new one opens the service that replaced it. */
export const MERGED: Record<string, string> = { palliative: 'm57', mental: 'm9', m53: 'm9', donate: 'm11', pregnancy: 'm17' }
export const nowId = (id: string) => (MERGED[id] && TYPES.some((x) => x.id === MERGED[id]) ? MERGED[id] : id)
/** Old services that became one page. Requests already open keep their steps, and a new one opens the page. */
export const OPENS: Record<string, 'study'> = NODES.some((x) => x.n === 99) ? { w99_3: 'study', research: 'study', gresearch: 'study', buniv1: 'study', beth1: 'study' } : {}
export const typesOf = (s: { services: { type: TxType }[] }): TxType[] => [...TYPES.filter((x) => nowId(x.id) === x.id && !OPENS[x.id]), ...s.services.map((x) => x.type)]

// ---- Periodic reports ----
export interface Field { id: string; name: L; auto?: boolean; within?: string }
export interface ReportDef { id: string; name: L; to: string; every: L; fields: Field[] }
/** Numbers are checked before anyone reads them: complete, possible, and explained when they jump. */
export function reportProblems(id: string, auto: Record<string, number>, last: Record<string, number>, values: Record<string, number>, why: string): L[] {
  const def = REPORTS.find((d) => d.id === id)!, out: L[] = []
  for (const f of def.fields) {
    const v = values[f.id]
    if (!Number.isInteger(v) || v < 0) { out.push(l(`"${f.name.ar}" تحتاج إلى رقم صحيح`, `"${f.name.en}" needs a whole number`)); continue }
    if (f.auto && v !== auto[f.id]) out.push(l(`"${f.name.ar}" من المنصة ولا تُعدَّل`, `"${f.name.en}" comes from the platform and cannot be changed`))
    if (f.within && v > values[f.within]) out.push(l(`"${f.name.ar}" أكبر من "${def.fields.find((y) => y.id === f.within)!.name.ar}"`, `"${f.name.en}" is above "${def.fields.find((y) => y.id === f.within)!.name.en}"`))
    const was = last[f.id]
    if (!f.auto && was && Math.abs(v - was) / was > 0.5 && !why.trim()) out.push(l(`"${f.name.ar}" تغيّرت من ${was} إلى ${v}. اكتب السبب`, `"${f.name.en}" went from ${was} to ${v}. Explain why`))
  }
  return out
}
