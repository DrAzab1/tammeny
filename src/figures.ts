import type { Cap } from './accounts'
import { MEASURES } from './profile/main/measures'
import { answer, newQuery, placesFor, scopeOf, type Query } from './report'
import type { State } from './state'

/** Figures past their target, from most to least, for the place this leader is in charge of. A department starts with the ones it owns. */
export function figuresOf(s: State, c: Cap, n = 3): Query[] {
  const at = c.lead ? placesFor(s, scopeOf(c))[0]?.id : undefined
  if (at === undefined) return []
  const local = c.place.startsWith('f:'), own = c.place.startsWith('n') ? MEASURES.filter((m) => m.owner === +c.place.slice(1)) : [], off = (xs: typeof MEASURES) => xs.map((m) => ({ m, a: answer(s, newQuery(m.id, at)) })).filter(({ m, a }) => a.f.v !== null && !a.small && !a.none && !a.grey && (m.up ? a.f.v < m.target : a.f.v > m.target)).map(({ m, a }) => ({ q: a.q, far: Math.abs(a.f.v! - m.target) / Math.max(1, m.target) + (a.odd ? 1 : 0) })).sort((x, y) => y.far - x.far).map((x) => x.q)
  const mine = off(own)
  return [...mine, ...(mine.length < n ? off(MEASURES.filter((m) => !own.includes(m) && !(local && m.id === '50'))) : [])].slice(0, n)
}
