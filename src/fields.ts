import { siteOfTx } from './facility'
import type { Tx } from './flow'
import { ASSESSORS } from './profile/main/facility'
import { ACTS_CPD } from './profile/main/practice'
import { NEEDS_PRAC, pracName, pracOfAcct } from './practice'
import { capOf } from './accounts'
import { goodName } from './money'
import { devEnded, hereOf } from './track'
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
  if (x.type === 'expback') return [{ k: 'qty', kind: 'number', name: l('الكمية المستلمة', 'Quantity received') }]
  if (x.type === 'grantkind' && x.at === 1) return [{ k: 'regno', kind: 'text', name: l('رقم تسجيل الصنف', 'Registration number') }, { k: 'until', kind: 'date', name: l('تاريخ الصلاحية', 'Expiry date') }]
  if (x.type === 'necessity' && st.verb === 'attach') return [{ k: 'until', kind: 'date', name: l('نهاية مدة الضرورة', 'End of the necessity period') }]
  if (x.type === 'purchase' && x.data?.via === 'out' && ['buy', 'pay'].includes(st.role) && !x.data.doc) return [{ k: 'doc', kind: 'text', name: l('سند الضرورة', 'Necessity document'), opts: _s.tx.filter((y) => y.type === 'necessity' && y.status === 'done').map((y) => [y.id, l(y.no, y.no)]) }]
  if (x.type === 'recall' && x.at === 0 && !x.data?.lot) return [{ k: 'lot', kind: 'text', name: l('رقم التشغيلة', 'Batch number') }]
  if (x.type === 'pharmlic' && st.verb === 'decide') return [{ k: 'who', kind: 'text', name: l('الصيدلي المسئول', 'Responsible pharmacist'), opts: _s.pracs.filter((y) => y.job === 'pharm').map((y) => [y.id, pracName(y)]) }]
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
  const items = (): [string, L][] => s.products.map((x) => [x.item, goodName(x.item)]), here = hereOf(s.acct ? capOf(s, s.acct) : null)
  const item = (): Field => ({ k: 'item', kind: 'text', name: l('الصنف', 'Item'), opts: items() })
  if (['shortage', 'need', 'trackreg'].includes(type)) xs.push(item())
  if (type === 'need') xs.push({ k: 'qty', kind: 'number', name: l('الكمية السنوية', 'Yearly quantity') })
  if (type === 'trackreg') xs.push({ k: 'until', kind: 'date', name: l('يبدأ المنع في', 'Blocking starts on') })
  if (type === 'recall') xs.push({ k: 'lot', kind: 'text', name: l('رقم التشغيلة', 'Batch number'), opts: [...new Set(s.ledger.filter((b) => !b.who).map((b) => b.no))].map((n) => [n, l(n, n)]) })
  if (type === 'expback') xs.push({ k: 'batch', kind: 'text', name: l('التشغيلة المنتهية', 'Expired batch'), opts: s.ledger.filter((b) => b.expiry <= Date.now() && b.qty > 0 && (!here || b.place === here)).map((b) => [b.id, l(`${goodName(b.item).ar} · ${b.no} · ${b.qty}`, `${goodName(b.item).en} · ${b.no} · ${b.qty}`)]) })
  if (type === 'purchase') xs.push({ k: 'via', kind: 'text', name: l('طريق الشراء', 'How it is bought'), opts: [['unified', l('الشراء الموحد', 'Unified procurement')], ['out', l('خارج الشراء الموحد للضرورة', 'Outside it, by necessity')]] })
  if (['devfix', 'repair', 'scrap'].includes(type)) xs.push({ k: 'dev', kind: 'text', name: l('الرقم الوطني للجهاز', 'National device number'), opts: s.devs.filter((x) => !devEnded(x) && (!here || x.place === here)).map((x) => [x.no, l(`${x.name.ar} · ${x.no}`, `${x.name.en} · ${x.no}`)]) })
  if (type === 'board') xs.push({ k: 'place', kind: 'text', name: l('مكان التدريب', 'Training place'), opts: s.facs.filter((f) => ['mal', 'dei', 'a'].includes(f.id)).map((f) => [f.id, f.name]) }, { k: 'sup', kind: 'text', name: l('المشرف', 'Supervisor'), opts: who(s) })
  return xs
}
