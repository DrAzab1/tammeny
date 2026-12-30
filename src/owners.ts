import type { Cap } from './accounts'
import { parse } from './people'
import type { Screen } from './state'

/** Specialised pages stand in the lists of the people whose job they are. Everyone else reaches them from "About the platform" or by search. */
const SPECIAL: Partial<Record<Screen, (c: Cap) => boolean>> = {
  log: (c) => ['auditor', 'structure'].includes(c.kind) || parse(c.id).post.id === 'privacy', controls: (c) => parse(c.id).post.family === 'control' || ['auditor', 'structure'].includes(c.kind), kpis: (c) => c.lead || ['stat', 'biostat'].includes(parse(c.id).post.id), master: (c) => c.kind === 'structure',
}
export const owns = (c: Cap | null, to: Screen) => { const f = SPECIAL[to]; return !f || (!!c && !c.pid && f(c)) }
