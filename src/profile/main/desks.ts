import type { Screen } from '../../state'

// The department that answers a suggestion made on each staff screen.
export const DESK: Partial<Record<Screen, number>> = { unit: 86, doctor: 87, hospital: 60, hub: 32, letters: 103, staff: 94, flows: 28, kpis: 99, healthmap: 38, ministry: 39, audit: 28, controls: 28, master: 24, security: 97, 'svc-rx': 55, cover: 40, refer: 56, samples: 70, hr: 110, between: 54, connect: 54, plan: 38, checkdoc: 99, log: 28, 'svc-supply': 103 }
/** The departments that verify a qualification. */
export const CHECKERS = [109, 107]
