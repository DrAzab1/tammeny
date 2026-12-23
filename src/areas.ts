import { count } from './count'
import { carried } from './money'
import { partyOf } from './letters'
import { districtName, DISTRICTS, govName, SAMPLE_GOVS } from './places'
import { l, type L } from './rules'
import type { State } from './state'

// One record per area. The overview, the priorities, the map and the primary care report all count from these records,
// so one fact has one value on every screen. Every area and number is invented.
const DAY = 86_400_000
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

export function seedAreas(now: number): AreaRec[] {
  const a = (id: string, gov: string, dist: string, fac: string, [reg, seen, ok]: number[], [adults, screened]: number[], [reads, rep]: number[], [fever, usual]: number[], [fam, miss]: number[], days: number[], share = 0): AreaRec =>
    ({ id, gov, dist, fac, reg, seen, ok, adults, screened, reads, rep, fever, usual, fam, miss, villages: days.map((d) => now - d * DAY), share })
  return [
    a('q1', 'dma', 'a1', 'tun', [1820, 1610, 980], [6100, 4700], [1540, 92], [14, 15], [120, 11], [3, 9, 12, 20], 640), a('q2', 'dma', 'a1', 'tun', [1460, 1290, 760], [5200, 3890], [1210, 85], [11, 13], [90, 10], [6, 15, 24], 520),
    a('q3', 'dma', 'a1', 'ash', [1750, 1480, 870], [5900, 4070], [1390, 208], [16, 14], [110, 13], [5, 11, 19, 27], 610), a('q4', 'dma', 'a1', 'ash', [1390, 1150, 640], [4800, 3260], [1060, 180], [12, 12], [80, 9], [8, 14, 22], 500),
    a('q5', 'dma', 'a2', 'del', [1910, 1480, 700], [6700, 4090], [1280, 141], [19, 17], [95, 14], [34, 41, 38, 52, 12, 21], 690), a('q6', 'dma', 'a2', 'del', [1480, 1180, 590], [5100, 3420], [1020, 112], [13, 14], [70, 9], [33, 45, 7, 18], 620),
    a('q7', 'dma', 'a3', 'min', [1430, 1120, 700], [5600, 3860], [980, 69], [12, 13], [85, 8], [10, 16, 25], 450), a('q8', 'dmb', 'b1', 'pss', [2100, 1960, 1390], [7400, 6290], [2100, 105], [18, 16], [900, 171], [2, 6, 13]),
    a('q9', 'dmb', 'b2', 'psu', [1180, 1090, 720], [4100, 3280], [1130, 79], [31, 10], [620, 124], [4, 9, 17]), a('q10', 'dmb', 'b2', 'c', [1050, 1000, 740], [3700, 3110], [1040, 52], [9, 10], [540, 97], [5, 12]),
    a('q11', 'dmb', 'b2', 'psu', [902, 842, 602], [3300, 2540], [870, 61], [22, 9], [460, 87], [8, 19]), a('q12', 'dmb', 'b1', 'b', [8, 8, 6], [40, 33], [12, 1], [0, 1], [6, 1], [11]),
  ]
}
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
