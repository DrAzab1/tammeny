import { slotsOf, daysFrom } from '../../citizen'
import { nextCalls } from '../../next'
import { codeOf } from '../../proof'
import type { IconName } from '../../Icon'
import { l, type L } from '../../rules'
import type { Action, State } from '../../state'
import type { Step } from './stories'
import { SAID } from './heard'

// Two short films over the real screens: one case, seen by the patient and then by those who answer.
export type Who = 'moh' | 'mona' | 'pharm' | 'head' | 'audit'
/** tap: the finger presses, then `run`. click: the finger presses the button itself. type: words appear letter by letter. show: the result lights up. */
export type Move = 'tap' | 'click' | 'type' | 'show' | 'pass' | 'call' | 'walk' | 'end'
export interface Film { scene: number; who: Who; where: L; target?: string; move: Move; hold: number; text?: L; /** The other person in a scene between two people, and what travels. */ to?: Who; thing?: IconName; /** Jumping here needs these words typed first. */ typed?: L }
export interface FilmStep extends Step { film: Film }
export interface FilmStory { id: string; title: L; other: string; steps: FilmStep[] }

export const WHO: Record<Who, L> = { moh: l('الحاج محمد', 'Hajj Mohamed'), mona: l('د. منى', 'Dr. Mona'), pharm: l('الصيدلي', 'The pharmacist'), head: l('مدير الوحدة', 'The unit manager'), audit: l('المراجع الداخلي', 'The internal auditor') }
export const BETWEEN: Move[] = ['pass', 'call', 'walk']
const PHONE = l('من هاتفه', 'On his phone'), UNIT = l('في الوحدة', 'At the unit'), HOME = l('في منزله', 'At home'), OFFICE = l('في مكتبه', 'At his desk')
/** What happens before the result shows, in milliseconds. */
const LEAD: Record<Move, number> = { tap: 1300, click: 1300, type: 700, show: 300, pass: 0, call: 0, walk: 0, end: 0 }
export const KEY_MS = 75
export const leadOf = (f: Film, en: boolean) => LEAD[f.move] + (f.move === 'type' ? (en ? f.text!.en : f.text!.ar).length * KEY_MS : 0)
export const lengthOf = (x: FilmStory, en = false) => x.steps.reduce((n, y) => n + leadOf(y.film, en) + y.film.hold, 0)

/** Time to look at each result, a little more than a quick reader needs. */
const PACE = 1.3
type Bit = [who: Who, where: L, move: Move, target: string | undefined, hold: number, run: Action[], more?: Partial<Film>]
const scene = (n: number, cap: L, ...bits: Bit[]): FilmStep[] => bits.map(([who, where, move, target, hold, run, more]) => ({ cap, run, film: { scene: n, who, where, move, target, hold: Math.round(hold * PACE), ...more } }))
const nav = (to: 'home' | 'roles' | 'hub' | 'work' | 'hospital' | 'rx' | 'log' | 'file'): Action => ({ t: 'nav', to })
const DX = l('ألم وحرارة', 'Pain and fever'), NEXT = l('متابعة', 'Follow-up')
const MOH: Action = { t: 'sign', id: 'pt:p1' }, MONA: Action = { t: 'sign', id: 'famdoc@f:tun' }
const ASK: Action = { t: 'txStart', type: 'tele', p: { title: 'مكالمة الحاج محمد', fac: 'tun', pid: 'p1' } }
const BOOK: Action = { t: 'apBook', type: 'unitvisit', fac: 'tun', at: 0, tx: '@' }, DAY: Action = { t: 'filmDay' }, HERE: Action = { t: 'apHere', id: '@' }
const IN: Action = { t: 'arriveHosp', pid: 'p1', to: 'unit' }

