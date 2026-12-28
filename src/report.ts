import type { Cap } from './accounts'
import { areasIn } from './areas'
import { count } from './count'
import { DAY } from './kit'
import { KPIS, type Kpi } from './kpi'
import { DISTRICTS, facOf, SAMPLE_GOVS } from './places'
import { AGES, COVERS, DEPTS4, DOSE, measureOf, MEASURES, REASONS, WORDS, type Measure } from './profile/main/measures'
import { MISSING } from './profile/main/grid'
export { LAST }
import { historyOf, LAST, MONTHS, nextMonth, SITES, type Row } from './profile/sample/history'
import { l, type L } from './rules'
import { plain } from './search'
import type { State } from './state'

// Every report asks the same engine. It counts from the rows, keeps small groups out of sight, and says how it counted.
export const FEWEST = 10, LITTLE = 30, GAPS = 20
export type By = 'place' | 'month' | 'age' | 'sex' | 'why' | 'dep' | 'cover'
export type Vs = 'before' | 'target' | 'peers'
export interface Query { m: string; as: 'value' | 'count'; at: string; from: number; to: number; by: By; vs: Vs; age?: number; sex?: 'm' | 'f'; cover?: string; ill?: 'htn' | 'dm'; dep?: string }
export const newQuery = (m = '1', at = 'all'): Query => ({ m, as: 'value', at, from: LAST, to: LAST, by: 'place', vs: 'before' })
export const govOf = (p: string) => (['pss', 'a', 'b', 'ax1', 'psu', 'c'].includes(p) ? SAMPLE_GOVS[1].id : SAMPLE_GOVS[0].id)
const kindOf = (p: string) => SITES.find((x) => x.id === p)?.kind

