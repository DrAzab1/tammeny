import { say } from './say'
import type { Stop } from './controls'
import { DAY, did, halt, no, swap } from './kit'
import { nodeOf } from './org'
import { govName } from './places'
import { bodyOf, newReq } from './relations'
import { amounts } from './money'
import { l, type L } from './rules'
import type { State } from './state'

// One plan as a tree: goal, sub-goal, activity, budget lines. The funding gap, the donor brief, the progress report and the
// investment view are all read from the same tree. Every name, amount and date is illustrative. Amounts are in millions of pounds.
export type Source = 'state' | 'own' | 'grant' | 'loan'
export const SOURCES: Record<Source, L> = { state: l('موازنة الدولة', 'State budget'), own: l('موارد ذاتية', 'Own revenue'), grant: l('منحة', 'Grant'), loan: l('قرض', 'Loan') }
export type Tool = 'grant' | 'loan' | 'support'
export const TOOLS: Record<Tool, L> = { grant: l('منحة', 'Grant'), loan: l('قرض', 'Loan'), support: l('دعم فني', 'Technical support') }
export interface Goal { id: string; rank: number; name: L }
export interface Sub { id: string; goal: string; name: L; area: string }
export type ActSt = 'proposed' | 'linked' | 'costed' | 'lined' | 'approved'
export interface Act { id: string; sub: string; name: L; owner: number; govs: string[]; ind: { name: L; base: number; target: number; at: number }; from: number; to: number; cost: number; capital: boolean; st: ActSt; /** The indicator is counted from the records, so nobody types it. */ auto?: boolean }
/** Every line carries both classifications: the program, and the chapter and item. */
export interface Line { id: string; act: string; year: number; amount: number; program: L; chapter: L; source: Source; deal?: string; spent: number }
export interface Donor { id: string; areas: string[]; tools: Tool[]; cycle: L }
export type Stage = 'identified' | 'presented' | 'negotiating' | 'legal' | 'approvals' | 'signed' | 'disbursing' | 'closed'
export interface Deal { id: string; no: string; donor: string; act: string | null; tool: Tool; amount: number; stage: Stage; due: number; offer?: string; wait?: { sub: string; why: string }; ext: Record<string, boolean>; repay: { year: number; amount: number }[]; got: number; trail: { ts: number; stage: Stage; by: number }[] }
export type PlanTab = 'tree' | 'invest' | 'gap' | 'donors' | 'deals' | 'board'
export interface PlanState { plan: { name: L; from: number; to: number; sent: boolean }; goals: Goal[]; subs: Sub[]; acts: Act[]; lines: Line[]; donors: Donor[]; deals: Deal[]; pl: { tab: PlanTab; sel: string | null; donor: string } }
/** `as` is the department taking the step. Six is the Minister's office, where the Minister approves. */
export type PlanAction = { t: 'pl'; tab?: PlanTab; sel?: string | null; donor?: string }
  | { t: 'actNew'; ar: string; en: string; owner: number; gov: string; ind: string; base: number; target: number; capital: boolean } | { t: 'actLink'; id: string; sub: string; as: number } | { t: 'actCost'; id: string; cost: number; as: number }
  | { t: 'actLine'; id: string; amount: number; source: 'state' | 'own'; as: number } | { t: 'actOk'; id: string; as: number } | { t: 'planSend' }
  | { t: 'dealNew'; donor: string; act: string; tool: Tool; amount: number } | { t: 'dealOffer'; donor: string; text: string; tool: Tool; amount: number } | { t: 'dealAmend'; id: string; sub: string; why: string } | { t: 'dealAmendOk'; id: string; as: number }
  | { t: 'dealExt'; id: string; body: string } | { t: 'dealStep'; id: string; as: number } | { t: 'dealPay'; id: string; amount: number; act?: string } | { t: 'dealShift'; id: string; act: string; why: string; as: number }
  | { t: 'spend'; line: string; amount: number; act?: string } | { t: 'indSet'; act: string; v: number; as: number }

