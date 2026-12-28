import { G, ITEMS, type Chart, type Item } from './hospital'
import { l, type L } from './rules'
import type { Patient } from './state'
import { CRITICAL } from './config'

// PROVISIONAL. Every limit, dose, interval, score and schedule in this file is an example for the demo.
// A CLINICIAN MUST APPROVE ALL OF IT before any real use. No other file holds a clinical number.
export const NOT_ADVICE = l('أمثلة توضيحية، وليست توصية علاجية', 'Illustrative examples, not treatment advice')

export type Group = 'adult' | 'pregnant' | 'child' | 'newborn'
export const groupOfAge = (p?: Pick<Patient, 'age' | 'pregnant' | 'id'>): Group => (!p || p.id.startsWith('u') ? 'adult' : p.pregnant ? 'pregnant' : p.age < 1 ? 'newborn' : p.age < 13 ? 'child' : 'adult')
export type Sign = 'sys' | 'dia' | 'hr' | 'rr' | 'ox' | 'temp' | 'pain'
export const SIGNS: Record<Sign, { name: L; unit: string }> = {
  sys: { name: l('الضغط الانقباضي', 'Systolic pressure'), unit: 'mmHg' }, dia: { name: l('الضغط الانبساطي', 'Diastolic pressure'), unit: 'mmHg' }, hr: { name: l('النبض', 'Pulse'), unit: '/min' }, rr: { name: l('التنفس', 'Breathing rate'), unit: '/min' },
  ox: { name: l('الأكسجين', 'Oxygen'), unit: '%' }, temp: { name: l('الحرارة', 'Temperature'), unit: '°C' }, pain: { name: l('الألم', 'Pain'), unit: '/10' },
}
export const LIMITS: Record<Group, Record<Sign, [number, number]>> = {
  adult: { sys: [100, 140], dia: [60, 90], hr: [51, 90], rr: [12, 20], ox: [95, 100], temp: [36.1, 38], pain: [0, 3] },
  pregnant: { sys: [100, 139], dia: [60, 89], hr: [60, 100], rr: [12, 20], ox: [95, 100], temp: [36.1, 37.8], pain: [0, 3] },
  child: { sys: [85, 110], dia: [45, 70], hr: [80, 140], rr: [20, 35], ox: [95, 100], temp: [36.1, 38], pain: [0, 3] },
  newborn: { sys: [60, 90], dia: [30, 60], hr: [110, 160], rr: [30, 60], ox: [94, 100], temp: [36.5, 37.5], pain: [0, 3] },
}
/** What a device can plausibly show. Anything outside is measured again. */
export const POSSIBLE: Record<Sign, [number, number]> = { sys: [40, 280], dia: [20, 170], hr: [20, 250], rr: [4, 90], ox: [40, 100], temp: [30, 44], pain: [0, 10] }
export const outOf = (g: Group, k: Sign, v: number) => v > 0 && (v < LIMITS[g][k][0] || v > LIMITS[g][k][1])

/** Early warning score for adults who are not pregnant. 5 needs a doctor soon, 7 needs one now. */
export function warnScore(v: Record<Sign, number> & { awake: boolean; air: boolean }): { n: number; level: 'green' | 'yellow' | 'red' } {
  const rr = v.rr <= 8 || v.rr >= 25 ? 3 : v.rr >= 21 ? 2 : v.rr <= 11 ? 1 : 0, ox = v.ox <= 91 ? 3 : v.ox <= 93 ? 2 : v.ox <= 95 ? 1 : 0, sys = v.sys <= 90 || v.sys >= 220 ? 3 : v.sys <= 100 ? 2 : v.sys <= 110 ? 1 : 0
  const hr = v.hr <= 40 || v.hr >= 131 ? 3 : v.hr >= 111 ? 2 : v.hr <= 50 || v.hr >= 91 ? 1 : 0, temp = v.temp <= 35 ? 3 : v.temp >= 39.1 ? 2 : v.temp <= 36 || v.temp >= 38.1 ? 1 : 0
  const all = [rr, ox, sys, hr, temp, v.awake ? 0 : 3], n = all.reduce((a, b) => a + b, 0) + (v.air ? 0 : 2)
  return { n, level: n >= 7 ? 'red' : n >= 5 || all.includes(3) ? 'yellow' : 'green' }
}

