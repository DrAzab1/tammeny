import { facClaims } from '../../claims'
import { allocate, CANDIDATES, freshWorkforce, movePlaced } from '../../workforce'
import { count } from '../../count'
import { network } from '../../relations'
import { reportProblems, TYPES, typeOf } from '../../catalog'
import { firstBroken, sealAll } from '../../chain'
import { isStop } from '../../controls'
import { bodyOf } from '../../fit'
import { act, climb, start, type ActInput, type Tx } from '../../flow'
import { recordStop } from '../../guards'
import { capOf } from '../../accounts'
import { breakGlass, confirmOld, discharge, orderStep, place, seedCharts, waitingAck, warnings, type Chart } from '../../hospital'
import { platform } from '../../platform'
import { l, type L } from '../../rules'
import { advance } from './seed'
import { reduce } from '../../engine'
import { seedBuys } from '../../money'
import { seedPlan } from '../../plan'
import { initial, type Action } from '../../state'
import { LIMITS } from '../limits'

const T0 = 1_800_000_000_000
/** `trust` unwraps a result that must be valid; the attempt after it is the one under test. */
const trust = <X extends object>(x: X): Exclude<X, { control: string }> => { if (isStop(x)) throw new Error(x.msg.en); return x as Exclude<X, { control: string }> }
const said = (x: object): L | null => (isStop(x) ? x.msg : null)
const FUND = { ...seedPlan(T0), buys: seedBuys() }
const buy = (amount: number, title = 'x', by: 'emp' | 'head' = 'emp', all: Tx[] = []) => start(typeOf('purchase'), by, { title, amount, vendor: 'v', line: 'ln17', buy: 'b6', qty: 1 }, all, `t${title}`, `N-${title}`, T0, FUND)
const chart = (id: string): Chart => ({ ...seedCharts(T0)[id], ...(id === 'p1' ? { at: 'er' } : {}) }) // p1 is tried as an emergency patient
const WHO0 = initial('both', T0).patients, bodyAt = (id: string) => bodyOf(WHO0.find((p) => p.id === id), T0)
const withOrder = (id: string, dept: string, item: string) => trust(place(chart(id), item, dept, 'سبب', bodyAt(id), 'z', T0))

/** The real reducer, step by step on a fresh copy. What the last step was refused with is the result. */
const go = (...xs: Action[]): L | null => xs.reduce((s, a) => reduce(s, a, T0), initial('both', T0)).stop?.msg ?? null

/** A request about one facility, stopped before the step it stands at. */
const pass = (type: string, site: string, at: number, p: ActInput = {}, by?: string): L | null => { const s = initial('both', T0), x = trust(start(typeOf(type), 'emp', { title: 'x', on: `site:${site}` }, [], 'pr', 'N', T0, FUND)); return recordStop(s, { ...x, at }, by ? capOf(s, by) : null, p, T0)?.msg ?? null }