export const OWN = { plan: 38, follow: 39, cost: 40, budget: 100, world: 36, legal: 29, audit: 28, minister: 6 }
export const STAGES: { id: Stage; name: L; by: number; days: number }[] = [
  { id: 'identified', name: l('تحديد الفرصة', 'Identified'), by: OWN.world, days: 14 }, { id: 'presented', name: l('عرض المقترح', 'Presented'), by: OWN.world, days: 30 }, { id: 'negotiating', name: l('تفاوض', 'Negotiating'), by: OWN.world, days: 45 }, { id: 'legal', name: l('مراجعة قانونية', 'Legal review'), by: OWN.legal, days: 15 },
  { id: 'approvals', name: l('الموافقات', 'Approvals'), by: OWN.minister, days: 30 }, { id: 'signed', name: l('توقيع', 'Signed'), by: OWN.world, days: 7 }, { id: 'disbursing', name: l('صرف', 'Disbursing'), by: OWN.budget, days: 365 }, { id: 'closed', name: l('إغلاق', 'Closed'), by: OWN.follow, days: 0 },
]
export const stageOf = (x: Stage) => STAGES.find((y) => y.id === x)!
export const ACT_ST: Record<ActSt, { tone: string; name: L; next: number }> = { proposed: { tone: 'gray', name: l('مقترح', 'Proposed'), next: OWN.plan }, linked: { tone: 'blue', name: l('مرتبط بهدف', 'Linked to a goal'), next: OWN.cost }, costed: { tone: 'blue', name: l('محسوب التكلفة', 'Costed'), next: OWN.budget }, lined: { tone: 'yellow', name: l('ينتظر الاعتماد', 'Awaiting approval'), next: OWN.minister }, approved: { tone: 'green', name: l('معتمد', 'Approved'), next: 0 } }
/** The bodies whose agreement a loan needs before it is signed. */
export const LOAN_EXT = ['x-plan', 'x-fin']
export const AREAS: Record<string, L> = { primary: l('رعاية أولية', 'Primary care'), prevention: l('وقاية', 'Prevention'), hospital: l('مستشفيات', 'Hospitals'), training: l('تدريب', 'Training') }

// ---- Need, secured, gap ----
type P = Pick<PlanState, 'acts' | 'lines' | 'subs' | 'goals'>
export const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 10) / 10
export const linesOf = (s: P, act: string) => s.lines.filter((x) => x.act === act)
/** Grant and loan lines exist only once their agreement is signed, so every line is secured money. */
export const securedOf = (s: P, act: string, src?: Source[]) => sum(linesOf(s, act).filter((x) => !src || src.includes(x.source)).map((x) => x.amount))
export const gapOf = (s: P, a: Act) => sum([a.cost, -securedOf(s, a.id)])
export const goalOf = (s: P, a: Act): Goal | undefined => s.goals.find((g) => g.id === s.subs.find((x) => x.id === a.sub)?.goal)
export const actsUnder = (s: P, id?: string) => s.acts.filter((a) => a.st === 'approved' && (!id || a.sub === id || goalOf(s, a)?.id === id))
export const rollUp = (s: P, id?: string) => { const xs = actsUnder(s, id), need = sum(xs.map((a) => a.cost)), have = sum(xs.map((a) => securedOf(s, a.id))); return { need, have, gap: sum([need, -have]), n: xs.length } }
export const top = (n: number): number => { const p = nodeOf(n).parent; return p ? top(p) : n }
export const gapList = (s: P, f: { goal?: string; sector?: number; gov?: string } = {}) => actsUnder(s).filter((a) => gapOf(s, a) > 0 && (!f.goal || goalOf(s, a)?.id === f.goal) && (!f.sector || top(a.owner) === f.sector) && (!f.gov || a.govs.includes(f.gov))).sort((a, b) => (goalOf(s, a)?.rank ?? 9) - (goalOf(s, b)?.rank ?? 9) || gapOf(s, b) - gapOf(s, a))
const areaOf = (s: P, a: Act) => s.subs.find((x) => x.id === a.sub)?.area ?? ''
export const matches = (s: PlanState, donor: string) => gapList(s).filter((a) => s.donors.find((x) => x.id === donor)?.areas.includes(areaOf(s, a)))
export const progress = (a: Act) => Math.max(0, Math.min(100, Math.round((100 * (a.ind.at - a.ind.base)) / (a.ind.target - a.ind.base || 1))))
export const million = (n: number): L => l(`${n} مليون جنيه`, `EGP ${n} million`)
/** One page for a donor, read from the plan. Nothing is typed. */
export function brief(s: PlanState, act: string): { x: L; v: L }[] {
  const a = s.acts.find((y) => y.id === act)!, u = s.subs.find((y) => y.id === a.sub)!, g = goalOf(s, a)!
  return [{ x: l('الهدف', 'Goal'), v: g.name }, { x: l('الهدف الفرعي', 'Sub-goal'), v: u.name }, { x: l('النشاط', 'Activity'), v: a.name }, { x: l('المؤشر', 'Indicator'), v: l(`${a.ind.name.ar}: من ${a.ind.base} إلى ${a.ind.target}`, `${a.ind.name.en}: from ${a.ind.base} to ${a.ind.target}`) }, { x: l('التكلفة', 'Cost'), v: million(a.cost) }, { x: l('المدبَّر', 'Secured'), v: million(securedOf(s, act)) }, { x: l('الفجوة', 'Gap'), v: million(gapOf(s, a)) }, { x: l('المدة', 'Timeline'), v: l(`${a.from} – ${a.to}`, `${a.from} – ${a.to}`) }, { x: l('الجهة المنفذة', 'Owner'), v: nodeOf(a.owner).name }, { x: l('المكان', 'Where'), v: a.govs.length ? l(a.govs.map((q) => govName(q).ar).join('، '), a.govs.map((q) => govName(q).en).join(', ')) : l('كل المحافظات', 'All governorates') }]
}
/** The progress report a donor gets: the plan's own indicator and the money recorded against its line. */
export const report = (s: PlanState, d: Deal) => { const a = s.acts.find((x) => x.id === d.act); return a ? { a, done: progress(a), got: d.got, amount: d.amount, spent: sum(s.lines.filter((x) => x.deal === d.id).map((x) => x.spent)) } : null }
/** How much of the first gap, before any agreement, grants and loans have closed. */
export const closedBy = (s: P) => { const xs = actsUnder(s), by = (k: Source) => sum(xs.map((a) => securedOf(s, a.id, [k]))); return { had: sum(xs.map((a) => a.cost - securedOf(s, a.id, ['state', 'own']))), grant: by('grant'), loan: by('loan') } }

