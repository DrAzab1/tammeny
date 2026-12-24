import { CLINICAL, RULES } from './config'
import { fill } from './profile/words'

export interface L { ar: string; en: string }
/** A text in both languages. Marks such as {leader} take the words of the profile. */
export const l = (ar: string, en: string): L => fill(ar, en)

export type Level = 'green' | 'yellow' | 'red'
export type Method = 'face' | 'fingerprint' | 'otp' | 'none'
export type Gps = 'in' | 'out' | 'off'
export type Decision = 'pay' | 'payLogged' | 'hold' | 'reject'
export interface Vitals { sys: number; dia: number; glu: number; ox: number }
export interface Stamps { face: Method; gps: Gps; time: 'ok' | 'pattern'; device: 'ok' | 'expired' }

const worst = (...xs: Level[]): Level => (xs.includes('red') ? 'red' : xs.includes('yellow') ? 'yellow' : 'green')

export function bpLevel(sys: number, dia: number, preg = false): Level {
  const c = preg ? CLINICAL.bpPregnant : CLINICAL.bp
  if (sys >= c.redSys || dia >= c.redDia || sys < c.redLowSys) return 'red'
  if (sys >= c.yellowSys || dia >= c.yellowDia || sys < c.lowSys) return 'yellow'
  return 'green'
}
export function gluLevel(g: number): Level {
  const c = CLINICAL.glucose
  return g >= c.red || g < c.low ? 'red' : g >= c.yellow ? 'yellow' : 'green'
}
export function oxLevel(o: number): Level {
  const c = CLINICAL.oxygen
  return o < c.red ? 'red' : o < c.yellow ? 'yellow' : 'green'
}
export const vitalsLevel = (v: Vitals, preg = false): Level => worst(bpLevel(v.sys, v.dia, preg), gluLevel(v.glu), oxLevel(v.ox))

/** What made a reading red. Each cause has its own first step, so low sugar is never treated as high pressure. */
export type Cause = 'bpHigh' | 'bpLow' | 'sugarLow' | 'sugarHigh' | 'oxygen'
export function causesOf(v: Vitals, preg = false): Cause[] {
  const out: Cause[] = []
  if (gluLevel(v.glu) === 'red') out.push(v.glu < CLINICAL.glucose.low ? 'sugarLow' : 'sugarHigh')
  if (oxLevel(v.ox) === 'red') out.push('oxygen')
  if (bpLevel(v.sys, v.dia, preg) === 'red') out.push(v.sys < CLINICAL.bp.redLowSys ? 'bpLow' : 'bpHigh')
  return out
}
/** PROVISIONAL first steps, to be approved by a clinician. */
export const CAUSE: Record<Cause, { name: L; step: L; sms: L }> = {
  bpHigh: { name: l('ضغط مرتفع جدًا', 'Very high pressure'), step: l('أجلسه مستريحًا، ثم أعد القياس.', 'Seat them calmly, then measure again.'), sms: l('وهذا مرتفع', 'which is high') },
  bpLow: { name: l('ضغط منخفض جدًا', 'Very low pressure'), step: l('أرحه مستلقيًا، وأعد القياس، واتصل بالطبيب.', 'Lay them down, measure again and call the doctor.'), sms: l('وهذا منخفض', 'which is low') },
  sugarLow: { name: l('سكر منخفض', 'Low sugar'), step: l('إن كان واعيًا فأعطه شيئًا سكريًا الآن، واتصل بالطبيب.', 'If awake, give something sugary now and call the doctor.'), sms: l('والسكر منخفض', 'and your sugar is low') },
  sugarHigh: { name: l('سكر مرتفع جدًا', 'Very high sugar'), step: l('اتصل بالطبيب المناوب الآن.', 'Call the on-call doctor now.'), sms: l('والسكر مرتفع', 'and your sugar is high') },
  oxygen: { name: l('أكسجين منخفض', 'Low oxygen'), step: l('أجلسه معتدلًا، واتصل بالطبيب المناوب الآن.', 'Sit them upright and call the on-call doctor now.'), sms: l('والأكسجين منخفض', 'and your oxygen is low') },
}
/** Pressure is measured again. Sugar and oxygen need the doctor at once. */
export const needsRepeat = (v: Vitals, preg = false) => causesOf(v, preg).some((x) => x === 'bpHigh' || x === 'bpLow')
export const needsCall = (v: Vitals, preg = false) => causesOf(v, preg).some((x) => x !== 'bpHigh')