// ---- The last month is what the platform holds now, so one fact has one value on every page. ----
const cell = (p: string, i: number, n: number, k: number, v?: number[]): Row => ({ m: LAST, p, a: (i % 4) as Row['a'], x: i % 2 ? 'f' : 'm', c: ['uhi', 'hio', 'state'][i % 3], d: 'none', dep: ['med', 'surg', 'icu', 'kids'][i % 4], why: 'forgot', n, k, miss: 0, ...(v ? { v } : {}) })
/** One number shared over eight groups, with nothing lost in the rounding. */
const split8 = (p: string, n: number, k: number): Row[] => Array.from({ length: 8 }, (_, i) => cell(p, i, Math.floor(n / 8) + (i < n % 8 ? 1 : 0), Math.floor(k / 8) + (i < k % 8 ? 1 : 0))).filter((r) => r.n)
const minutes = (s: State, k: Kpi): Row[] => {
  const by = new Map<string, { unit: string; a?: number; b?: number }>()
  for (const x of s.stamps) { const v = by.get(x.visit) ?? { unit: x.unit }; if (x.ev === k.from && (v.a === undefined || x.ts < v.a)) v.a = x.ts; if (x.ev === k.to && (v.b === undefined || x.ts < v.b)) v.b = x.ts; by.set(x.visit, v) }
  return [...by.values()].filter((v) => v.a !== undefined).map((v, i) => (v.b !== undefined && v.b >= v.a! ? cell(v.unit, i, 1, 0, [(v.b - v.a!) / 60_000]) : { ...cell(v.unit, i, 1, 0, []), n: 0, miss: 1 }))
}
const TIMES: Record<string, string> = { 9: 'door2doc', 9.1: 'triage', 9.2: 'lab', 9.3: 'pharm', 9.4: 'stay' }
const at = (gov: string, kind: 'h' | 'u', i: number) => { const xs = SITES.filter((x) => govOf(x.id) === gov && x.kind === kind); return xs[i % xs.length].id }
function live(s: State, id: string): Row[] | null {
  if (id === '1') return areasIn(s).flatMap((x) => split8(x.fac, x.seen, x.ok))
  if (id === '34') return s.paths.filter((x) => x.found).map((x, i) => ({ ...cell(at(x.gov, 'u', i), i, 1, x.began && x.began - x.found! <= 14 * DAY ? 1 : 0), a: x.age < 18 ? 0 : x.age < 40 ? 1 : x.age < 60 ? 2 : 3, x: x.sex === 'f' ? 'f' : 'm' }))
  if (id === '5') return s.deaths.map((x, i) => cell(SITES[i % 7].id, i, 1, x.avoid ? 1 : 0))
  if (id === '52') return s.proofs.filter((x) => x.place.startsWith('f:')).map((x, i) => cell(x.place.slice(2), i, 1, x.got >= x.need ? 1 : 0))
  if (id === '32') { const n = s.tx.filter((x) => MISSING.includes(x.type)).length; return historyOf('32').filter((r) => r.m === LAST).map((r, i) => ({ ...r, k: i < n ? 1 : 0 })) }
  const k = KPIS.find((x) => x.id === TIMES[id])
  return k ? minutes(s, k) : null
}
/** Past months follow the level of what is recorded now, at the places that record it, so the line has no false step at its end. */
function levelled(m: Measure, old: Row[], now: Row[]): Row[] {
  const sites = new Set(now.map((r) => r.p)), xs = old.filter((r) => sites.has(r.p) && r.m !== LAST), raw = (rs: Row[]) => { const n = rs.reduce((t, r) => t + r.n, 0); return rs.some((r) => r.v) ? quantile(rs.flatMap((r) => r.v ?? []), 0.5) : n ? rs.reduce((t, r) => t + r.k, 0) / n : 0 }
  const all = raw(now) / (raw(xs) || 1), of = new Map([...sites].map((p) => { const a = now.filter((r) => r.p === p), n = a.reduce((t, r) => t + r.n, 0); const own = xs.filter((r) => r.p === p); return [p, { f: n >= LITTLE && raw(a) ? raw(a) / (raw(own) || 1) : all, g: n >= LITTLE ? n / Math.max(1, own.reduce((t, r) => t + r.n, 0) / LAST) : 1 }] as const }))
  return xs.map((r0, i) => { const { f, g } = of.get(r0.p)!, r = r0.v ? r0 : { ...r0, n: Math.max(1, Math.round(r0.n * g)), k: r0.k * g, miss: Math.round(r0.miss * g) }, e = Math.min(r.n, r.k * f), low = Math.floor(e); return r.v ? { ...r, v: r.v.map((v) => Math.max(1, Math.round(v * f))) } : { ...r, k: Math.min(r.n, low + (((i * 7919) % 100) / 100 < e - low ? 1 : 0)) } }).map((r) => (m.unit === 'avg' ? { ...r, k: Math.round(r.k) } : r))
}
const kept = new WeakMap<object, Map<string, Row[]>>()
export function rowsOf(s: State, id: string): Row[] {
  const mine = kept.get(s) ?? new Map<string, Row[]>(), got = mine.get(id)
  kept.set(s, mine)
  if (got) return got
  const now = live(s, id), old = now ? levelled(measureOf(id), historyOf(id), now) : historyOf(id), done = s.rep.tasks.filter((t) => t.m === id && t.again), rows = [...(now ? [...old.filter((r) => r.m !== LAST), ...now] : old), ...done.flatMap((t) => nextMonth(id, t.at))]
  mine.set(id, rows)
  return rows
}

