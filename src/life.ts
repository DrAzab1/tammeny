import type { Appt } from './citizen'
import { yearsAt } from './fit'
import { relatives } from './family'
import { holder, type Tx } from './flow'
import { DEPTS, emptyChart, note } from './hospital'
import { DAY, nameOf } from './kit'
import { l, type L } from './rules'
import type { Patient, State } from './state'

// What starts and what stops when a life changes: a birth, the loss of a pregnancy, a stay in hospital, turning 18, a death.
// Each change is read from the step that recorded it. No screen changes a person's state by itself.
/** Requests that belong to a pregnancy and end with it. */
const PREGNANCY = ['pregnancy', 'm17']
/** Services given at home, which someone inside a hospital cannot receive. */
export const AT_HOME = ['homevisit', 'deliver', 'palliative', 'm57']
const TURN = 18, NOTICE = 30
const inHosp = (at?: string | null) => !!at && DEPTS[at]?.site === 'hosp'
const say = (s: State, id: string, pid: string, now: number, ar: string, en: string): State => (s.msgs.some((m) => m.id === id) ? s : { ...s, msgs: [...s.msgs, { id, pid, kind: 'sms', ts: now, text: l(ar, en) }] })
const line = (s: State, now: number, ar: string, en: string): State => ({ ...s, log: [...s.log, { ts: now, who: l('النظام', 'System'), what: l(ar, en) }] })
const person = (s: State, pid: string, p: Partial<Patient>): State => ({ ...s, patients: s.patients.map((x) => (x.id === pid ? { ...x, ...p } : x)) })
/** Ends every open request that matches, with the reason written on it. */
function close(s: State, hit: (x: Tx) => boolean, why: L, now: number): State {
  return { ...s, tx: s.tx.map((x) => (holder(x) && hit(x) ? { ...x, status: 'closed' as const, trail: [...x.trail, { ts: now, role: 'system' as const, what: why }] } : x)) }
}
const appts = (s: State, hit: (a: Appt) => boolean, st: Appt['st']): State => ({ ...s, appts: s.appts.map((a) => (hit(a) ? { ...a, st } : a)) })
const kin = (s: State, pid: string) => relatives(s, pid).map((x) => x.pid).filter((x) => !s.patients.find((p) => p.id === x)?.died && (s.patients.find((p) => p.id === x)?.age ?? 0) >= TURN)

