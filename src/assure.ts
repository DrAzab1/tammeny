import { DAY, did, halt, no, swap, tell } from './kit'
import { controlOf, CONTROLS } from './controls'
import { colleague } from './accounts'
import { nameOfPerson } from './people'
import { bodyOf, N, type Find, type Review } from './relations'
import { dep } from './org'
import { l, type L } from './rules'
import type { State } from './state'
import { typeOf } from './catalog'

// Independent oversight. Whoever owns a control runs it, another body follows risk, and internal audit only tests.
// Risks, scores, the plan and the days are invented examples.
export const AUDIT = 28, FOLLOWS_RISK = 39, REST = 365 * DAY, MAX_DAYS = 30
export interface Risk { id: string; name: L; owner: number; like: number; effect: number; control: string; next: L }
export interface AuditItem { id: string; risk: string; title: L; dept: number; q: 1 | 2 | 3 | 4; flow?: string; by?: string; rev?: string }
export interface Advice { type: string; by: string; ts: number; note: string }
/** A read-only file for one named review by an outside body. */
export interface FilePass { id: string; rev: string; ts: number; until: number; seen: number[] }
export type AudTab = 'cases' | 'plan' | 'late'
export interface AssureState { risks: Risk[]; audits: AuditItem[]; advice: Advice[]; tests: Record<string, { ts: number; ok: boolean }>; passes: FilePass[]; aud: AudTab }
export type AssureAction = { t: 'aud'; tab: AudTab } | { t: 'audStart'; id: string; who: 1 | 2 } | { t: 'flowAdvise'; type: string; note: string } | { t: 'ctlTest'; id: string; ok: boolean }
  | { t: 'passGive'; rev: string; days: number } | { t: 'passOpen'; id: string } | { t: 'passEnd'; id: string }

export const scoreOf = (r: Risk) => r.like * r.effect
export const levelOf = (r: Risk): [string, L] => (scoreOf(r) >= 15 ? ['red', l('عالٍ', 'High')] : scoreOf(r) >= 8 ? ['yellow', l('متوسط', 'Medium')] : ['green', l('منخفض', 'Low')])
export const auditor = (who: 1 | 2) => (who === 1 ? 'auditor@n28' : colleague('auditor@n28', 2))
export const itemState = (s: State, x: AuditItem): 'planned' | 'running' | 'done' => { const v = s.reviews.find((y) => y.id === x.rev); return !v ? 'planned' : v.finds.length && v.finds.every((f) => f.st === 'closed') ? 'done' : 'running' }
/** Highest risk first, whatever the quarter. */
export const planOf = (s: State) => [...s.audits].sort((a, b) => scoreOf(s.risks.find((r) => r.id === b.risk)!) - scoreOf(s.risks.find((r) => r.id === a.risk)!))
export type Row = { v: Review; f: Find }
export const findsBy = (s: State, by: string): Row[] => s.reviews.filter((v) => v.by === by).flatMap((v) => v.finds.map((f) => ({ v, f })))
export const lateFinds = (xs: Row[], now: number) => xs.filter(({ f }) => f.st === 'plan' && !!f.plan && f.plan.due < now)

export function seedAssure(now: number): AssureState {
  const r = (id: string, ar: string, en: string, owner: number, like: number, effect: number, control: string, nar: string, nen: string): Risk => ({ id, name: l(ar, en), owner, like, effect, control, next: l(nar, nen) })
  return {
    aud: 'cases', passes: [], tests: {},
    risks: [
      r('k1', 'تجزئة المشتريات لتجنب الاعتماد', 'Purchases split to avoid approval', 101, 4, 4, 'split', 'مراجعة عينة شهرية', 'Review a monthly sample'), r('k2', 'صرف فاتورة مرتين', 'An invoice paid twice', 100, 2, 5, 'invoice', 'مطابقة ربع سنوية', 'Quarterly matching'),
      r('k3', 'الاطلاع على ملف مريض دون سبب', 'A record opened without a reason', 97, 3, 4, 'glass', 'مراجعة كل فتح طارئ', 'Review every emergency opening'), r('k4', 'معاملات تتأخر دون تصعيد', 'Requests that stall without escalation', 107, 3, 3, 'deadline', 'متابعة أسبوعية', 'Weekly follow-up'),
      r('k5', 'صرف دواء مع حساسية مسجلة', 'A medicine given despite an allergy', 55, 1, 5, 'allergy', 'اختبار شهري للضابط', 'Monthly control test'), r('k6', 'قرار لصالح قريب أو شريك', 'A decision that favours a relative', 29, 2, 4, 'coi', 'تحديث الإقرارات سنويًا', 'Renew declarations yearly'),
      r('k7', 'أرقام غير صحيحة في التقارير', 'Wrong numbers in reports', 38, 3, 3, 'report', 'مطابقة عينة مع السجلات', 'Match a sample to records'), r('k8', 'توثيق مؤهل غير صحيح', 'A false qualification accepted', 109, 2, 3, 'qualify', 'مراسلة الجهة المانحة', 'Write to the issuing body'),
    ],
    audits: [
      { id: 'u1', risk: 'k1', title: l('خطوات الشراء واعتمادها', 'Purchase steps and approval'), dept: 101, q: 1, flow: 'purchase' }, { id: 'u2', risk: 'k3', title: l('مراجعة الفتح الطارئ للملفات', 'How emergency openings are reviewed'), dept: 97, q: 1 },
      { id: 'u3', risk: 'k2', title: l('صرف الفواتير', 'Invoice payment'), dept: 100, q: 2 }, { id: 'u4', risk: 'k4', title: l('مدد المعاملات والتصعيد', 'Request times and escalation'), dept: 107, q: 3 }, { id: 'u5', risk: 'k8', title: l('توثيق المؤهلات', 'Checking qualifications'), dept: 109, q: 4, by: 'auditor@n28', rev: 'rvs3' },
    ],
    advice: [{ type: 'purchase', by: 'auditor@n28', ts: now - 60 * DAY, note: 'فصل الاستلام عن الصرف' }],
  }
}
/** The seeded internal review: one recommendation past its date and one finding the department rejected. */
export const seedReview = (now: number): Review => ({ id: 'rvs3', no: 'A-10', by: N(AUDIT), dept: N(109), title: l('توثيق المؤهلات', 'Checking qualifications'), ts: now - 50 * DAY, docs: [{ id: 'dcs4', name: 'سجل المؤهلات', due: now - 44 * DAY, given: 'كشف 31' }], finds: [
  { id: 'fds4', text: 'مؤهلات دون خطاب تأكيد', ts: now - 40 * DAY, plan: { act: 'مراسلة الجهات المانحة', owner: 'مدير الاستحقاقات والمزايا', due: now - 6 * DAY }, st: 'plan' },
  { id: 'fds5', text: 'مدة التحقق تتجاوز المهلة', ts: now - 40 * DAY, st: 'rejected', against: { why: 'المهلة تبدأ من اكتمال المستندات', ts: now - 33 * DAY } }] })