const PATIENT: FilmStory = {
  id: 'tour', title: l('شاهد: أنا مريض', 'Watch: I am a patient'), other: 'tourstaff', steps: [
    ...scene(1, l('افتح المنصة من هاتفك', 'Open it on your phone'),
      ['moh', PHONE, 'tap', 'door.ask', 1300, [{ t: 'door', door: 'ask' }]],
      ['moh', PHONE, 'tap', 'enter', 1300, [MOH]]),
    ...scene(2, l('قل ما تحتاجه بكلامك', 'Say it in your own words'),
      ['moh', PHONE, 'type', 'say', 900, [], { text: SAID }],
      ['moh', PHONE, 'click', 'say.go', 2000, []]),
    ...scene(3, l('مكالمة، دون أن تذهب', 'A call, without going anywhere'),
      ['moh', PHONE, 'tap', 'say.open', 700, [{ t: 'door5', no: 30 }], { typed: SAID }],
      ['moh', PHONE, 'tap', 'send', 3400, [ASK]]),
    ...scene(4, l('الطبيبة تتصل بك', 'The doctor calls you'),
      ['moh', PHONE, 'pass', undefined, 2600, [MONA], { to: 'mona', thing: 'letters' }],
      ['mona', UNIT, 'call', undefined, 3800, [{ t: 'txMet', id: '@', how: 'place' }, MOH, { t: 'door5' }], { to: 'moh' }]),
    ...scene(5, l('تحتاج إلى كشف؟ اختر الموعد', 'Need a visit? Choose the time'),
      ['moh', PHONE, 'show', 'next', 2800, []],
      ['moh', PHONE, 'tap', 'slot', 700, [BOOK]],
      ['moh', PHONE, 'show', 'next', 2700, []]),
    ...scene(6, l('امسح الرمز عند الوصول', 'Scan the code on arrival'),
      ['moh', UNIT, 'walk', undefined, 4000, [DAY, { t: 'door5', no: 28 }]],
      ['moh', UNIT, 'tap', 'arrive', 2800, [HERE]]),
    ...scene(7, l('دواؤك ونتائجك في ملفك', 'Medicines and results in your record'),
      ['moh', UNIT, 'show', 'meds', 3600, [{ t: 'door5', no: 35 }]],
      ['moh', UNIT, 'show', 'results', 3600, [{ t: 'door5', no: 40 }]]),
    ...scene(8, l('تابع من بيتك', 'Follow up from home'),
      ['moh', HOME, 'show', 'home.on', 1500, [{ t: 'door5' }]],
      ['moh', HOME, 'tap', 'home.on', 2000, [{ t: 'fwHome', on: true }]],
      ['moh', HOME, 'pass', undefined, 4200, [{ t: 'fwRead', sys: 128, dia: 82 }], { to: 'mona', thing: 'heart' }],
      ['moh', HOME, 'show', 'home.sent', 2600, []]),
    ...scene(9, l('الآن دورك', 'Now it is your turn'), ['moh', HOME, 'end', undefined, 2500, []]),
  ],
}
const STAFF: FilmStory = {
  id: 'tourstaff', title: l('شاهد: أنا موظف', 'Watch: I am staff'), other: 'tour', steps: [
    ...scene(1, l('عملك الأهم أمامك أولًا', 'Your most important work first'),
      ['mona', UNIT, 'show', 'now', 2300, [MOH, ASK, MONA]],
      ['mona', UNIT, 'tap', 'now', 1800, [{ t: 'hub', sel: '@tele' }, nav('hub')]]),
    ...scene(2, l('الملف كامل قبل المكالمة', 'The whole record before the call'),
      ['mona', UNIT, 'show', 'file.allergy', 2700, [{ t: 'openFile', pid: 'p1', who: l('د. منى حسن', 'Dr. Mona Hassan') }]],
      ['mona', UNIT, 'show', 'file.meds', 2500, []],
      ['mona', UNIT, 'show', 'file.readings', 2700, []]),
    ...scene(3, l('قرارك: مكالمة أم حضور', 'You decide: call or visit'),
      ['mona', UNIT, 'call', undefined, 2800, [{ t: 'hub', sel: '@tele' }, nav('hub')], { to: 'moh' }],
      ['mona', UNIT, 'tap', 'come', 1800, [{ t: 'txMet', id: '@', how: 'place' }]]),
    ...scene(4, l('المريض اختار موعده', 'The patient chose the time'),
      ['mona', UNIT, 'pass', undefined, 2300, [MOH], { to: 'moh', thing: 'letters' }],
      ['moh', PHONE, 'pass', undefined, 2600, [BOOK, DAY, HERE, MONA, nav('work')], { to: 'mona', thing: 'dates' }]),
    ...scene(5, l('تعرف من وصل', 'You see who has arrived'),
      ['mona', UNIT, 'show', 'appt.p1', 2800, []],
      ['mona', UNIT, 'tap', 'visit.p1', 1800, [{ t: 'apOpen', id: '@' }]]),
    ...scene(6, l('المنصة توقف الخطأ', 'The platform stops the mistake'),
      ['mona', UNIT, 'type', 'order.q', 1500, [], { text: l('أموكسيسيللين', 'Amoxicillin') }],
      ['mona', UNIT, 'tap', 'order.go', 400, [{ t: 'order', item: 'amox', why: 'التهاب' }]],
      ['mona', UNIT, 'show', 'stop', 3000, []],
      ['mona', UNIT, 'type', 'order.q', 1000, [{ t: 'clearStop' }], { text: l('باراسيتامول', 'Paracetamol') }],
      ['mona', UNIT, 'tap', 'order.go', 500, [{ t: 'order', item: 'para', why: 'ألم' }]],
      ['mona', UNIT, 'show', 'order.last', 2200, []]),
    ...scene(7, l('كل زميل يصله دوره', 'Each colleague gets their part'),
      ['mona', UNIT, 'type', 'visit.dx', 300, [nav('work')], { text: DX }],
      ['mona', UNIT, 'type', 'visit.next', 300, [], { text: NEXT }],
      ['mona', UNIT, 'tap', 'visit.p1', 1500, [{ t: 'apDone', id: '@', dx: DX.ar, next: NEXT.ar }]],
      ['mona', UNIT, 'pass', undefined, 2300, [{ t: 'sign', id: 'pharm@f:mal' }, { t: 'emr', pid: 'p1' }, nav('rx')], { to: 'pharm', thing: 'rx' }],
      ['pharm', l('في الصيدلية', 'At the pharmacy'), 'show', 'rx.p1', 2500, []]),
    ...scene(8, l('الرقم يقود إلى قرار', 'A figure leads to a decision'),
      ['pharm', l('في الصيدلية', 'At the pharmacy'), 'pass', undefined, 1700, [{ t: 'sign', id: 'uhead@f:tun' }], { to: 'head', thing: 'overview' }],
      ['head', OFFICE, 'click', 'why.', 2800, []],
      ['head', OFFICE, 'click', 'task.', 900, []],
      ['head', OFFICE, 'type', 'given', 500, [], { text: l('متابعة أسبوعية', 'Weekly follow-up') }],
      ['head', OFFICE, 'click', 'given.go', 2400, []]),
    ...scene(9, l('لكل خطوة مسئول', 'Every step has a name'),
      ['head', OFFICE, 'pass', undefined, 1700, [{ t: 'sign', id: 'auditor@n28' }, nav('log')], { to: 'audit', thing: 'log' }],
      ['audit', OFFICE, 'show', 'log', 3300, []]),
    ...scene(10, l('الآن دورك', 'Now it is your turn'), ['audit', OFFICE, 'end', undefined, 2500, []]),
  ],
}
/** The patient's desk is not prepared by the case itself: the doctor signs the person into the unit. */
STAFF.steps.find((x) => x.film.scene === 6)!.run.unshift(IN, { t: 'emr', pid: 'p1', tab: 'orders', view: 'file' }, nav('hospital'))
export const FILMS = [PATIENT, STAFF]
export const filmOf = (id?: string | null) => FILMS.find((x) => x.id === id)