// ---- Counting ----
export interface Fig { v: number | null; n: number; k: number; miss: number; gaps: number }
const PER: Partial<Record<Measure['unit'], number>> = { p: 100, k: 1000, avg: 1 }
export const quantile = (xs: number[], p: number) => { if (!xs.length) return 0; const y = [...xs].sort((a, b) => a - b); return y[Math.min(y.length - 1, Math.ceil(p * y.length) - 1)] }
const round = (x: number) => (Math.abs(x) < 10 ? Math.round(x * 10) / 10 : Math.round(x))
export function calc(q: Pick<Measure, 'unit'>, rows: Pick<Row, 'n' | 'k' | 'miss' | 'v'>[]): Fig {
  const n = rows.reduce((t, r) => t + r.n, 0), k = rows.reduce((t, r) => t + r.k, 0), miss = rows.reduce((t, r) => t + r.miss, 0), per = PER[q.unit], v = !n ? null : per ? (k / n) * per : quantile(rows.flatMap((r) => r.v ?? []), 0.5)
  return { v: v === null ? null : q.unit === 'p' || q.unit === 'min' ? Math.round(v * (v < 10 && q.unit === 'p' ? 10 : 1)) / (v < 10 && q.unit === 'p' ? 10 : 1) : round(v), n, k, miss, gaps: Math.round((100 * miss) / Math.max(1, Math.max(n, n + (rows.some((r) => r.n === 0) ? miss : 0)))) }
}
const placeHit = (where: string, p: string, s: State) => where === 'all' || where === p || where === govOf(p) || where === facOf(s, p)?.district
const hit = (s: State, q: Query, free?: By) => (r: Row) => placeHit(q.at, r.p, s) && (free === 'month' || (r.m >= q.from && r.m <= q.to)) && (q.age === undefined || r.a === q.age) && (!q.sex || r.x === q.sex) && (!q.cover || r.c === q.cover) && (!q.ill || r.d === q.ill) && (!q.dep || r.dep === q.dep)
export const show = (m: Measure, v: number | null): L => v === null ? l('لا بيانات بعد', 'No data yet') : m.unit === 'p' ? l(`${v}%`, `${v}%`) : m.unit === 'min' ? count(v, 'minute') : m.unit === 'day' ? count(v, 'day') : m.unit === 'pt' ? l(`${v} نقطة`, `${v} points`) : l(v.toLocaleString('en'), v.toLocaleString('en'))

/** The gap between districts, first as it is and then as if every district had the same ages and sexes. */
export function gap(s: State, month = LAST): { raw: number; fair: number; rows: { d: string; raw: number; fair: number; n: number }[] } {
  const all = rowsOf(s, '1').filter((r) => r.m === month), total = all.reduce((t, r) => t + r.n, 0), rows = DISTRICTS.map((d) => {
    const xs = all.filter((r) => facOf(s, r.p)?.district === d.id), n = xs.reduce((t, r) => t + r.n, 0); let fair = 0, used = 0
    for (const a of [0, 1, 2, 3]) for (const x of ['m', 'f']) { const g = (r: Row) => r.a === a && r.x === x, w = all.filter(g).reduce((t, r) => t + r.n, 0) / Math.max(1, total), y = xs.filter(g), yn = y.reduce((t, r) => t + r.n, 0); if (yn) { fair += w * (y.reduce((t, r) => t + r.k, 0) / yn); used += w } }
    return { d: d.id, n, raw: Math.round((100 * xs.reduce((t, r) => t + r.k, 0)) / Math.max(1, n)), fair: Math.round((100 * fair) / Math.max(0.0001, used)) }
  }).filter((x) => x.n >= FEWEST).sort((a, b) => b.raw - a.raw), span = (k: 'raw' | 'fair') => (rows.length ? Math.max(...rows.map((x) => x[k])) - Math.min(...rows.map((x) => x[k])) : 0)
  return { raw: span('raw'), fair: span('fair'), rows }
}

