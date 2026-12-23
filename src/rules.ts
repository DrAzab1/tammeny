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
  if (sys >= c.redSys || dia >= c.redDia) return 'red'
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

/** A red reading that settles on repeat still goes to a doctor, so it never drops below yellow. */
export function finalLevel(r: { first: Vitals; repeat?: Vitals; preg?: boolean }): Level {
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
  { id: 'headache', t: l('صداع شديد؟', 'Severe headache?') },
  { id: 'chest', t: l('ألم في الصدر؟', 'Chest pain?') },
  { id: 'weak', t: l('ضعف في جانب؟', 'Weakness on one side?') },
  { id: 'vision', t: l('زغللة؟', 'Blurred vision?') },
]
