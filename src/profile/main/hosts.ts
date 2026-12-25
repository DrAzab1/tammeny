import type { Screen } from '../../state'

// Demo data and settings used by access.ts.
/** Who to sign in as for a screen this account cannot open. */
export const HOSTS: Partial<Record<Screen, string>> = { brief: 'minister@top', me: 'pt:p1', physio: 'pt:p4', hospital: 'famdoc@f:tun', visits: 'visitor@f:tun', login: 'visitor@f:tun', hub: 'spec@n100', letters: 'under@gov:dma', tree: 'structure@n107', hr: 'nurse@f:mal/obgyn', cover: 'reviewer@b:uhia', bodies: 'areg@b:acc', sites: 'inspector@gov:dma', pracs: 'hhead@f:mal', track: 'dshort@b:drug', payer: 'imembers@b:hio', now: 'minister@top', liab: 'pt:p1', amb: 'broom@b:amb', refer: 'famdoc@f:tun', samples: 'chemist@f:mal', rx: 'pharm@f:mal', stock: 'store@f:mal', 'svc-supply': 'store@f:mal', money: 'spec@n100', unit: 'pharm@f:mal', between: 'under@gov:dma', flows: 'structure@n107', staff: 'under@gov:dma', kpis: 'under@gov:dma' }
