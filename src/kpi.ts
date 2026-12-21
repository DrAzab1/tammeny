import { affiliationAt, type Fac } from './places'
import { l, type L } from './rules'

// Performance indicators computed from the time stamps the service records by itself as people do their work.
// Nobody types an indicator: each one is a formula over two stamps that already exist in the record.
export type Ev = 'arrive' | 'triage' | 'dx' | 'labIn' | 'labOut' | 'pharmIn' | 'dispensed' | 'exit'
export interface Stamp { visit: string; ev: Ev; ts: number; unit: string }

export const EVENTS: Record<Ev, [L, L]> = {
  arrive: [l('تسجيل الوصول', 'Arrival registered'), l('موظف الاستقبال عند فتح الزيارة', 'Reception, when the visit is opened')],
  triage: [l('الفرز', 'Triage'), l('التمريض عند تسجيل العلامات الحيوية', 'Nursing, when vital signs are entered')],
  dx: [l('أول تشخيص من الطبيب', 'First diagnosis by the doctor'), l('الطبيب عند حفظ أول تشخيص', 'The doctor, when the first diagnosis is saved')],
  labIn: [l('استلام العينة في المعمل', 'Sample received at the laboratory'), l('المعمل عند مسح ملصق العينة', 'The laboratory, when the sample label is scanned')],
  labOut: [l('اعتماد نتيجة التحليل', 'Result approved'), l('أخصائي المعمل عند اعتماد النتيجة', 'The laboratory specialist, when the result is approved')],
  pharmIn: [l('وصول الروشتة إلى الصيدلية', 'Prescription reaches the pharmacy'), l('الصيدلية عند فتح الروشتة الإلكترونية', 'The pharmacy, when the e-prescription is opened')],
  dispensed: [l('صرف الدواء', 'Medicine dispensed'), l('الصيدلي عند تأكيد الصرف', 'The pharmacist, when dispensing is confirmed')],
  exit: [l('إغلاق الزيارة', 'Visit closed'), l('الطبيب أو الاستقبال عند الخروج', 'The doctor or reception, at discharge')],
}

export interface Kpi { id: string; name: L; from: Ev; to: Ev; target: number; why: L }
/** Each indicator is the time between two recorded stamps, per visit; the median and the 90th percentile are reported. */
export const KPIS: Kpi[] = [
  { id: 'door2doc', name: l('زمن انتظار المريض حتى أول تشخيص', 'Patient wait until the first diagnosis'), from: 'arrive', to: 'dx', target: 30, why: l('أكثر ما يشعر به المريض، ويكشف نقص الأطباء في ساعات بعينها', 'What patients feel most; it shows doctor shortages at certain hours') },
  { id: 'triage', name: l('زمن الانتظار حتى الفرز', 'Wait until triage'), from: 'arrive', to: 'triage', target: 10, why: l('الحالات الخطرة تُكتشف عند الفرز، فكل دقيقة تأخير مخاطرة', 'Serious cases are found at triage, so every minute of delay is a risk') },
  { id: 'lab', name: l('زمن إنجاز التحليل', 'Laboratory turnaround time'), from: 'labIn', to: 'labOut', target: 60, why: l('النتيجة المتأخرة تؤخر القرار العلاجي والخروج', 'A late result delays the treatment decision and discharge') },
  { id: 'pharm', name: l('زمن الانتظار في الصيدلية', 'Waiting time at the pharmacy'), from: 'pharmIn', to: 'dispensed', target: 15, why: l('آخر محطة قبل الخروج، والزحام فيها يضيع ما تحقق قبلها', 'The last stop before leaving; a queue here wastes the gains made before it') },
  { id: 'stay', name: l('مدة الزيارة كاملة', 'Total visit time'), from: 'arrive', to: 'exit', target: 120, why: l('تجمع كل المحطات في رقم واحد يقيس الخدمة كلها', 'Sums every stop into one number that measures the whole service') },
]

