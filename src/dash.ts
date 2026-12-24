import { capNow, type Cap } from './accounts'
import { areasIn, OVERDUE, tooFew } from './areas'
import { DAY, did, halt, no, swap, tell } from './kit'
import { partyOf } from './letters'
import { leadOf, nameOfPerson } from './people'
import { affiliationAt, districtName, facOf, govName, isSample, seedPlaces, type Fac } from './places'
import { rightsOf } from './powers'
import { DEVICES, FLEET, GROUPS, seedFaults, seedReports, WHY } from './profile/sample/fleet'
import { l, type L } from './rules'
import type { State } from './state'
import { FACILITIES, need, SPECS } from './workforce'

// The leadership dashboard. Every level adds up the same small cells, one per facility and item, so a total always equals the level under it.
export type Door = 'dev' | 'staff' | 'perf'
export type Look = 'all' | 'ok' | 'bad' | 'late'
/** One time a device was out of work. `due` is the date its repair was promised for. */
export interface Fault { id: string; place: string; kind: string; n: number; off: number; why: string; asked?: number; due?: number; back?: number }
export interface Dash { door: Door | null; dept: string | null; item: string | null; gov: string | null; dist: string | null; fac: string | null; look: Look; days: number; sort: 'n' | 'share'; table: boolean }
export interface DashState { faults: Fault[]; reports: Record<string, number>; dash: Dash }
export type DashAction = { t: 'dash' } & Partial<Dash> | { t: 'devAsk'; id: string } | { t: 'devBack'; id: string }
export const PERIODS = [30, 90], REPAIR_DAYS = 14
export const CLEAR = { dept: null, item: null, look: 'all' as Look, days: 30 }, UP = { gov: null, dist: null, fac: null }
export const seedDash = (now: number): DashState => ({ faults: seedFaults(now), reports: seedReports(now), dash: { door: null, ...CLEAR, ...UP, sort: 'share', table: false } })

export interface Item { id: string; group: string; name: L; ok: L; bad: L }
const works = l('يعمل', 'Working'), broken = l('لا يعمل', 'Not working')
export const ITEMS_OF: Record<Door, Item[]> = {
  dev: Object.entries(DEVICES).map(([id, x]) => ({ id, group: x.group, name: x.name, ok: works, bad: broken })),
  staff: Object.entries(SPECS).map(([id, x]) => ({ id, group: 'staff', name: x.name, ok: l('مشغولة', 'Filled'), bad: l('شاغرة', 'Vacant') })),
  perf: [
    { id: 'ok', group: 'perf', name: l('مرضى الضغط المتابعون', 'Blood pressure patients followed'), ok: l('ضغطهم منضبط', 'On target'), bad: l('ليس منضبطًا', 'Not on target') },
    { id: 'miss', group: 'perf', name: l('أسر تقيس في المنزل', 'Families measuring at home'), ok: l('قاست هذا الأسبوع', 'Measured this week'), bad: l('فاتها القياس', 'Missed the reading') },
    { id: 'rep', group: 'perf', name: l('قراءات منزلية', 'Home readings'), ok: l('من أول مرة', 'Right first time'), bad: l('أُعيدت', 'Repeated') },
    { id: 'vil', group: 'perf', name: l('قرى الزيارات المنزلية', 'Home visit villages'), ok: l(`زيرت خلال ${OVERDUE} يومًا`, `Visited within ${OVERDUE} days`), bad: l('تأخرت زيارتها', 'Visit overdue') },
  ],
}
export const DOORS_OF: { id: Door; i: 'stock' | 'staff' | 'kpis'; name: L; unit: L; ok: L; bad: L }[] = [
  { id: 'dev', i: 'stock', name: l('الأجهزة والأقسام', 'Equipment and departments'), unit: l('جهاز', 'devices'), ok: works, bad: broken },
  { id: 'staff', i: 'staff', name: l('القوى العاملة', 'Workforce'), unit: l('وظيفة مطلوبة', 'posts needed'), ok: l('مشغولة', 'Filled'), bad: l('شاغرة', 'Vacant') },
  { id: 'perf', i: 'kpis', name: l('مؤشرات الأداء', 'Performance'), unit: l('سجل', 'records'), ok: l('في الحدود', 'Within limits'), bad: l('يحتاج إلى متابعة', 'Needs follow-up') },
]
export const groupName = (id: string): L => GROUPS[id] ?? DOORS_OF.find((x) => x.id === id)!.name
export const causeOf = (f: Fault): L => WHY[f.why]
export const codeOf = (place: string, kind: string, n: number) => `${place.toUpperCase()}-${DEVICES[kind].code}-${String(n).padStart(2, '0')}`

