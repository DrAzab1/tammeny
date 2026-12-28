import { LEAVE_KINDS } from './leave'
import { dealAt, siteOfTx, sitesOf } from './facility'
import type { Tx } from './flow'
import { ASSESSORS } from './profile/main/facility'
import { ACTS_CPD } from './profile/main/practice'
import { NEEDS_PRAC, pracName, pracOfAcct } from './practice'
import { capOf, fileNo } from './accounts'
import { errVisits } from './liability'
import { payerAt } from './payer'
import { DISTRICTS, facOf, govName, SAMPLE_GOVS } from './places'
import { CAUSES, PANELS, RESULTS } from './profile/main/liability'
import { goodName } from './money'
import { devEnded, hereOf } from './track'
import { stepAt, workOf, type Ask } from './work'
import { l, type L } from './rules'
import { limOf, type Lim } from './values'
import type { State } from './state'

// What a step or a new request asks for besides the note: one short list, shown by the request page.
export interface Field { k: string; name: L; kind: 'text' | 'date' | 'number'; opts?: [string, L][]; /** What a number or a date may be. */ lim?: Lim }
/** Services of the curative bodies with a published price. */
export const PRICED: [string, L][] = [['dialysis', l('جلسة غسيل كلوي', 'Dialysis session')], ['cathlab', l('قسطرة قلب', 'Cardiac catheter')]]
const YES: [string, L][] = [['yes', l('نعم', 'Yes')], ['no', l('لا', 'No')]]
const LIC = ['licclinic', 'lichosp', 'liclab', 'licrad', 'pharmlic', 'renew']
const asked = (s: State, f: Ask): Field => ({ k: f.k, name: f.name, kind: f.kind, lim: f.lim, opts: f.opts && !f.opts.length ? who(s) : f.opts })
export function fieldsOf(_s: State, x: Tx): Field[] {
  const own = stepAt(x)
  if (own) return own.asks.map((f) => asked(_s, f))
  const st = x.steps[x.at], site = siteOfTx(x)
  if (LIC.includes(x.type) && st.verb === 'decide' && site) return [{ k: 'until', kind: 'date', lim: limOf('1..3650'), name: l('تاريخ الانتهاء كما ورد في القرار (اختياري)', 'End date as written in the decision (optional)') }]
  if (x.type === 'accvisit' && x.at === 0) return [{ k: 'assessor', kind: 'text', name: l('المقيّم', 'Assessor'), opts: ASSESSORS.map((a) => [a.id, a.name]) }]
  if (x.type === 'accdecide' && st.verb === 'decide') return [{ k: 'result', kind: 'text', name: l('قرار اللجنة', 'Committee decision'), opts: [['full', l('اعتماد كامل', 'Full accreditation')], ['prelim', l('اعتماد مبدئي', 'Provisional')], ['defer', l('تأجيل', 'Deferred')]] }]
  if (x.type === 'mederr' && x.at === 0) return [{ k: 'panel', kind: 'text', name: l('اللجنة الفرعية', 'Subcommittee'), opts: PANELS.map((y) => [y.id, y.name]) }]
  if (x.type === 'mederr' && x.at === 1) return [{ k: 'result', kind: 'text', name: l('نتيجة التقرير', 'Result of the report'), opts: RESULTS }, { k: 'cause', kind: 'text', name: l('السبب', 'Cause'), opts: CAUSES }]
  if (x.type === 'settle2' && st.verb === 'decide' && x.data?.case) return [{ k: 'yes1', kind: 'text', name: l('موافقة المريض المكتوبة', 'Patient’s written consent'), opts: YES }, { k: 'yes2', kind: 'text', name: l('موافقة الممارس المكتوبة', 'Practitioner’s written consent'), opts: YES }, { k: 'amount', kind: 'number', lim: limOf('money'), name: l('التعويض {money.by}', 'Compensation in {cur}') }, { k: 'waive', kind: 'text', name: l('هل تنص على عدم التظلم؟', 'Does it rule out an appeal?'), opts: YES }]
  if (['refuniv', 'refteach'].includes(x.type) && x.at === 0) return [{ k: 'bed', kind: 'text', name: l('رقم السرير', 'Bed number') }]
  if (x.type === 'hioref' && st.verb === 'decide') return [{ k: 'ceiling', kind: 'number', lim: limOf('money'), name: l('سقف التحويل {money.by}', 'Ceiling in {cur}') }, { k: 'until', kind: 'date', lim: limOf('1..365'), name: l('ينتهي في', 'Ends on') }]
  if (x.type === 'hiomove' && x.at === 0 && x.pid) return [{ k: 'until', kind: 'date', lim: limOf('0..180'), name: l('يبدأ النظام الجديد في', 'The new system starts on') }]
  if (x.type === 'state' && x.at === 0) return ['1', '2', '3'].map((n) => ({ k: `d${n}`, kind: 'text' as const, name: l(`طبيب اللجنة ${n}`, `Committee doctor ${n}`) }))
  if (x.type === 'state' && x.at === 1) return [{ k: 'amount', kind: 'number', lim: limOf('money'), name: l('مبلغ القرار {money.by}', 'Amount in {cur}') }]
  if (x.type === 'exclude' && st.verb === 'decide') return [{ k: 'alt', kind: 'text', name: l('البديل للمرضى', 'Alternative for patients'), opts: sitesOf(_s).filter((y) => dealAt(_s, y.id, Date.now()).st === 'valid' && y.id !== siteOfTx(x)).map((y) => [y.id, y.name]) }]
  if (x.type === 'govjoin' && st.verb === 'attach') return [{ k: 'until', kind: 'date', lim: limOf('0..1825'), name: l('يوم النقل', 'Moving day') }]
  if (x.type === 'places' && st.verb === 'decide') return [{ k: 'n', kind: 'number', lim: limOf('0..500'), name: l('السعة المعتمدة', 'Approved capacity') }]
  if (x.type === 'expback') return [{ k: 'qty', kind: 'number', lim: limOf('1..1000000'), name: l('الكمية المستلمة', 'Quantity received') }]
  if (x.type === 'grantkind' && x.at === 1) return [{ k: 'regno', kind: 'text', name: l('رقم تسجيل الصنف', 'Registration number') }, { k: 'until', kind: 'date', lim: limOf('exp'), name: l('تاريخ الصلاحية', 'Expiry date') }]
  if (x.type === 'necessity' && st.verb === 'attach') return [{ k: 'until', kind: 'date', lim: limOf('1..365'), name: l('نهاية مدة الضرورة', 'End of the necessity period') }]
  if (x.type === 'purchase' && x.data?.via === 'out' && ['buy', 'pay'].includes(st.role) && !x.data.doc) return [{ k: 'doc', kind: 'text', name: l('سند الضرورة', 'Necessity document'), opts: _s.tx.filter((y) => y.type === 'necessity' && y.status === 'done').map((y) => [y.id, l(y.no, y.no)]) }]
  if (x.type === 'recall' && x.at === 0 && !x.data?.lot) return [{ k: 'lot', kind: 'text', name: l('رقم التشغيلة', 'Batch number') }]
  if (x.type === 'pharmlic' && st.verb === 'decide') return [{ k: 'who', kind: 'text', name: l('الصيدلي المسئول', 'Responsible pharmacist'), opts: _s.pracs.filter((y) => y.job === 'pharm').map((y) => [y.id, pracName(y)]) }]
  if (x.type === 'exam' && st.verb === 'decide') return [{ k: 'result', kind: 'text', name: l('نتيجة الاختبار', 'Exam result'), opts: [['pass', l('اجتاز', 'Passed')], ['fail', l('لم يجتز', 'Not passed')]] }]
  if (x.type === 'qualeq' && x.at === 0) return [{ k: 'ref', kind: 'text', name: l('رقم تأكيد جهة الإصدار', 'Issuer’s confirmation number') }]
  if (x.type === 'pvmanager' && st.verb === 'check' && !x.data?.who) return [{ k: 'who', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(_s) }]
  if (x.type === 'suspend' && x.at === 0) return [{ k: 'until', kind: 'date', lim: limOf('1..730'), name: l('ينتهي الإيقاف في (اختياري)', 'Suspension ends on (optional)') }]
  return []
}
const who = (s: State): [string, L][] => s.pracs.map((p) => [p.id, pracName(p)])
/** Which practitioner a request is about. */
export function startFields(s: State, type: string): Field[] {
  const xs: Field[] = (workOf(type)?.first ?? []).map((f) => asked(s, f))
  if (type === 'leave') xs.push({ k: 'kind', kind: 'text', name: l('نوع الإجازة. المدة يحددها القانون', 'Type of leave. The law sets its length'), opts: LEAVE_KINDS }, { k: 'from', kind: 'date', lim: limOf('0..180'), name: l('أول يوم', 'First day') }, { k: 'to', kind: 'date', lim: limOf('0..365>from'), name: l('آخر يوم', 'Last day') })
  if (type === 'refund') xs.push({ k: 'amount', kind: 'number', lim: limOf('money'), name: l('المبلغ المدفوع {money.by}', 'Amount paid, in {cur}') })
  if (NEEDS_PRAC.includes(type) && !(['practice', 'renewprac'].includes(type) && s.acct && pracOfAcct(s, s.acct))) xs.push({ k: 'prac', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(s) })
  if (['pvmanager', 'accprac'].includes(type)) xs.push({ k: 'who', kind: 'text', name: l('الممارس', 'Practitioner'), opts: who(s) })
  if (type === 'points') xs.push({ k: 'act', kind: 'text', name: l('النشاط', 'Activity'), opts: ACTS_CPD.map((a) => [a.id, a.name]) })
  const items = (): [string, L][] => s.products.map((x) => [x.item, goodName(x.item)]), here = hereOf(s.acct ? capOf(s, s.acct) : null)
  const item = (): Field => ({ k: 'item', kind: 'text', name: l('الصنف', 'Item'), opts: items() })
  if (['shortage', 'need', 'trackreg'].includes(type)) xs.push(item())
  if (type === 'need') xs.push({ k: 'qty', kind: 'number', lim: limOf('1..100000000'), name: l('الكمية السنوية', 'Yearly quantity') })
  if (type === 'trackreg') xs.push({ k: 'until', kind: 'date', lim: limOf('0..365'), name: l('يبدأ المنع في', 'Blocking starts on') })
  if (type === 'recall') xs.push({ k: 'lot', kind: 'text', name: l('رقم التشغيلة', 'Batch number'), opts: [...new Set(s.ledger.filter((b) => !b.who).map((b) => b.no))].map((n) => [n, l(n, n)]) })
  if (['hiomove', 'hioref'].includes(type)) xs.push({ k: 'who', kind: 'text', name: l('رقم المنتفع', 'Member number'), opts: s.patients.filter((p) => payerAt(s, p.id, Date.now()) === 'hio').map((p) => [p.id, l(fileNo(p.id), fileNo(p.id))]) })
  if (type === 'mederr') { const pid = s.acct && capOf(s, s.acct)?.pid ? s.me : null; if (pid) xs.push({ k: 'visit', kind: 'text', name: l('الزيارة', 'Visit'), opts: errVisits(s, pid).map((v) => { const d = new Date(v.ts).toISOString().slice(0, 10), f = facOf(s, v.fac)?.name; return [v.id, l(`${f?.ar ?? ''} ${d}`, `${f?.en ?? ''} ${d}`)] as [string, L] }) }) }
  if (type === 'settle2') xs.push({ k: 'case', kind: 'text', name: l('الشكوى', 'Complaint'), opts: s.tx.filter((x) => x.type === 'mederr' && x.status === 'done').map((x) => [x.id, l(x.no, x.no)]) })
  if (type === 'ambcall') xs.push({ k: 'where', kind: 'text', name: l('مكان البلاغ', 'Where the call is'), opts: DISTRICTS.filter((x) => SAMPLE_GOVS.some((g) => g.id === x.gov)).map((x) => [x.id, x.name]) })
  if (type === 'govjoin') xs.push({ k: 'gov', kind: 'text', name: l('{governorate}', '{Governorate}'), opts: SAMPLE_GOVS.map((g) => [g.id, govName(g.id)]) })
  if (type === 'places') xs.push({ k: 'place', kind: 'text', name: l('المكان', 'Place'), opts: sitesOf(s).filter((y) => y.beds > 0).map((y) => [y.id, y.name]) })
  if (type === 'ccoprice') xs.push({ k: 'item', kind: 'text', name: l('الخدمة', 'Service'), opts: PRICED }, { k: 'price', kind: 'number', lim: limOf('money'), name: l('السعر {money.by}', 'Price in {cur}') }, { k: 'until', kind: 'date', lim: limOf('0..365'), name: l('يسري من', 'In force from') })
  if (type === 'expback') xs.push({ k: 'batch', kind: 'text', name: l('التشغيلة المنتهية', 'Expired batch'), opts: s.ledger.filter((b) => b.expiry <= Date.now() && b.qty > 0 && (!here || b.place === here)).map((b) => [b.id, l(`${goodName(b.item).ar} · ${b.no} · ${b.qty}`, `${goodName(b.item).en} · ${b.no} · ${b.qty}`)]) })
  if (type === 'purchase') xs.push({ k: 'via', kind: 'text', name: l('طريق الشراء', 'How it is bought'), opts: [['unified', l('الشراء الموحد', 'Unified procurement')], ['out', l('خارج الشراء الموحد للضرورة', 'Outside it, by necessity')]] })
  if (['devfix', 'repair', 'scrap'].includes(type)) xs.push({ k: 'dev', kind: 'text', name: l('الرقم الوطني للجهاز', 'National device number'), opts: s.devs.filter((x) => !devEnded(x) && (!here || x.place === here)).map((x) => [x.no, l(`${x.name.ar} · ${x.no}`, `${x.name.en} · ${x.no}`)]) })
  if (type === 'board') xs.push({ k: 'place', kind: 'text', name: l('مكان التدريب', 'Training place'), opts: s.facs.filter((f) => ['mal', 'dei', 'a'].includes(f.id)).map((f) => [f.id, f.name]) }, { k: 'sup', kind: 'text', name: l('المشرف', 'Supervisor'), opts: who(s) })
  return xs
}