/** The score is for adults from 16 who are not pregnant. Everyone else has no score, so any sign outside the limits calls the doctor. */
export const scoreFor = (p: Patient | undefined, v: Parameters<typeof warnScore>[0]) => (groupOfAge(p) === 'adult' && (!p || p.id.startsWith('u') || p.age >= 16) ? warnScore(v) : null)
export const alarms = (p: Patient | undefined, v: Parameters<typeof warnScore>[0]): Sign[] => (scoreFor(p, v) ? criticalSigns(p, v) : (Object.keys(SIGNS) as Sign[]).filter((k) => k !== 'pain' && outOf(groupOfAge(p), k, v[k])))
/** One sign on its own. The score adds signs together, so a single dangerous value can hide in it. This never does. */
export function signState(p: Patient | undefined, k: Sign, v: number): 'ok' | 'out' | 'crit' {
  const g = groupOfAge(p), e = CRITICAL[g]?.[k]
  return e && v > 0 && ((e[0] !== null && v <= e[0]) || (e[1] !== null && v >= e[1])) ? 'crit' : outOf(g, k, v) ? 'out' : 'ok'
}
export const criticalSigns = (p: Patient | undefined, v: Record<Sign, number>): Sign[] => (Object.keys(SIGNS) as Sign[]).filter((k) => signState(p, k, v[k]) === 'crit')
/** Not fully awake counts like a critical value, for the same groups. */
export const drowsy = (p: Patient | undefined, v: { awake: boolean }) => !v.awake && !!CRITICAL[groupOfAge(p)]

// ---- Laboratory ----
export interface Test { name: L; unit: string; lo: number; hi: number; crit?: [number, number] }
const T = (ar: string, en: string, unit: string, lo: number, hi: number, crit?: [number, number]): Test => ({ name: l(ar, en), unit, lo, hi, crit })
export const TESTS: Record<string, Test> = {
  hb: T('هيموجلوبين', 'Haemoglobin', 'g/dL', 13, 17, [7, 20]), wbc: T('كرات الدم البيضاء', 'White cells', '×10³/µL', 4, 11, [2, 30]), plt: T('الصفائح الدموية', 'Platelets', '×10³/µL', 150, 450, [50, 1000]),
  cr: T('كرياتينين', 'Creatinine', 'mg/dL', 0.6, 1.3), k: T('بوتاسيوم', 'Potassium', 'mmol/L', 3.5, 5.1, [2.8, 6.2]), na: T('صوديوم', 'Sodium', 'mmol/L', 135, 145, [120, 158]), po4: T('فوسفور', 'Phosphate', 'mg/dL', 2.5, 4.5),
  glu: T('سكر عشوائي', 'Random glucose', 'mg/dL', 70, 180, [50, 450]), a1c: T('سكر تراكمي', 'HbA1c', '%', 4, 7), crp: T('مؤشر الالتهاب', 'Inflammation marker', 'mg/L', 0, 6), trop: T('تروبونين', 'Troponin', 'ng/L', 0, 14, [-1, 52]), bili: T('صفراء الدم', 'Bilirubin', 'mg/dL', 0, 12), inr: T('سيولة الدم', 'Clotting (INR)', '', 0.8, 1.2, [0.1, 5]),
}
export const rangeOf = (k: string, g: Group, female?: boolean): [number, number] => (k === 'hb' ? (g === 'pregnant' ? [11, 15] : g === 'newborn' ? [14, 22] : g === 'child' ? [11, 14] : female ? [12, 15.5] : [13, 17]) : k === 'cr' && g !== 'adult' ? [0.2, 0.9] : [TESTS[k].lo, TESTS[k].hi])
export function flagOf(k: string, v: number, g: Group, female?: boolean): 'crit' | 'high' | 'low' | null {
  const [lo, hi] = rangeOf(k, g, female), c = TESTS[k].crit
  return c && (v <= c[0] || v >= c[1]) ? 'crit' : v > hi ? 'high' : v < lo ? 'low' : null
}
/** The numbers behind a result recorded in the laboratory simulation. */
export const RESULT: Record<string, { ok: Record<string, number>; bad: Record<string, number> }> = {
  cbc: { ok: { hb: 13.1, wbc: 7.2, plt: 240 }, bad: { hb: 6.2, wbc: 9.8, plt: 180 } }, kidney: { ok: { cr: 1, k: 4.2, na: 139 }, bad: { cr: 2.9, k: 6.8, na: 133 } }, hba1c: { ok: { a1c: 7.4 }, bad: { a1c: 7.4 } }, troponin: { ok: { trop: 6 }, bad: { trop: 860 } }, crp: { ok: { crp: 4 }, bad: { crp: 4 } }, sugar: { ok: { glu: 98 }, bad: { glu: 98 } }, inr: { ok: { inr: 1 }, bad: { inr: 1 } },
}