function endPregnancy(s0: State, pid: string, why: L, now: number): State {
  const c = s0.charts[pid], s = close(person(s0, pid, { pregnant: undefined }), (x) => x.pid === pid && PREGNANCY.includes(x.type), why, now)
  return appts({ ...s, charts: { ...s.charts, [pid]: { ...c, tags: c.tags?.filter((t) => t !== 'preg'), problems: c.problems.filter((x) => !/^حامل/.test(x.ar)) } } }, (a) => a.pid === pid && PREGNANCY.includes(a.type) && ['on', 'wait', 'held'].includes(a.st), 'off')
}
/** A birth opens the child's own record from the first minute and ends the pregnancy follow-up. */
function born(s0: State, pid: string, now: number, more: { sex?: string; grams?: number }): State {
  const was = s0.charts[pid].births?.find((b) => !b.lost && b.kid && now - b.ts < 2 * DAY), sex = more.sex === 'f' || more.sex === 'm' ? more.sex : undefined
  const weigh = (s: State, kid: string): State => (more.grams && s.clin[kid] ? { ...s, clin: { ...s.clin, [kid]: { ...s.clin[kid], weight: more.grams / 1000, weighed: now } } } : s)
  // The delivery was already recorded: the newborn record only completes it.
  if (was) return weigh(sex ? person(s0, was.kid!, { sex }) : s0, was.kid!)
  const mother = s0.patients.find((p) => p.id === pid)!, kid = `n${s0.seq + 1}`, girl = sex === 'f'
  let s = endPregnancy({ ...s0, seq: s0.seq + 1 }, pid, l('أُغلق: تمت الولادة', 'Closed: the birth took place'), now)
  const child: Patient = { id: kid, name: l(`${girl ? 'مولودة' : 'مولود'} ${mother.name.ar}`, `Baby of ${mother.name.en}`), age: 0, born: now, sex: sex ?? 'unknown', place: mother.place, tag: l('حديث الولادة', 'Newborn'), tone: 'info', nid: '----', history: [], fac: mother.fac }
  s = { ...s, patients: [...s.patients, child], kin: [...s.kin, { a: pid, b: kid, rel: 'child' }],
    charts: { ...s.charts, [pid]: { ...s.charts[pid], births: [...(s.charts[pid].births ?? []), { ts: now, kid }] }, [kid]: note(emptyChart('obgyn'), 'obgyn', l('ولادة، وفُتح الملف', 'Born, and the record was opened'), now, 'visit') } }
  s = { ...s, clin: { ...s.clin, [kid]: { ...s.clin[pid], bed: null, dr: null, since: now, why: l('حديث الولادة', 'Newborn'), triage: undefined, diet: undefined, iso: undefined, weight: undefined, weighed: undefined, height: undefined, before: undefined, vit: [], labs: [], imgs: [], notes: [], conds: [], doses: [], tasks: [], fall: undefined, skin: undefined, risk: undefined, io: [], care: [], hand: [], op: undefined, prog: {}, priv: [], scan: undefined } } }
  s = say(s, `born-${kid}`, pid, now, 'فُتح ملف المولود في أسرتك. فيه جدول التطعيم وفحوص حديثي الولادة.', 'Your baby’s record is open in your family. It has the vaccine schedule and the newborn checks.')
  return line(weigh(s, kid), now, `ولادة: فُتح ملف ${child.name.ar}، وأُغلقت متابعة الحمل`, `Birth: the record of ${child.name.en} was opened and the pregnancy follow-up closed`)
}
function lost(s0: State, pid: string, now: number): State {
  if (s0.charts[pid].births?.some((b) => b.lost && now - b.ts < 60 * DAY)) return s0
  const s = endPregnancy(s0, pid, l('أُغلق', 'Closed'), now)
  return line({ ...s, charts: { ...s.charts, [pid]: { ...s.charts[pid], births: [...(s.charts[pid].births ?? []), { ts: now, lost: true }] } }, msgs: s.msgs.filter((m) => m.pid !== pid || !/حمل|مولود|الجنين/.test(m.text.ar)) }, now, 'توقفت رسائل الحمل والمولود', 'Pregnancy and baby messages stopped')
}
/** A confirmed death stops appointments, medicines, messages and insurance, and closes what was open. The record stays to be read. */
function died(s0: State, pid: string, now: number, by: string): State {
  if (s0.patients.find((p) => p.id === pid)?.died) return s0
  const why = l('أُغلق: توفي صاحب الطلب', 'Closed: the person has died'), c = s0.charts[pid]
  let s = close(person(s0, pid, { died: now, pregnant: undefined }), (x) => x.pid === pid && x.id !== by && !['mederr', 'liab', 'complaint'].includes(x.type), why, now)
  s = appts(s, (a) => a.pid === pid && ['on', 'wait', 'here', 'held'].includes(a.st), 'off')
  s = { ...s, todo: s.todo.filter((x) => x !== pid), ups: s.ups.filter((u) => u.pid !== pid || u.done), payRows: s.payRows.filter((r) => r.pid !== pid || r.from <= now).map((r) => (r.pid === pid && (r.to === undefined || r.to > now) ? { ...r, to: now } : r)),
    beds: s.beds.map((b) => (b.pid === pid ? { ...b, st: 'clean' as const, pid: undefined, out: undefined } : b)) }
  if (c) s = { ...s, charts: { ...s.charts, [pid]: note({ ...c, at: null, glass: [], meds: c.meds.map((m) => (m.stopped ? m : { ...m, stopped: now })), orders: c.orders.map((o) => (o.status === 'new' || o.status === 'accepted' ? { ...o, status: 'rejected' as const, why: 'وفاة' } : o)) }, c.at ?? 'records', l('أكد الطبيب الوفاة. الملف للقراءة فقط', 'The doctor confirmed the death. The record is read-only'), now) } }
  for (const k of kin(s, pid)) s = say(s, `gone-${pid}-${k}`, k, now, 'البقاء لله. أُوقفت مواعيد المتوفى ورسائله. يصلك إخطار الوفاة في ملفك عند صدوره.', 'We are sorry for your loss. Appointments and messages have stopped. The death notice reaches your file when it is issued.')
  return line(s, now, `تأكدت وفاة ${nameOf(s, pid).ar}، وتوقفت المواعيد والأدوية والرسائل والتأمين`, `The death of ${nameOf(s, pid).en} was confirmed. Appointments, medicines, messages and insurance stopped`)
}
/** Appointments outside wait while the person is inside, and are offered again when they go home. */
function stay(s0: State, pid: string, now: number, inside: boolean): State {
  if (inside) {
    const out = (a: Appt) => a.pid === pid && a.st === 'on'
    return s0.appts.some(out) ? say(appts(s0, out, 'held'), `held-${pid}-${now}`, pid, now, 'أُجّلت مواعيدك الخارجية لأنك في المستشفى. تختار غيرها بعد الخروج.', 'Your outside appointments are on hold while you are in hospital. Choose new times after you leave.') : s0
  }
  return s0.appts.some((a) => a.pid === pid && a.st === 'held') ? say(s0, `free-${pid}-${now}`, pid, now, 'لديك موعد مؤجل. اختر وقتًا جديدًا من "مواعيدي".', 'You have an appointment on hold. Choose a new time in "My appointments".') : s0
}
/** Ages move with the calendar. At 18 the record passes to its owner. */
export function ageTick(s0: State, now: number): State {
  let s = s0
  for (const p of s0.patients) {
    if (p.died || p.id.startsWith('u') || p.age > TURN) continue
    const age = yearsAt(p.born, now), left = (p.born + TURN * 365.25 * DAY - now) / DAY, near = p.age < TURN && age < TURN && left <= NOTICE
    if (near) for (const k of [p.id, ...kin(s, p.id)]) s = say(s, `near18-${p.id}-${k}`, k, now, k === p.id ? 'بعد أيام تبلغ 18 عامًا، ويصبح ملفك تحت إدارتك وحدك.' : `بعد أيام يبلغ ${p.name.ar} 18 عامًا، وينتقل الملف إلى صاحبه.`, k === p.id ? 'You turn 18 within days, and only you will manage your record.' : `${p.name.en} turns 18 within days, and the record passes to them.`)
    if (age === p.age) continue
    s = person(s, p.id, { age })
    if (p.age < TURN && age >= TURN) {
      for (const k of [p.id, ...kin(s, p.id)].filter((x, i, xs) => xs.indexOf(x) === i)) s = say(s, `own18-${p.id}-${k}`, k, now, k === p.id ? 'ملفك الآن تحت إدارتك وحدك. يمكنك تفويض من تختاره.' : `انتقل ملف ${p.name.ar} إلى صاحبه. تفتحه بتفويض منه.`, k === p.id ? 'Only you manage your record now. You can authorise anyone you choose.' : `The record of ${p.name.en} now belongs to them. You open it with their permission.`)
      s = line(s, now, `بلغ ${p.name.ar} 18 عامًا، وانتهت صلاحية ولي الأمر على الملف`, `${p.name.en} turned 18, and the guardian’s access ended`)
    }
  }
  return s
}
const passed = (old: Tx | undefined, x: Tx, step: number) => !!old && old.at <= step && old.status !== 'done' && (x.at > step || x.status === 'done')
/** Follows any action: reads what was recorded and starts or stops everything that depends on it. */
export function lifeTick(prev: State, next: State, now: number): State {
  let s = next
  if (prev.charts !== next.charts) for (const [pid, c] of Object.entries(next.charts)) {
    const old = prev.charts[pid]
    if (!old || old === c) continue
    if (c.orders.some((o) => ['birth', 'caesar'].includes(o.item) && o.status === 'done' && old.orders.some((y) => y.id === o.id && y.status !== 'done'))) s = born(s, pid, now, {})
    if (inHosp(old.at) !== inHosp(c.at)) s = stay(s, pid, now, inHosp(c.at))
  }
  if (prev.tx !== next.tx) for (const x of next.tx) {
    if (!x.pid || !['death', 'ob1', 'ob4'].includes(x.type) || !s.charts[x.pid]) continue
    const old = prev.tx.find((y) => y.id === x.id)
    if (old === x) continue
    if (x.type === 'death' && passed(old, x, 0)) s = died(s, x.pid, now, x.id)
    if (x.type === 'ob1' && passed(old, x, 1)) s = born(s, x.pid, now, { sex: x.data?.sex ? String(x.data.sex) : undefined, grams: Number(x.data?.wt) || undefined })
    if (x.type === 'ob4' && passed(old, x, 0)) s = lost(s, x.pid, now)
  }
  return s
}
