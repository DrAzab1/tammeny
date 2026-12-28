import { VALUES } from './clinical'
import type { Stop } from './controls'
import type { Body } from './fit'
import { no } from './kit'
import { CALENDAR } from './profile/words'
import { l, type L } from './rules'

// What a number or a date may be. Outside the hard limits it cannot be true, and is refused. Outside the usual ones it may be
// true, so it is accepted with a written reason. Every number and date in a form carries one of these.
export interface Lim { lo: number; hi: number; /** The usual range. */ ulo?: number; uhi?: number; unit?: L; /** Never more than this other field: a part of a whole. */ less?: string; /** Never before this other field. */ more?: string; cls?: string }
export interface Valued { k: string; kind: 'text' | 'date' | 'number'; name: L; lim?: Lim }
const DAY = 86_400_000
/** Limits that are not medical. The medical ones are in clinical.ts. */
const PLAIN: Record<string, Lim> = {
  pct: { lo: 0, hi: 100, unit: l('%', '%') }, min: { lo: 0, hi: 1440, unit: l('دقيقة', 'minutes') }, money: { lo: 0, hi: 1_000_000_000, unit: l('{cur}', '{cur}') }, years: { lo: 0, hi: 60, unit: l('سنة', 'years') },
  past: { lo: -36_500, hi: 0 }, exp: { lo: 1, hi: 3650, ulo: 90 },
}
/** "0..90" with an optional usual range "!14" or "!2..4", or the name of a shared limit, then "<field" or ">field". */
export function limOf(x: string): Lim {
  const m = /^(?:([a-z]+)|(-?\d+)\.\.(-?\d+))(?:!(?:(-?\d+)\.\.)?(-?\d+))?(?:([<>])(\w+))?$/.exec(x), base = m?.[1] ? VALUES[m[1]] ?? PLAIN[m[1]] : undefined
  if (!m || (m[1] && !base)) throw new Error(`no such limit ${x}`)
  return { ...(base ? { ...base, cls: m[1] } : { lo: +m[2], hi: +m[3] }), ...(m[4] ? { ulo: +m[4] } : {}), ...(m[5] ? { uhi: +m[5] } : {}), ...(m[6] ? { [m[6] === '<' ? 'less' : 'more']: m[7] } : {}) }
}
/** Digits as people write them: Arabic or Latin, with a comma for thousands or for the decimal point. */
export function numText(x: string): string {
  const y = x.trim().replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0)).replace(/٫/g, '.').replace(/[٬\s]/g, '').replace('−', '-')
  return /^-?\d{1,3}([,،]\d{3})+(\.\d+)?$/.test(y) ? y.replace(/[,،]/g, '') : y.replace(/[,،]/, '.')
}
/** The same values, with every number in Latin digits. */
export const cleaned = <T extends Record<string, string | number>>(fs: Valued[], data: T): T => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'string' && fs.some((f) => f.k === k && f.kind === 'number') ? numText(v) : v])) as T
/** A day as the calendar on the wall shows it. */
export const dayText = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const noon = (text: string) => new Date(`${text}T12:00:00`).getTime()
/** Whole days from today to a written day. */
export const daysTo = (text: string, now: number) => Math.round((noon(text) - noon(dayText(now))) / DAY)
/** The next working day on or after a number of days from now. */
/** The weekly day off, or a public holiday with a fixed date. */
export const isOff = (ts: number) => { const d = new Date(ts); return CALENDAR.closed.includes(d.getDay()) || CALENDAR.off.includes(`${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`) }
export const workday = (now: number, days: number) => { let n = days; while (n >= 0 && isOff(now + n * DAY)) n++; return dayText(now + n * DAY) }