/** A red reading that settles on repeat still goes to a doctor, so it never drops below yellow. A danger symptom is red whatever the numbers say. */
export function finalLevel(r: { first: Vitals; repeat?: Vitals; preg?: boolean; symptoms?: string[] }): Level {
  if (r.symptoms?.length) return 'red'
  const a = vitalsLevel(r.first, r.preg)
  if (a !== 'red' || !r.repeat) return a
  return vitalsLevel(r.repeat, r.preg) === 'red' ? 'red' : 'yellow'
}

/** Four stamps in, one decision out. Fraud signals are held for people to look at, never silently rejected. */
export function decide(s: Stamps): Decision {
  if (s.time === 'pattern' || s.gps !== 'in') return 'hold'
  if (s.face === 'none' || s.device === 'expired') return 'reject'
  return s.face === 'face' ? 'pay' : 'payLogged'
}
export function reasonFor(s: Stamps): L | undefined {
  if (s.time === 'pattern') return l('قراءات كثيرة في وقت قصير', 'Too many readings in a short time')
  if (s.gps === 'out') return l('أُخذت القراءة على بعد 6 كم من القرية', 'Reading taken 6 km from the village')
  if (s.gps === 'off') return l('كان الـGPS مغلقًا، فالمكان غير مثبت', 'GPS was off, so the place is not proven')
  if (s.face === 'none') return l('هوية المريض غير موثّقة. القراءة للعلاج فقط', 'Patient identity not verified. Kept for care only')
  if (s.device === 'expired') return l('معايرة الجهاز منتهية. القراءة للعلاج فقط', 'Device past calibration. Kept for care only')
  if (s.face !== 'face') return l('تم التحقق ببديل عن الوجه، وسُجّل للمراجعة', 'Verified by a fallback, logged for review')
  return undefined
}
export function hasPattern(times: number[]): boolean {
  const t = [...times].sort((a, b) => a - b)
  return t.some((x, i) => (t[i + RULES.patternCount - 1] ?? Infinity) - x <= RULES.patternMinutes * 60_000)
}

export const SYMPTOMS: { id: string; t: L }[] = [
  { id: 'weak', t: l('هل تشعر بضعف أو تنميل في أحد جانبي الجسم؟', 'Weakness or numbness on one side of the body?') },
  { id: 'speech', t: l('هل تجد صعوبة في الكلام، أو ميلًا في الوجه؟', 'Trouble speaking, or a drooping face?') },
  { id: 'breath', t: l('هل تشعر بضيق في التنفس؟', 'Short of breath?') },
  { id: 'headache', t: l('هل لديك صداع شديد؟', 'Severe headache?') },
  { id: 'chest', t: l('هل تشعر بألم في الصدر؟', 'Chest pain?') },
  { id: 'vision', t: l('هل لديك تشوّش أو زغللة في الرؤية؟', 'Is your vision blurred?') },
]
/** Asked as well when the patient is pregnant. PROVISIONAL, like the list above. */
export const PREG_SYMPTOMS: { id: string; t: L }[] = [
  { id: 'belly', t: l('هل تشعرين بألم أعلى البطن؟', 'Pain in the upper belly?') }, { id: 'bleed', t: l('هل يوجد نزيف؟', 'Any bleeding?') }, { id: 'baby', t: l('هل قلّت حركة الجنين؟', 'Is the baby moving less?') },
]
export const symptomName = (id: string): L => [...SYMPTOMS, ...PREG_SYMPTOMS].find((x) => x.id === id)?.t ?? l(id, id)