// ---- Medicines ----
export type Route = 'oral' | 'iv' | 'sc' | 'inh'
export const ROUTES: Record<Route, L> = { oral: l('بالفم', 'By mouth'), iv: l('بالوريد', 'Into a vein'), sc: l('تحت الجلد', 'Under the skin'), inh: l('استنشاق', 'Inhaled') }
/** `every` in hours. `high` needs a second person at the bedside. */
export interface Regimen { route: Route; every: number; high?: boolean }
export const REGIMEN: Record<string, Regimen> = {
  aspirin: { route: 'oral', every: 24 }, amox: { route: 'oral', every: 8 }, para: { route: 'oral', every: 8 }, losartan: { route: 'oral', every: 24 }, metformin: { route: 'oral', every: 12 }, warfarin: { route: 'oral', every: 24, high: true }, amlodipine: { route: 'oral', every: 24 }, methyldopa: { route: 'oral', every: 8 },
  clopidogrel: { route: 'oral', every: 24 }, atorvastatin: { route: 'oral', every: 24 }, bisoprolol: { route: 'oral', every: 24 }, furosemide: { route: 'iv', every: 12 }, heparin: { route: 'sc', every: 8, high: true }, insulin: { route: 'sc', every: 8, high: true }, ceftriaxone: { route: 'iv', every: 12 }, metronidazole: { route: 'iv', every: 8 }, ibuprofen: { route: 'oral', every: 8 }, epo: { route: 'sc', every: 72 }, cacarb: { route: 'oral', every: 8 }, ferrous: { route: 'oral', every: 24 }, salbutamol: { route: 'inh', every: 6 },
}
const med = (id: string, ar: string, en: string, dAr: string, dEn: string, p: Partial<Item> = {}) => { if (ITEMS[id]) throw new Error(`duplicate item ${id}`); ITEMS[id] = { name: l(ar, en), to: 'pharm', group: G.med, kind: 'med', ok: l('تم الصرف', 'Dispensed'), dose: l(dAr, dEn), ...p } }
med('amlodipine', 'أملوديبين', 'Amlodipine', '5 مجم يوميًا', '5 mg daily')
med('methyldopa', 'ميثيل دوبا', 'Methyldopa', '250 مجم كل 8 ساعات', '250 mg every 8 hours')
med('clopidogrel', 'كلوبيدوجريل', 'Clopidogrel', '75 مجم يوميًا', '75 mg daily', { clash: 'warfarin' })
med('atorvastatin', 'أتورفاستاتين', 'Atorvastatin', '40 مجم مساءً', '40 mg at night', { avoidInPregnancy: true })
med('bisoprolol', 'بيسوبرولول', 'Bisoprolol', '2.5 مجم يوميًا', '2.5 mg daily')
med('furosemide', 'فوروسيميد', 'Furosemide', '40 مجم كل 12 ساعة', '40 mg every 12 hours')
med('heparin', 'هيبارين', 'Heparin', '5000 وحدة كل 8 ساعات', '5000 units every 8 hours', { clash: 'warfarin' })
med('insulin', 'أنسولين', 'Insulin', '6 وحدات قبل الأكل', '6 units before meals')
med('ceftriaxone', 'سيفترياكسون', 'Ceftriaxone', '1 جم كل 12 ساعة', '1 g every 12 hours')
med('metronidazole', 'مترونيدازول', 'Metronidazole', '500 مجم كل 8 ساعات', '500 mg every 8 hours', { clash: 'warfarin' })
med('ibuprofen', 'أيبوبروفين', 'Ibuprofen', '400 مجم كل 8 ساعات', '400 mg every 8 hours', { clash: 'warfarin', avoidInPregnancy: true, renal: 1.4 })
med('epo', 'إريثروبويتين', 'Erythropoietin', '4000 وحدة 3 مرات أسبوعيًا', '4000 units 3 times a week')
med('cacarb', 'كربونات كالسيوم', 'Calcium carbonate', '500 مجم مع الوجبات', '500 mg with meals')
med('ferrous', 'حديد', 'Iron', '60 مجم يوميًا', '60 mg daily')
med('salbutamol', 'سالبوتامول استنشاق', 'Salbutamol inhaled', 'بختان كل 6 ساعات', '2 puffs every 6 hours')
ITEMS.metformin.renal = 1.5

