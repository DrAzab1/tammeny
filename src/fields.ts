import { siteOfTx } from './facility'
import type { Tx } from './flow'
import { ASSESSORS } from './profile/main/facility'
import { l, type L } from './rules'
import type { State } from './state'

// What a step or a new request asks for besides the note: one short list, shown by the request page.
export interface Field { k: string; name: L; kind: 'text' | 'date' | 'number'; opts?: [string, L][] }
const LIC = ['licclinic', 'lichosp', 'liclab', 'licrad', 'pharmlic', 'renew']
export function fieldsOf(_s: State, x: Tx): Field[] {
  const st = x.steps[x.at], site = siteOfTx(x)
  if (LIC.includes(x.type) && st.verb === 'decide' && site) return [{ k: 'until', kind: 'date', name: l('تاريخ الانتهاء كما ورد في القرار (اختياري)', 'End date as written in the decision (optional)') }]
  if (x.type === 'accvisit' && x.at === 0) return [{ k: 'assessor', kind: 'text', name: l('المقيّم', 'Assessor'), opts: ASSESSORS.map((a) => [a.id, a.name]) }]
  if (x.type === 'accdecide' && st.verb === 'decide') return [{ k: 'result', kind: 'text', name: l('قرار اللجنة', 'Committee decision'), opts: [['full', l('اعتماد كامل', 'Full accreditation')], ['prelim', l('اعتماد مبدئي', 'Provisional')], ['defer', l('تأجيل', 'Deferred')]] }]
  return []
}
export function startFields(_s: State, _type: string): Field[] { return [] }