/** The facilities a leader answers for: a facility, a district, a governorate, a body's own places, or all. Sample places only. */
export function scopeOf(s: State, c: Cap | null): Fac[] {
  const all = s.facs.filter((f) => isSample(f.gov) && f.type !== 'office')
  if (!c || c.pid) return []
  const [k, id] = c.place.split(':')
  if (k === 'f') return all.filter((f) => f.id === id)
  if (k === 'ds') return all.filter((f) => f.district === id)
  if (k === 'gov') return all.filter((f) => f.gov === id)
  if (c.place === 'top') return all
  const own = all.filter((f) => affiliationAt(f, Date.now()).body === partyOf(c.place))
  return own.length ? own : rightsOf(c.id).map || c.kind === 'auditor' ? all : []
}
const isOff = (f: Fault, at: number) => f.off <= at && (!f.back || f.back > at)
export const lateFix = (f: Fault, now: number) => !f.back && !!f.due && f.due < now
export interface Cell { fac: string; item: string; total: number; bad: number; late: number; was: number | null }
/** Null when a facility sent nothing. A group too small to show counts as nothing sent, so that no total gives it away. */
export function cellsOf(s: State, door: Door, f: Fac, now: number, days: number): Cell[] | null {
  if (door === 'dev') {
    if (!s.reports[f.id] || !FLEET[f.id]) return null
    return Object.entries(FLEET[f.id]).map(([item, total]) => { const xs = s.faults.filter((x) => x.place === f.id && x.kind === item), n = (t: number) => new Set(xs.filter((x) => isOff(x, t)).map((x) => x.n)).size; return { fac: f.id, item, total, bad: new Set(xs.filter((x) => !x.back).map((x) => x.n)).size, late: xs.filter((x) => lateFix(x, now)).length, was: n(now - days * DAY) } })
  }
  if (door === 'staff') {
    const x = FACILITIES.find((y) => y.id === f.id), have = s.wf.have[f.id]
    return x && have ? Object.keys(SPECS).flatMap((k) => { const total = need(x, k); return total ? [{ fac: f.id, item: k, total, bad: Math.max(0, total - (have[k] ?? 0)), late: 0, was: null }] : [] }) : null
  }
  const xs = areasIn(s, { fac: f.id }).filter((x) => !tooFew(x)), sum = (g: (x: (typeof xs)[0]) => number) => xs.reduce((n, x) => n + g(x), 0)
  if (!xs.length) return null
  return ([['ok', sum((x) => x.seen), sum((x) => x.seen - x.ok)], ['miss', sum((x) => x.fam), sum((x) => x.miss)], ['rep', sum((x) => x.reads), sum((x) => x.rep)], ['vil', sum((x) => x.villages.length), sum((x) => x.villages.filter((t) => t < now - OVERDUE * DAY).length)]] as const).map(([item, total, bad]) => ({ fac: f.id, item, total, bad, late: 0, was: null }))
}

