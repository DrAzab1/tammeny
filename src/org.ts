import { l, type L } from './rules'
export { LEVELS, SEAT, SHIFT } from './profile/structure'
import { TREE, OWNS } from './profile/structure'
import { BODY_WORK } from './profile/main/bodywork'
import { U } from './profile/main/units'

// The Ministry's approved job structure: decision 5 of 2024 of the Central Agency for Organization and Administration,
// as amended by decision 22 of 2024. Numbers follow the decision. English names are our translation.
export type Level = 'sector' | 'central' | 'general' | 'unit'
export interface Node { n: number; level: Level; parent: number | null; name: L }
export const NODES: Node[] = []
{
  const up: number[] = [], kind: Record<string, Level> = { s: 'sector', c: 'central', g: 'general', u: 'unit' }
  for (const row of TREE.trim().split('\n')) {
    const [head, ar, en] = row.split('|'), m = /^(\.*)(\w) (\d+)$/.exec(head)!, deep = m[1].length
    up[deep] = +m[3]
    NODES.push({ n: +m[3], level: kind[m[2]], parent: deep ? up[deep - 1] : null, name: l(ar, en) })
  }
}
export const nodeOf = (n: number) => NODES.find((x) => x.n === n)!
/** The approved name of a department, by its number. No other file types a department name. */
export const dep = (n: number): L => nodeOf(n).name
export const sectorName = (n: number): L => l(`{sector.a} ${dep(n).ar}`, `${dep(n).en} {sector}`)

export const OWNER: Record<string, number> = { ...Object.fromEntries(Object.entries(BODY_WORK).map(([id, w]) => [id, U[w.owner]])), ...Object.fromEntries(OWNS.trim().split('\n').flatMap((row) => { const [n, ...ids] = row.split(' '); return ids.map((id) => [id, +n]) })) }