export interface Part { id: string; name: L; f: Fig | null; /** A small group, or the one that would give it away. */ hid?: boolean; none?: boolean }
export interface Answer {
  q: Query; m: Measure; f: Fig; small: boolean; none: boolean; grey: boolean; range: [number, number] | null
  parts: Part[]; trend: { m: number; v: number | null }[]; mean: number; lo: number; hi: number; odd: boolean
  before: number | null; peers: number | null; slow: number | null; quality: number
}
const PART = (by: By): ((r: Row) => string) => by === 'place' ? (r) => r.p : by === 'month' ? (r) => `${r.m}` : by === 'age' ? (r) => `${r.a}` : by === 'sex' ? (r) => r.x : by === 'why' ? (r) => r.why : by === 'dep' ? (r) => r.dep : (r) => r.c
export const partName = (s: State, by: By, id: string, now = Date.now()): L => by === 'place' ? facOf(s, id)?.name ?? l(id, id) : by === 'month' ? monthName(+id, now) : by === 'age' ? AGES[+id] : by === 'sex' ? (id === 'm' ? l('ذكور', 'Men and boys') : l('إناث', 'Women and girls')) : by === 'why' ? REASONS[id] : by === 'dep' ? DEPTS4[id] : COVERS[id]
export const monthName = (m: number, now = Date.now()): L => { const d = new Date(now); d.setDate(1); d.setMonth(d.getMonth() - (LAST - m)); const f = (g: string) => d.toLocaleDateString(g, { month: 'short', year: 'numeric' }); return l(f('ar-EG-u-nu-latn'), f('en-GB')) }
/** The 95% range for a share counted from few people. */
export function wilson(k: number, n: number): [number, number] { const z = 1.96, p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), w = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)); return [Math.max(0, Math.round((100 * (c - w)) / d)), Math.min(100, Math.round((100 * (c + w)) / d))] }
/** Hides every group under ten, and one more when a single hidden group could be found by subtraction. */
export function hush(parts: Part[]): Part[] {
  const low = parts.filter((p) => p.f && p.f.n > 0 && p.f.n < FEWEST).map((p) => p.id)
  if (low.length === 1) { const next = parts.filter((p) => p.f && !low.includes(p.id) && p.f.n > 0).sort((a, b) => a.f!.n - b.f!.n)[0]; if (next) low.push(next.id) }
  return parts.map((p) => (low.includes(p.id) ? { ...p, f: null, hid: true } : p))
}
export function answer(s: State, q: Query): Answer {
  const m = measureOf(q.m), all = rowsOf(s, q.m), xs = all.filter(hit(s, q)), f = calc(m, xs), span = q.to - q.from + 1, value = (rs: Row[]) => calc(m, rs).v
  if (q.m === '50') { const g = gap(s, q.to), t = Array.from({ length: MONTHS }, (_, i) => ({ m: i, v: gap(s, i).raw })); return { q, m, f: { v: g.raw, n: g.rows.reduce((n, x) => n + x.n, 0), k: 0, miss: 0, gaps: 0 }, small: false, none: false, grey: false, range: null, parts: g.rows.map((x) => ({ id: x.d, name: DISTRICTS.find((d) => d.id === x.d)!.name, f: { v: x.raw, n: x.n, k: Math.round((x.raw * x.n) / 100), miss: 0, gaps: 0 } })), trend: t, ...limits(t.map((x) => x.v), q.to), before: gap(s, Math.max(0, q.from - span)).raw, peers: null, slow: null, quality: 96 } }
  const keys = PART(q.by), ids = q.by === 'place' ? SITES.filter((x) => (m.at === 'a' || m.at === x.kind) && placeHit(q.at, x.id, s)).map((x) => x.id) : [...new Set(xs.map(keys))].sort()
  // Reasons are shares of those who missed, so they add up to the whole.
  const lost = (r: Row) => (m.up ? r.n - r.k : r.k), missed = xs.reduce((t, r) => t + lost(r), 0)
  const parts = hush(ids.map((id) => { const y = xs.filter((r) => keys(r) === id), k = y.reduce((t, r) => t + lost(r), 0); return { id, name: partName(s, q.by, id), f: !y.length ? null : q.by === 'why' ? { v: Math.round((100 * k) / Math.max(1, missed)), n: k, k, miss: 0, gaps: 0 } : calc(m, y), none: !y.length } }))
  const line = all.filter(hit(s, q, 'month')), months = Math.max(MONTHS, ...line.map((r) => r.m + 1)), trend = Array.from({ length: months }, (_, i) => ({ m: i, v: ((x: Fig) => (x.n < FEWEST ? null : x.v))(calc(m, line.filter((r) => r.m === i))) })), lim = limits(trend.map((x) => x.v), q.to)
  const kind = kindOf(q.at), peers = kind ? value(all.filter((r) => r.m >= q.from && r.m <= q.to && r.p !== q.at && kindOf(r.p) === kind)) : null, vals = xs.flatMap((r) => r.v ?? [])
  return { q, m, f, small: f.n > 0 && f.n < FEWEST, none: f.n === 0, grey: f.gaps > GAPS, range: m.unit === 'p' && f.n >= FEWEST && f.n < LITTLE ? wilson(f.k, f.n) : null, parts, trend, ...lim, before: q.from - span >= 0 ? value(all.filter(hit(s, { ...q, from: q.from - span, to: q.from - 1 }))) : null, peers, slow: vals.length >= FEWEST ? Math.round(quantile(vals, 0.9)) : null, quality: Math.min(100 - f.gaps, ...fieldsFor(q.m, q.at, s).map((x) => x.ok)) }
}
/** The usual band of a line, from how much it moves from month to month. A point inside it is not a change. */
export function limits(xs: (number | null)[], to: number): { mean: number; lo: number; hi: number; odd: boolean } {
  const y = xs.slice(Math.max(0, to - 12), to).filter((x): x is number => x !== null)
  if (y.length < 12) return { mean: 0, lo: 0, hi: 0, odd: false }
  const mean = y.reduce((a, b) => a + b, 0) / y.length, mr = y.slice(1).reduce((t, x, i) => t + Math.abs(x - y[i]), 0) / (y.length - 1), step = mean < 10 ? 10 : 1, lo = Math.max(0, Math.floor((mean - 2.66 * mr) * step) / step), hi = Math.ceil((mean + 2.66 * mr) * step) / step, v = xs[to]
  return { mean: round(mean), lo, hi, odd: v !== null && v !== undefined && (v < lo || v > hi) }
}

