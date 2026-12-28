import { capNow } from './accounts'
import { typeOf } from './catalog'
import type { Stop } from './controls'
import { activeMeds } from './hospital'
import { DAY, did, halt, nameOf, no, swap, tell } from './kit'
import { nameOfPerson } from './people'
import { facOf } from './places'
import { SLOT, type DoorId } from './profile/main/doors'
import { NOTES_FIT } from './profile/main/fit'
import type { State } from './state'

// Appointments with a day and an hour, and the doses a person marks. Reception, the doctor and the person read the same record.
export type ApptSt = 'on' | 'wait' | 'here' | 'done' | 'off' | /** On hold while the person is in hospital. */ 'held'
export interface Appt { id: string; no: string; pid: string; fac: string; type: string; at: number; st: ApptSt; prep?: string; q?: number }
export interface Dose { pid: string; med: string; ts: number; took: boolean }
export interface CitizenState { appts: Appt[]; taken: Dose[]; /** What is open on the citizen's first page. */ door5: { door?: DoorId; no?: number; ask?: string } }
export type CitizenAction = { t: 'door5'; door?: DoorId; no?: number; ask?: string } | { t: 'apBook'; type: string; fac: string; at: number } | { t: 'apWait'; type: string; fac: string; at: number } | { t: 'apMove'; id: string; at: number } | { t: 'apOff'; id: string } | { t: 'apPrep'; id: string; text: string } | { t: 'apHere'; id: string } | { t: 'apDone'; id: string } | { t: 'doseMark'; med: string; took: boolean }

export const midnight = (ts: number) => new Date(ts).setHours(0, 0, 0, 0)
const same = (a: Appt, fac: string, type: string, at: number) => a.fac === fac && a.type === type && a.at === at && (a.st === 'on' || a.st === 'here')
/** The next working days a clinic opens on. */
export const daysFrom = (now: number): number[] => { const xs: number[] = []; for (let k = 1; xs.length < SLOT.days; k++) { const d = new Date(midnight(now)); d.setDate(d.getDate() + k); if (d.getDay() !== 5) xs.push(d.getTime()) } return xs }
const hash = (x: string) => { let h = 7; for (const c of x) h = (h * 31 + c.charCodeAt(0)) % 9973; return h }
/** The hours of one day. In the sample some are already taken by other people, and one day in the list is full. */
export function slotsOf(s: State, fac: string, type: string, day: number, now: number): { at: number; free: boolean }[] {
  const full = daysFrom(now)[2] === day
  return Array.from({ length: SLOT.count }, (_, i) => { const at = day + (SLOT.from * 60 + i * SLOT.minutes) * 60_000; return { at, free: at > now && !full && hash(`${fac}${type}${i}${new Date(day).getDate()}`) % 4 > 0 && !s.appts.some((a) => same(a, fac, type, at)) } })
}
export const apptsOf = (s: State, pid: string) => s.appts.filter((a) => a.pid === pid && a.st !== 'off').sort((a, b) => a.at - b.at)
export const nextAppt = (s: State, pid: string, now: number) => apptsOf(s, pid).find((a) => (a.st === 'here' && midnight(a.at) === midnight(now)) || (a.st === 'on' && a.at > now))
const WHY_DEAD = NOTES_FIT.dead
const EARLY = 2 * 3_600_000
const hhmm = (ts: number) => new Date(ts).toTimeString().slice(0, 5)
/** Whether a person may say now that they have arrived. */
export const canArrive = (a: Appt, now: number) => midnight(a.at) === midnight(now) && now >= a.at - EARLY
/** When the sample appointment is: the next half hour while clinics are open, or the next working morning. */
const soon = (now: number) => { const d = new Date(now), h = d.getHours(); return h >= 7 && h < 13 && d.getDay() !== 5 ? Math.ceil((now + 60_000) / 1_800_000) * 1_800_000 : daysFrom(now)[0] + 10 * 3_600_000 }
/** Everyone at one place on one day, in order. */
export const dayList = (s: State, fac: string, ts: number) => s.appts.filter((a) => a.fac === fac && a.st !== 'off' && midnight(a.at) === midnight(ts)).sort((a, b) => a.at - b.at)
/** The number in the queue, how many are ahead, and the expected wait. */
export function turnOf(s: State, a: Appt): { n: number; ahead: number; min: number } | null {
  if (a.st !== 'here' || !a.q) return null
  const ahead = s.appts.filter((x) => x.fac === a.fac && x.st === 'here' && (x.q ?? 0) < a.q!).length
  return { n: a.q, ahead, min: ahead * SLOT.minutes }
}
/** Of the doses due in the last seven days, those marked as taken. */
export const kept = (s: State, pid: string, now: number) => { const xs = s.taken.filter((x) => x.pid === pid && now - x.ts < 7 * DAY); return { took: xs.filter((x) => x.took).length, all: xs.length } }
export const markedToday = (s: State, pid: string, med: string, now: number) => s.taken.find((x) => x.pid === pid && x.med === med && midnight(x.ts) === midnight(now))

