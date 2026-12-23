import { count } from './count'
import { carried } from './money'
import { partyOf } from './letters'
import { districtName, DISTRICTS, govName, SAMPLE_GOVS } from './places'
import { l, type L } from './rules'
import type { State } from './state'
export { seedAreas } from './profile/sample/areas'

// One record per area. The overview, the priorities, the map and the primary care report all count from these records,
// so one fact has one value on every screen. Every area and number is invented.
export const DAY = 86_400_000
export const OVERDUE = 30, LOW_STRIPS = 50, SMALL = 10
export interface AreaRec {
  id: string; gov: string; dist: string; fac: string
  /** Enrolled patients, those visited, and those on target at the last reading. */
  reg: number; seen: number; ok: number
  adults: number; screened: number
  /** Home readings, and those that had to be repeated. */
  reads: number; rep: number
  /** Fever reports this week, and the usual number for the week. */
  fever: number; usual: number
  /** Families measuring at home, and those that missed this week. */
  fam: number; miss: number
  /** Last visit to each village. */
  villages: number[]
  /** Part of the home visit budget spent here, in thousands. */
  share: number
}
export interface AreaState { areas: AreaRec[] }
export const areaName = (id: string): L => l(`المنطقة ${id.slice(1)}`, `Area ${id.slice(1)}`)

type Num = 'reg' | 'seen' | 'ok' | 'adults' | 'screened' | 'reads' | 'rep' | 'fever' | 'usual' | 'fam' | 'miss'
type In = { gov?: string; dist?: string; fac?: string }
export const areasIn = (s: State, w: In = {}) => s.areas.filter((x) => (!w.gov || x.gov === w.gov) && (!w.dist || x.dist === w.dist) && (!w.fac || x.fac === w.fac))
export const areaSum = (s: State, k: Num, w: In = {}) => areasIn(s, w).reduce((n, x) => n + x[k], 0)
export const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0)
/** Patients on target, out of those visited. */
export const control = (s: State, w: In = {}) => pct(areaSum(s, 'ok', w), areaSum(s, 'seen', w))
export const unvisited = (s: State, now: number, w: In = {}) => areasIn(s, w).reduce((n, x) => n + x.villages.filter((t) => t < now - OVERDUE * DAY).length, 0)
export const tooFew = (x: AreaRec) => x.reg < SMALL
/** Units whose visitors are short of glucose strips and have not reordered. */
export const shortUnits = (s: State) => [...new Set(carried(s).filter((x) => x.qty < LOW_STRIPS && !x.ordered).map((x) => x.place))]
/** Pounds spent on home visits for each patient on target, or null where no spending is recorded. */
export function costPer(s: State, x: AreaRec): number | null {
  const spent = s.lines.filter((y) => y.act === 'ac1').reduce((n, y) => n + y.spent, 0) * 1_000_000, all = s.areas.reduce((n, y) => n + y.share, 0)
  return x.share && x.ok && spent ? Math.round((spent * x.share) / all / x.ok) : null
}

// ---- Where to act next: ranked from the records above ----
export type PriorityId = 'visitors' | 'strips' | 'nudges'
export interface Priority { id: PriorityId; place: L; to: string; text: L; ask: L }
export function priorities(s: State, now: number): Priority[] {
  const out: Priority[] = [], top = <T,>(xs: T[], f: (x: T) => number) => [...xs].sort((a, b) => f(b) - f(a))[0]
  const d = top(DISTRICTS, (x) => unvisited(s, now, { dist: x.id })), v = unvisited(s, now, { dist: d.id })
  if (v) out.push({ id: 'visitors', place: d.name, to: partyOf(`ds:${d.id}`), text: l(`${count(v, 'village').ar} بلا زيارة منذ ${OVERDUE} يومًا`, `${count(v, 'village').en} with no visit for ${OVERDUE} days`), ask: l('إضافة رائدات إلى القرى المتأخرة', 'Add visitors for the overdue villages') })
  const u = shortUnits(s), near = u.length ? s.facs.find((f) => f.id === u[0])!.district : ''
  if (u.length) out.push({ id: 'strips', place: districtName(near), to: partyOf(`ds:${near}`), text: l(`نقص شرائط السكر في ${count(u.length, 'facility', true).ar}`, `Glucose strips short in ${count(u.length, 'facility').en}`), ask: l('طلب توريد الشرائط', 'Reorder the strips') })
  const g = top(SAMPLE_GOVS, (x) => pct(areaSum(s, 'miss', { gov: x.id }), areaSum(s, 'fam', { gov: x.id }))), m = pct(areaSum(s, 'miss', { gov: g.id }), areaSum(s, 'fam', { gov: g.id }))
  if (m >= SMALL) out.push({ id: 'nudges', place: govName(g.id), to: partyOf(`gov:${g.id}`), text: l(`${m}% من الأسر فاتها القياس هذا الأسبوع`, `${m}% of families missed this week’s reading`), ask: l('إرسال تذكير إلى الأسر', 'Remind the families') })
  return out
}

/** A home visit, a new patient or a repeated reading changes the area's record, and nothing else. */
export function areaTick(prev: State, next: State, now: number): State {
  if (prev.patients === next.patients && prev.readings === next.readings) return next
  let areas = next.areas
  const put = (fac: string | undefined, f: (x: AreaRec) => AreaRec) => { const i = areas.findIndex((x) => x.fac === fac); if (i >= 0) areas = areas.map((x, j) => (j === i ? f(x) : x)) }
  for (const p of next.patients.slice(prev.patients.length)) put(p.fac, (x) => ({ ...x, reg: x.reg + 1, adults: x.adults + (p.age >= 18 ? 1 : 0) }))
  for (const r of next.readings) {
    if (!r.done || prev.readings.find((y) => y.id === r.id)?.done) continue
    put(next.patients.find((p) => p.id === r.pid)?.fac, (x) => ({ ...x, reads: x.reads + 1, rep: x.rep + (r.repeat ? 1 : 0), villages: prev.active?.pid === r.pid ? [now, ...x.villages.slice(1)] : x.villages }))
  }
  return areas === next.areas ? next : { ...next, areas }
}
