import { allHits, caseOf, inAudit } from './checks'
import type { State } from './state'

export { inAudit }
/** Results that no auditor has sorted yet. */
export const checksLeft = (s: State) => allHits(s).filter((h) => !caseOf(s, h.key)).length
