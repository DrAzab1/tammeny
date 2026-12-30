import { fits } from './person'
import { decides, isQuiet } from './modes'
import { bodyOf, bornAt } from './fit'
import { fieldsOf, startFields } from './fields'
import { cleaned } from './values'
import { bandStop } from './proof'
import { addRow } from './work'
import { rvBlock } from './review'
import { DOCS, docStatus, dueList, requestType } from './care'
import { count } from './count'
import { allocate, approvePlaced, movePlaced, type Workforce } from './workforce'
import { rightsDue } from './rights'
import { nowId, OPENS, typeOf, typesOf } from './catalog'
import { BODY_WORK, deskOfRole } from './profile/main/bodywork'
import { AUTHORITIES, nameOfPerson, pairOf, parse, placeOf as placeAt } from './people'
import { capNow } from './accounts'
import { barred, isMine, kinStaff, ownerless, stepsFor } from './duty'
import { freeAssessor, siteOfTx } from './facility'
import { fillStart, recordStop, startStop } from './guards'
import { master } from './master'
import { awayOf, usual } from './near'
import { affiliationAt, facOf, gives, kindOfType, nearest } from './places'
import { knownDx, needsReason } from './dx'
import { controlOf, isStop, type Stop } from './controls'
import { FIRST_NO, act, climb, flowProblems, holder, ROLES, start, type ActInput, type FlowDraft, type Role, type StartInput, type Step, type Tx, type TxOp } from './flow'
import { nodeOf, OWNER } from './org'
import { addAllergy, allergenOf, arrive, breakGlass, confirmOld, conflicts, DEPTS, discharge, DONE_ON_FILE, emptyChart, ENTERS, ITEMS, merge, note, orderStep, place, SIGNS, stopMed, warnings, type AllergyType, type Chart, type Leaving, type OrderOp } from './hospital'
import { complaintStop, needsAction } from './cards'
import { nameOf, no, tell } from './kit'
import { received } from './money'
import { l, type L } from './rules'
import type { State } from './state'

export type HubTab = 'mine' | 'new' | 'reports' | 'orders' | 'who' | 'org'
export type MeTab = 'home' | 'where' | 'services' | 'record' | 'privacy'
export type HospTab = 'sum' | 'hist' | 'ask' | 'end'
/** Everything the unified record, the work hub and their controls can do. */
export type PlatformAction =
  | { t: 'hosp'; dept?: string; pid?: string; person?: number; tab?: HospTab }
  | { t: 'me'; pid?: string; tab?: MeTab } | { t: 'rightsPay' }
  | { t: 'order'; item: string; why: string; dx?: string } | { t: 'orderOp'; id: string; op: OrderOp; text?: string }
  | { t: 'leaveHosp'; p: Leaving } | { t: 'arriveHosp'; pid: string; to: string; why?: L } | { t: 'glass'; why: string }
  | { t: 'allergy'; kind: AllergyType; name: string } | { t: 'stopMed'; id: string } | { t: 'oldPaper'; i: number; right: boolean }
  | { t: 'unknown' } | { t: 'merge'; real: string } | { t: 'delegate'; pid: string; name: string; on: boolean }
  | { t: 'hub'; role?: Role; tab?: HubTab; sel?: string | null; /** The request to start from. */ want?: string }
  | { t: 'txStart'; type: string; p: StartInput } | { t: 'txAct'; id: string; op: TxOp; p: ActInput } | { t: 'txLate'; id: string }
  /** What the person does with a request already sent, and what the clinician decides about one that started from afar. */
  | { t: 'txWhen'; id: string; at: number } | { t: 'txNudge'; id: string } | { t: 'txOff'; id: string } | { t: 'txMet'; id: string; how: 'far' | 'place' } | { t: 'txRow'; id: string; data: Record<string, string>; note?: string }
  | { t: 'clearStop' } | { t: 'docIssue'; pid: string; doc: string } | { t: 'docMissing'; pid: string; doc: string } | { t: 'remind' }
  | { t: 'wfRun' } | { t: 'wfMove'; id: string; to: string; why: string } | { t: 'wfApprove' }
  | { t: 'flowSave'; type: string; steps: Step[] } | { t: 'flowSubmit'; type: string } | { t: 'flowReview'; type: string; ok: boolean; note: string } | { t: 'flowPublish'; type: string }