/** Stamps from facilities that belonged to this body when each stamp was made. A later transfer moves none of them. */
export const stampsUnder = (stamps: Stamp[], facs: Fac[], body: string): Stamp[] => stamps.filter((x) => { const f = facs.find((y) => y.id === x.unit); return !!f && affiliationAt(f, x.ts).body === body })

export interface Result { n: number; median: number; p90: number; within: number; missing: number; worst: string | null }
const q = (xs: number[], p: number) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)] }
const MIN = 60_000

/** Minutes between the two stamps for each visit that has both; visits missing a stamp are counted, not guessed. */
export function measure(stamps: Stamp[], k: Kpi, unit?: string): Result {
  const by = new Map<string, Partial<Record<Ev, number>> & { unit: string }>()
  for (const x of stamps) {
    if (unit && x.unit !== unit) continue
    const v = by.get(x.visit) ?? { unit: x.unit }
    if (v[x.ev] === undefined || x.ts < v[x.ev]!) v[x.ev] = x.ts   // the first stamp of each kind counts
    by.set(x.visit, v)
  }
  const mins: number[] = [], perUnit = new Map<string, number[]>()
  let missing = 0
  for (const v of by.values()) {
    if (v[k.from] === undefined) continue                           // the indicator does not apply to this visit
    if (v[k.to] === undefined || v[k.to]! < v[k.from]!) { missing++; continue }
    const m = (v[k.to]! - v[k.from]!) / MIN
    mins.push(m); perUnit.set(v.unit, [...(perUnit.get(v.unit) ?? []), m])
  }
  let worst: string | null = null, top = -1
  for (const [u, xs] of perUnit) { const m = q(xs, 0.5); if (xs.length >= 5 && m > top) { top = m; worst = u } }
  return { n: mins.length, median: Math.round(q(mins, 0.5)), p90: Math.round(q(mins, 0.9)), within: mins.length ? Math.round((100 * mins.filter((m) => m <= k.target).length) / mins.length) : 0, missing, worst }
}

/** Share of visits that carry every stamp their path requires: the quality of the data behind the indicators. */
export function completeness(stamps: Stamp[]): number {
  const by = new Map<string, Set<Ev>>()
  for (const x of stamps) by.set(x.visit, (by.get(x.visit) ?? new Set()).add(x.ev))
  const vs = [...by.values()]
  const ok = vs.filter((s) => ['arrive', 'triage', 'dx', 'exit'].every((e) => s.has(e as Ev)) && (!s.has('labIn') || s.has('labOut')) && (!s.has('pharmIn') || s.has('dispensed'))).length
  return vs.length ? Math.round((100 * ok) / vs.length) : 0
}

export const UNITS: Record<string, L> = { a: l('مستشفى (أ) العام', 'General hospital (A)'), b: l('مستشفى (ب) المركزي', 'Central hospital (B)'), c: l('مركز طب الأسرة (ج)', 'Family health centre (C)') }

/** One illustrative day of stamps for three facilities, the same on every visit. Unit B is slower at the doctor and the pharmacy. */
export function sampleDay(start: number): Stamp[] {
  let seed = 20261221
  const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
  const out: Stamp[] = []
  for (let i = 0; i < 150; i++) {
    const unit = ['a', 'b', 'c'][i % 3], slow = unit === 'b' ? 1.8 : unit === 'c' ? 0.8 : 1, visit = `v${i + 1}`
    let t = start + (8 * 60 + Math.floor(r() * 7 * 60)) * MIN
    const add = (ev: Ev, mins: number) => { t += Math.round(mins * MIN); out.push({ visit, ev, ts: t, unit }) }
    add('arrive', 0); add('triage', 2 + r() * 12)
    if (r() < 0.04) continue                                             // left before the doctor: no further stamps
    add('dx', (8 + r() * 30) * slow)
    if (r() < 0.45) { add('labIn', 5 + r() * 15); add('labOut', 25 + r() * 70) }
    if (r() < 0.8) { add('pharmIn', 3 + r() * 6); if (r() > 0.03) add('dispensed', (4 + r() * 14) * slow) }
    add('exit', 3 + r() * 10)
  }
  return out
}
