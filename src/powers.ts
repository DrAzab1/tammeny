import { nodeOf } from './org'
import { leadOf, limitOf, parse } from './people'
import { type L } from './rules'
export { LEVELS } from './profile/rights'
import { LEVELS, BY_POST } from './profile/rights'
import { UN } from './profile/main/units'

// What each level of the Ministry may do. The reducer, the menus and the page of levels all read this one table.
// The figures and the rights are our proposal, for the Ministry to review.
export type LevelId = 'minister' | 'aide' | 'sector' | 'central' | 'general' | 'unit' | 'dir' | 'governor' | 'dep' | 'dist' | 'fac' | 'ward' | 'staff'
export interface Rights {
  name: L; sees: L
  /** Signs the unit's letters and approves requests, up to a limit. */
  sign: boolean
  circ: L | null
  /** Issues directives to the units below. */
  order: boolean
  plan: 'ok' | 'do' | 'see' | null
  /** Opens the national map, the priorities and the overview. */
  map: boolean
  /** Decides placements, or only asks for them. */
  people: 'ok' | 'ask' | null
  /** Gives a written delegation. */
  give: boolean
  like: string
}
export function levelOfUser(id: string): LevelId {
  if (id.startsWith('pt:')) return 'staff'
  const { post, place } = parse(id)
  return post.id === 'head' ? nodeOf(+place.slice(1)).level : BY_POST[post.id] ?? 'staff'
}
export const rightsOf = (id: string): Rights => LEVELS[levelOfUser(id)]
export const moneyOf = (k: LevelId) => limitOf(LEVELS[k].like)
/** The Minister's office works for the Minister, so both sign from the same box. */
export const heads = (id: string, place: string) => id === leadOf(place) || (place === 'top' && id === `head@${UN.office}`)
