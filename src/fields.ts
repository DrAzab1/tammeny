import { siteOfTx } from './facility'
import type { Tx } from './flow'
import { ASSESSORS } from './profile/main/facility'
import { ACTS_CPD } from './profile/main/practice'
import { NEEDS_PRAC, pracName, pracOfAcct } from './practice'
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
  if (x.type === 'exam' && st.verb === 'decide') return [{ k: 'result', kind: 'text', name: l('نتيجة الاختبار', 'Exam result'), opts: [['pass', l('اجتاز', 'Passed')], ['fail', l('لم يجتز', 'Not passed')]] }]
  if (x.type === 'qualeq' && x.at === 0) return [{ k: 'ref', kind: 'text', name: l('رقم تأكيد جهة الإصدار', 'Issuer’s confirmation number') }]
  if (x.type === 'pvmanager' && st.verb === 'check' && !x.data?.who) return [{ k: 'who', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(_s) }]
  if (x.type === 'suspend' && x.at === 0) return [{ k: 'until', kind: 'date', name: l('ينتهي الإيقاف في (اختياري)', 'Suspension ends on (optional)') }]
  return []
}
const who = (s: State): [string, L][] => s.pracs.map((p) => [p.id, pracName(p)])
/** Which practitioner a request is about. */
export function startFields(s: State, type: string): Field[] {
  const xs: Field[] = []
  if (NEEDS_PRAC.includes(type) && !(['practice', 'renewprac'].includes(type) && s.acct && pracOfAcct(s, s.acct))) xs.push({ k: 'prac', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(s) })
  if (['pvmanager', 'accprac'].includes(type)) xs.push({ k: 'who', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(s) })
  if (type === 'points') xs.push({ k: 'act', kind: 'text', name: l('النشاط', 'Activity'), opts: ACTS_CPD.map((a) => [a.id, a.name]) })
  if (type === 'board') xs.push({ k: 'place', kind: 'text', name: l('مكان التدريب', 'Training place'), opts: s.facs.filter((f) => ['mal', 'dei', 'a'].includes(f.id)).map((f) => [f.id, f.name]) }, { k: 'sup', kind: 'text', name: l('المشرف', 'Supervisor'), opts: who(s) })
  return xs
}