export interface Platform {
  charts: Record<string, Chart>; dept: string; hospPid: string; person: number
  tx: Tx[]; role: Role; tab: HubTab; sel: string | null
  wf: Workforce; rights: string[]; me: string; meTab: MeTab; hospTab: HospTab; stop: Stop | null; blocked: { ts: number; control: string; who: L }[]
  /** Workflows each department has edited, reviewed or published. A type that is missing still uses the model's draft. */
  flows: Record<string, FlowDraft>
}
export const chartOf = (s: { charts: Record<string, Chart> }, pid: string): Chart => s.charts[pid] ?? emptyChart()
/** Built from the person and the document only, so replaying a step never changes it. A new issue gets the next number. */
export function docCode(pid: string, doc: string, last?: string): string {
  let h = 5381
  for (const ch of `${pid}:${doc}`) h = (h * 33 + ch.charCodeAt(0)) % 2_176_782_336 // six characters in base 36
  return `TM-${h.toString(36).toUpperCase().padStart(6, '0')}-${last ? Number(last.split('-').at(-1)) + 1 : 1}`
}
const refuse = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
/** The body that owns a request outside the Ministry: the one that decides in it. Licences stay with the Ministry, which keeps the register. */
export function bodyOwner(type: string): string | null {
  const x = BODY_WORK[type] ? typeOf(type) : null, at = (st: { role: string }) => { const y = deskOfRole(st.role)?.at; return y && y !== 'priv' ? y : null }
  if (!x || x.group === 'license') return null
  const own = [...x.steps].reverse().find((y) => ['decide', 'approve'].includes(y.verb) && at(y)) ?? x.steps.find(at)
  return own ? at(own) : null
}
/** The department in the approved structure that owns a request type. */
export const ownerName = (type: string): L => (bodyOwner(type) ? AUTHORITIES[bodyOwner(type)!] : OWNER[type] ? nodeOf(OWNER[type]).name : l('الإدارة المختصة', 'The competent department'))