/** Each probe really tries to break one control on a throwaway copy. A missing message means the control failed. */
export const PROBES: Record<string, { try: L; run: () => L | null | Promise<L | null> }> = {
  access: { try: l('المخازن تحاول اعتماد شراء', 'Stores try to approve a purchase'), run: () => said(act(trust(buy(9000)), 'store', 'ok', {}, [], T0)) },
  sod: { try: l('مدير يطلب شراء ويعتمده لنفسه', 'A head requests a purchase and approves it'), run: () => said(act(trust(buy(9000, 'x', 'head')), 'head', 'ok', {}, [], T0)) },
  limit: { try: l('شراء بمليوني {money.a} دون مكتب {leader}', "A 2 million purchase without the minister's office"), run: () => { const r = trust(buy(2_000_000)).steps.filter((x) => x.over).length; return r === 2 ? l('أضاف المبلغ اعتماد {sector} ومكتب {leader} تلقائيًا', "The amount added the {sector}'s and the minister's approval by itself") : null } },
  budget: { try: l('تعاقد أكبر من الرصيد', 'A commitment above the funds'), run: () => said(buy(9_000_000)) },
  split: { try: l('تقسيم شراء كبير على فاتورتين', 'Splitting one large purchase into two'), run: () => { const a = trust(buy(LIMITS.head * 0.9, 'a')), b = trust(buy(LIMITS.head * 0.9, 'b', 'emp', [a])); return b.steps[0].role === 'gov' ? b.trail[1].what : null } },
  dup: { try: l('الطلب نفسه مرتين', 'The same request twice'), run: () => { const a = trust(buy(9000)); return said(buy(9000, 'x', 'emp', [a])) } },
  invoice: { try: l('صرف الفاتورة نفسها مرتين', 'Paying the same invoice twice'), run: () => { const a = advance(trust(buy(9000, 'a')), 9, [], T0), b = advance(trust(buy(8000, 'b')), 5, [a], T0); return said(act(b, 'pay', 'ok', { invoice: a.invoice }, [a, b], T0)) } },
  evidence: { try: l('استلام بضاعة دون محضر', 'Receiving goods with no report'), run: () => said(act(advance(trust(buy(9000)), 4, [], T0), 'store', 'ok', {}, [], T0)) },
  reason: { try: l('رفض دون سبب', 'Refusing without a reason'), run: () => said(act(trust(buy(9000)), 'head', 'refuse', {}, [], T0)) },
  coi: { try: l('لجنة تقرر دون إقرار مصالح', 'A committee deciding with no declaration'), run: () => said(act(advance(trust(buy(9000)), 2, [], T0), 'tech', 'ok', {}, [], T0)) },
  deadline: { try: l('معاملة متوقفة بعد موعدها', 'A request left past its deadline'), run: () => { const r = climb(trust(buy(9000)), T0 + 9 * 86_400_000); return r.escalated ? r.trail.at(-1)!.what : null } },
  report: { try: l('تقرير فيه رقم مستحيل', 'A report with an impossible number'), run: () => reportProblems('primary', { reg: 11240, seen: 9310, ok: 5240 }, {}, { reg: 11240, seen: 9310, ok: 20000 }, 'x')[0] ?? null },
  verify: { try: l('{directorate.a} تُغلق توجيهًا لنفسها', 'A {directorate} signing off its own work'), run: () => network(initial('both', T0), { t: 'ordOp', id: 'ors2', body: 'dr-dma', op: 'ok', as: 'dr-dma' } as { t: string }, T0)?.stop?.msg ?? null },
  allergy: { try: l('أموكسيسيللين لمريض لديه حساسية بنسلين', 'Amoxicillin for a penicillin allergy'), run: () => said(place(chart('p1'), 'amox', 'er', 'مهم', bodyAt('p1'), 'z', T0)) },
  fit: { try: l('متابعة حمل لرجل', 'An antenatal visit for a man'), run: () => go({ t: 'txStart', type: 'pregnancy', p: { title: 'متابعة حمل', pid: 'p1' } }) },
  pregnancy: { try: l('لوسارتان لحامل', 'Losartan in pregnancy'), run: () => said(place(chart('p3'), 'losartan', 'obgyn', 'مهم', bodyAt('p3'), 'z', T0)) },
  kidney: { try: l('صبغة لمريض كُلاه ضعيفة', 'Contrast with weak kidneys'), run: () => said(place(chart('p1'), 'ct', 'er', '', bodyAt('p1'), 'z', T0)) },
  interaction: { try: l('أسبرين مع وارفارين', 'Aspirin on top of warfarin'), run: () => { const c = chart('p5'); return warnings('aspirin', { ...c, meds: [{ ...c.meds[0], id: 'warfarin' }] }, bodyAt('p5'), T0)[0]?.msg ?? null } },
  repeat: { try: l('تكرار سكر تراكمي بعد 3 أيام', 'Repeating HbA1c after 3 days'), run: () => said(place(chart('p2'), 'hba1c', 'unit', '', bodyAt('p2'), 'z', T0)) },
  consent: { try: l('قسطرة دون موافقة المريض', 'Catheterisation without consent'), run: () => said(orderStep(withOrder('p1', 'er', 'cath'), 'z', 'accept', 'cardio', 1, '', T0)) },
  checklist: { try: l('إنهاء عملية دون قائمة الأمان', 'Finishing surgery without the checklist'), run: () => { const c = trust(orderStep(withOrder('p1', 'er', 'surgery'), 'z', 'consent', 'er', 1, '', T0)), b = trust(orderStep(c, 'z', 'accept', 'or', 1, '', T0)); return said(orderStep(b, 'z', 'result', 'or', 1, '', T0)) } },
  clinpharm: { try: l('صرف دواء لقسم قبل مراجعته', 'Dispensing a ward medicine before its review'), run: () => go({ t: 'hosp', dept: 'ward', pid: 'h2' }, { t: 'order', item: 'amlodipine', why: 'ضغط مرتفع' }, { t: 'rxGive', pid: 'h2', id: '@' }) },
  twoperson: { try: l('الشخص نفسه يؤكد كيس الدم مرتين', 'One person confirming blood twice'), run: () => { let c = withOrder('p1', 'er', 'blood2'); for (const [op, dept] of [['consent', 'er'], ['accept', 'blood'], ['check', 'blood']] as const) c = trust(orderStep(c, 'z', op, dept, 1, '', T0)); return said(orderStep(c, 'z', 'check', 'blood', 1, '', T0)) } },
  critical: { try: l('خروج ونتيجة القلب الحرجة لم يطّلع عليها أحد', 'Leaving with an unseen critical heart test'), run: () => { let c = withOrder('p1', 'er', 'troponin'); for (const op of ['accept', 'critical'] as const) c = trust(orderStep(c, 'z', op, 'lab', 1, '', T0)); return c.orders.some(waitingAck) ? said(discharge(c, 'er', { dx: 'x', meds: true, follow: true }, T0)) : null } },
  discharge: { try: l('خروج مع أشعة ما زالت مفتوحة', 'Leaving with a scan still open'), run: () => said(discharge(withOrder('p1', 'er', 'us'), 'er', { dx: 'x', meds: true, follow: true }, T0)) },
  glass: { try: l('فتح ملف دون سبب', 'Opening a record with no reason'), run: () => said(breakGlass(chart('p4'), 'icu', '', T0)) },
  unverified: { try: l('الاستقبال يؤكد ورقة قديمة', 'Reception confirms an old paper'), run: () => said(confirmOld(chart('p1'), 'desk', 0, true, T0)) },
  derived: { try: l('شهادة زواج دون تحاليل', 'A premarital certificate with no tests'), run: () => platform(initial('both', T0), { t: 'docIssue', pid: 'g1', doc: 'marriage' } as { t: string }, T0)?.stop?.msg ?? null },
  fair: { try: l('نقل طبيب إلى مكان دون سبب', 'Moving a doctor with no reason'), run: () => { const w = freshWorkforce(); return said(movePlaced({ ...w, status: 'proposed', placed: allocate(w.have) }, CANDIDATES[0].id, 'del', '')) } },
  audit: { try: l('البحث عن خطوة اعتماد أو صرف عند المراجعة الداخلية', 'Looking for any approval or payment given to internal audit'), run: () => (TYPES.some((x) => x.steps.some((y) => y.role === 'audit' && y.verb !== 'check')) ? null : l(`${count(TYPES.length, 'procedure').ar}: المراجعة تفحص فقط، ولا تعتمد ولا تصرف`, `${count(TYPES.length, 'procedure').en}: audit only examines; it never approves or pays`)) },
  preauth: { try: l('مطالبة بخدمة تحتاج إلى موافقة مسبقة دون موافقة', 'Claiming a service that needed pre-authorization, without one'), run: () => { const s = initial('both', T0), b = { ...facClaims(s)[4], id: 'B-1', item: 'mri', status: 'draft' as const }; return reduce({ ...s, claims: [b] }, { t: 'billSend', id: 'B-1' }, T0).stop?.msg ?? null } },
  chain: { try: l('نتيجة لعينة لم يُسجَّل إرسالها', 'A result for a sample whose dispatch was never recorded'), run: () => go({ t: 'smStep', id: 'S-0997', k: 'result' }) },
  qualify: { try: l('علاوة بمؤهل لم يكتمل التحقق منه', 'An allowance on a qualification still being verified'), run: () => go({ t: 'hr', me: 'W-06' }, { t: 'hrAsk', kind: 'allow', qual: 'ql10' }, { t: 'hrRule', id: '@', ok: true }) },
  inplan: { try: l('موازنة لنشاط غير مرتبط بهدف', 'Budgeting an activity with no goal'), run: () => go({ t: 'actLine', id: 'ac10', amount: 5, source: 'state', as: 100 }) },
  onefund: { try: l('تمويل نشاط بأكثر من تكلفته', 'Funding an activity above its cost'), run: () => go({ t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 40 }) },
  study: { try: l('طلب بيانات لسؤال آخر غير المعتمد', 'Asking for data for another question'), run: () => { let s = initial('both', T0); const x = s.rs.list.find((y) => y.copy && y.st === 'open'); if (!x) return l('لا دراسة مفتوحة', 'No open study'); s = reduce(reduce(s, { t: 'sign', id: x.by }, T0), { t: 'rsAgainFor', id: x.id, q: 'سؤال آخر' }, T0); return s.stop?.msg ?? null } },
  purpose: { try: l('صرف منحة نشاط على نشاط آخر', "Spending one activity's grant on another"), run: () => go({ t: 'spend', line: 'ln3', amount: 1, act: 'ac1' }) },
  extok: { try: l('توقيع قرض تنقصه موافقة', 'Signing a loan with an approval missing'), run: () => go({ t: 'dealStep', id: 'dls3', as: 6 }) },
  circ: { try: l('مدير {directorate.a} يعمّم على {directorate.a} أخرى', 'A {directorate} issues a circular to another one'), run: () => go({ t: 'sign', id: 'under@gov:dma' }, { t: 'circNew', draft: { subject: 'x', body: 'x', scope: ['gov:dmb'], startIn: 0, days: null, impl: false } }) },
  sentlock: { try: l('تعديل خطاب بعد إرساله', 'Editing a letter after sending it'), run: () => go({ t: 'sign', id: 'under@gov:dma' }, { t: 'letterEdit', id: 'm5', subject: 'x', body: 'x' }) },
  answered: { try: l('إغلاق خطاب دون رد', 'Closing a letter with no reply'), run: () => go({ t: 'sign', id: 'under@gov:dma' }, { t: 'letterOp', id: 'm5', op: 'close' }) },
  adviser: { try: l('مستشار يعتمد خطابًا دون تفويض', 'An advisor approves a letter with no delegation'), run: () => go({ t: 'sign', id: 'aide@top' }, { t: 'letterNew', to: 'primary', subject: 'x', body: 'x', urgent: false }, { t: 'sign', id: 'advisor@top' }, { t: 'letterOp', id: '@', op: 'approve' }) },
  file: { try: l('إرفاق ملف مريض بخطاب عادي', 'Attaching a patient file to an ordinary letter'), run: () => go({ t: 'sign', id: 'hhead@f:mal' }, { t: 'letterNew', to: 'disA1', subject: 'x', body: 'x', urgent: false, files: [{ id: 'x', name: 'x.pdf', size: 1, type: 'pdf', by: l('x', 'x'), ts: T0, pt: true }] }) },
  licvalid: { try: l('تسجيل منشأة موقوفة للاعتماد', 'Registering a suspended facility for accreditation'), run: () => pass('accreg', 'pv8', 0) },
  assessor: { try: l('مقيّم سبق أن درّب المنشأة', 'An assessor who trained the facility'), run: () => pass('accvisit', 'tun', 0, { data: { assessor: 'as1' } }) },
  examiner: { try: l('من عاين المنشأة يصدر القرار', 'The inspector issues the decision'), run: () => pass('liclab', 'pv4', 3, {}, 'inspector@gov:dma') },
  viol: { try: l('إغلاق مخالفة دون دليل', 'Closing a violation with no proof'), run: () => pass('violation', 'pv1', 0) },
  yearly: { try: l('جدولة مرور بعد أكثر من سنة', 'Planning a visit more than a year later'), run: () => go({ t: 'sign', id: 'inspector@gov:dma' }, { t: 'visitPlan', site: 'pv6', at: T0 + 300 * 86_400_000 }) },
  accfirst: { try: l('تعاقد مع منشأة انتهى اعتمادها', 'A contract with a facility whose accreditation expired'), run: () => pass('contract', 'del', 0) },
  fund: { try: l('ترخيص دون شهادة الصندوق', 'A licence with no fund certificate'), run: () => pass('liclab', 'pv4', 3) },
  pack: { try: l('صرف عبوة صُرفت من قبل', 'Dispensing a pack twice'), run: () => { const s = initial('both', T0), no = s.boxes.find((b) => b.st === 'given')!.id; return go({ t: 'sign', id: 'pharm@f:mal' }, { t: 'packGive', pack: no, pid: 'p1' }) } },
  onesys: { try: l('فتح نظام ثانٍ لمنتفع', 'Opening a second system for a member'), run: () => go({ t: 'sign', id: 'imembers@b:hio' }, { t: 'payAdd', pid: 'p1', sys: 'hio', from: T0 }) },
  necessity: { try: l('سند ضرورة دون موافقة أو مدة', 'A necessity document with no approval or period'), run: () => pass('necessity', 'mal', 2) },
  publish: { try: l('نشر مخالفة لم يصدر فيها قرار نهائي', 'Publishing a violation with no final decision'), run: () => go({ t: 'sign', id: 'pcare@gov:dma' }, { t: 'violPub', id: 'vl1' }) },
  log: { try: l('تعديل سطر قديم في السجل', 'Editing an old log row'), run: async () => { const r = await sealAll(['أ', 'ب', 'ج'].map((what, i) => ({ ts: T0 + i, who: 'x', what }))), at = await firstBroken(r.map((y, i) => (i === 1 ? { ...y, what: 'z' } : y))); return at === 1 ? l('انكسرت السلسلة عند السطر 2', 'The chain broke at row 2') : null } },
}

/** Tries every control once, a little at a time so the page stays free. A probe that breaks counts as a failure. */
export async function firstTest(go: () => boolean): Promise<Record<string, boolean>> {
  const got: Record<string, boolean> = {}
  for (const [id, p] of Object.entries(PROBES)) {
    if (!go()) break
    await new Promise((r) => setTimeout(r, 0))
    try { got[id] = !!(await p.run()) } catch { got[id] = false }
  }
  return got
}
