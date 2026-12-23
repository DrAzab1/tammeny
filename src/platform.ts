import { DOCS, docStatus, dueList, requestType } from './care'
import { count } from './count'
import { allocate, approvePlaced, movePlaced, type Workforce } from './workforce'
import { rightsDue } from './rights'
import { REPORTS, reportProblems, typeOf, typesOf, type Directive } from './catalog'
import { master, partiesOf } from './master'
import { awayOf, usual } from './near'
import { affiliationAt, facOf, gives, nearest } from './places'
import { knownDx, needsReason } from './dx'
import { controlOf, isStop, type Stop } from './controls'
import { act, climb, flowProblems, holder, ROLES, start, type ActInput, type FlowDraft, type Role, type StartInput, type Step, type Tx, type TxOp } from './flow'
import { nodeOf, OWNER } from './org'
import { addAllergy, arrive, breakGlass, confirmOld, DEPTS, discharge, DONE_ON_FILE, emptyChart, ITEMS, merge, note, orderStep, place, stopMed, type AllergyType, type Chart, type Leaving, type OrderOp } from './hospital'
import { badFiles, ORGS, type Attach } from './letters'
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
  | { t: 'hub'; role?: Role; tab?: HubTab; sel?: string | null }
  | { t: 'txStart'; type: string; p: StartInput } | { t: 'txAct'; id: string; op: TxOp; p: ActInput } | { t: 'txLate'; id: string }
  | { t: 'reportSend'; id: string; values: Record<string, number>; why: string; files?: Attach[] } | { t: 'reportRule'; id: string; ok: boolean; note: string }
  | { t: 'directiveNew'; text: string; to: string[] } | { t: 'directiveOp'; id: string; org: string; op: 'ack' | 'done' | 'ok' | 'back'; proof?: string }
  | { t: 'clearStop' } | { t: 'docIssue'; pid: string; doc: string } | { t: 'docMissing'; pid: string; doc: string } | { t: 'remind' }
  | { t: 'wfRun' } | { t: 'wfMove'; id: string; to: string; why: string } | { t: 'wfApprove' }
  | { t: 'flowSave'; type: string; steps: Step[] } | { t: 'flowSubmit'; type: string } | { t: 'flowReview'; type: string; ok: boolean; note: string } | { t: 'flowPublish'; type: string }
export interface Platform {
  charts: Record<string, Chart>; dept: string; hospPid: string; person: number
  tx: Tx[]; role: Role; tab: HubTab; sel: string | null; reports: import('./catalog').Report[]; directives: Directive[]
  wf: Workforce; rights: string[]; me: string; meTab: MeTab; hospTab: HospTab; stop: Stop | null; blocked: { ts: number; control: string; who: L }[]
  /** Workflows each department has edited, reviewed or published. A type that is missing still uses the model's draft. */
  flows: Record<string, FlowDraft>
}
const DAY = 86_400_000
export const chartOf = (s: { charts: Record<string, Chart> }, pid: string): Chart => s.charts[pid] ?? emptyChart()
/** Built from the person and the document only, so replaying a step never changes it. A new issue gets the next number. */
export function docCode(pid: string, doc: string, last?: string): string {
  let h = 5381
  for (const ch of `${pid}:${doc}`) h = (h * 33 + ch.charCodeAt(0)) % 2_176_782_336 // six characters in base 36
  return `TM-${h.toString(36).toUpperCase().padStart(6, '0')}-${last ? Number(last.split('-').at(-1)) + 1 : 1}`
}
const refuse = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
/** The department in the approved structure that owns a request type. */
export const ownerName = (type: string): L => (OWNER[type] ? nodeOf(OWNER[type]).name : l('الإدارة المختصة', 'The competent department'))