export type Level = 'item' | 'gov' | 'dist' | 'fac' | 'end'
export interface Sum { total: number; bad: number; late: number; was: number | null; v: number }
export interface Row extends Sum { id: string; name: L; group?: string; none?: boolean }
export interface View { level: Level; at: Pick<Dash, 'gov' | 'dist' | 'fac'>; sum: Sum; rows: Row[]; sent: number; of: number; latest: number | null; items: Item[]; depts: string[]; looks: Look[] }
/** The share that is not in order, out of everything counted. */
export const shareOf = (x: Pick<Sum, 'total' | 'bad'>) => (x.total ? Math.round((100 * x.bad) / x.total) : 0)
const add = (xs: Cell[], look: Look): Sum => { const n = (k: 'total' | 'bad' | 'late') => xs.reduce((z, x) => z + x[k], 0), total = n('total'), bad = n('bad'), late = n('late'); return { total, bad, late, was: xs.length && xs.every((x) => x.was !== null) ? xs.reduce((z, x) => z + x.was!, 0) : null, v: look === 'ok' ? total - bad : look === 'bad' ? bad : look === 'late' ? late : total } }
const only = (xs: string[]) => { const u = [...new Set(xs)]; return u.length === 1 ? u[0] : null }
/** What to draw. A level with one possible choice is passed over. */
export function viewOf(s: State, c: Cap | null, q: Dash & { door: Door }, now: number): View {
  const mine = scopeOf(s, c), inGov = q.gov ?? only(mine.map((f) => f.gov)), a = mine.filter((f) => !inGov || f.gov === inGov), inDist = inGov ? q.dist ?? only(a.map((f) => f.district)) : null, b = a.filter((f) => !inDist || f.district === inDist), inFac = inDist ? q.fac ?? only(b.map((f) => f.id)) : null, here = b.filter((f) => !inFac || f.id === inFac)
  const got = here.map((f) => ({ f, xs: cellsOf(s, q.door, f, now, q.days) })), sent = got.filter((x) => x.xs), every = sent.flatMap((x) => x.xs!), kinds = ITEMS_OF[q.door], groupOf = (id: string) => kinds.find((k) => k.id === id)!.group
  const cells = every.filter((x) => (!q.item || x.item === q.item) && (!q.dept || groupOf(x.item) === q.dept)), level: Level = !q.item ? 'item' : !inGov ? 'gov' : !inDist ? 'dist' : !inFac ? 'fac' : 'end'
  const keyOf = (f: Fac) => (level === 'gov' ? f.gov : level === 'dist' ? f.district : f.id), nameOf = (id: string) => (level === 'gov' ? govName(id) : level === 'dist' ? districtName(id) : facOf(s, id)!.name)
  let rows: Row[] = level === 'end' ? [] : level === 'item' ? kinds.filter((k) => cells.some((x) => x.item === k.id)).map((k) => ({ id: k.id, name: k.name, group: k.group, ...add(cells.filter((x) => x.item === k.id), q.look) }))
    : [...new Set(here.map(keyOf))].map((id) => { const fs = here.filter((f) => keyOf(f) === id).map((f) => f.id), silent = !sent.some((x) => fs.includes(x.f.id)); return { id, name: nameOf(id), none: silent || undefined, ...add(cells.filter((x) => fs.includes(x.fac)), q.look) } })
  // A place that reported and holds none of this item is left out. A place that sent nothing stays, and says so.
  rows = rows.filter((x) => x.none || x.total > 0).sort((x, y) => +!!x.none - +!!y.none || (q.sort === 'share' ? y.bad / (y.total || 1) - x.bad / (x.total || 1) || y.v - x.v : y.v - x.v))
  const has = (k: (x: Cell) => boolean) => every.some(k)
  return { level, at: { gov: inGov, dist: inDist, fac: inFac }, sum: add(cells, q.look), rows, sent: sent.length, of: here.length, latest: sent.length ? (q.door === 'dev' ? Math.max(...sent.map((x) => s.reports[x.f.id])) : now) : null, items: kinds.filter((k) => (!q.dept || k.group === q.dept) && has((x) => x.item === k.id && x.total > 0)), depts: [...new Set(kinds.filter((k) => has((x) => x.item === k.id)).map((k) => k.group))], looks: ['all', 'ok', ...(cells.some((x) => x.bad) || q.look === 'bad' ? ['bad' as const] : []), ...(cells.some((x) => x.late) || q.look === 'late' ? ['late' as const] : [])] }
}
export interface Dev { place: string; kind: string; n: number; fault: Fault | null; past: Fault[] }
/** The devices themselves, those out of work first and the latest repair at the top. */
export function devicesOf(s: State, place: string, kind: string, look: Look, now: number): Dev[] {
  const n = FLEET[place]?.[kind] ?? 0, rank = (x: Dev) => (!x.fault ? 0 : lateFix(x.fault, now) ? 2 : 1)
  return Array.from({ length: n }, (_, i): Dev => { const xs = s.faults.filter((f) => f.place === place && f.kind === kind && f.n === i + 1); return { place, kind, n: i + 1, fault: xs.find((f) => !f.back) ?? null, past: xs.filter((f) => f.back) } })
    .filter((x) => look === 'all' || (look === 'ok' ? !x.fault : look === 'bad' ? !!x.fault : !!x.fault && lateFix(x.fault, now))).sort((a, b) => rank(b) - rank(a) || (a.fault?.off ?? 0) - (b.fault?.off ?? 0) || a.n - b.n)
}