const PROGRAM = l('برنامج الرعاية الصحية', 'Health care programme'), CAPITAL = l('الباب السادس · تجهيزات', 'Chapter 6 · equipment'), RUN = l('الباب الثاني · سلع وخدمات', 'Chapter 2 · goods and services')
export const deptName = (n: number): L => (n === OWN.minister ? l('الوزير', 'The Minister') : nodeOf(n).name)

export function planning(s: State, a: { t: string }, now: number): State | null {
  const x = a as PlanAction
  if (x.t === 'pl') return { ...s, stop: null, pl: { tab: x.tab ?? s.pl.tab, sel: x.sel === undefined ? (x.tab ? null : s.pl.sel) : x.sel, donor: x.donor ?? s.pl.donor } }
  const stopped = (z: Stop, who: L) => halt(s, now, who, z), nm = deptName, good = (n: number) => Number.isFinite(n) && n > 0
  const only = (n: number, as: number): State | null => (as === n ? null : stopped(as === OWN.audit ? no('audit', 'المراجعة الداخلية تراجع ولا تنفّذ', 'Internal audit reviews and never operates') : no('access', `هذه الخطوة لدى ${nm(n).ar}`, `This step belongs to ${nm(n).en}`), nm(as)))
  const id = 'id' in x ? x.id : '', act = s.acts.find((y) => y.id === id || (id === '@' && y === s.acts.at(-1))), deal = s.deals.find((y) => y.id === id || (id === '@' && y === s.deals[0]))
  const over = (t: Act, more: number, who: L): State | null => { const have = securedOf(s, t.id), left = gapOf(s, t); return have + more > t.cost + 0.001 ? stopped(left <= 0 ? no('onefund', `تكلفة النشاط ${t.cost} مليون، وكلها مدبَّرة. اختر نشاطًا آخر.`, `The full ${t.cost} million is secured. Choose another activity.`) : no('onefund', `المتبقي للتمويل ${left} مليون فقط، من ${t.cost}.`, `Only ${left} million is left to fund, out of ${t.cost}.`), who) : null }
  switch (x.t) {
    case 'actNew': {
      const who = nm(x.owner)
      if (!x.ar.trim() || !x.ind.trim() || !good(x.target)) return stopped(no('reason', 'اكتب اسم النشاط والمؤشر والمستهدف', 'Write the activity, its indicator and target'), who)
      const y: Act = { id: `ac${s.seq + 1}`, sub: '', name: l(x.ar.trim(), x.en.trim() || x.ar.trim()), owner: x.owner, govs: x.gov ? [x.gov] : [], ind: { name: l(x.ind.trim(), x.ind.trim()), base: x.base, target: x.target, at: x.base }, from: s.plan.from, to: s.plan.to, cost: 0, capital: x.capital, st: 'proposed' }
      return did({ ...s, pl: { ...s.pl, tab: 'tree', sel: y.id } }, now, who, `اقتراح نشاط: ${y.name.ar}`, `Activity proposed: ${y.name.en}`, { acts: [...s.acts, y] })
    }
    case 'actLink': case 'actCost': case 'actLine': case 'actOk': {
      if (!act) return s
      const who = nm(x.as)
      if (x.t === 'actLink') return only(OWN.plan, x.as) ?? (s.subs.some((y) => y.id === x.sub) ? did(s, now, who, `ربط «${act.name.ar}» بهدف في الخطة`, `“${act.name.en}” linked to a goal`, { acts: swap(s.acts, act.id, { sub: x.sub, st: act.st === 'proposed' ? 'linked' : act.st }) }) : stopped(no('inplan', 'اختر هدفًا فرعيًا من الخطة', 'Choose a sub-goal from the plan'), who))
      if (x.t === 'actCost') return only(OWN.cost, x.as) ?? (!act.sub ? stopped(no('inplan', 'النشاط غير مرتبط بهدف. اربطه أولًا.', 'The activity is not linked to a goal. Link it first.'), who) : !good(x.cost) || x.cost < securedOf(s, act.id) ? stopped(no('onefund', 'التكلفة أكبر من صفر ولا تقل عن المدبَّر', 'The cost is above zero and not below what is secured'), who) : did(s, now, who, `تكلفة «${act.name.ar}»: ${x.cost} مليون جنيه`, `Cost of “${act.name.en}”: EGP ${x.cost} million`, { acts: swap(s.acts, act.id, { cost: x.cost, st: act.st === 'linked' ? 'costed' : act.st }) }))
      if (x.t === 'actLine') {
        const w = only(OWN.budget, x.as)
        if (w) return w
        if (!act.sub) return stopped(no('inplan', 'النشاط غير مرتبط بهدف. اربطه أولًا.', 'The activity is not linked to a goal. Link it first.'), who)
        if (!good(x.amount) || !act.cost) return stopped(no('reason', 'اكتب مبلغًا أكبر من صفر بعد حساب التكلفة', 'Enter an amount above zero once the cost is set'), who)
        const line: Line = { id: `ln${s.seq + 1}`, act: act.id, year: s.plan.from, amount: x.amount, program: PROGRAM, chapter: act.capital ? CAPITAL : RUN, source: x.source, spent: 0 }
        return over(act, x.amount, who) ?? did(s, now, who, `بند موازنة لـ «${act.name.ar}»: ${x.amount} مليون جنيه`, `Budget line for “${act.name.en}”: EGP ${x.amount} million`, { lines: [...s.lines, line], acts: swap(s.acts, act.id, { st: act.st === 'costed' ? 'lined' : act.st }) })
      }
      return only(OWN.minister, x.as) ?? (act.st !== 'lined' ? s : did(s, now, who, `اعتماد «${act.name.ar}» ضمن الخطة`, `“${act.name.en}” approved in the plan`, { acts: swap(s.acts, act.id, { st: 'approved' }) }))
    }
    case 'planSend': {
      if (s.plan.sent) return s
      const text = s.plan.name.ar, st = { ...s, reqs: [newReq(s, now, 'plan', 'n38', 'x-plan', text), ...s.reqs] }
      return did(st, now, nm(OWN.plan), 'تقديم الخطة إلى الجهات الخارجية', 'Plan submitted to the outside bodies', { plan: { ...s.plan, sent: true }, reqs: [newReq(st, now, 'money', 'n100', 'x-fin', text), ...st.reqs] })
    }
    case 'dealNew': case 'dealOffer': {
      const who = nm(OWN.world), donor = s.donors.find((y) => y.id === x.donor)!, name = bodyOf(s, x.donor).name
      if (!donor.tools.includes(x.tool)) return stopped(no('reason', `${name.ar} لا يقدّم هذا النوع من التمويل. اختر نوعًا آخر.`, `${name.en} does not offer this. Choose another kind.`), who)
      if (x.tool !== 'support' && !good(x.amount)) return stopped(no('reason', 'اكتب مبلغًا أكبر من صفر', 'Enter an amount above zero'), who)
      const base: Deal = { id: `dl${s.seq + 1}`, no: `G-${31 + s.deals.length}`, donor: x.donor, act: null, tool: x.tool, amount: x.tool === 'support' ? 0 : x.amount, stage: 'identified', due: now + STAGES[0].days * DAY, ext: x.tool === 'loan' ? Object.fromEntries(LOAN_EXT.map((b) => [b, false])) : {}, repay: x.tool === 'loan' ? [1, 2, 3, 4, 5].map((i) => ({ year: s.plan.to + i, amount: Math.round((x.amount / 5) * 10) / 10 })) : [], got: 0, trail: [{ ts: now, stage: 'identified', by: OWN.world }] }
      const open = { ...s, pl: { ...s.pl, tab: 'deals' as const, sel: base.id } }
      if (x.t === 'dealOffer') return x.text.trim() ? did(open, now, who, `عرض خارج الخطة من ${name.ar}: ${x.text.trim()}`, `Offer outside the plan from ${name.en}: ${say(x.text.trim()).en}`, { deals: [{ ...base, offer: x.text.trim() }, ...s.deals] }) : stopped(no('reason', 'اكتب موضوع العرض', 'Write what the offer is for'), who)
      const t = s.acts.find((y) => y.id === x.act)
      if (!t || t.st !== 'approved') return stopped(no('inplan', 'النشاط ليس في الخطة. سجّل العرض واطلب تعديلها.', 'The activity is not in the plan. Record it and ask to amend.'), who)
      return (x.tool === 'support' ? null : over(t, x.amount, who)) ?? did(open, now, who, `${base.no}: ${TOOLS[x.tool].ar} من ${name.ar} لنشاط «${t.name.ar}»`, `${base.no}: ${TOOLS[x.tool].en} from ${name.en} for “${t.name.en}”`, { deals: [{ ...base, act: t.id }, ...s.deals] })
    }
    case 'dealAmend': {
      if (!deal?.offer || deal.act) return s
      return s.subs.some((y) => y.id === x.sub) && x.why.trim() ? did(s, now, nm(OWN.plan), `${deal.no}: طلب تعديل الخطة. السبب: ${x.why.trim()}`, `${deal.no}: plan amendment requested. Reason: ${x.why.trim()}`, { deals: swap(s.deals, deal.id, { wait: { sub: x.sub, why: x.why.trim() } }) }) : stopped(no('reason', 'اختر الهدف الفرعي واكتب سبب تعديل الخطة', 'Choose the sub-goal and write why the plan should change'), nm(OWN.plan))
    }
    case 'dealAmendOk': {
      if (!deal?.offer || deal.act) return s
      const w = only(OWN.minister, x.as)
      if (w) return w
      if (!deal.wait) return stopped(no('reason', 'لا يوجد سبب مكتوب لتعديل الخطة. اطلبه من التخطيط.', 'There is no written reason for the amendment. Ask planning for it.'), nm(OWN.minister))
      const y: Act = { id: `ac${s.seq + 1}`, sub: deal.wait.sub, name: l(deal.offer, deal.offer), owner: OWN.plan, govs: [], ind: { name: l('نسبة الإنجاز', 'Completion'), base: 0, target: 100, at: 0 }, from: s.plan.from, to: s.plan.to, cost: Math.max(deal.amount, 1), capital: false, st: 'approved' }
      return did(s, now, nm(OWN.minister), `${deal.no}: اعتماد تعديل الخطة`, `${deal.no}: plan amendment approved`, { acts: [...s.acts, y], deals: swap(s.deals, deal.id, { act: y.id }) })
    }
    case 'dealExt': return deal && x.body in deal.ext && deal.stage === 'approvals' ? did(s, now, bodyOf(s, x.body).name, `${deal.no}: الموافقة على القرض`, `${deal.no}: loan approved`, { deals: swap(s.deals, deal.id, { ext: { ...deal.ext, [x.body]: true } }) }) : s
    case 'dealStep': {
      if (!deal || deal.stage === 'closed') return s
      const at = STAGES.findIndex((y) => y.id === deal.stage), here = STAGES[at], next = STAGES[at + 1], who = nm(x.as), t = s.acts.find((y) => y.id === deal.act)
      if (!t) return stopped(no('inplan', 'العرض خارج الخطة، ويحتاج إلى تعديل يعتمده الوزير.', 'Outside the plan. It needs an amendment by the Minister.'), who)
      const w = only(here.by, x.as)
      if (w) return w
      if (here.id === 'approvals') {
        const miss = Object.entries(deal.ext).filter(([, v]) => !v).map(([k]) => bodyOf(s, k).name)
        if (miss.length) return stopped(no('extok', `ينقص القرض موافقة: ${miss.map((m) => m.ar).join('، ')}. اطلبها قبل التوقيع.`, `The loan still needs approval from: ${miss.map((m) => m.en).join(', ')}. Get it before signing.`), who)
      }
      const money = here.id === 'signed' && deal.tool !== 'support', full = money ? over(t, deal.amount, who) : null
      if (full) return full
      if (here.id === 'disbursing' && deal.got < deal.amount) return stopped(no('evidence', 'لم يُستلم المبلغ كاملًا بعد. سجّل الدفعات أولًا.', 'The full amount has not been received yet. Record the payments first.'), who)
      const line: Line[] = money ? [{ id: `ln${s.seq + 1}`, act: t.id, year: s.plan.from, amount: deal.amount, program: PROGRAM, chapter: t.capital ? CAPITAL : RUN, source: deal.tool as Source, deal: deal.id, spent: 0 }] : []
      return did(s, now, who, `${deal.no}: ${next.name.ar}`, `${deal.no}: ${next.name.en}`, { lines: [...s.lines, ...line], deals: swap(s.deals, deal.id, { stage: next.id, due: now + next.days * DAY, trail: [...deal.trail, { ts: now, stage: next.id, by: x.as }] }) })
    }
    case 'dealPay': {
      if (!deal || deal.stage !== 'disbursing') return s
      const who = nm(OWN.budget), left = sum([deal.amount, -deal.got])
      if (x.act && x.act !== deal.act) return stopped(no('purpose', 'المبلغ مخصص لنشاط آخر. اطلب تعديلًا معتمدًا.', 'This money is for another activity. Get an approved change.'), who)
      if (!good(x.amount) || x.amount > left + 0.001) return stopped(no('limit', `المتبقي من الاتفاقية ${left} مليون فقط`, `Only ${left} million is left in the agreement`), who)
      return did(s, now, who, `${deal.no}: استلام دفعة ${x.amount} مليون جنيه على بند النشاط`, `${deal.no}: EGP ${x.amount} million received on the activity’s line`, { deals: swap(s.deals, deal.id, { got: sum([deal.got, x.amount]) }) })
    }
    case 'dealShift': {
      const w = only(OWN.minister, x.as), t = s.acts.find((y) => y.id === x.act)
      if (!deal || !t) return s
      if (w) return w
      if (!x.why.trim()) return stopped(no('reason', 'اكتب سبب نقل التمويل', 'Write why the funding moves'), nm(OWN.minister))
      if (t.st !== 'approved') return stopped(no('inplan', 'النشاط الجديد ليس في الخطة المعتمدة', 'The new activity is not in the approved plan'), nm(OWN.minister))
      return over(t, deal.amount, nm(OWN.minister)) ?? did(s, now, nm(OWN.minister), `${deal.no}: نقل التمويل إلى «${t.name.ar}». السبب: ${x.why.trim()}`, `${deal.no}: funding moved to “${t.name.en}”. Reason: ${x.why.trim()}`, { deals: swap(s.deals, deal.id, { act: t.id }), lines: s.lines.map((y) => (y.deal === deal.id ? { ...y, act: t.id } : y)) })
    }
    case 'spend': {
      const y = s.lines.find((z) => z.id === x.line || (x.line === '@' && z === s.lines.at(-1))), who = nm(OWN.budget)
      if (!y) return s
      if (x.act && x.act !== y.act) return stopped(no('purpose', 'البند لنشاط آخر. اطلب تعديلًا معتمدًا.', 'This line is for another activity. Get an approved change.'), who)
      const left = sum([amounts(s, y, s.tx).left / 1_000_000])
      if (!good(x.amount) || x.amount > left + 0.001) return stopped(no('budget', `المتاح للصرف من البند ${left} مليون`, `EGP ${left} million can be spent from this line`), who)
      return did(s, now, who, `صرف ${x.amount} مليون جنيه من بند النشاط`, `EGP ${x.amount} million spent from the activity’s line`, { lines: swap(s.lines, y.id, { spent: sum([y.spent, x.amount]) }) })
    }
    case 'indSet': {
      const t = s.acts.find((y) => y.id === x.act)
      if (!t) return s
      const w = only(OWN.follow, x.as)
      if (w) return w
      if (t.auto) return stopped(no('derived', 'هذا المؤشر يُحسب من السجلات، فلا يُكتب', 'This indicator is counted from the records, not typed'), nm(OWN.follow))
      if (!Number.isFinite(x.v) || x.v < 0) return stopped(no('report', 'المؤشر رقم لا يقل عن صفر', 'The indicator is a number, zero or more'), nm(OWN.follow))
      return did(s, now, nm(OWN.follow), `${t.ind.name.ar}: ${x.v}`, `${t.ind.name.en}: ${x.v}`, { acts: swap(s.acts, t.id, { ind: { ...t.ind, at: x.v } }) })
    }
    default: return null
  }
}

