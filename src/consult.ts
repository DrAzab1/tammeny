import { bodyOf } from './fit'
import { capNow, workerIn } from './accounts'
import { CONSULT_HOURS } from './config'
import { isStop } from './controls'
import { blankClin } from './emr'
import { access, DEPTS, G, isOpenOrder, ITEMS, note, place, type Chart } from './hospital'
import { did, halt, nameOf, no, swap, tell } from './kit'
import { make, nameOfPerson, parse, titleOf } from './people'
import { chartOf } from './platform'
import { l, type L } from './rules'
import type { State } from './state'

// A consultation is the same order the record always had, with its question, its answer and what became of the advice.
const HR = 3_600_000
export type Urgency = keyof typeof CONSULT_HOURS
export const URGENCY: Record<Urgency, L> = { now: l('الآن', 'Now'), today: l('اليوم', 'Today'), two: l('خلال 48 ساعة', 'Within 48 hours') }
export interface Cons {
  id: string; pid: string; kind: 'same' | 'other'; dept: string; from: string; by: string; at: number; q: string; sum: string; urg: Urgency; due: number; to?: string; acc?: number
  ans?: { by: string; at: number; op: string; adv: string[]; keep: boolean }; did: ({ ok: boolean; why: string; by: string; at: number } | null)[]; end?: number
}
export interface ConsState { cons: Cons[] }
export type ConsAction = { t: 'conNew'; kind: Cons['kind']; dept: string; to?: string; q: string; sum: string; urg: Urgency } | { t: 'conTake'; id: string; to?: string } | { t: 'conAnswer'; id: string; op: string; adv: string[]; keep: boolean } | { t: 'conDid'; id: string; i: number; ok: boolean; why: string }
export const seedCons = (): ConsState => ({ cons: [] })
/** Which order asks which department. */
export const CONSULTS: Record<string, string> = Object.fromEntries(Object.entries(ITEMS).filter(([, x]) => x.group === G.ref && DEPTS[x.to].kind === 'care' && DEPTS[x.to].site === 'hosp' && x.kind === 'visit').map(([k, x]) => [x.to, k]))
export const conSt = (c: Cons): 'sent' | 'accepted' | 'answered' | 'closed' => (c.end ? 'closed' : c.ans ? 'answered' : c.acc ? 'accepted' : 'sent')
export const CON_ST: Record<ReturnType<typeof conSt>, [string, L]> = { sent: ['yellow', l('أُرسلت', 'Sent')], accepted: ['blue', l('قُبلت', 'Accepted')], answered: ['green', l('أُجيب عنها', 'Answered')], closed: ['gray', l('أُغلقت', 'Closed')] }
export const conLate = (c: Cons, now: number) => !c.ans && c.due < now
const post = (id: string) => parse(id), headOf = (c: Cons) => make('ward', post(c.by).place, c.dept)
/** Someone who may answer: the person it was sent or assigned to, a doctor of the department it went to, or its head. Never the one who asked. */
export function conMine(c: Cons, id: string | null): boolean {
  if (!id || id.startsWith('pt:') || id === c.by) return false
  const p = post(id)
  return id === headOf(c) || (c.to ? c.to === id : c.kind === 'other' && p.dept === c.dept && p.post.care === 'doctor' && p.place === post(c.by).place)
}
/** "Requested from me" and "Requested by me". */
export const askedOf = (s: State, id: string) => s.cons.filter((c) => conMine(c, id)), askedBy = (s: State, id: string) => s.cons.filter((c) => c.by === id)
/** A short summary from the record, for the doctor to edit. */
export function summaryOf(s: State, pid: string, en: boolean): string {
  const c = chartOf(s, pid), k = s.clin[pid], v = k?.vit.at(-1), t = (x: L) => (en ? x.en : x.ar), comma = en ? ', ' : '، ', part = (ar: string, e: string, x: string) => (x ? `${en ? e : ar}: ${x}` : '')
  return [part('المشكلات', 'Problems', c.problems.map(t).join(comma)), part('الحساسية', 'Allergies', c.allergies.map((x) => t(x.name)).join(comma)), part('الأدوية', 'Medicines', c.meds.filter((m) => !m.stopped).map((m) => t(m.name)).join(comma)), v ? part('آخر قياس', 'Last reading', `${v.sys ? `${v.sys}/${v.dia}${comma}` : ''}${v.hr}${comma}${v.ox}%`) : '', part('الكرياتينين', 'Creatinine', String(c.creatinine))].filter(Boolean).join(en ? '. ' : '. ')
}