export function assure(s: State, a: { t: string }, now: number): State | null {
  const x = a as AssureAction, unit = dep(AUDIT)
  switch (x.t) {
    case 'aud': return { ...s, stop: null, aud: x.tab }
    case 'audStart': {
      const it = s.audits.find((y) => y.id === x.id)
      if (!it || it.rev) return s
      const by = auditor(x.who), who = nameOfPerson(by)
      if (it.flow && s.advice.some((v) => v.type === it.flow && v.by === by && now - v.ts < REST)) return halt(s, now, who, no('audit', 'من أبدى رأيًا في سير العمل لا يراجعه قبل 12 شهرًا', 'Whoever advised on a workflow does not audit it for 12 months'))
      const v: Review = { id: `rv${s.seq + 1}`, no: `A-${10 + s.reviews.length}`, by: N(AUDIT), dept: N(it.dept), title: it.title, ts: now, docs: [], finds: [] }
      return did(s, now, unit, `بدء مراجعة ${v.no}: ${it.title.ar}، المراجع ${who.ar}`, `Review ${v.no} started: ${it.title.en}, auditor ${who.en}`, { reviews: [v, ...s.reviews], audits: swap(s.audits, it.id, { by, rev: v.id }) })
    }
    case 'flowAdvise': {
      const note = x.note.trim(), type = typeOf(x.type), by = s.acct?.startsWith('auditor@') ? s.acct : auditor(1)
      if (!note) return halt(s, now, unit, no('reason', 'اكتب الرأي في سطر واحد', 'Write the advice in one line'))
      return did(s, now, nameOfPerson(by), `رأي غير ملزم في سير عمل "${type.name.ar}": ${note}`, `Advice, not approval, on the "${type.name.en}" workflow: ${note}`, { advice: [{ type: type.id, by, ts: now, note }, ...s.advice] })
    }
    case 'ctlTest': {
      if (!CONTROLS.some((c) => c.id === x.id)) return s
      const tests = { ...s.tests, [x.id]: { ts: now, ok: x.ok } }, hit = s.risks.filter((r) => r.control === x.id)
      if (x.ok) return { ...s, tests }
      const c = controlOf(x.id).name, out = did(s, now, unit, `اختبار فاشل: ${c.ar}. ارتفعت درجة الخطر المرتبط`, `Failed test: ${c.en}. The linked risk was raised`, { tests, risks: s.risks.map((r) => (hit.includes(r) ? { ...r, like: Math.min(5, r.like + 1) } : r)) })
      return hit.length ? tell(out, 'red', `ارتفع الخطر: ${hit[0].name.ar}`, `Risk raised: ${hit[0].name.en}`) : out
    }
    case 'passGive': {
      const v = s.reviews.find((y) => y.id === x.rev), who = dep(6)
      if (!v || !v.by.startsWith('x-')) return s
      if (!(x.days > 0 && x.days <= MAX_DAYS)) return halt(s, now, who, no('deadline', 'المدة من يوم إلى 30 يومًا', 'The period is 1 to 30 days'))
      const b = bodyOf(s, v.by).name, p: FilePass = { id: `fp${s.seq + 1}`, rev: v.id, ts: now, until: now + x.days * DAY, seen: [] }
      return did(s, now, who, `ملف للقراءة فقط لمراجعة ${v.no}: ${b.ar}`, `A read-only file for review ${v.no}: ${b.en}`, { passes: [p, ...s.passes.map((y) => (y.rev === v.id && y.until > now ? { ...y, until: now } : y))] })
    }
    case 'passOpen': {
      const p = s.passes.find((y) => y.id === x.id), v = p && s.reviews.find((y) => y.id === p.rev)
      if (!p || !v) return s
      const b = bodyOf(s, v.by).name
      if (now >= p.until) return halt(s, now, b, no('access', 'انتهت مدة الملف. اطلب مدة جديدة', 'The file has expired. Ask for a new period'))
      return did(s, now, b, `فتح ملف المراجعة ${v.no} للقراءة`, `Review file ${v.no} opened to read`, { passes: swap(s.passes, p.id, { seen: [...p.seen, now] }) })
    }
    case 'passEnd': { const p = s.passes.find((y) => y.id === x.id); return p && p.until > now ? did(s, now, dep(6), 'إنهاء ملف القراءة', 'Read-only file ended', { passes: swap(s.passes, p.id, { until: now }) }) : s }
    default: return null
  }
}
