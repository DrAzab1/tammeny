import type { LegalState } from '../../legal'
import { l } from '../../rules'
import * as main from '../main/legal'

// An invented country with one health act. Some rules are already law here, and others still need one.
const STATE: Record<string, LegalState> = { oneRecord: 'existing', whoOpened: 'existing', publish: 'new', esign: 'new', buying: 'amend' }
export const LEGAL = main.LEGAL.map((r, i) => {
  const state = STATE[r.id] ?? r.state
  return { ...r, state, src: state === 'new' ? [] : [{ law: l('قانون الصحة التوضيحي رقم', 'Sample Health Act'), no: 7, year: 2031, art: [String(i + 1)] }], proposed: state === 'existing' ? [] : [String(i + 1)] }
})