export function consult(s: State, a: { t: string }, now: number): State | null {
  const x = a as ConsAction
  if (!['conNew', 'conTake', 'conAnswer', 'conDid'].includes(x.t)) return null
  const cap = capNow(s), me = cap && !cap.pid ? cap.id : null, w = me ? nameOfPerson(me) : l('زائر', 'Visitor'), refuse = (id: string, ar: string, en: string) => halt(s, now, w, no(id, ar, en))
  if (!me || cap!.kind !== 'doctor') return refuse('access', 'الاستشارات بين الأطباء', 'Consultations are between doctors')
  if (x.t === 'conNew') {
    const pid = s.hospPid, ch = chartOf(s, pid), dept = x.kind === 'same' ? s.dept : x.dept, item = CONSULTS[dept], q = x.q.trim(), id = `o${s.seq + 1}`
    if (!s.charts[pid] || access(ch, s.dept) !== 'full') return refuse('access', 'الملف للفريق المعالج الآن فقط', 'The record is for the team treating the patient now')
    if (!q) return refuse('reason', 'اكتب سؤال الاستشارة', 'Write the question')
    if (!item || (x.kind === 'other' && dept === s.dept)) return refuse('reason', 'اختر تخصصًا آخر', 'Choose another specialty')
    if (s.cons.some((c) => c.pid === pid && c.dept === dept && !c.ans)) return refuse('dup', 'توجد استشارة مفتوحة لهذا التخصص', 'A consultation to this specialty is already open')
    const to = x.kind === 'same' ? x.to ?? make('consult', post(me).place, dept) : undefined
    if (to === me) return refuse('twoperson', 'لا يجيب أحد عن استشارته', 'Nobody answers their own request')
    const r = place(ch, item, s.dept, q, bodyOf(s.patients.find((p) => p.id === pid), now), id, now)
    if (isStop(r)) return halt(s, now, w, r)
    const c: Cons = { id, pid, kind: x.kind, dept, from: s.dept, by: me, at: now, q, sum: x.sum.trim(), urg: x.urg, due: now + CONSULT_HOURS[x.urg] * HR, to, did: [] }, n = nameOf(s, pid)
    return tell(did(s, now, w, `طلب استشارة ${DEPTS[dept].name.ar} · ${n.ar}`, `Consultation asked: ${DEPTS[dept].name.en} · ${n.en}`, { cons: [c, ...s.cons], charts: { ...s.charts, [pid]: { ...r, orders: r.orders.map((o) => (o.id === id ? { ...o, cons: true } : o)) } } }), 'green', 'أُرسلت الاستشارة', 'Consultation sent')
  }
  const c = s.cons.find((y) => y.id === x.id || (x.id === '@' && (x.t === 'conDid' ? y.ans && !y.end : !y.ans)))
  if (!c) return s
  const ch = chartOf(s, c.pid), n = nameOf(s, c.pid), order = (p: Partial<Chart['orders'][number]>) => ({ ...ch, orders: ch.orders.map((o) => (o.id === c.id ? { ...o, ...p } : o)) })
  if (x.t === 'conDid') {
    if (!c.ans || c.did[x.i]) return s
    if (me === c.ans.by || s.dept !== c.from) return refuse('access', 'الطبيب المعالج يقرر في كل توصية', 'The treating doctor decides on each recommendation')
    if (!x.ok && !x.why.trim()) return refuse('reason', 'اكتب لماذا لم تُنفذ التوصية', 'Write why the advice was not followed')
    const marks = c.ans.adv.map((_, i) => (i === x.i ? { ok: x.ok, why: x.why.trim(), by: me, at: now } : c.did[i] ?? null))
    return did(s, now, w, `${x.ok ? 'نُفذت توصية' : 'لم تُنفذ توصية'}: ${c.ans.adv[x.i]} · ${n.ar}`, `${x.ok ? 'Advice followed' : 'Advice not followed'}: ${c.ans.adv[x.i]} · ${n.en}`, { cons: swap(s.cons, c.id, { did: marks, ...(marks.every(Boolean) ? { end: now } : {}) }) })
  }
  if (c.ans) return s
  if (me === c.by) return refuse('twoperson', 'لا يجيب أحد عن استشارته', 'Nobody answers their own request')
  if (!conMine(c, me)) return refuse('access', `الاستشارة لدى ${c.to ? nameOfPerson(c.to).ar : DEPTS[c.dept].name.ar}`, `The consultation is with ${c.to ? nameOfPerson(c.to).en : DEPTS[c.dept].name.en}`)
  if (x.t === 'conTake') {
    const to = x.to ?? me, p = post(to)
    if (to !== me && me !== headOf(c)) return refuse('access', 'رئيس القسم يوزع الاستشارات', 'The head of department assigns consultations')
    if (to === c.by || p.post.care !== 'doctor' || p.dept !== c.dept) return refuse('twoperson', 'اختر طبيبًا آخر من القسم', 'Choose another doctor of the department')
    return tell(did(s, now, w, `قبول استشارة · ${n.ar} · ${nameOfPerson(to).ar}`, `Consultation accepted · ${n.en} · ${nameOfPerson(to).en}`, { cons: swap(s.cons, c.id, { to, acc: now }), charts: { ...s.charts, [c.pid]: isOpenOrder(ch.orders.find((o) => o.id === c.id)!) ? order({ status: 'accepted' }) : ch } }), 'green', 'قُبلت الاستشارة', 'Consultation accepted')
  }
  const adv = x.adv.map((y) => y.trim()).filter(Boolean), op = x.op.trim()
  if (!c.acc) return refuse('checklist', 'اقبل الاستشارة أولًا', 'Accept the consultation first')
  if (!op || !adv.length) return refuse('reason', 'اكتب الرأي وتوصية واحدة على الأقل', 'Write the opinion and at least one recommendation')
  const k = s.clin[c.pid] ?? blankClin(now), result = l('أُجيب عنها، والرأي في الملاحظات', 'Answered; the opinion is in the notes')
  return tell(did(s, now, w, `رد استشارة ${DEPTS[c.dept].name.ar} · ${n.ar}`, `Consultation answered: ${DEPTS[c.dept].name.en} · ${n.en}`, {
    cons: swap(s.cons, c.id, { ans: { by: me, at: now, op, adv, keep: x.keep }, did: adv.map(() => null) }),
    charts: { ...s.charts, [c.pid]: note(order({ status: 'done', result, keep: x.keep }), c.dept, l(`رأي ${DEPTS[c.dept].name.ar}: ${op}`, `${DEPTS[c.dept].name.en} opinion: ${op}`), now, 'visit') },
    clin: { ...s.clin, [c.pid]: { ...k, notes: [{ id: `nt${s.seq + 1}`, by: me, at: now, upd: now, v: 1, unit: c.dept, kind: 'cons', f: [c.q, op, adv.join('\n')], adds: [] }, ...k.notes] } },
  }), 'green', 'وُقّع الرأي ووصل إلى الطبيب المعالج', 'Signed, and sent to the treating doctor')
}
export const conWho = (c: Cons): L => (c.to ? l(`${titleOf(c.to).ar} · ${nameOfPerson(c.to).ar}`, `${titleOf(c.to).en} · ${nameOfPerson(c.to).en}`) : DEPTS[c.dept].name)
export const conDoctors = (c: Cons) => ['consult', 'doctor', 'resident'].map((p) => make(p, post(c.by).place, c.dept)).filter((id) => id !== c.by)
/** The account that acts for each step of a story or a jump. */
export const conActor = (s: State, a: { t: string; id?: unknown }): string | null => {
  const c = s.cons.find((y) => y.id === a.id || (a.id === '@' && (a.t === 'conDid' ? y.ans && !y.end : !y.ans)))
  return !c ? null : a.t === 'conDid' ? (post(c.by).dept === c.from ? c.by : workerIn(c.from)) : c.to ?? workerIn(c.dept)
}