/** Returns the new state, or null when the action belongs to another part of the app. */
/** Numbers typed with Arabic digits or a comma are kept as plain numbers. */
function tidy(s: State, x: PlatformAction): PlatformAction {
  const y = x.t === 'txAct' && x.p.data ? s.tx.find((z) => z.id === x.id) : undefined
  if (x.t === 'txStart' && x.p.data) return { ...x, p: { ...x.p, data: cleaned(startFields(s, x.type), x.p.data) } }
  return y && x.t === 'txAct' ? { ...x, p: { ...x.p, data: cleaned(fieldsOf(s, y), x.p.data!) } } : x
}
export function platform(s: State, a: { t: string }, now: number): State | null {
  const md = master(s, a, now, typesOf(s))
  if (md) return md
  const x = tidy(s, a as PlatformAction), seq = s.seq + 1, hospital = DEPTS[s.dept].name
  const log = (st: State, who: L, what: L): State => ({ ...st, log: [...st.log, { ts: now, who, what }] })
  /** A refusal changes nothing except the record that it happened. */
  const stopped = (r: Stop, who: L): State => log({ ...s, seq, stop: r, blocked: [...s.blocked, { ts: now, control: r.control, who }] }, who, l(`ضابط "${controlOf(r.control).name.ar}" أوقف إجراء: ${r.msg.ar}`, `Control "${controlOf(r.control).name.en}" stopped an action: ${r.msg.en}`))
  const chart = (r: Chart | Stop, pid = s.hospPid, what?: L): State => {
    if (isStop(r)) return stopped(r, hospital)
    const said = what ?? r.entries.at(-1)!.text, st = { ...s, seq, stop: null, charts: { ...s.charts, [pid]: r }, touched: [...new Set([...s.touched, 'hospital', 'record'])] }
    return log(st, hospital, s.dept === 'psych' ? l('إجراء في ملف نفسي (محجوب)', 'Action in a mental health record (hidden)') : said)
  }
  const c = chartOf(s, s.hospPid), body = bodyOf(s.patients.find((p) => p.id === s.hospPid), now)
  const tx = (r: Tx | Stop, who: Role, fresh = false): State => {
    if (isStop(r)) return stopped(r, ROLES[who])
    const type = typeOf(r.type), whoSaid = type.secret && who === 'citizen' ? l('مقدم طلب سري', 'Confidential requester') : ROLES[who]
    let st: State = { ...s, seq, stop: null, sel: r.id, tx: fresh ? [r, ...s.tx] : s.tx.map((y) => (y.id === r.id ? r : y)) }
    if (r.status === 'done' && r.pid && !type.secret) {
      // The finished service lands in the record once, so documents and reminders can use it.
      const it = r.item ? ITEMS[r.item] : undefined, k = chartOf(st, r.pid)
      const filed = it ? { ...k, orders: [...k.orders, { id: `q${seq}`, item: r.item!, from: 'unit', ts: now, status: 'done' as const, checks: [], result: it.ok }] } : k
      st = { ...st, charts: { ...st.charts, [r.pid]: it ? note(filed, it.to === 'unit' ? 'unit' : it.to, l(`${it.name.ar}: ${DONE_ON_FILE.ar}`, `${it.name.en}: ${DONE_ON_FILE.en}`), now, it.kind) : note(k, 'records', l(`تمت خدمة: ${type.name.ar}`, `Service completed: ${type.name.en}`), now) } }
      if (type.doc) {
        // A service that issues a document does so by itself when it is finished.
        const kk = st.charts[r.pid], code = docCode(r.pid, type.id, kk.docs.find((y) => y.id === type.id)?.code)
        st = { ...st, charts: { ...st.charts, [r.pid]: { ...kk, docs: [{ id: type.id, ts: now, code, name: type.name }, ...kk.docs.filter((y) => y.id !== type.id)] } } }
      }
    }
    const called = isQuiet(type.id) ? l('طلب سري', 'Confidential request') : type.name
    return log(st, whoSaid, l(`${called.ar} ${r.no}: ${type.secret ? 'خطوة سرية' : r.trail.at(-1)!.what.ar}`, `${called.en} ${r.no}: ${type.secret ? 'confidential step' : r.trail.at(-1)!.what.en}`))
  }

  switch (x.t) {
    case 'clearStop': return { ...s, stop: null }
    case 'hosp': {
      const dept = x.dept ?? s.dept, pid = x.pid ?? s.hospPid, st = { ...s, dept, hospPid: pid, person: x.person ?? s.person, hospTab: x.tab ?? (x.pid ? 'sum' as const : s.hospTab), stop: null }
      return x.pid ? { ...st, views: [...s.views, { pid, who: DEPTS[dept].name, ts: now }] } : st
    }
    case 'order': {
      // Asked in the order form itself, and only for the services an insurer needs a reason for.
      const dx = x.dx || knownDx(c), r = place(c, x.item, s.dept, x.why, body, `o${seq}`, now)
      const own = dx ? fits(s, s.hospPid, { dx }, now) : null
      if (own?.v === 'no') return chart({ control: 'fit', msg: own.why! })
      if (!isStop(r) && needsReason(x.item) && (!dx || !x.why.trim())) return chart(dx ? refuse('reason', 'اكتب السبب الطبي في سطر واحد', 'Write the medical reason in one line') : refuse('reason', 'اختر التشخيص من القائمة', 'Pick the diagnosis from the list'))
      return chart(isStop(r) || !dx ? r : { ...r, orders: r.orders.map((o) => (o.id === `o${seq}` ? { ...o, dx } : o)) })
    }
    case 'orderOp': {
      // The record may have changed since the order was placed, so the same checks run again before anything is given.
      const o = c.orders.find((y) => y.id === (x.id === '@' ? c.orders.at(-1)?.id : x.id)), w = o && ['accept', 'check', 'result', 'critical'].includes(x.op) ? warnings(o.item, c, body, now) : [], bad = w.find((y) => y.hard) ?? (o?.why?.trim() ? undefined : w.find((y) => y.control === 'allergy'))
      if (bad) return chart({ control: bad.control, msg: bad.msg })
      const rev = o && ITEMS[o.item].kind === 'med' && ['accept', 'result'].includes(x.op) ? rvBlock(s, s.hospPid, o, now) : null
      if (rev) return chart(rev)
      const post = s.acct && !s.acct.startsWith('pt:') ? parse(s.acct).post.id : '', enter = ENTERS.includes(post), sign = SIGNS.includes(post)
      // A technician enters the result, and a doctor of the specialty approves it. A dangerous laboratory value is told at once.
      if (o && ITEMS[o.item].test && ['result', 'critical'].includes(x.op) && (enter || sign)) {
        if (enter && x.op === 'critical' && post !== 'chemist') return chart(refuse('sod', 'الفني يصوّر، والتقرير يكتبه الطبيب المختص', 'The technician takes the image. The specialist doctor writes the report'))
        if (enter && o.draft) return chart(refuse('sod', 'سُجلت النتيجة. يعتمدها الطبيب المختص', 'The result is entered. The specialist doctor approves it'))
        if (sign && !o.draft) return chart(refuse('checklist', 'لم يُدخل الفني النتيجة بعد', 'The technician has not entered the result yet'))
        if (enter && x.op === 'result') { const r = orderStep(c, o.id, x.op, s.dept, s.person, x.text ?? '', now), n = ITEMS[o.item].name; return chart(isStop(r) ? r : note({ ...c, orders: c.orders.map((y) => (y.id === o.id ? { ...y, draft: now } : y)) }, s.dept, l(`${n.ar}: سُجلت وتنتظر اعتماد الطبيب`, `${n.en}: entered, and waits for the doctor’s approval`), now)) }
      }
      return chart(orderStep(c, x.id === '@' ? (c.orders.at(-1)?.id ?? '') : x.id, x.op, s.dept, s.person, x.text ?? '', now))
    }
    case 'leaveHosp': return (c.at === s.dept ? bandStop(s, s.hospPid, x.p.band, now) : null) ?? chart(discharge(c, s.dept, x.p, now))
    case 'arriveHosp': {
      const p = s.patients.find((y) => y.id === x.pid)
      if (!p || !DEPTS[x.to]) return s
      const r = chart(arrive(chartOf(s, x.pid), x.to, now, x.why), x.pid)
      return r.stop ? r : { ...r, hospPid: x.pid, dept: x.to, hospTab: 'sum' }
    }
    case 'glass': {
      return chart(breakGlass(c, s.dept, x.why, now))
    }
    case 'allergy': {
      const r = addAllergy(c, s.dept, x.kind, x.name, now), z = chart(r)
      if (isStop(r)) return z
      const m = conflicts(r, body, now)[0], free = x.kind === 'drug' && !allergenOf(r.allergies.at(-1)!)
      return m ? tell(z, 'red', `يتناول المريض ${m.name.ar} الآن، وهو لا يناسبه. راجعه فورًا`, `The patient takes ${m.name.en} now and must not. Review it at once`) : free ? tell(z, 'yellow', 'سُجلت. لا تُفحص هذه الحساسية آليًا، ويلزم سبب مكتوب لكل دواء', 'Recorded. It is not checked automatically; each medicine needs a written reason') : z
    }
    case 'stopMed': return chart(stopMed(c, s.dept, x.id, now))
    case 'oldPaper': return chart(confirmOld(c, s.dept, x.i, x.right, now))
    case 'unknown': {
      const id = `u${seq}`, n = s.patients.filter((p) => p.id.startsWith('u')).length + 1, name = l(`مجهول الهوية ${n}`, `Unidentified ${n}`)
      const p = { id, name, age: 0, born: bornAt(40, now), sex: 'unknown' as const, place: l('غير معروف', 'Unknown'), tag: l('ملف مؤقت', 'Temporary record'), tone: 'info' as const, nid: '????', history: [] }
      return log({ ...s, seq, stop: null, dept: 'er', hospPid: id, patients: [...s.patients, p], charts: { ...s.charts, [id]: note(emptyChart('er'), 'er', l('وصول دون إثبات هوية، وبدأ العلاج فورًا', 'Arrived without ID. Treatment started at once'), now, 'visit') } }, DEPTS.er.name, l(`فتح ملف مؤقت: ${name.ar}`, `Temporary record opened: ${name.en}`))
    }
    case 'merge': {
      if (!s.hospPid.startsWith('u') || !s.charts[x.real] || x.real.startsWith('u')) return s
      const r = chart(merge(c, s.charts[x.real], now), x.real)
      if (r.stop) return r
      const clash = conflicts(r.charts[x.real], bodyOf(s.patients.find((p) => p.id === x.real), now), now)[0]
      const rest = { ...r.charts }; delete rest[s.hospPid]
      const joined = { ...r, hospPid: x.real, charts: rest, patients: r.patients.filter((p) => p.id !== s.hospPid), views: r.views.map((v) => (v.pid === s.hospPid ? { ...v, pid: x.real } : v)) }
      return clash ? tell(joined, 'red', `في الملف المدموج ${clash.name.ar}، وهو لا يناسب المريض. راجعه فورًا`, `The merged record holds ${clash.name.en}, which this patient must not have. Review it at once`) : joined
    }
    case 'delegate': {
      const n = x.name.trim(), k = chartOf(s, x.pid), name = s.patients.find((p) => p.id === x.pid)!.name
      if (!n) return s
      const delegates = x.on ? [...k.delegates.filter((y) => y.ar !== n), l(n, n)] : k.delegates.filter((y) => y.ar !== n)
      return log({ ...s, seq, stop: null, charts: { ...s.charts, [x.pid]: { ...k, delegates } } }, name, x.on ? l(`توكيل ${n} على الملف`, `${n} may now manage the record`) : l(`إلغاء توكيل ${n}`, `${n} may no longer manage the record`))
    }

    case 'docIssue': {
      const k = chartOf(s, x.pid), doc = DOCS.find((y) => y.id === x.doc)!, who = l('النظام', 'System'), st = docStatus(k, doc, now), p = s.patients.find((y) => y.id === x.pid)
      if (!p || !doc.fits(p, k)) return stopped(refuse('derived', `${doc.name.ar}: لا تنطبق على هذا الشخص`, `${doc.name.en}: not for this person`), who)
      if (!st.ready) return stopped(refuse('derived', `ناقص: ${st.missing.map((m) => ITEMS[m.item].name.ar).join('، ')}`, `Missing: ${st.missing.map((m) => ITEMS[m.item].name.en).join(', ')}`), who)
      const code = docCode(x.pid, doc.id, k.docs.find((y) => y.id === doc.id)?.code)
      return log({ ...s, seq, stop: null, touched: [...new Set([...s.touched, 'hospital'])], charts: { ...s.charts, [x.pid]: { ...k, docs: [{ id: doc.id, ts: now, code }, ...k.docs.filter((y) => y.id !== doc.id)] } } }, who, l(`إصدار ${doc.name.ar} ${code}`, `${doc.name.en} issued ${code}`))
    }
    case 'docMissing': {
      const doc = DOCS.find((y) => y.id === x.doc)!, p = s.patients.find((y) => y.id === x.pid)
      if (!p || !doc.fits(p, chartOf(s, x.pid))) return stopped(refuse('derived', `${doc.name.ar}: لا تنطبق على هذا الشخص`, `${doc.name.en}: not for this person`), l('النظام', 'System'))
      return docStatus(chartOf(s, x.pid), doc, now).missing.reduce((st, m) => {
        const open = st.tx.some((y) => y.pid === x.pid && y.item === m.item && holder(y)), n = ITEMS[m.item].name
        return open ? st : (platform(st, { t: 'txStart', type: requestType(m.item), p: { title: n.ar, pid: x.pid, item: m.item } } as { t: string }, now) ?? st)
      }, s)
    }
    case 'remind': {
      const today = new Date(now).toISOString().slice(0, 10)
      const msgs = s.patients.filter((p) => s.charts[p.id] && !p.withdrawn && !p.died).flatMap((p) => dueList(chartOf(s, p.id), p, now).filter((y) => y.state === 'late').map((y) => ({ id: `rem-${p.id}-${y.rule.id}-${today}`, pid: p.id, kind: 'sms' as const, ts: now, text: l(`حان موعد ${ITEMS[y.item].name.ar} (${y.rule.why.ar}). احجز من "خدماتي"`, `Time for: ${ITEMS[y.item].name.en} (${y.rule.why.en}). Book in "My services"`) })))
      const fresh = msgs.filter((m) => !s.msgs.some((y) => y.id === m.id))
      return log({ ...s, seq, stop: null, msgs: [...s.msgs, ...fresh], toast: { id: seq, tone: 'green', text: fresh.length ? l(`أُرسل ${count(fresh.length, 'reminder').ar} (محاكاة)`, `${count(fresh.length, 'reminder').en} sent (simulated)`) : l('أُرسلت كل تذكيرات اليوم', "Today's reminders are already sent") } }, l('النظام', 'System'), l(`تذكيرات: ${fresh.length}`, `Reminders: ${fresh.length}`))
    }
    case 'me': return { ...s, me: x.pid ?? s.me, meTab: x.tab ?? s.meTab, stop: null }
    case 'rightsPay': {
      if (s.role !== 'pay') return stopped(refuse('access', 'الصرف من الحسابات فقط', 'Only accounts can pay'), ROLES[s.role])
      const due = rightsDue(s.rights)
      return due.length ? log({ ...s, seq, stop: null, rights: [...s.rights, ...due.map((y) => y.id)] }, ROLES.pay, l(`صرف ${count(due.length, 'right', true).ar} دون طلب من أصحابها`, `${count(due.length, 'right').en} given without a request`)) : s
    }
    case 'wfRun': {
      if (s.role !== 'takleef') return stopped(refuse('access', 'تشغّل شئون التكليف التوزيع', 'Assignment affairs runs the placement'), ROLES[s.role])
      return s.wf.status === 'approved' ? s : log({ ...s, seq, stop: null, wf: { ...s.wf, status: 'proposed', placed: allocate(s.wf.have) } }, ROLES.takleef, l('تشغيل التوزيع بالقاعدة المعلنة', 'Placement run by the public rule'))
    }
    case 'wfMove': {
      if (s.role !== 'takleef') return stopped(refuse('access', 'تقترح شئون التكليف الاستثناء', 'Assignment affairs proposes exceptions'), ROLES[s.role])
      const r = movePlaced(s.wf, x.id, x.to, x.why)
      return isStop(r) ? stopped(r, ROLES.takleef) : log({ ...s, seq, stop: null, wf: r }, ROLES.takleef, l(`استثناء معلن ${x.id}: ${x.why.trim()}`, `Published exception ${x.id}: ${x.why.trim()}`))
    }
    case 'wfApprove': {
      if (s.wf.status !== 'proposed') return s
      if (s.role === 'takleef') return stopped(refuse('sod', 'من وزّع لا يعتمد. الاعتماد من رئيس {sector}', 'Whoever ran the placement cannot approve it. The {sector} head does'), ROLES.takleef)
      if (s.role !== 'profs') return stopped(refuse('access', 'الاعتماد من رئيس {sector.a} تنمية المهن الطبية', 'The head of medical professions development approves'), ROLES[s.role])
      return log({ ...s, seq, stop: null, wf: approvePlaced(s.wf), touched: [...new Set([...s.touched, 'map'])] }, ROLES.profs, l('اعتماد ونشر نتيجة التكليف بأسبابها', 'Placement approved and published with its reasons'))
    }

    case 'flowSave': case 'flowSubmit': case 'flowReview': case 'flowPublish': {
      const type = typeOf(x.type), cur: FlowDraft = s.flows?.[type.id] ?? { steps: type.steps, status: 'draft', v: 0 }, dept = ownerName(type.id), gov = ROLES.legal
      const put = (f: FlowDraft, who: L, what: L): State => log({ ...s, seq, stop: null, flows: { ...s.flows, [type.id]: f } }, who, what)
      const name = (v: L) => l(`${v.ar} لسير عمل "${type.name.ar}"`, `${v.en} for the "${type.name.en}" workflow`)
      if (x.t === 'flowSave') {
        if (cur.status === 'review' || cur.status === 'reviewed') return stopped(refuse('access', 'سير العمل عند المراجعة الآن، ولا يُعدَّل حتى يعود', 'The workflow is under review and cannot change until it returns'), dept)
        return put({ ...cur, steps: x.steps, status: 'draft', note: undefined }, dept, name(l('حفظ مسودة', 'Draft saved')))
      }
      if (x.t === 'flowSubmit') {
        const bad = flowProblems(type, cur.steps)
        if (bad.length) return stopped(refuse(bad[0].control, bad[0].msg.ar, bad[0].msg.en), dept)
        if (cur.status === 'review' || cur.status === 'reviewed') return s
        return put({ ...cur, status: 'review' }, dept, name(l('إرسال إلى الشئون القانونية للفحص', 'Sent to Legal Affairs for checking')))
      }
      if (x.t === 'flowReview') {
        if (cur.status !== 'review') return stopped(refuse('access', 'لا يوجد سير عمل مرسل للمراجعة', 'No workflow has been sent for review'), gov)
        if (!x.ok && !x.note.trim()) return stopped(refuse('reason', 'اكتب الملاحظات التي تطلب تعديلها', 'Write the changes you advise'), gov)
        return put({ ...cur, status: x.ok ? 'reviewed' : 'returned', note: x.ok ? undefined : x.note.trim() }, gov, name(x.ok ? l('فحص الشئون القانونية: مطابق', 'Legal Affairs check: in order') : l(`فحص الشئون القانونية: ملاحظات للتعديل: ${x.note.trim()}`, `Legal Affairs check: changes needed: ${x.note.trim()}`)))
      }
      if (cur.status !== 'reviewed') return stopped(refuse('sod', 'لا يُنشر سير العمل قبل فحص الشئون القانونية', 'A workflow is not published before Legal Affairs checks it'), dept)
      return put({ ...cur, status: 'approved', v: cur.v + 1, live: cur.steps, ts: now }, l(`مدير ${dept.ar}`, `Head of ${dept.en}`), name(l(`اعتماد مدير الإدارة ونشر الإصدار ${cur.v + 1}، ويسري على الطلبات الجديدة`, `Version ${cur.v + 1} approved by the department head and published for new requests`)))
    }
    case 'hub': return { ...s, role: x.role ?? s.role, tab: x.tab ?? s.tab, sel: x.sel === undefined ? (x.role || x.tab ? null : s.sel) : x.sel, want: x.want, stop: null }
    case 'txStart': {
      if (OPENS[x.type]) return { ...s, screen: OPENS[x.type], stop: null }
      const base = typeOf(nowId(x.type)), live = s.flows?.[base.id]?.live, type = { ...base, steps: stepsFor(live ? { ...base, steps: live } : base, s.acct) }, by = type.side === 'patient' ? 'citizen' : s.role
      // The place is an id from the lists: the one chosen, or the closest facility that gives the service.
      const home = by === 'citizen' ? s.patients.find((y) => y.id === x.p.pid)?.fac : 'mal', at = by !== 'citizen' && s.acct?.includes('@f:') ? s.acct.split('@f:')[1].split(/[#/]/)[0] : undefined, f = x.p.fac ?? at ? facOf(s, (x.p.fac ?? at)!) : (by === 'citizen' && x.p.pid ? usual(s, x.p.pid, type, now) : undefined) ?? nearest(s.facs, home, type), trip = by === 'citizen' && x.p.pid === s.me ? awayOf(s, now) : null
      const wrong = type.id === 'complaint' ? complaintStop(s, x.p.fac, x.p.about) : null
      if (wrong) return stopped(wrong, ROLES[by])
      if (x.p.fac && type.id !== 'complaint' && (!f || !gives(f, type))) return stopped(refuse('access', 'هذه المنشأة لا تقدم هذه الخدمة', 'This facility does not give this service'), ROLES[by])
      const p0 = fillStart(s, type.id, type.money && by === 'citizen' && x.p.amount === undefined && x.p.data?.amount ? { ...x.p, amount: +x.p.data.amount } : x.p), shut = startStop(s, type.id, p0, now)
      if (shut) return stopped(shut, ROLES[by])
      // The family doctor answers at the unit, and the specialist at the hospital. The steps are the same.
      if (type.id === 'tele' && f && kindOfType(f.type) !== 'hospital') type.steps = type.steps.map((y) => ({ ...y, role: 'unit' }))
      const r = start(type, by, { ...p0, ...(by !== 'citizen' && s.acct ? { owner: s.acct } : {}) }, s.tx, `t${seq}`, `M-2026/${String(FIRST_NO + seq)}`, now, s)
      const made = isStop(r) ? r : { ...r, ...(x.p.call ? { call: x.p.call } : {}), ...(x.p.reach ? { reach: x.p.reach } : {}), about: type.id === 'complaint' ? x.p.about : undefined, ...(f ? { fac: f.id, body: affiliationAt(f, now).body } : {}), unit: by !== 'citizen' && s.acct && /@[bp]:/.test(s.acct) ? s.acct.split('@')[1].split(/[#/]/)[0] : by !== 'citizen' ? x.p.unit ?? (f ? undefined : s.acct?.split('@')[1].split(/[#/]/)[0]) : undefined, ...(by !== 'citizen' && s.acct?.includes('@p:') ? { on: `site:${s.acct.split('@p:')[1]}` } : {}), owner: by !== 'citizen' && s.acct ? s.acct : undefined, away: trip && f && f.id !== home ? { why: trip.why, home: home ?? 'tun' } : undefined, ...(x.p.pid && home && placeAt(trip && f && f.id !== home ? f.id : home).unit ? { home: pairOf(trip && f && f.id !== home ? f.id : home, true) } : {}), ...(x.p.pid ? { bar: kinStaff(s, x.p.pid) } : {}) }
      // Every step must have somebody to do it before anyone starts to wait.
      if (!isStop(made) && ownerless(made)) return stopped(refuse('access', 'لا يوجد من ينفّذ إحدى الخطوات في هذا المكان. اختر مكانًا آخر', 'Nobody at this place can do one of the steps. Choose another place'), ROLES[by])
      return tx(made, by, true)
    }
    case 'txAct': {
      const y = x.id === '@' ? (s.tx.find((z) => holder(z)) ?? s.tx[0]) : s.tx.find((z) => z.id === x.id)
      if (!y) return s
      if (needsAction(y) && x.op === 'ok' && holder(y) === s.role && !x.p.note?.trim()) return stopped(no('reason', 'اكتب الإجراء الذي تم، فالشكوى لا تُغلق دونه', 'Write the action taken. A complaint does not close without one'), ROLES[s.role])
      const me = capNow(s), stand = !!me && !me.pid && holder(y) !== s.role && isMine(me, y), as = stand ? holder(y)! : s.role
      if (me && barred(me.id, y)) return stopped(no('sod', 'لا يعمل أحد على طلب يخصه أو يخص قريبه. انتقل إلى زميل أو إلى الرئيس', 'Nobody works on a request of their own or of a relative. It went to a colleague or to the manager'), ROLES[s.role])
      const wait = x.op === 'ok' ? recordStop(s, y, capNow(s), x.p, now) : null
      if (wait) return stopped(wait, ROLES[s.role])
      const r0 = act(y, as, x.op, x.p, s.tx, now, s), r = isStop(r0) || x.op !== 'ok' || y.status !== 'open' ? r0 : { ...r0, ...(s.acct ?? (holder(y) === 'citizen' ? s.user : null) ? { did: { ...y.did, [y.at]: s.acct ?? `pt:${s.user}` } } : {}), ...(x.p.data || y.type === 'accvisit' && y.at === 0 ? { data: { ...y.data, ...(y.type === 'accvisit' && y.at === 0 ? { assessor: freeAssessor(siteOfTx(y)).id } : {}), ...x.p.data } } : {}) }, took = !isStop(r) && x.op === 'ok' && y.status === 'open' && y.steps[y.at].verb === 'receive' && r.steps === y.steps ? received(s, y, x.p, now) : s
      return isStop(took) ? tx(took, as) : took === s ? tx(r, as) : { ...tx(r, as), ledger: took.ledger, assets: took.assets, moves: took.moves }
    }
    case 'txRow': {
      const y = s.tx.find((z) => z.id === x.id)
      return y ? tx(addRow(s, y, capNow(s), x.data, now, x.note), s.role) : s
    }
    case 'txLate': {
      const y = s.tx.find((z) => z.id === x.id)
      if (!y || !holder(y)) return s
      const r = climb({ ...y, due: now - 1 }, now)
      return log({ ...s, seq, tx: s.tx.map((z) => (z.id === y.id ? r : z)) }, l('النظام', 'System'), l(`${y.no}: ${r.trail.at(-1)!.what.ar}`, `${y.no}: ${r.trail.at(-1)!.what.en}`))
    }
    case 'txWhen': case 'txNudge': case 'txOff': {
      const y = s.tx.find((z) => z.id === x.id), who = nameOf(s, s.user), put = (p: Partial<Tx>, what: L, tone: 'green' | 'yellow'): State => ({ ...log({ ...s, seq, stop: null, tx: s.tx.map((z) => (z.id === x.id ? { ...z, ...p, trail: [...z.trail, { ts: now, role: 'citizen', what }] } : z)) }, who, l(`${y!.no}: ${what.ar}`, `${y!.no}: ${what.en}`)), toast: { id: seq, tone, text: what } })
      if (!y || !holder(y)) return s
      if (y.by !== 'citizen' || (y.pid !== s.me && y.pid !== s.user)) return stopped(no('access', 'هذا الطلب ليس لك', 'This request is not yours'), who)
      if (x.t === 'txWhen') return x.at > now ? put({ call: x.at }, l('تغيّر وقت المكالمة', 'The time of the call was changed'), 'green') : s
      if (x.t === 'txNudge') return y.escalated ? s : put({ escalated: true }, l('لم يصل رد. وصل التنبيه إلى الرئيس المباشر', 'No answer came. The direct manager was alerted'), 'yellow')
      const done = put({ status: 'closed' }, l('ألغى صاحب الطلب طلبه', 'The person cancelled the request'), 'yellow')
      return { ...done, appts: done.appts.map((a) => (a.tx === y.id && a.st === 'on' ? { ...a, st: 'off' } : a)) }
    }
    case 'txMet': {
      const y = s.tx.find((z) => z.id === x.id), me = capNow(s)
      if (!y || !holder(y) || y.met || !decides(y.type)) return s
      if (me ? !isMine(me, y) : holder(y) !== s.role) return stopped(no('access', 'يقرر ذلك من لديه الطلب الآن', 'The person who holds the request decides this'), ROLES[s.role])
      const what = x.how === 'far' ? l('يكفي عن بعد', 'Remote care is enough') : l('يلزم الحضور', 'A visit is needed'), ends = x.how === 'far' && y.type === 'tele'
      return log({ ...s, seq, stop: null, tx: s.tx.map((z) => (z.id === y.id ? { ...z, met: x.how, ...(ends ? { status: 'done' as const, at: z.steps.length - 1 } : {}), trail: [...z.trail, { ts: now, role: s.role, what }] } : z)) }, me ? nameOfPerson(me.id) : ROLES[s.role], l(`${y.no}: ${what.ar}`, `${y.no}: ${what.en}`))
    }
    default: return null
  }
}