// ---- Who sees what ----
/** The part of the country a person may ask about. */
export function scopeOf(c: Cap | null): string {
  if (!c || c.pid) return 'none'
  const [k, id] = c.place.split(/:(.*)/)
  return k === 'f' ? (SITES.some((x) => x.id === id.split(/[#/]/)[0]) ? id.split(/[#/]/)[0] : 'none') : k === 'gov' ? id : k === 'ds' ? id : k === 'b' || k === 'p' ? 'none' : 'all'
}
export const within = (s: State, scope: string, where: string) => scope !== 'none' && (scope === 'all' || scope === where || SITES.filter((x) => placeHit(where, x.id, s)).every((x) => placeHit(scope, x.id, s)) && where !== 'all')
export const placesFor = (s: State, scope: string): { id: string; name: L }[] => scope === 'none' ? [] : [...(scope === 'all' ? [{ id: 'all', name: l('المحافظتان التوضيحيتان', 'Both sample {governorates}') }, ...SAMPLE_GOVS.map((g) => ({ id: g.id, name: g.name }))] : SAMPLE_GOVS.filter((g) => g.id === scope).map((g) => ({ id: g.id, name: g.name }))), ...DISTRICTS.filter((d) => within(s, scope, d.id)).map((d) => ({ id: d.id, name: d.name })), ...SITES.filter((x) => within(s, scope, x.id)).map((x) => ({ id: x.id, name: facOf(s, x.id)!.name }))]
export const keyOf = (q: Query) => [q.m, q.at, q.from, q.to, q.age ?? '', q.sex ?? '', q.cover ?? '', q.ill ?? '', q.dep ?? ''].join('|')
/** The same, with how it is shown. */
export const linkOf = (q: Query) => `${keyOf(q)}|${q.as}|${q.by}`
/** The question a link carries. The answer is worked out again for whoever opens it. */
export function fromKey(key: string): Query | null {
  const [m, at, from, to, age, sex, cover, ill, dep, as, by] = key.split('|'), a = +from, b = +to
  if (!MEASURES.some((x) => x.id === m) || !at || !(a >= 0 && b >= a && b <= LAST + 1)) return null
  return { ...newQuery(m, at), from: a, to: b, ...(age ? { age: +age } : {}), ...(sex === 'm' || sex === 'f' ? { sex } : {}), ...(cover in COVERS ? { cover } : {}), ...(ill === 'htn' || ill === 'dm' ? { ill } : {}), ...(dep in DEPTS4 ? { dep } : {}), ...(as === 'count' ? { as } : {}), ...(['place', 'month', 'age', 'sex', 'dep', 'cover'].includes(by) || (by === 'why' && hasWhy(m)) ? { by: by as By } : {}) }
}
/** Two questions, one inside the other, whose difference is a handful of people. The second is not answered. */
export function reveals(s: State, by: string, q: Query, n: number): boolean {
  const inside = (a: string[], b: string[]) => a[0] === b[0] && a[2] === b[2] && a[3] === b[3] && a.every((x, i) => i < 4 ? true : b[i] === '' || b[i] === x) && within(s, b[1], a[1])
  const me = keyOf(q).split('|')
  return s.rep.asks.some((x) => { const y = x.key.split('|'), gapN = Math.abs(x.n - n); return x.by === by && x.key !== keyOf(q) && gapN > 0 && gapN < FEWEST && (inside(me, y) || inside(y, me)) })
}

// ---- Words into boxes ----
export interface Heard { q: Query; pick: string[] }
/** Reasons are recorded for missed doses only. */
export const hasWhy = (m: string) => DOSE.includes(m)
/** A count that would let someone work out a group under ten is shown as a band. */
export const near = (n: number): L => (n > 0 && n < FEWEST ? l('أقل من 10', 'fewer than 10') : l(n.toLocaleString('en'), n.toLocaleString('en')))
export const total = (f: Fig): L => { const small = [f.k, f.n - f.k].some((x) => x > 0 && x < FEWEST) && f.k <= f.n, r = Math.round(f.n / 10) * 10; return small ? l(`نحو ${r.toLocaleString('en')}`, `about ${r.toLocaleString('en')}`) : near(f.n) }
export function understand(s: State, text: string, scope: string): Heard | null {
  const x = plain(text).replace(/[؟?!.,،]/g, ' '), has = (...w: string[]) => w.some((y) => x.includes(plain(y))), words = x.split(/\s+/).filter((w) => w.length > 2)
  const dose = has('جرع', 'dose'), score = MEASURES.map((m) => { const own = plain(`${m.name.ar} ${m.name.en}`), extra = plain(WORDS[m.id] ?? ''); return { id: m.id, n: words.reduce((t, w) => t + (extra.split(/\s+/).includes(w.replace(/^ال/, '')) ? 3 : own.split(/\s+/).some((o) => o === w || o === `ال${w}`) ? 1 : 0), 0) } }).filter((y) => y.n > 0).sort((a, b) => b.n - a.n), top = score.filter((y) => y.n === score[0]?.n).slice(0, 4)
  const pick = dose ? DOSE : top.map((y) => y.id)
  if (!pick.length) return null
  const place = placesFor(s, scope).find((p) => p.id !== 'all' && has(p.name.ar, p.name.en))?.id ?? placesFor(s, scope)[0]?.id ?? 'all', q: Query = { ...newQuery(pick[0], place), as: has('كم عدد', 'كم مريض', 'how many') ? 'count' : 'value' }
  if (has('الشهر الماضي', 'last month')) q.from = q.to = LAST - 1
  else if (has('السنه', 'العام', 'year')) q.from = LAST - 11
  else if (has('3 اشهر', 'ثلاثه اشهر', 'quarter', 'three months')) q.from = LAST - 2
  if (dose && has('ضغط', 'pressure')) q.ill = 'htn'
  if (dose && has('سكر', 'diabet')) q.ill = 'dm'
  if (has('كبار السن', 'المسنين', 'older', 'elderly')) q.age = 3
  if (has('الاطفال', 'children')) q.age = 0
  if (has('السيدات', 'النساء', 'women')) q.sex = 'f'; else if (has('الرجال', ' men')) q.sex = 'm'
  if (hasWhy(q.m) && has('لماذا', 'سبب', 'why', 'reason')) q.by = 'why'; else if (has('شهريا', 'كل شهر', 'monthly', 'trend')) { q.by = 'month'; q.from = 0 } else if (has('قسم', 'department')) q.by = 'dep'; else if (kindOf(place)) q.by = 'age'
  return { q, pick }
}

// ---- The quality of what is underneath ----
export interface Field { id: string; m: string[]; name: L; place: string; full: number; right: number; same: number; prompt: number; once: number; ok: number; owner: L }
const NAMED: [string, string[], L, L][] = [
  ['hba1c', ['2'], l('السكر التراكمي', 'HbA1c'), l('مدير المعمل', 'Laboratory director')], ['bp', ['1', '51'], l('قراءة الضغط', 'Blood pressure reading'), l('مدير التمريض', 'Nursing director')], ['arrive', ['9', '9.1', '9.4', '10'], l('وقت الوصول', 'Arrival time'), l('الاستقبال', 'Reception')],
  ['why', ['16', '17', '17.1'], l('سبب تفويت الجرعة', 'Reason a dose was missed'), l('مدير الصيدلية', 'Pharmacy director')], ['weight', ['28'], l('الوزن', 'Weight'), l('مدير التمريض', 'Nursing director')], ['reply', ['13'], l('رد الإحالة', 'Referral reply'), l('مدير المكان', 'Head of the place')],
  ['rate', ['29', '31'], l('تقييم الزيارة', 'Visit rating'), l('مسئول الشكاوى', 'Complaints officer')], ['shift', ['38', '41'], l('حضور النوبة', 'Shift attendance'), l('شئون العاملين', 'Staff affairs')], ['cost', ['44', '46'], l('تكلفة الحالة', 'Cost of the case'), l('الحسابات', 'Accounts')], ['cause', ['4', '5'], l('سبب الوفاة', 'Cause of death'), l('مدير الأطباء', 'Medical director')],
]
export function fields(): Field[] {
  return NAMED.flatMap(([id, m, name, owner], i) => SITES.map((x, j) => { const r = (k: number) => 99 - ((i * 7 + j * 5 + k * 11) % 13), east = id === 'hba1c' && govOf(x.id) === SAMPLE_GOVS[1].id, full = east ? 66 - (j % 3) : r(0), right = r(1), same = r(2), prompt = id === 'why' && x.id === 'mal' ? 78 : r(3), once = 100 - ((i + j) % 3); return { id: `${id}:${x.id}`, m, name, place: x.id, full, right, same, prompt, once, ok: Math.min(full, right, same, prompt, once), owner } }))
}
/** A report is as good as its weakest field, never the average. */
export const fieldsFor = (m: string, where: string, s: State) => { const xs = fields().filter((x) => x.m.includes(m) && placeHit(where, x.place, s)), by = new Map<string, number[]>(); for (const x of xs) by.set(x.id.split(':')[0], [...(by.get(x.id.split(':')[0]) ?? []), x.ok]); return [...by.values()].map((v) => ({ ok: Math.round(v.reduce((a, b) => a + b, 0) / v.length) })) }
export const changes = (s: State) => MEASURES.filter((m) => m.id !== '50').flatMap((m) => SAMPLE_GOVS.map((g) => ({ g, a: answer(s, { ...newQuery(m.id, g.id), by: 'sex' }) }))).filter((x) => x.a.odd)
