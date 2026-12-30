import { doneAt, headFor, postsFor } from './duty'
import { holder, ROLES, stepName, type Tx, type TxType } from './flow'
import { typeOf } from './catalog'
import { isUrgent, modeNow } from './modes'
import { leadOf, make, nameOfPerson, titleOf, parse } from './people'
import { facOf } from './places'
import { CALLS, ELSEWHERE } from './profile/main/modes'
import { waysOf } from './modes'
import { l, type L } from './rules'
import type { State } from './state'
import { isOff } from './values'

// What happens after a request: who acts, when, where, and what the person does. Every state has a next step in words.
const HOUR = 3_600_000, SPANS = [10, 12, 14, 16]
/** The next two-hour spans in which someone calls, on working days. They are examples inside the demo. */
export function nextCalls(now: number, n = 4): number[] {
  const out: number[] = []
  for (let k = 0; out.length < n && k < 12; k++) for (const h of SPANS) { const d = new Date(now); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); if (out.length < n && d.getTime() > now && !isOff(d.getTime())) out.push(d.getTime()) }
  return out
}
const h12 = (h: number) => (h > 12 ? h - 12 : h)
const mid = (ts: number) => new Date(ts).setHours(0, 0, 0, 0)
/** "Today", "Tomorrow", or the date. */
export function dayName(ts: number, now: number): L {
  const k = Math.round((mid(ts) - mid(now)) / (24 * HOUR))
  return k === 0 ? l('اليوم', 'Today') : k === 1 ? l('غدًا', 'Tomorrow') : l(new Date(ts).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }), new Date(ts).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))
}
export const spanName = (ts: number, now: number): L => { const d = dayName(ts, now), h = new Date(ts).getHours(); return l(`${d.ar}، بين ${h12(h)} و${h12(h + 2)}`, `${d.en}, between ${h12(h)} and ${h12(h + 2)}`) }
export const hourName = (ts: number): L => { const h = new Date(ts).getHours(), m = String(new Date(ts).getMinutes()).padStart(2, '0'); return l(`${h12(h)}:${m} ${h < 12 ? 'صباحًا' : 'مساءً'}`, `${h12(h)}:${m} ${h < 12 ? 'am' : 'pm'}`) }
export const timeName = (ts: number, now: number): L => { const d = dayName(ts, now), h = hourName(ts); return l(`${d.ar}، ${h.ar}`, `${d.en}, ${h.en}`) }