/** In a film '@' is the call just asked for, or the appointment just booked. */
export function resolveFilm(a: Action, s: State): Action {
  if (!filmOf(s.story?.id)) return a
  // The call is at the next hour for the doctor's desk, and on a working day for the person who asks.
  if (a.t === 'txStart') return { ...a, p: { ...a.p, call: s.story!.id === 'tour' ? nextCalls(Date.now(), 1)[0] : (Math.floor(Date.now() / 3_600_000) + 1) * 3_600_000 } }
  const now = Date.now(), ap = s.appts.filter((x) => x.pid === 'p1').at(-1), tx = s.tx.find((x) => x.type === 'tele' && x.pid === 'p1')
  if (a.t === 'txMet' && a.id === '@' && tx) return { ...a, id: tx.id }
  if (a.t === 'apBook' && !a.at) { const at = daysFrom(now).flatMap((d) => slotsOf(s, a.fac, a.type, d, now)).find((x) => x.free)?.at; return { ...a, at: at ?? now, tx: tx?.id } }
  if ((a.t === 'apHere' || a.t === 'apOpen') && a.id === '@' && ap) return { ...a, id: ap.id, code: codeOf(a.t === 'apHere' ? `f:${ap.fac}` : 'pt:p1', now) }
  if (a.t === 'apDone' && a.id === '@' && ap) return { ...a, id: ap.id }
  return a
}