export interface Around { now: number; body?: Body & { born?: number }; /** The last known weight, and when. */ kg?: { v: number; ts: number }; /** Earlier rows of the same step. */ rows?: Record<string, string | number>[]; /** How much the person of this step may decide on. */ cap?: number }
export type Verdict = { v: 'no' | 'ask'; say: L } | null
const bad = (ar: string, en: string): Verdict => ({ v: 'no', say: l(ar, en) }), odd = (ar: string, en: string): Verdict => ({ v: 'ask', say: l(ar, en) })
const VISIT = ['on', 'next', 'day']
/** What one written value is: fine, impossible, or unusual. */
export function judgeValue(f: Valued, raw: string, all: (k: string) => string, a: Around): Verdict {
  if (!raw.trim() || !f.lim) return null
  const m = f.lim, n = f.name, u = m.unit
  if (f.kind === 'date') {
    if (!/^\d{4}-\d\d-\d\d$/.test(raw) || Number.isNaN(noon(raw))) return bad(`تاريخ غير صحيح: ${n.ar}`, `Not a valid date: ${n.en}`)
    const d = daysTo(raw, a.now), lo = m.cls === 'past' && a.body?.born ? Math.max(m.lo, daysTo(dayText(a.body.born), a.now)) : m.lo
    if (d < lo) return bad(m.hi <= 0 ? `${n.ar}: التاريخ قبل المدة الممكنة` : `${n.ar}: التاريخ فات`, m.hi <= 0 ? `${n.en}: the date is earlier than possible` : `${n.en}: this date has passed`)
    if (d > m.hi) return bad(m.hi <= 0 ? `${n.ar}: التاريخ لم يأتِ بعد` : `${n.ar}: التاريخ بعيد. أقصى مدة ${m.hi} يومًا من اليوم`, m.hi <= 0 ? `${n.en}: this date has not come yet` : `${n.en}: too far ahead. The longest is ${m.hi} days from today`)
    if (m.more && all(m.more) && raw < all(m.more)) return bad(`${n.ar}: النهاية قبل البداية`, `${n.en}: the end is before the start`)
    if (m.ulo !== undefined && d < m.ulo) return odd(`${n.ar}: أقل من ${m.ulo} يومًا`, `${n.en}: less than ${m.ulo} days away`)
    if (VISIT.includes(f.k) && m.lo >= 0 && isOff(noon(raw))) return odd(`${n.ar}: يوم إجازة`, `${n.en}: a day off`)
    return null
  }
  const v = +numText(raw), young = m.cls === 'kg' && a.body && a.body.age < 18, lo = young ? 0.3 : m.lo, hi = m.cls === 'money' && a.cap ? Math.min(m.hi, a.cap) : m.hi, of = (x: number) => x.toLocaleString('en'), unit = u ?? l('', '')
  if (!Number.isFinite(v)) return bad(`رقم غير صحيح: ${n.ar}`, `Not a valid number: ${n.en}`)
  if (v < lo || v > hi) return bad(`${n.ar}: ${of(v)} غير ممكن. راجع القياس. الحد من ${of(lo)} إلى ${of(hi)} ${unit.ar}`.trim(), `${n.en}: ${of(v)} is not possible. Check it again. The range is ${of(lo)} to ${of(hi)} ${unit.en}`.trim())
  const whole = m.less ? numText(all(m.less)) : ''
  if (whole && v > +whole) return bad(`${n.ar}: لا يزيد عن ${of(+whole)}`, `${n.en}: cannot be more than ${of(+whole)}`)
  if (!young && ((m.ulo !== undefined && v < m.ulo) || (m.uhi !== undefined && v > m.uhi))) return odd(`${n.ar}: ${of(v)} غير معتاد`, `${n.en}: ${of(v)} is unusual`)
  if (m.cls === 'kg' && a.kg && a.now - a.kg.ts < 31 * DAY && Math.abs(v - a.kg.v) > a.kg.v / 10) return odd(`${n.ar}: فرق أكثر من 10% عن آخر وزن (${of(a.kg.v)})`, `${n.en}: more than 10% from the last weight (${of(a.kg.v)})`)
  const last = m.cls === 'open' ? a.rows?.at(-1)?.[f.k] : undefined
  return last !== undefined && v < +last ? odd(`${n.ar}: أقل من القياس السابق (${last})`, `${n.en}: less than the reading before (${last})`) : null
}
/** The first value that cannot be true, or that is unusual and has no written reason. */
export function valuesOf(fs: Valued[], data: Record<string, string | number | undefined>, a: Around): { f: Valued; r: NonNullable<Verdict> }[] {
  const all = (k: string) => String(data[k] ?? '')
  return fs.flatMap((f) => { const r = judgeValue(f, all(f.k), all, a); return r ? [{ f, r }] : [] })
}
export function limitStop(fs: Valued[], data: Record<string, string | number | undefined>, a: Around, reason?: string): Stop | null {
  const xs = valuesOf(fs, data, a), hard = xs.find((x) => x.r.v === 'no'), soft = xs.find((x) => x.r.v === 'ask')
  if (hard) return no('evidence', hard.r.say.ar, hard.r.say.en)
  return soft && !reason?.trim() ? no('reason', `${soft.r.say.ar}. اكتب السبب لتأكيده`, `${soft.r.say.en}. Write the reason to confirm it`) : null
}
/** The range in a few words, beside the field. */
export const hintOf = (f: Valued): L | null => {
  const m = f.lim
  if (!m || f.kind !== 'number') return null
  const u = m.unit, shown = u && !f.name.ar.includes(u.ar) ? u : l('', ''), wide = m.hi > 1000
  return wide && !shown.ar ? null : l(`${wide ? '' : `من ${m.lo} إلى ${m.hi} `}${shown.ar}`.trim(), `${wide ? '' : `${m.lo} to ${m.hi} `}${shown.en}`.trim())
}
