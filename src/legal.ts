import { l, type L } from './rules'
export { LEGAL, BY_SCREEN, BY_TYPE, BY_STEP, BY_CONTROL, BY_CUT } from './profile/legal'
import { LEGAL } from './profile/legal'

// Where each rule of the platform stands in law. This is an initial research review: a rule turns `checked`
// only when the author confirms the official text. A rule works in the same way whatever its state is.
export type LegalState = 'existing' | 'amend' | 'new'
export interface Source { law: L; no?: number; year?: number; art: string[] }
export interface LegalRule { id: string; state: LegalState; rule: L; src: Source[]; link: string; proposed: string[]; checked: boolean }

export const STATES: Record<LegalState, { tone: string; name: L }> = {
  existing: { tone: 'green', name: l('سند قائم', 'In force') },
  amend: { tone: 'yellow', name: l('تعديل تشريعي مقترح', 'Proposed amendment') },
  new: { tone: 'blue', name: l('تشريع جديد مقترح', 'Proposed new law') },
}
export const legalOf = (id: string): LegalRule => LEGAL.find((x) => x.id === id)!

const ORDER: LegalState[] = ['new', 'amend', 'existing']
/** The rules of one card, the least settled first. The first one is what the tag shows. */
export const settled = (ids: string[] = []): LegalRule[] => [...new Set(ids)].map(legalOf).sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))
export const sourceText = (x: Source): L => {
  const no = x.no ? [` ${x.no} لسنة ${x.year}`, ` ${x.no} of ${x.year}`] : x.year ? [` ${x.year}`, ` ${x.year}`] : ['', '']
  return l(`${x.law.ar}${no[0]}${x.art.length ? `، ${x.art.map((a) => `م${a}`).join(' و')}` : ''}`, `${x.law.en}${no[1]}${x.art.length ? `, ${x.art.length > 1 ? 'arts.' : 'art.'} ${x.art.map((a) => a.replace(' مكررًا', ' bis')).join(', ')}` : ''}`)
}
export const sourcesText = (x: LegalRule): L => l(x.src.map((y) => sourceText(y).ar).join('؛ '), x.src.map((y) => sourceText(y).en).join('; '))
