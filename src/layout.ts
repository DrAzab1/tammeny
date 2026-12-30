import { modeOf } from './modes'
import { DOORS5, SERVICES5, type DoorId, type Service5 } from './profile/main/doors'
import { FIRST, FOLDS, ILL, JOINED, TOP, type Joined } from './profile/main/doorsMap'
import type { Mode } from './profile/main/modes'
import { chartOf } from './platform'
import { typeOf } from './catalog'
import { fits } from './person'
import { l, type L } from './rules'
import type { State } from './state'

/** One card on the citizen's page: a service, or several that people see as one thing. */
export interface Tile { key: string; no: number; name: L; ways: Mode[]; joined?: Joined }
export const MOST = 6
const byNo = (n: number): Service5 => SERVICES5.find((x) => x.no === n)!
export const joinedOf = (no?: number) => (no ? JOINED.find((x) => x.nos.includes(no)) : undefined)
/** A profile may have no request behind a service. It is then not offered there. */
export const given = (y: Service5) => y.way !== 'ask' || !!typeOf(y.to)
const open = (s: State, y: Service5, now: number) => given(y) && (y.way !== 'ask' || fits(s, s.me, { svc: y.to }, now).v !== 'no')
/** The numbers of a joined entry that suit this person. */
export const partsOf = (s: State, j: Joined, now: number) => j.nos.filter((n) => open(s, byNo(n), now))
/** Where a joined entry opens: what is on the record, then the first. */
export function startOf(s: State, j: Joined, now: number): number {
  const xs = partsOf(s, j, now)
  if (j.id !== 'ill') return xs[0]
  // The first illness on the record leads.
  for (const p of chartOf(s, s.me).problems) { const hit = ILL.find(([re, n]) => re.test(p.en) && xs.includes(n)); if (hit) return hit[1] }
  return xs[0]
}
function tile(s: State, k: string, now: number, way: Mode | 'all'): Tile | null {
  const j = k.startsWith('@') ? JOINED.find((x) => x.id === k.slice(1))! : null, nos = j ? partsOf(s, j, now) : [+k].filter((n) => open(s, byNo(n), now))
  const hit = way === 'all' ? nos : nos.filter((n) => modeOf(byNo(n)).includes(way))
  if (!hit.length) return null
  const no = j ? (way === 'all' ? startOf(s, j, now) : hit[0]) : hit[0]
  return { key: k, no, name: j ? j.name : byNo(no).name, ways: modeOf(byNo(no)), joined: j ?? undefined }
}
/** Six cards at most: what suits the record first, then what is used most. The rest is folded under short headings. */
export function layout(s: State, door: DoorId, now: number, way: Mode | 'all' = 'all'): { top: Tile[]; folds: { name: L; xs: Tile[] }[] } {
  const p = s.patients.find((x) => x.id === s.me)!, first = [...(p.pregnant ? FIRST.preg : []), ...(p.age < 18 ? FIRST.child : []), ...(p.age >= 60 ? FIRST.old : [])].filter((n) => byNo(n).door === door).map(String)
  const see = (ks: string[]) => ks.map((k) => tile(s, k, now, way)).filter((x): x is Tile => !!x), front = see([...new Set([...first, ...TOP[door].split(' ')])]), top = front.slice(0, MOST), rest = front.slice(MOST), on = new Set(top.map((x) => x.key))
  const folds = FOLDS[door].map(([name, ks]) => ({ name, xs: see(ks.split(' ')).filter((x) => !on.has(x.key) && !rest.some((y) => y.key === x.key)) }))
  // With a filter on, a short list needs no folding.
  if (way !== 'all') { const all = [...front, ...folds.flatMap((x) => x.xs)]; return { top: all.slice(0, MOST), folds: all.length > MOST ? [{ name: l('المزيد', 'More'), xs: all.slice(MOST) }] : [] } }
  return { top, folds: [...(rest.length ? [{ name: l('المزيد', 'More'), xs: rest }] : []), ...folds].filter((x) => x.xs.length) }
}
export const doorName = (id: DoorId) => DOORS5.find((x) => x.id === id)!.name