/** `at` names the departments that use the set. */
export interface OrderSet { id: string; name: L; dx: string; items: string[]; at: string[] }
export const ORDER_SETS: OrderSet[] = [
  { id: 'chest', name: l('ألم في الصدر', 'Chest pain'), dx: 'R07', items: ['ecg', 'troponin', 'kidney', 'xray', 'aspirin'], at: ['er', 'icu', 'ward', 'unit', 'opd', 'clinic', 'cardio'] },
  { id: 'infection', name: l('التهاب رئوي', 'Pneumonia'), dx: 'J18', items: ['cbc', 'crp', 'culture', 'xray', 'ceftriaxone', 'para'], at: ['er', 'icu', 'ward', 'unit', 'opd', 'clinic'] },
  { id: 'preop', name: l('التحضير لعملية', 'Before an operation'), dx: 'K80', items: ['cbc', 'inr', 'kidney', 'ecg', 'crossmatch'], at: ['ward', 'obgyn', 'or', 'opd'] },
  { id: 'pregbp', name: l('ضغط الحمل', 'High blood pressure in pregnancy'), dx: 'O13', items: ['cbc', 'kidney', 'liver', 'urine', 'fetal'], at: ['obgyn', 'unit'] },
]
export const DIETS: Record<string, L> = { usual: l('طعام عادي', 'Usual food'), salt: l('قليل الملح', 'Low salt'), sugar: l('مناسب لمرضى السكر', 'Diabetic'), renal: l('قليل البوتاسيوم والفوسفور والملح', 'Low potassium, phosphate and salt'), light: l('سوائل ثم طعام خفيف', 'Fluids, then light food'), none: l('لا طعام ولا شراب', 'Nothing by mouth'), milk: l('رضاعة طبيعية', 'Breastfeeding') }

// ---- Emergency, nursing and operations ----
export const TRIAGE: Record<number, { name: L; tone: string; min: number }> = { 1: { name: l('إنعاش فوري', 'Resuscitation'), tone: 'red', min: 0 }, 2: { name: l('طارئ', 'Emergency'), tone: 'red', min: 10 }, 3: { name: l('عاجل', 'Urgent'), tone: 'yellow', min: 60 }, 4: { name: l('أقل عجلة', 'Less urgent'), tone: 'green', min: 120 }, 5: { name: l('غير عاجل', 'Not urgent'), tone: 'green', min: 240 } }
export const FALL: L[] = [l('سقط من قبل', 'Fell before'), l('يحتاج إلى مساعدة في المشي', 'Needs help walking'), l('محلول وريدي أو قسطرة', 'Drip or catheter'), l('ذهنه مشوش', 'Confused')]
export const SKIN: L[] = [l('لا يتحرك وحده', 'Cannot move alone'), l('الجلد رطب معظم الوقت', 'Skin often moist'), l('يأكل قليلًا', 'Eats little'), l('لا يشعر بالألم جيدًا', 'Feels pain poorly')]
export const riskOf = (n: number): [string, L] => (n >= 3 ? ['red', l('خطر مرتفع', 'High risk')] : n === 2 ? ['yellow', l('خطر متوسط', 'Medium risk')] : ['green', l('خطر منخفض', 'Low risk')])
export const PREOP: L[] = [l('الموافقة موقعة', 'Consent signed'), l('صائم المدة المطلوبة', 'Fasted long enough'), l('الحساسية روجعت', 'Allergies reviewed'), l('التحاليل والدم جاهزة', 'Tests and blood are ready'), l('مكان الجراحة معلّم', 'Site marked')]