export function seedPlan(now: number): PlanState {
  const y = new Date(now).getFullYear(), g = (id: string, rank: number, ar: string, en: string): Goal => ({ id, rank, name: l(ar, en) }), u = (id: string, goal: string, area: string, ar: string, en: string): Sub => ({ id, goal, area, name: l(ar, en) })
  const a = (id: string, sub: string, ar: string, en: string, owner: number, govs: string[], iar: string, ien: string, base: number, target: number, at: number, cost: number, capital = false, st: ActSt = 'approved'): Act => ({ id, sub, name: l(ar, en), owner, govs, ind: { name: l(iar, ien), base, target, at }, from: y, to: y + 4, cost, capital, st })
  const f = (id: string, act: string, amount: number, source: Source, spent: number, deal?: string): Line => ({ id, act, year: y, amount, program: PROGRAM, chapter: ['ac3', 'ac5', 'ac8'].includes(act) || id === 'ln17' ? CAPITAL : RUN, source, deal, spent })
  const d = (id: string, no: string, donor: string, act: string, tool: Tool, amount: number, stage: Stage, days: number, p: Partial<Deal> = {}): Deal => ({ id, no, donor, act, tool, amount, stage, due: now + days * DAY, ext: tool === 'loan' ? { 'x-plan': true, 'x-fin': false } : {}, repay: tool === 'loan' ? [1, 2, 3, 4, 5].map((i) => ({ year: y + 4 + i, amount: amount / 5 })) : [], got: 0, trail: STAGES.slice(0, STAGES.findIndex((z) => z.id === stage) + 1).map((z, i) => ({ ts: now - (200 - i * 20) * DAY, stage: z.id, by: z.by })), ...p })
  return {
    plan: { name: l(`خطة توضيحية ${y} – ${y + 4}`, `Sample plan ${y} – ${y + 4}`), from: y, to: y + 4, sent: false },
    goals: [g('g1', 1, 'رعاية أولية أقرب للمواطن', 'Primary care closer to people'), g('g2', 2, 'وقاية وكشف مبكر', 'Prevention and early detection'), g('g3', 3, 'خدمة مستشفيات آمنة وسريعة', 'Safe and timely hospital care')],
    subs: [u('s11', 'g1', 'primary', 'متابعة الأمراض المزمنة في المنزل', 'Chronic disease follow-up at home'), u('s12', 'g1', 'primary', 'تجهيز الوحدات الصحية', 'Equipped health units'), u('s21', 'g2', 'prevention', 'كشف مبكر عن الأورام', 'Early cancer detection'), u('s22', 'g2', 'prevention', 'تطعيمات مكتملة', 'Complete vaccination'), u('s31', 'g3', 'hospital', 'تقليل انتظار الجراحة', 'Shorter surgery waits'), u('s32', 'g3', 'training', 'تدريب فرق الطوارئ', 'Emergency team training')],
    acts: [
      a('ac1', 's11', 'زيارات منزلية لمرضى الضغط والسكر', 'Home visits for blood pressure and diabetes', 87, ['dma'], 'مرضى تحت المتابعة (بالألف)', 'Patients followed (thousands)', 10, 60, 18, 40), a('ac2', 's11', 'تدريب الزائرات الصحيات', 'Community health visitor training', 86, ['dma', 'dmb'], 'زائرات مدرَّبات', 'Visitors trained', 200, 1000, 520, 12),
      a('ac3', 's12', 'أجهزة تحاليل للوحدات', 'Lab devices for units', 106, ['dma'], 'وحدات مجهزة', 'Units equipped', 5, 45, 9, 60, true), a('ac4', 's21', 'كشف مبكر عن أورام الثدي', 'Breast cancer screening', 83, [], 'سيدات خضعن للفحص (بالألف)', 'Women screened (thousands)', 50, 300, 140, 75),
      a('ac5', 's21', 'وحدات أشعة ثدي متنقلة', 'Mobile mammography units', 58, ['dma', 'dmb'], 'وحدات عاملة', 'Units working', 2, 10, 2, 90, true), a('ac6', 's22', 'سلسلة تبريد التطعيمات', 'Vaccine cold chain', 81, ['dmb'], 'ثلاجات مراقبة إلكترونيًا', 'Fridges monitored', 100, 600, 350, 25),
      a('ac7', 's31', 'تشغيل غرف عمليات مسائية', 'Evening operating lists', 60, ['dma'], 'أيام الانتظار', 'Waiting days', 90, 30, 72, 50), a('ac8', 's31', 'تجهيز غرف عمليات', 'Operating room equipment', 106, ['dmb'], 'غرف مجهزة', 'Rooms equipped', 4, 16, 6, 120, true),
      a('ac9', 's32', 'تدريب محاكاة للطوارئ', 'Emergency simulation training', 67, [], 'متدربون', 'People trained', 300, 2400, 700, 18), a('ac10', '', 'عيادة أسنان مدرسية متنقلة', 'Mobile school dental clinic', 84, ['dma'], 'مدارس مشمولة', 'Schools covered', 0, 120, 0, 0, false, 'proposed'),
      { ...a('ac11', 's11', 'أدوية الضغط والسكر في الوحدات', 'Blood pressure and diabetes medicines in units', 87, [], 'روشتات صُرفت من هذا النشاط', 'Prescriptions dispensed under this activity', 0, 120_000, 0, 12), auto: true },
      a('ac12', 's31', 'تشغيل وصيانة المنشآت', 'Running and maintaining facilities', 106, [], 'أيام توقف الأجهزة', 'Days devices are down', 20, 5, 14, 40), a('ac13', 's31', 'استرداد مصروفات العلاج', 'Refund of treatment expenses', 57, [], 'أيام الرد على الطلب', 'Days to answer a request', 40, 15, 26, 10),
    ],
    lines: [f('ln15', 'ac11', 12, 'state', 0), f('ln16', 'ac12', 30, 'state', 11), f('ln17', 'ac12', 10, 'state', 2), f('ln18', 'ac13', 10, 'state', 3), f('ln1', 'ac1', 16, 'state', 6), f('ln2', 'ac2', 9, 'state', 5), f('ln3', 'ac2', 3, 'grant', 2, 'dls1'), f('ln4', 'ac3', 25, 'state', 8), f('ln5', 'ac4', 45, 'state', 20), f('ln6', 'ac4', 5, 'own', 3), f('ln7', 'ac5', 20, 'state', 0), f('ln8', 'ac6', 20, 'state', 12), f('ln9', 'ac6', 5, 'own', 2), f('ln10', 'ac7', 30, 'state', 9), f('ln11', 'ac7', 8, 'own', 4), f('ln12', 'ac8', 40, 'state', 10), f('ln13', 'ac8', 50, 'loan', 15, 'dls2'), f('ln14', 'ac9', 10, 'state', 4)],
    donors: [{ id: 'x-d1', areas: ['primary', 'prevention'], tools: ['grant'], cycle: l('كل يناير ويوليو', 'Every January and July') }, { id: 'x-d2', areas: ['hospital', 'prevention'], tools: ['loan'], cycle: l('كل أكتوبر', 'Every October') }, { id: 'x-d3', areas: ['training'], tools: ['support'], cycle: l('طوال العام', 'All year') }],
    deals: [d('dls3', 'G-33', 'x-d2', 'ac5', 'loan', 50, 'approvals', 12), d('dls4', 'G-34', 'x-d3', 'ac9', 'support', 0, 'legal', 5), d('dls2', 'G-32', 'x-d2', 'ac8', 'loan', 50, 'disbursing', 200, { got: 25, ext: { 'x-plan': true, 'x-fin': true } }), d('dls1', 'G-31', 'x-d1', 'ac2', 'grant', 3, 'disbursing', 90, { got: 3 })],
    pl: { tab: 'tree', sel: null, donor: 'x-d1' },
  }
}