const SEED = seedPlaces(0).facs
// ---- A figure as something a decision can be measured by ----
export const figureId = (q: Pick<Dash, 'door' | 'dept' | 'item'>, at: View['at']) => `dash|${q.door}|${q.dept ?? ''}|${q.item ?? ''}|${at.gov ?? ''}|${at.dist ?? ''}|${at.fac ?? ''}`
export function figureOf(id: string): { id: string; name: L; lower: true; pct: true; gov: string | null; now: (s: State, at: number) => number } | null {
  const [w, door, dept, item, gov, dist, fac] = id.split('|'), d = DOORS_OF.find((x) => x.id === door), k = d && ITEMS_OF[d.id].find((x) => x.id === item)
  if (w !== 'dash' || !d || fac === undefined || (item && !k)) return null
  const what = k?.name ?? (dept ? groupName(dept) : d.name), bad = k?.bad ?? d.bad, inside = (f: Fac) => isSample(f.gov) && f.type !== 'office' && (!gov || f.gov === gov) && (!dist || f.district === dist) && (!fac || f.id === fac)
  const place = fac ? SEED.find((f) => f.id === fac)?.name ?? l(fac, fac) : dist ? districtName(dist) : gov ? govName(gov) : l('كل الأماكن', 'All places')
  return { id, gov: gov || null, lower: true, pct: true, name: l(`${what.ar} · ${bad.ar} · ${place.ar}`, `${what.en} · ${bad.en} · ${place.en}`), now: (s, at) => shareOf(add(s.facs.filter(inside).flatMap((f) => cellsOf(s, d.id, f, at, 30) ?? []).filter((x) => (!item || x.item === item) && (!dept || ITEMS_OF[d.id].find((y) => y.id === x.item)!.group === dept)), 'all')) }
}

export function dash(s: State, a: { t: string }, now: number): State | null {
  const x = a as DashAction
  if (x.t === 'dash') { const { t: _, ...p } = x; void _; return { ...s, stop: null, dash: { ...s.dash, ...p } } }
  if (x.t !== 'devAsk' && x.t !== 'devBack') return null
  const f = s.faults.find((y) => y.id === x.id), me = capNow(s), w = me ? nameOfPerson(me.id) : nameOfPerson(leadOf('top'))
  if (!f || f.back) return s
  const code = codeOf(f.place, f.kind, f.n)
  if (x.t === 'devAsk') return f.asked ? halt(s, now, w, no('dup', 'لهذا الجهاز طلب إصلاح مفتوح', 'This device already has an open repair request')) : tell(did(s, now, w, `طلب إصلاح ${code}`, `Repair asked for ${code}`, { faults: swap(s.faults, f.id, { asked: now, due: now + REPAIR_DAYS * DAY }) }), 'green', 'سُجل طلب الإصلاح وموعده', 'Repair request recorded, with its date')
  return tell(did(s, now, w, `عاد الجهاز ${code} إلى العمل`, `${code} is working again`, { faults: swap(s.faults, f.id, { back: now }), reports: { ...s.reports, [f.place]: now } }), 'green', 'سُجلت العودة إلى العمل', 'Recorded as working again')
}