function stopFor(s: State, x: CitizenAction, now: number): Stop | null {
  const c = capNow(s), one = 'id' in x ? s.appts.find((y) => y.id === x.id) : undefined
  // A person changes only their own appointment. Staff act only at the place where they work.
  if (one && (x.t === 'apDone' || (x.t === 'apHere' && c && !c.pid) ? c?.place !== `f:${one.fac}` : one.pid !== s.me)) return no('access', 'هذا الموعد لا يخصك', 'This appointment is not yours')
  if (one && one.st !== (x.t === 'apDone' ? 'here' : 'on') && !(x.t === 'apOff' && one.st === 'wait') && !((x.t === 'apOff' || x.t === 'apMove') && one.st === 'held')) return no('checklist', 'لا يمكن ذلك في حالة الموعد الآن', 'The appointment’s state does not allow this')
  // Arrival opens two hours before, on the day itself, and closes when the day ends.
  if (one && x.t === 'apHere' && !canArrive(one, now)) return now < one.at ? no('evidence', `يفتح تسجيل الوصول في يوم الموعد الساعة ${hhmm(one.at - EARLY)}`, `Arrival opens at ${hhmm(one.at - EARLY)} on the day of the appointment`) : no('evidence', 'فات يوم هذا الموعد. احجز موعدًا آخر.', 'The day of this appointment has passed. Book another.')
  const p = s.patients.find((y) => y.id === s.me)
  if (p?.died && x.t !== 'apOff') return { control: 'fit', msg: WHY_DEAD }
  if (x.t === 'apBook' || x.t === 'apMove') {
    const twice = s.appts.find((y) => y.pid === s.me && y.st === 'on' && y.id !== one?.id && Math.abs(y.at - x.at) < SLOT.minutes * 60_000)
    if (twice) return no('dup', `لديك موعد آخر في الساعة نفسها: ${typeOf(twice.type).name.ar}. انقل أحدهما.`, `You have another appointment at that hour: ${typeOf(twice.type).name.en}. Move one of them.`)
    const a = x.t === 'apMove' ? s.appts.find((y) => y.id === x.id) : { fac: x.fac, type: x.type }
    if (!a) return no('access', 'الموعد غير موجود', 'No such appointment')
    if (x.t === 'apBook' && s.appts.some((y) => y.pid === s.me && y.type === x.type && y.st === 'on')) return no('dup', 'لديك موعد مفتوح لهذه الخدمة. غيّر وقته أو ألغه.', 'You already have an appointment for this service. Change or cancel it.')
    if (!slotsOf(s, a.fac, a.type, midnight(x.at), now).some((y) => y.at === x.at && y.free)) return no('dup', 'هذا الوقت محجوز. اختر وقتًا آخر.', 'This time is taken. Choose another.')
  }
  return null
}
export function citizen(s: State, a: { t: string }, now: number): State | null {
  if (!/^ap[A-Z]|^doseMark$|^door5$/.test(a.t)) return null
  const x = a as CitizenAction
  if (x.t === 'door5') return { ...s, stop: null, door5: { door: x.door ?? (x.no || x.ask ? s.door5.door : undefined), no: x.no, ask: x.ask } }
  const who = nameOf(s, s.me), bad = stopFor(s, x, now), id = `ap${s.seq + 1}`
  if (bad) return halt(s, now, who, bad)
  const say = (r: State, ar: string, en: string) => tell(r, 'green', ar, en), one = 'id' in x ? s.appts.find((y) => y.id === x.id) : undefined
  if ('id' in x && !one) return s
  switch (x.t) {
    case 'apBook': return say(did(s, now, who, `حجز موعد: ${typeOf(x.type).name.ar}`, `Booked: ${typeOf(x.type).name.en}`, { appts: [...s.appts, { id, no: `A-${2000 + s.seq}`, pid: s.me, fac: x.fac, type: x.type, at: x.at, st: 'on' }] }), 'تأكد موعدك', 'Your appointment is confirmed')
    case 'apWait': return say(did(s, now, who, 'دخل قائمة انتظار موعد', 'Joined a waiting list', { appts: [...s.appts, { id, no: `A-${2000 + s.seq}`, pid: s.me, fac: x.fac, type: x.type, at: x.at, st: 'wait' }] }), 'أنت في قائمة الانتظار، وأول مكان يفرغ لك', 'You are on the waiting list. The first free place is yours')
    case 'apMove': return say(did(s, now, who, `غيّر موعده ${one!.no}`, `Changed appointment ${one!.no}`, { appts: swap(s.appts, one!.id, { at: x.at, st: 'on' }) }), 'تغيّر الموعد', 'The appointment was changed')
    case 'apOff': {
      // The first person waiting for that day takes the free place.
      const next = one!.st === 'on' ? s.appts.find((y) => y.st === 'wait' && y.fac === one!.fac && y.type === one!.type && midnight(y.at) === midnight(one!.at)) : undefined
      return did(s, now, who, `ألغى الموعد ${one!.no}`, `Cancelled appointment ${one!.no}`, { appts: s.appts.map((y) => (y.id === one!.id ? { ...y, st: 'off' } : y.id === next?.id ? { ...y, st: 'on', at: one!.at } : y)) })
    }
    case 'apPrep': return x.text.trim() ? say(did(s, now, who, 'كتب شكواه قبل الزيارة', 'Wrote the complaint before the visit', { appts: swap(s.appts, one!.id, { prep: x.text.trim() }) }), 'وصل ما كتبته إلى الطبيب', 'The doctor has what you wrote') : halt(s, now, who, no('reason', 'اكتب شكواك باختصار', 'Write your complaint briefly'))
    case 'apHere': return did(s, now, who, `وصل إلى ${facOf(s, one!.fac)?.name.ar ?? ''}`, `Arrived at ${facOf(s, one!.fac)?.name.en ?? ''}`, { appts: swap(s.appts, one!.id, { st: 'here', q: 1 + Math.max(0, ...s.appts.filter((y) => y.fac === one!.fac).map((y) => y.q ?? 0)) }) })
    case 'apDone': { const c = capNow(s); return did(s, now, c && !c.pid ? nameOfPerson(c.id) : who, `انتهت زيارة ${one!.no}`, `Visit ${one!.no} ended`, { appts: swap(s.appts, one!.id, { st: 'done' }) }) }
    case 'doseMark': return activeMeds(s.charts[s.me]).some((m) => m.id === x.med) && !markedToday(s, s.me, x.med, now) ? did(s, now, who, x.took ? 'أخذ جرعة اليوم' : 'نسي جرعة اليوم', x.took ? 'Took today’s dose' : 'Missed today’s dose', { taken: [...s.taken, { pid: s.me, med: x.med, ts: now, took: x.took }] }) : s
  }
}
/** Two people already in the queue, one on a waiting list, and a past week of doses. */
export function seedCitizen(now: number, meds: Record<string, string[]>): CitizenState {
  const at = (h: number) => midnight(now) + h * 3_600_000, full = daysFrom(now)[2] + 9 * 3_600_000
  return {
    door5: {},
    appts: [{ id: 'aps1', no: 'A-1001', pid: 'p2', fac: 'tun', type: 'unitvisit', at: at(9), st: 'here', q: 1 }, { id: 'aps2', no: 'A-1002', pid: 'p4', fac: 'tun', type: 'unitvisit', at: at(9.5), st: 'here', q: 2 }, { id: 'aps3', no: 'A-1003', pid: 'g1', fac: 'mal', type: 'clinic', at: soon(now), st: 'on' }, { id: 'aps4', no: 'A-1004', pid: 'p5', fac: 'mal', type: 'clinic', at: full, st: 'wait' }],
    taken: Object.entries(meds).flatMap(([pid, xs]) => xs.flatMap((med) => [1, 2, 3, 4, 5].map((k) => ({ pid, med, ts: now - k * DAY, took: k !== 3 })))),
  }
}