/** The account that does the step: the one named post, or the first post that takes it at that place. */
export function idOf(x: Tx): string | null {
  const id = headFor(x), post = postsFor(x)?.[0], at = doneAt(x)
  return id ?? (post && at ? make(post, at) : null)
}
/** The person who holds the request, or the desk when it has no single holder. */
export function whoHas(x: Tx): L {
  const id = idOf(x), h = holder(x)
  return id && !id.startsWith('pt:') ? nameOfPerson(id) : h ? ROLES[h] : l('السجل', 'The record')
}
export const jobHas = (x: Tx): L | null => { const id = idOf(x); return id && !id.startsWith('pt:') && parse(id).post ? titleOf(id) : null }
/** Who takes the first step of a request that is not sent yet, by the name of the post, and the place it works from. */
export function firstPost(y: TxType, fac: string | undefined, pid: string): { post: L; at?: string } {
  const x = { type: y.id, steps: y.id === 'tele' && fac && parse(leadOf(`f:${fac}`)).post.id === 'uhead' ? y.steps.map((z) => ({ ...z, role: 'unit' as const })) : y.steps, at: 0, status: 'open', by: 'citizen', fac, pid, trail: [] } as unknown as Tx, id = idOf(x), h = holder(x)!
  return id && !id.startsWith('pt:') ? { post: parse(id).post.name, at: parse(id).place.startsWith('f:') ? parse(id).place.slice(2) : undefined } : { post: ROLES[h] }
}
/** The same badge for the staff: a call, a clinic hour, or a home visit. */
export function wayOf(s: State, x: Tx): L | null {
  if (x.by !== 'citizen' || !holder(x) || holder(x) === 'citizen') return null
  const a = s.appts.find((y) => y.tx === x.id && (y.st === 'on' || y.st === 'here')), m = modeNow(x), h = (ts: number) => `${h12(new Date(ts).getHours())}:${String(new Date(ts).getMinutes()).padStart(2, '0')}`
  return isUrgent(x.type) ? l('طارئ', 'Urgent') : a ? l(`في العيادة ${h(a.at)}`, `In clinic ${h(a.at)}`) : m === 'remote' ? CALLS.includes(x.type) || waysOf(x.type)[1] ? x.met === 'far' ? l('عن بعد', 'Remote') : l(`مكالمة ${h(x.call ?? nextCalls(x.ts, 1)[0])}`, `Call ${h(x.call ?? nextCalls(x.ts, 1)[0])}`) : l('رد مكتوب', 'Written answer') : m === 'home' ? l('زيارة منزلية', 'Home visit') : m === 'ward' ? l('في القسم', 'On the ward') : l('في المكان', 'In person')
}
export type NextKind = 'call' | 'answer' | 'choose' | 'visit' | 'after' | 'home' | 'ward' | 'urgent' | 'mine' | 'done' | 'back' | 'no' | 'off'
export interface Next { kind: NextKind; did: L; step: L; when: L; where: L; you: L }
const NOTHING = l('لا شيء الآن', 'Nothing now')
export function nextOf(s: State, x: Tx, now: number): Next {
  const type = typeOf(x.type), mode = modeNow(x), who = whoHas(x), fac = facOf(s, x.fac)?.name ?? ELSEWHERE[x.type], place = ELSEWHERE[x.type] ?? fac ?? l('المكان المختص', 'The responsible place'), by = dayName(x.due, now)
  const phone = l('على هاتفك المسجل. لا تذهب إلى أي مكان', 'On your registered phone. You go nowhere'), papers = l('«مواعيدي ووثائقي» في ملفك', '“Dates and documents” in your record')
  const appt = s.appts.find((a) => a.tx === x.id && a.st !== 'off'), sent = x.at || x.met ? l(`تم: ${stepDone(x).ar}`, `Done: ${stepDone(x).en}`) : l('تم إرسال طلبك', 'Your request was sent')
  if (x.status === 'done') return { kind: 'done', did: l('انتهى طلبك', 'Your request is finished'), step: x.met === 'far' ? l('حُلّ الطلب عن بعد', 'It was settled remotely') : type.doc ? l('وثيقتك جاهزة', 'Your document is ready') : appt?.next ? l(appt.next, appt.next) : l('سُجلت النتيجة في ملفك', 'The result is in your record'), when: dayName(x.trail.at(-1)!.ts, now), where: papers, you: NOTHING }
  if (x.status === 'refused') return { kind: 'no', did: l('رُفض الطلب', 'The request was refused'), step: x.trail.at(-1)!.what, when: dayName(x.trail.at(-1)!.ts, now), where: papers, you: l('يمكنك تقديم اعتراض أو طلب جديد', 'You can appeal or send a new request') }
  if (x.status === 'closed') return { kind: 'off', did: l('أُغلق الطلب', 'The request was closed'), step: l('لا خطوة أخرى في هذا الطلب', 'This request has no more steps'), when: dayName(x.trail.at(-1)!.ts, now), where: papers, you: l('أرسل طلبًا جديدًا متى احتجت', 'Send a new request when you need one') }
  if (x.status === 'returned') return { kind: 'back', did: l('أُعيد إليك الطلب للاستكمال', 'The request came back to you'), step: x.trail.at(-1)!.what, when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: l('من هاتفك', 'On your phone'), you: l('أكمل الناقص، ثم أرسله مرة أخرى', 'Complete what is missing, then send it again') }
  if (holder(x) === 'citizen') return { kind: 'mine', did: sent, step: l('ينتظر موافقتك', 'Waiting for your consent'), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: l('من هاتفك', 'On your phone'), you: l('اقرأ، ثم وافق أو ارفض', 'Read it, then agree or refuse') }
  if (isUrgent(x.type)) { const way = x.reach === 'text' ? l('رسالة', 'A message') : x.reach === 'meet' ? l('مقابلة', 'A meeting') : l('تواصل', 'Contact'); return { kind: 'urgent', did: sent, step: l(`${way.ar} من ${who.ar}`, `${way.en} from ${who.en}`), when: x.call ? spanName(x.call, now) : l('الآن', 'Now'), where: x.reach && x.reach !== 'meet' ? l('بالطريقة التي اخترتها', 'In the way you chose') : place, you: l('إذا كنت في خطر، فاتصل بالإسعاف الآن', 'If you are in danger, call the ambulance now') } }
  if (appt) {
    const f = facOf(s, appt.fac)!.name
    if (appt.st === 'done') return { kind: 'after', did: l('تمت زيارتك', 'Your visit took place'), step: l(`${stepNext(x).ar} من ${who.ar}`, `${stepNext(x).en} by ${who.en}`), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: papers, you: NOTHING }
    return { kind: 'visit', did: l('تأكد موعدك', 'Your appointment is confirmed'), step: l(`زيارة عند ${who.ar}`, `A visit with ${who.en}`), when: timeName(appt.at, now), where: f, you: l('امسح رمز الاستقبال عند الوصول', 'Scan the reception code when you arrive') }
  }
  if (mode === 'remote' || mode === 'phone') {
    const call = CALLS.includes(x.type) || waysOf(x.type)[1] !== undefined
    return call && x.met !== 'far' ? { kind: 'call', did: sent, step: l(`مكالمة من ${who.ar}`, `A call from ${who.en}`), when: spanName(x.call ?? nextCalls(x.ts, 1)[0], now), where: phone, you: l('اجعل هاتفك قريبًا منك', 'Keep your phone near you') }
      : { kind: 'answer', did: sent, step: l(`${stepNext(x).ar} من ${who.ar}`, `${stepNext(x).en} by ${who.en}`), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: l('يصلك الرد على هاتفك. لا تذهب إلى أي مكان', 'The answer reaches your phone. You go nowhere'), you: NOTHING }
  }
  if (mode === 'home') { const p = s.patients.find((y) => y.id === x.pid); return { kind: 'home', did: sent, step: l(`${stepNext(x).ar} من ${who.ar}`, `${stepNext(x).en} by ${who.en}`), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: p ? l(`منزلك المسجل: ${p.place.ar}`, `Your registered home: ${p.place.en}`) : l('منزلك المسجل', 'Your registered home'), you: l('كن في المنزل وقت الزيارة', 'Be at home for the visit') } }
  if (mode === 'ward') return { kind: 'ward', did: sent, step: l(`${stepNext(x).ar} من ${who.ar}`, `${stepNext(x).en} by ${who.en}`), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: l('في قسمك، عند سريرك', 'In your ward, at your bed'), you: NOTHING }
  // In person: the person chooses the hour, unless the place gives it later or the step no longer needs them.
  if ((x.met === 'place' || !x.at) && !ELSEWHERE[x.type]) return { kind: 'choose', did: x.met === 'place' ? l('تقرر أنك تحتاج إلى الحضور', 'It was decided that you need to come in') : sent, step: l('اختر موعدك', 'Choose your appointment'), when: l('الأيام المتاحة أمامك', 'The days open to you'), where: fac ?? place, you: l('اختر يومًا وساعة', 'Choose a day and an hour') }
  return { kind: 'after', did: sent, step: l(`${stepNext(x).ar} من ${who.ar}`, `${stepNext(x).en} by ${who.en}`), when: l(`حتى ${by.ar}`, `By ${by.en.replace(/^To/, 'to')}`), where: place, you: NOTHING }
}
const stepNext = (x: Tx): L => stepName(x.type, x.at, x.steps[x.at].verb)
const stepDone = (x: Tx): L => (x.met === 'far' ? l('يكفي عن بعد', 'Remote care is enough') : x.at ? stepName(x.type, x.at - 1, x.steps[x.at - 1].verb) : x.trail.at(-1)!.what)