// ---- Programmes of the health unit ----
/** Weight in kilograms by age in months: low, middle and high lines. Rounded for the demo. */
export const GROWTH: [number, number, number, number][] = [[0, 2.4, 3.3, 4.3], [2, 4.1, 5.3, 6.8], [4, 5.3, 6.7, 8.5], [6, 6.1, 7.6, 9.6], [9, 6.8, 8.6, 10.9], [12, 7.4, 9.3, 11.9], [18, 8.4, 10.6, 13.5], [24, 9.3, 11.8, 15.1]]
export const VACCINES: { id: string; m: number; name: L }[] = [
  { id: 'v0', m: 0, name: l('الكبدي B عند الميلاد، ثم الدرن وشلل الأطفال خلال شهر', 'Hepatitis B at birth, then BCG and polio within a month') }, { id: 'v2', m: 2, name: l('الخماسي (1)، وشلل الأطفال بالفم وبالحقن', 'Pentavalent (1), oral and injected polio') }, { id: 'v4', m: 4, name: l('الخماسي (2)، وشلل الأطفال بالفم وبالحقن', 'Pentavalent (2), oral and injected polio') },
  { id: 'v6', m: 6, name: l('الخماسي (3)، وشلل الأطفال بالفم وبالحقن، وفيتامين أ', 'Pentavalent (3), oral and injected polio, vitamin A') }, { id: 'v9', m: 9, name: l('شلل الأطفال بالفم', 'Oral polio') }, { id: 'v12', m: 12, name: l('الحصبة والنكاف والحصبة الألمانية (1)، وشلل الأطفال، وفيتامين أ', 'Measles, mumps, rubella (1), polio, vitamin A') }, { id: 'v18', m: 18, name: l('الحصبة والنكاف والحصبة الألمانية (2)، والثلاثي، وشلل الأطفال، وفيتامين أ', 'Measles, mumps, rubella (2), DPT, polio, vitamin A') },
]
export const TARGETS: { dx: string; test: string | 'bp'; name: L; max: number }[] = [{ dx: 'E11', test: 'a1c', name: l('السكر التراكمي أقل من 7%', 'HbA1c below 7%'), max: 7 }, { dx: 'I10', test: 'bp', name: l('الضغط أقل من 140/90', 'Pressure below 140/90'), max: 140 }]
export const FOLLOW = { pregnancy: 30, chronic: 60, vaccine: 14 }
export const stillActive = (c: Chart) => c.meds.filter((m) => !m.stopped)
/** What to say beside a number while the form is being filled. A number no device can show, like the "1" of "120", is not judged. */
export const judge = (p: Patient | undefined, k: Sign, text: string): ReturnType<typeof signState> | null => (text.trim() === '' || +text < POSSIBLE[k][0] || +text > POSSIBLE[k][1] ? null : signState(p, k, +text))

/** What a value written in a clinical record can be, and what is usual. PROVISIONAL, like everything here. */
export const VALUES: Record<string, { lo: number; hi: number; ulo?: number; uhi?: number; unit: L }> = {
  kg: { lo: 20, hi: 350, ulo: 35, uhi: 200, unit: l('كيلو', 'kg') }, ht: { lo: 40, hi: 230, unit: l('سنتيمتر', 'cm') }, grams: { lo: 300, hi: 7000, ulo: 1500, uhi: 4500, unit: l('جرام', 'g') },
  weeks: { lo: 20, hi: 45, ulo: 28, unit: l('أسبوع', 'weeks') }, week: { lo: 1, hi: 43, uhi: 41, unit: l('أسبوع', 'weeks') }, open: { lo: 0, hi: 10, unit: l('سنتيمتر', 'cm') }, beat: { lo: 40, hi: 240, ulo: 110, uhi: 160, unit: l('نبضة في الدقيقة', 'beats a minute') },
  ox: { lo: 50, hi: 100, ulo: 90, unit: l('%', '%') }, serve: { lo: 0, hi: 100, ulo: 60, unit: l('درجة مئوية', '°C') }, temp: { lo: POSSIBLE.temp[0], hi: POSSIBLE.temp[1], unit: l('درجة مئوية', '°C') },
}
