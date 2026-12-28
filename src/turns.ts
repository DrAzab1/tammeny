import type { Appt } from './citizen'
import { DEVICES } from './profile/sample/fleet'
import { holder, type Tx } from './flow'
import { did, halt, no, was } from './kit'
import { l } from './rules'
import type { State } from './state'
import { daysTo } from './values'

// The states of a diagnosis, an employee, a facility and a machine. Like life.ts, each change is read from the step that recorded it.
export interface TurnState { /** Accounts whose service has ended. */ ended: { id: string; ts: number }[] }
export const seedTurns = (): TurnState => ({ ended: [] })
/** The programme each confirmed diagnosis opens: the tag that starts its reminders, and the service that follows it. */
const PROGRAMME: Record<string, { tag: string; svc: string; ar: string; en: string }> = {
  E10: { tag: 'dm', svc: 'm41', ar: 'السكر', en: 'diabetes' }, E11: { tag: 'dm', svc: 'm41', ar: 'السكر', en: 'diabetes' }, N18: { tag: 'ckd', svc: 'm42', ar: 'الكلى', en: 'kidney' },
  I10: { tag: 'htn', svc: 'm91', ar: 'الضغط', en: 'blood pressure' }, J45: { tag: 'asthma', svc: 'm92', ar: 'الربو', en: 'asthma' }, C50: { tag: 'onco', svc: 'm50', ar: 'الأورام', en: 'cancer care' },
}
const sms = (s: State, id: string, pid: string, now: number, ar: string, en: string): State => (s.msgs.some((m) => m.id === id) ? s : { ...s, msgs: [...s.msgs, { id, pid, kind: 'sms', ts: now, text: l(ar, en) }] })
/** Bookings that can no longer take place wait for a new time, and the person is told why. */
function hold(s0: State, hit: (a: Appt) => boolean, key: string, now: number, ar: string, en: string): State {
  const xs = s0.appts.filter((a) => a.st === 'on' && a.at > now && hit(a))
  return xs.reduce((s, a) => sms(s, `${key}-${a.id}`, a.pid, now, ar, en), xs.length ? { ...s0, appts: s0.appts.map((a) => (xs.includes(a) ? { ...a, st: 'held' as const } : a)) } : s0)
}
const IMAGING = Object.entries(DEVICES).filter(([, x]) => x.group === 'img').map(([k]) => k)
/** Imaging cannot be booked at a place where every imaging machine has failed. */
export function scanDown(s: State, fac: string): boolean {
  const xs = s.devs.filter((x) => x.place === fac && x.kind && IMAGING.includes(x.kind) && x.rows.at(-1)?.k !== 'scrap')
  return xs.length > 0 && xs.every((x) => x.rows.at(-1)?.k === 'fault')
}
/** Whether an employee is on an approved leave today, and has not reported back. */
export function onLeave(s: State, id: string, now: number): Tx | undefined {
  return s.tx.find((x) => x.type === 'leave' && x.owner === id && x.status === 'done' && !!x.data?.from && daysTo(String(x.data.from), now) <= 0 && daysTo(String(x.data.to), now) >= 0
    && !s.tx.some((y) => y.type === 'e38' && y.owner === id && y.status === 'done' && y.ts >= x.ts))
}
const passed = (old: Tx | undefined, x: Tx, step: number) => !!old && old !== x && old.at <= step && old.status !== 'done' && (x.at > step || x.status === 'done')
export function turnTick(prev: State, next: State, now: number): State {
  let s = next
  if (prev.clin !== next.clin) for (const [pid, k] of Object.entries(next.clin)) {
    const old = prev.clin[pid]?.conds ?? []
    if (old === k.conds || !s.charts[pid]) continue
    for (const c of k.conds) {
      const p = PROGRAMME[c.code], before = old.find((y) => y.id === c.id)
      if (!p) continue
      const tags = s.charts[pid].tags ?? [], set = (xs: string[]) => { s = { ...s, charts: { ...s.charts, [pid]: { ...s.charts[pid], tags: xs } } } }
      if (!before && !c.end && !tags.includes(p.tag)) { set([...tags, p.tag]); s = sms(s, `prog-${pid}-${c.id}`, pid, now, `فُتحت متابعة ${p.ar} في ملفك. احجز أول موعد من "أحجز وأتابع".`, `Your ${p.en} follow-up is open. Book the first visit from "Book and follow".`) }
      if (before && !before.end && c.end && !k.conds.some((y) => !y.end && PROGRAMME[y.code]?.tag === p.tag)) { set(tags.filter((t) => t !== p.tag)); s = sms(s, `progend-${pid}-${c.id}`, pid, now, `انتهت متابعة ${p.ar}، وتوقفت تذكيراتها.`, `Your ${p.en} follow-up has ended, and its reminders stopped.`) }
    }
  }
  if (prev.devs !== next.devs) for (const fac of new Set(next.devs.filter((v) => v.rows.at(-1)?.k === 'fault' && prev.devs.find((y) => y.no === v.no) !== v).map((v) => v.place))) if (scanDown(s, fac)) s = hold(s, (a) => a.fac === fac && a.type === 'scan', `dev-${now}`, now, 'تعطل جهاز الأشعة، فأُجّل موعدك. اختر وقتًا أو مكانًا آخر.', 'The imaging machine failed, so your appointment is on hold. Choose another time or place.')
  if (prev.tx === next.tx) return s
  for (const x of next.tx) {
    const old = was(prev.tx, x.id)
    if (!old || old === x) continue
    // The last day of work is the day the account closes.
    if (['e35', 'e36'].includes(x.type) && x.owner && x.status === 'done' && old.status !== 'done' && !s.ended.some((e) => e.id === x.owner)) s = did(s, now, l('النظام', 'System'), `انتهت خدمة الحساب ${x.owner}، وأُغلقت صلاحياته`, `Service of the account ${x.owner} ended, and its access closed`, { ended: [...s.ended, { id: x.owner, ts: now }] })
    // Patients are moved when closure is decided, before the facility closes.
    if (x.type === 'pvclose' && passed(old, x, 0)) { const site = x.on?.replace('site:', '') ?? x.unit?.replace('p:', ''); s = hold(s, (a) => a.fac === site, `close-${x.id}`, now, 'ستُغلق المنشأة. موعدك مؤجل، فاختر مكانًا آخر.', 'The facility is closing. Your appointment is on hold, so choose another place.') }
  }
  return s
}
/** An ended account does not open, and nobody on leave signs for the unit. */
export function turnStop(s: State, a: { t: string }, now: number): State | null {
  const x = a as { t: string; id?: string; op?: string }, who = l('الحسابات', 'Accounts')
  if (x.t === 'sign' && s.ended.some((e) => e.id === x.id)) return halt(s, now, who, no('access', 'انتهت خدمة صاحب هذا الحساب. اختر حسابًا آخر', 'This person’s service has ended. Choose another account'))
  if (x.t === 'txAct' && s.acct && !s.acct.startsWith('pt:') && onLeave(s, s.acct, now)) { const y = s.tx.find((z) => z.id === x.id); if (y && holder(y) && y.owner !== s.acct) return halt(s, now, who, no('access', 'أنت في إجازة اليوم. يعمل البديل، أو سجّل عودتك', 'You are on leave today. Your deputy acts, or record your return')) }
  return null
}