/** Returns the new state, or null when the action belongs to another part of the app. */
export function platform(s: State, a: { t: string }, now: number): State | null {
  const md = master(s, a, now, typesOf(s))
  if (md) return md
  const x = a as PlatformAction, seq = s.seq + 1, hospital = DEPTS[s.dept].name
  const log = (st: State, who: L, what: L): State => ({ ...st, log: [...st.log, { ts: now, who, what }] })
  /** A refusal changes nothing except the record that it happened. */
  const stopped = (r: Stop, who: L): State => log({ ...s, seq, stop: r, blocked: [...s.blocked, { ts: now, control: r.control, who }] }, who, l(`ضابط "${controlOf(r.control).name.ar}" أوقف إجراء: ${r.msg.ar}`, `Control "${controlOf(r.control).name.en}" stopped an action: ${r.msg.en}`))
  const chart = (r: Chart | Stop, pid = s.hospPid, what?: L): State => {
    if (isStop(r)) return stopped(r, hospital)
    const said = what ?? r.entries.at(-1)!.text, st = { ...s, seq, stop: null, charts: { ...s.charts, [pid]: r }, touched: [...new Set([...s.touched, 'hospital', 'record'])] }
    return log(st, hospital, s.dept === 'psych' ? l('إجراء في ملف نفسي (محجوب)', 'Action in a mental health record (hidden)') : said)
  }
  const c = chartOf(s, s.hospPid), preg = !!s.patients.find((p) => p.id === s.hospPid)?.pregnant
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
    return log(st, whoSaid, l(`${type.name.ar} ${r.no}: ${type.secret ? 'خطوة سرية' : r.trail.at(-1)!.what.ar}`, `${type.name.en} ${r.no}: ${type.secret ? 'confidential step' : r.trail.at(-1)!.what.en}`))
  }

  switch (x.t) {
    case 'clearStop': return { ...s, stop: null }
    case 'hosp': {
      const dept = x.dept ?? s.dept, pid = x.pid ?? s.hospPid, st = { ...s, dept, hospPid: pid, person: x.person ?? s.person, hospTab: x.tab ?? (x.pid ? 'sum' as const : s.hospTab), stop: null }
      return x.pid ? { ...st, views: [...s.views, { pid, who: DEPTS[dept].name, ts: now }] } : st
    }
    case 'order': {
      // Asked in the order form itself, and only for the services an insurer needs a reason for.
      const dx = x.dx || knownDx(c), r = place(c, x.item, s.dept, x.why, preg, `o${seq}`, now)
      if (!isStop(r) && needsReason(x.item) && (!dx || !x.why.trim())) return chart(dx ? refuse('reason', 'اكتب السبب الطبي في سطر واحد', 'Write the medical reason in one line') : refuse('reason', 'اختر التشخيص من القائمة', 'Pick the diagnosis from the list'))
      return chart(isStop(r) || !dx ? r : { ...r, orders: r.orders.map((o) => (o.id === `o${seq}` ? { ...o, dx } : o)) })
    }
    case 'orderOp': return chart(orderStep(c, x.id === '@' ? (c.orders.at(-1)?.id ?? '') : x.id, x.op, s.dept, s.person, x.text ?? '', now))
    case 'leaveHosp': return chart(discharge(c, s.dept, x.p, now))
    case 'arriveHosp': {
      const p = s.patients.find((y) => y.id === x.pid)
      if (!p || !DEPTS[x.to]) return s
      const r = chart(arrive(chartOf(s, x.pid), x.to, now, x.why), x.pid)
      return r.stop ? r : { ...r, hospPid: x.pid, dept: x.to, hospTab: 'sum' }
    }
    case 'glass': {
      const r = chart(breakGlass(c, s.dept, x.why, now))
      return r.stop ? r : { ...r, cases: [{ id: `q${seq}`, pid: s.hospPid, kind: 'tip', by: s.dept, text: l(`مراجعة فتح طارئ لملف بمعرفة ${hospital.ar}. السبب: ${x.why.trim()}`, `Review emergency access by ${hospital.en}. Reason: ${x.why.trim()}`), status: 'open' }, ...r.cases] }
    }
    case 'allergy': return chart(addAllergy(c, s.dept, x.kind, x.name, now))
    case 'stopMed': return chart(stopMed(c, s.dept, x.id, now))
    case 'oldPaper': return chart(confirmOld(c, s.dept, x.i, x.right, now))
    case 'unknown': {
      const id = `u${seq}`, n = s.patients.filter((p) => p.id.startsWith('u')).length + 1, name = l(`مجهول الهوية ${n}`, `Unidentified ${n}`)
      const p = { id, name, age: 0, place: l('غير معروف', 'Unknown'), tag: l('ملف مؤقت', 'Temporary record'), tone: 'info' as const, nid: '????', history: [] }
      return log({ ...s, seq, stop: null, dept: 'er', hospPid: id, patients: [...s.patients, p], charts: { ...s.charts, [id]: note(emptyChart('er'), 'er', l('وصول دون إثبات هوية، وبدأ العلاج فورًا', 'Arrived without ID. Treatment started at once'), now, 'visit') } }, DEPTS.er.name, l(`فتح ملف مؤقت: ${name.ar}`, `Temporary record opened: ${name.en}`))
    }
    case 'merge': {
      if (!s.hospPid.startsWith('u') || !s.charts[x.real] || x.real.startsWith('u')) return s
      const r = chart(merge(c, s.charts[x.real], now), x.real)
      if (r.stop) return r
      const rest = { ...r.charts }; delete rest[s.hospPid]
      return { ...r, hospPid: x.real, charts: rest, patients: r.patients.filter((p) => p.id !== s.hospPid), views: r.views.map((v) => (v.pid === s.hospPid ? { ...v, pid: x.real } : v)) }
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
      const msgs = s.patients.filter((p) => s.charts[p.id] && !p.withdrawn).flatMap((p) => dueList(chartOf(s, p.id), p.age, now).filter((y) => y.state === 'late').map((y) => ({ id: `rem-${p.id}-${y.rule.id}-${today}`, pid: p.id, kind: 'sms' as const, ts: now, text: l(`حان موعد ${ITEMS[y.item].name.ar} (${y.rule.why.ar}). احجز من "خدماتي"`, `Time for: ${ITEMS[y.item].name.en} (${y.rule.why.en}). Book in "My services"`) })))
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
      if (s.role === 'takleef') return stopped(refuse('sod', 'من وزّع لا يعتمد. الاعتماد من رئيس القطاع', 'Whoever ran the placement cannot approve it. The sector head does'), ROLES.takleef)
      if (s.role !== 'profs') return stopped(refuse('access', 'الاعتماد من رئيس قطاع تنمية المهن الطبية', 'The head of medical professions development approves'), ROLES[s.role])
      return log({ ...s, seq, stop: null, wf: approvePlaced(s.wf), touched: [...new Set([...s.touched, 'map'])] }, ROLES.profs, l('اعتماد ونشر نتيجة التكليف بأسبابها', 'Placement approved and published with its reasons'))
    }

    case 'flowSave': case 'flowSubmit': case 'flowReview': case 'flowPublish': {
      const type = typeOf(x.type), cur: FlowDraft = s.flows?.[type.id] ?? { steps: type.steps, status: 'draft', v: 0 }, dept = ownerName(type.id), gov = ROLES.audit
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
        return put({ ...cur, status: 'review' }, dept, name(l('إرسال إلى المراجعة الداخلية والحوكمة لإبداء الرأي', 'Sent to Internal Audit and Governance for an opinion')))
      }
      if (x.t === 'flowReview') {
        if (cur.status !== 'review') return stopped(refuse('access', 'لا يوجد سير عمل مرسل للمراجعة', 'No workflow has been sent for review'), gov)
        if (!x.ok && !x.note.trim()) return stopped(refuse('reason', 'اكتب الملاحظات التي تطلب تعديلها', 'Write the changes you advise'), gov)
        return put({ ...cur, status: x.ok ? 'reviewed' : 'returned', note: x.ok ? undefined : x.note.trim() }, gov, name(x.ok ? l('رأي المراجعة الداخلية: مطابق للضوابط', 'Internal Audit opinion: matches the controls') : l(`رأي المراجعة الداخلية: ملاحظات للتعديل: ${x.note.trim()}`, `Internal Audit opinion: changes advised: ${x.note.trim()}`)))
      }
      if (cur.status !== 'reviewed') return stopped(refuse('sod', 'لا يُنشر سير العمل قبل رأي المراجعة الداخلية والحوكمة', 'A workflow is not published before Internal Audit and Governance gives its opinion'), dept)
      return put({ ...cur, status: 'approved', v: cur.v + 1, live: cur.steps, ts: now }, l(`مدير ${dept.ar}`, `Head of ${dept.en}`), name(l(`اعتماد مدير الإدارة ونشر الإصدار ${cur.v + 1}، ويسري على الطلبات الجديدة`, `Version ${cur.v + 1} approved by the department head and published for new requests`)))
    }
    case 'hub': return { ...s, role: x.role ?? s.role, tab: x.tab ?? s.tab, sel: x.sel === undefined ? (x.role || x.tab ? null : s.sel) : x.sel, stop: null }
    case 'txStart': {
      const base = typeOf(x.type), live = s.flows?.[base.id]?.live, type = live ? { ...base, steps: live } : base, by = type.side === 'patient' ? 'citizen' : s.role
      // The place is an id from the lists: the one chosen, or the closest facility that gives the service.
      const home = by === 'citizen' ? s.patients.find((y) => y.id === x.p.pid)?.fac : 'mal', f = x.p.fac ? facOf(s, x.p.fac) : (by === 'citizen' && x.p.pid ? usual(s, x.p.pid, type, now) : undefined) ?? nearest(s.facs, home, type), trip = by === 'citizen' && x.p.pid === s.me ? awayOf(s, now) : null
      if (x.p.fac && (!f || !gives(f, type))) return stopped(refuse('access', 'هذه المنشأة لا تقدم هذه الخدمة', 'This facility does not give this service'), ROLES[by])
      const r = start(type, by, x.p, s.tx, `t${seq}`, `M-2026/${String(300 + seq).padStart(4, '0')}`, now)
      return tx(isStop(r) || !f ? r : { ...r, fac: f.id, body: affiliationAt(f, now).body, unit: by !== 'citizen' && x.p.unit ? x.p.unit : undefined, owner: by !== 'citizen' && s.acct ? s.acct : undefined, away: trip && f.id !== home ? { why: trip.why, home: home ?? 'tun' } : undefined }, by, true)
    }
    case 'txAct': {
      const y = x.id === '@' ? (s.tx.find((z) => holder(z)) ?? s.tx[0]) : s.tx.find((z) => z.id === x.id)
      return y ? tx(act(y, s.role, x.op, x.p, s.tx, now), s.role) : s
    }
    case 'txLate': {
      const y = s.tx.find((z) => z.id === x.id)
      if (!y || !holder(y)) return s
      const r = climb({ ...y, due: now - 1 }, now)
      return log({ ...s, seq, tx: s.tx.map((z) => (z.id === y.id ? r : z)) }, l('النظام', 'System'), l(`${y.no}: ${r.trail.at(-1)!.what.ar}`, `${y.no}: ${r.trail.at(-1)!.what.en}`))
    }

    case 'reportSend': {
      const r = s.reports.find((y) => y.id === x.id), who = ORGS[s.org].name
      if (!r || !['due', 'back'].includes(r.status)) return s
      if (r.org !== s.org) return stopped(refuse('access', `هذا التقرير مسئولية ${ORGS[r.org].name.ar}`, `This report belongs to: ${ORGS[r.org].name.en}`), who)
      const bad = reportProblems(r, x.values, x.why)
      if (bad.length) return stopped(refuse('report', bad.map((b) => b.ar).join('. '), bad.map((b) => b.en).join('. ')), who)
      const def = REPORTS.find((d) => d.id === r.def)!, file = badFiles(x.files ?? [], false, def.to)
      if (file) return stopped(file, who)
      return log({ ...s, seq, stop: null, reports: s.reports.map((y) => (y === r ? { ...r, status: 'sent', values: x.values, why: x.why.trim() || undefined, files: x.files } : y)) }, who, l(`رفع تقرير: ${def.name.ar}`, `Report sent: ${def.name.en}`))
    }
    case 'reportRule': {
      const r = s.reports.find((y) => y.id === x.id), def = REPORTS.find((d) => d.id === r?.def), who = ORGS[s.org].name
      if (!r || !def || r.status !== 'sent') return s
      if (def.to !== s.org) return stopped(refuse('access', `المراجعة لدى ${ORGS[def.to].name.ar}`, `The review is with: ${ORGS[def.to].name.en}`), who)
      if (!x.ok && !x.note.trim()) return stopped(refuse('reason', 'اكتب الملاحظات التي تطلب تعديلها', 'Write the changes you advise'), who)
      return log({ ...s, seq, stop: null, reports: s.reports.map((y) => (y === r ? { ...r, status: x.ok ? 'ok' : 'back', note: x.note.trim() || undefined } : y)) }, who, x.ok ? l(`قبول تقرير: ${def.name.ar}`, `Report accepted: ${def.name.en}`) : l(`إرجاع تقرير: ${x.note.trim()}`, `Report returned: ${x.note.trim()}`))
    }
    case 'directiveNew': {
      const who = ORGS[s.org].name, text = x.text.trim(), to = x.to.filter((o) => partiesOf(s).includes(o) && o !== s.org)
      if (s.org !== 'minister') return stopped(refuse('access', 'التوجيهات تصدر من مكتب الوزير فقط', "Directives come only from the minister's office"), who)
      if (!text || !to.length) return stopped(refuse('reason', 'اكتب التوجيه واختر الجهات', 'Write the directive and choose who gets it'), who)
      const no = `2026/${42 + s.directives.length - 1}`
      return log({ ...s, seq, stop: null, directives: [{ id: `dv${seq}`, no, text: l(text, text), ts: now, due: now + 7 * DAY, to: Object.fromEntries(to.map((o) => [o, { st: 'new' as const }])) }, ...s.directives] }, who, l(`توجيه ${no} إلى ${count(to.length, 'party', true).ar}`, `Directive ${no} to ${count(to.length, 'party').en}`))
    }
    case 'directiveOp': {
      const v = s.directives.find((y) => y.id === x.id), row = v?.to[x.org], who = ORGS[s.org].name
      if (!v || !row) return s
      const mine = x.op === 'ack' || x.op === 'done'
      if (mine && s.org !== x.org) return stopped(refuse('access', `هذه الخطوة مسئولية ${ORGS[x.org].name.ar}`, `This step belongs to: ${ORGS[x.org].name.en}`), who)
      if (!mine && s.org !== 'minister') return stopped(s.org === x.org ? refuse('verify', 'من نفّذ لا يُغلق لنفسه. التأكيد من مكتب الوزير', "You cannot sign off your own work. The minister's office confirms it") : refuse('access', 'التأكيد من مكتب الوزير فقط', "Only the minister's office confirms"), who)
      if ((x.op === 'ack' && row.st !== 'new') || (x.op === 'done' && row.st !== 'ack') || (!mine && row.st !== 'done')) return s
      if (x.op === 'done' && !x.proof?.trim()) return stopped(refuse('evidence', 'اكتب دليل التنفيذ', 'Describe the evidence that it was done'), who)
      const st = x.op === 'back' ? 'ack' : x.op, said = { ack: l('استلام', 'received'), done: l('تم التنفيذ بدليل', 'done, with evidence'), ok: l('تأكيد التنفيذ', 'confirmed'), back: l('الدليل غير كافٍ', 'evidence not enough') }[x.op]
      return log({ ...s, seq, stop: null, directives: s.directives.map((y) => (y === v ? { ...v, to: { ...v.to, [x.org]: { st, proof: x.op === 'done' ? x.proof!.trim() : row.proof } } } : y)) }, who, l(`توجيه ${v.no}: ${said.ar}`, `Directive ${v.no}: ${said.en}`))
    }
    default: return null
  }
}
