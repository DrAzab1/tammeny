import type { Stop } from './controls'
import { l, type L } from './rules'

// One record that follows the person: hospital, health unit or private clinic.
// Clinical rules here are examples and need a clinician's approval.
export type DeptKind = 'care' | 'service' | 'admin'
export type Site = 'hosp' | 'unit' | 'clinic' | 'home' | 'old'
export const SITES: Record<Site, L> = { hosp: l('المستشفى', 'Hospital'), unit: l('الوحدة الصحية', 'Health unit'), clinic: l('عيادة خاصة', 'Private clinic'), home: l('زيارة منزلية', 'Home visit'), old: l('أوراق قديمة', 'Old paper') }
const D = (ar: string, en: string, kind: DeptKind, site: Site = 'hosp') => ({ name: l(ar, en), kind, site })
export const DEPTS: Record<string, { name: L; kind: DeptKind; site: Site }> = {
  er: D('الطوارئ', 'Emergency', 'care'), opd: D('العيادات الخارجية', 'Outpatient clinics', 'care'), ward: D('القسم الداخلي', 'Inpatient ward', 'care'), icu: D('الرعاية المركزة', 'Intensive care', 'care'),
  obgyn: D('النساء والتوليد', 'Obstetrics and gynaecology', 'care'), nicu: D('الحضّانات', 'Neonatal unit', 'care'), or: D('العمليات والتخدير', 'Surgery and anaesthesia', 'care'), cardio: D('القلب والقسطرة', 'Cardiology and cath lab', 'care'),
  onco: D('الأورام', 'Oncology', 'care'), dialysis: D('الغسيل الكلوي', 'Dialysis', 'care'), psych: D('الصحة النفسية', 'Mental health', 'care'), dental: D('الأسنان', 'Dental', 'care'),
  unit: D('طبيب الوحدة الصحية', 'Health unit doctor', 'care', 'unit'), clinic: D('طبيب عيادة خاصة', 'Private clinic doctor', 'care', 'clinic'),
  lab: D('المعمل', 'Laboratory', 'service'), path: D('الباثولوجي', 'Pathology', 'service'), rad: D('الأشعة', 'Radiology', 'service'), blood: D('بنك الدم', 'Blood bank', 'service'), pharm: D('الصيدلية', 'Pharmacy', 'service'),
  endo: D('المناظير', 'Endoscopy', 'service'), physio: D('العلاج الطبيعي', 'Physiotherapy', 'service'), diet: D('التغذية العلاجية', 'Clinical nutrition', 'service'), vacc: D('التطعيمات', 'Vaccination', 'service'),
  infect: D('مكافحة العدوى', 'Infection control', 'service'), social: D('الخدمة الاجتماعية', 'Social work', 'service'),
  desk: D('الاستقبال', 'Reception', 'admin'), records: D('السجلات الطبية', 'Medical records', 'admin'), finance: D('التأمين والحسابات', 'Insurance and billing', 'admin'),
}

export type EntryKind = 'visit' | 'lab' | 'img' | 'med' | 'op' | 'vacc' | 'note'
export interface Item {
  name: L; to: string; group: L; kind: EntryKind; ok: L; critical?: L; dose?: L
  allergy?: string; avoidInPregnancy?: boolean; radiation?: boolean; contrast?: boolean; clash?: string; renal?: number
  consent?: boolean; checks?: L[]; two?: boolean; moves?: boolean; test?: boolean; valid?: number
}
export const DONE_ON_FILE = l('تم، والنتيجة في الملف', 'Done; result is on file')
export const G = { lab: l('تحاليل', 'Tests'), img: l('أشعة ومناظير', 'Imaging and scopes'), med: l('أدوية ودم وتطعيمات', 'Medicines, blood, vaccines'), ref: l('استشارات', 'Consultations'), act: l('إجراءات وعمليات', 'Procedures'), bed: l('دخول ونقل', 'Admission and transfer') }
const SAFE = [l('قبل التخدير: الاسم والعملية ومكانها', 'Before anaesthesia: name, operation, site'), l('قبل البدء: يؤكد الفريق كله', 'Before starting: the whole team confirms'), l('قبل الخروج: عدّ الأدوات والعينات', 'Before leaving: instruments and samples counted')]
const TWO = [l('تأكيد الشخص الأول', 'First person confirms'), l('تأكيد من شخص آخر', 'A different person confirms')]
const seen = l('تمت الاستشارة وسُجلت التوصيات', 'Seen; advice recorded'), given = l('تم الصرف', 'Dispensed'), moved = l('تم استلام المريض', 'Patient received')
const lab = (ar: string, en: string, ok: L, critical?: L, to = 'lab'): Item => ({ name: l(ar, en), to, group: G.lab, kind: 'lab', test: true, ok, critical })
const img = (ar: string, en: string, ok: L, critical?: L, p: Partial<Item> = {}): Item => ({ name: l(ar, en), to: 'rad', group: G.img, kind: 'img', test: true, ok, critical, ...p })
const med = (ar: string, en: string, dAr: string, dEn: string, p: Partial<Item> = {}): Item => ({ name: l(ar, en), to: 'pharm', group: G.med, kind: 'med', ok: given, dose: l(dAr, dEn), ...p })
const ref = (ar: string, en: string, to: string): Item => ({ name: l(ar, en), to, group: G.ref, kind: 'visit', ok: seen })
const act = (ar: string, en: string, to: string, ok: L, p: Partial<Item> = {}): Item => ({ name: l(ar, en), to, group: G.act, kind: 'op', consent: true, ok, ...p })
const bed = (ar: string, en: string, to: string): Item => ({ name: l(ar, en), to, group: G.bed, kind: 'visit', moves: true, ok: moved })
export const ITEMS: Record<string, Item> = {
  cbc: lab('صورة دم كاملة', 'Complete blood count', l('هيموجلوبين 13.1', 'Haemoglobin 13.1'), l('هيموجلوبين 6.2', 'Haemoglobin 6.2')),
  hba1c: lab('سكر تراكمي', 'HbA1c', l('7.4%', '7.4%')),
  kidney: lab('وظائف كلى وأملاح', 'Kidney function and salts', l('كرياتينين 1.0 · بوتاسيوم 4.2', 'Creatinine 1.0 · potassium 4.2'), l('بوتاسيوم 6.8', 'Potassium 6.8')),
  troponin: lab('تروبونين (إنزيم القلب)', 'Troponin', l('طبيعي', 'Normal'), l('مرتفع جدًا', 'Markedly raised')),
  culture: lab('مزرعة دم', 'Blood culture', l('لا يوجد نمو', 'No growth'), l('بكتيريا مقاومة', 'Resistant organism')),
  biopsy: lab('تحليل عينة أنسجة', 'Tissue biopsy', l('حميد', 'Benign'), l('خلايا خبيثة', 'Malignant cells'), 'path'),
  xray: img('أشعة صدر', 'Chest X-ray', l('سليمة', 'Clear'), l('استرواح صدري', 'Pneumothorax'), { radiation: true }),
  ct: img('أشعة مقطعية بالصبغة', 'CT with contrast', l('لا يوجد جديد', 'Nothing acute'), l('نزيف', 'Bleeding'), { radiation: true, contrast: true, allergy: 'contrast' }),
  us: img('موجات صوتية', 'Ultrasound', l('طبيعي', 'Normal')),
  mri: img('رنين مغناطيسي', 'MRI', l('لا يوجد جديد', 'Nothing acute')),
  scope: { ...act('منظار معدة', 'Gastroscopy', 'endo', l('التهاب بسيط', 'Mild gastritis'), { critical: l('قرحة نازفة', 'Bleeding ulcer') }), group: G.img },
  amox: med('أموكسيسيللين', 'Amoxicillin', '500 مجم كل 8 ساعات', '500 mg every 8 hours', { allergy: 'penicillin' }),
  para: med('باراسيتامول', 'Paracetamol', '500 مجم عند اللزوم', '500 mg when needed'),
  losartan: med('لوسارتان', 'Losartan', '50 مجم يوميًا', '50 mg daily', { avoidInPregnancy: true }),
  metformin: med('ميتفورمين', 'Metformin', '500 مجم مرتين', '500 mg twice daily'),
  aspirin: med('أسبرين', 'Aspirin', '75 مجم يوميًا', '75 mg daily', { clash: 'warfarin' }),
  warfarin: med('وارفارين', 'Warfarin', 'حسب السيولة', 'By clotting test', { clash: 'aspirin', avoidInPregnancy: true }),
  blood2: { ...act('نقل دم (كيسان)', 'Transfusion (2 units)', 'blood', l('تم النقل دون مضاعفات', 'Transfused, no reaction'), { checks: TWO, two: true }), group: G.med },
  vaccine: { name: l('تطعيم', 'Vaccination'), to: 'vacc', group: G.med, kind: 'vacc', ok: l('تم، وسُجّلت الجرعة التالية', 'Given; next dose booked') },
  cCardio: ref('قلب', 'Cardiology', 'cardio'), cDiet: ref('تغذية علاجية', 'Nutrition', 'diet'), cPsych: ref('صحة نفسية', 'Mental health', 'psych'), cDental: ref('أسنان', 'Dental', 'dental'), cSocial: ref('خدمة اجتماعية', 'Social work', 'social'),
  cPhysio: ref('علاج طبيعي', 'Physiotherapy', 'physio'), cInfect: ref('مكافحة عدوى وعزل', 'Infection control, isolation', 'infect'), cOnco: ref('أورام', 'Oncology', 'onco'), cOb: ref('نساء وتوليد', 'Obstetrics', 'obgyn'),
  cath: act('قسطرة قلب', 'Cardiac catheterisation', 'cardio', l('تم فتح الشريان', 'Artery opened'), { checks: SAFE }),
  surgery: act('عملية جراحية', 'Surgery', 'or', l('تمت بنجاح', 'Completed'), { checks: SAFE }),
  dialyse: act('جلسة غسيل كلوي', 'Dialysis session', 'dialysis', l('تمت الجلسة', 'Session completed')),
  chemo: act('جلسة علاج كيماوي', 'Chemotherapy session', 'onco', l('تمت الجلسة', 'Session completed'), { avoidInPregnancy: true, checks: TWO, two: true }),
  birth: act('ولادة', 'Delivery', 'obgyn', l('ولادة آمنة', 'Safe birth')),
  toEr: bed('تحويل للطوارئ', 'Refer to emergency', 'er'), toOpd: bed('تحويل لعيادة المستشفى', 'Refer to hospital clinic', 'opd'), toWard: bed('دخول القسم الداخلي', 'Admit to ward', 'ward'), toIcu: bed('نقل للرعاية المركزة', 'Move to intensive care', 'icu'), toNicu: bed('نقل للحضّانة', 'Move to neonatal unit', 'nicu'),
}

export interface Order { id: string; item: string; from: string; ts: number; status: 'new' | 'accepted' | 'done' | 'rejected'; why?: string; dx?: string; consent?: boolean; checks: number[]; result?: L; critical?: boolean; ack?: boolean; notBefore?: number; due?: number }
/** `old` marks something copied from paper that no doctor has confirmed yet. */
export interface Entry { ts: number; site: Site; dept: string; kind: EntryKind; text: L; secret?: boolean; old?: boolean }
export interface Med { id: string; name: L; dose: L; from: number; site: Site; stopped?: number }
export type AllergyType = 'drug' | 'food' | 'contrast' | 'latex' | 'env'
export interface Allergy { id: string; type: AllergyType; name: L; reaction: L }
export interface Chart { allergies: Allergy[]; blood: string; creatinine: number; problems: L[]; family: L[]; meds: Med[]; entries: Entry[]; orders: Order[]; at: string | null; glass: string[]; delegates: L[]; docs: { id: string; ts: number; code: string; name?: L }[]; tags?: string[]; female?: boolean }
export type OrderOp = 'consent' | 'decline' | 'accept' | 'reject' | 'check' | 'result' | 'critical' | 'ack'
export const ALLERGY_TYPES: Record<AllergyType, L> = { drug: l('دواء', 'Medicine'), food: l('طعام', 'Food'), contrast: l('صبغة الأشعة', 'Scan contrast'), latex: l('لاتكس', 'Latex'), env: l('بيئة وحشرات', 'Environment, insects') }
export const KINDS: Record<EntryKind, L> = { visit: l('زيارات', 'Visits'), lab: l('تحاليل', 'Tests'), img: l('أشعة', 'Imaging'), med: l('أدوية', 'Medicines'), op: l('عمليات', 'Operations'), vacc: l('تطعيمات', 'Vaccines'), note: l('ملاحظات', 'Notes') }

const stop = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })
export const note = (c: Chart, dept: string, text: L, now: number, kind: EntryKind = 'note'): Chart => ({ ...c, entries: [...c.entries, { ts: now, site: DEPTS[dept].site, dept, kind, text, secret: dept === 'psych' || undefined }] })
export const isOpenOrder = (o: Order) => o.status === 'new' || o.status === 'accepted'
export const waitingAck = (o: Order) => !!o.critical && !o.ack
export const activeMeds = (c: Chart) => c.meds.filter((m) => !m.stopped)

/** Care teams see a patient who is with them or was sent to them. Administrative staff never see medical data. */
export function access(c: Chart, dept: string): 'full' | 'limited' | 'none' {
  if (DEPTS[dept].kind === 'admin') return 'limited'
  const sent = c.orders.some((o) => ITEMS[o.item].to === dept && (isOpenOrder(o) || (o.status === 'done' && c.at !== null)))
  return c.glass.includes(dept) || c.at === dept || sent ? 'full' : 'none'
}

export interface Warning { hard: boolean; control: string; msg: L }
export function warnings(id: string, c: Chart, pregnant: boolean, now: number): Warning[] {
  const it = ITEMS[id], out: Warning[] = [], add = (hard: boolean, control: string, ar: string, en: string) => out.push({ hard, control, msg: l(ar, en) })
  const al = c.allergies.find((a) => a.id === it.allergy)
  if (al) add(true, 'allergy', `ممنوع: المريض لديه حساسية من ${al.name.ar}`, `Blocked: the patient is allergic to ${al.name.en}`)
  if (pregnant && it.avoidInPregnancy) add(true, 'pregnancy', 'ممنوع: خطر على الحمل. اختر بديلًا', 'Blocked: unsafe in pregnancy. Choose an alternative')
  if (pregnant && it.radiation) add(false, 'pregnancy', 'المريضة حامل، والإشعاع يحتاج إلى سبب مكتوب', 'The patient is pregnant; radiation needs a written reason')
  if (it.contrast && c.creatinine > 1.5) add(false, 'kidney', `الكرياتينين ${c.creatinine}، وقد تضر الصبغة الكلى`, `Creatinine is ${c.creatinine}; contrast may harm the kidneys`)
  if (it.renal && c.creatinine > it.renal) add(false, 'kidney', `الكرياتينين ${c.creatinine}، والدواء قد يضر الكلى`, `Creatinine is ${c.creatinine}; this medicine may harm the kidneys`)
  if (it.kind === 'med' && c.at && DEPTS[c.at].site === 'hosp' && (activeMeds(c).some((m) => m.id === id) || c.orders.some((o) => o.item === id && isOpenOrder(o)))) add(false, 'repeat', `${it.name.ar} ضمن علاجه الحالي أو مطلوب بالفعل`, `${it.name.en} is already being given or ordered`)
  if (it.clash && activeMeds(c).some((m) => m.id === it.clash)) add(false, 'interaction', `يتعارض مع ${ITEMS[it.clash].name.ar}: خطر نزيف`, `Clashes with ${ITEMS[it.clash].name.en}: bleeding risk`)
  const last = it.test ? c.orders.filter((o) => o.item === id && o.status !== 'rejected' && now - o.ts < (it.valid ?? 7) * 86_400_000).at(-1) : undefined
  if (last) add(false, 'repeat', last.result ? `أُجري من قبل ونتيجته ما زالت سارية: ${last.result.ar}` : 'مطلوب بالفعل ولم يكتمل بعد', last.result ? `Already done and still valid: ${last.result.en}` : 'Already requested and still open')
  return out
}

export function place(c: Chart, item: string, dept: string, why: string, pregnant: boolean, id: string, now: number): Chart | Stop {
  if (DEPTS[dept].kind !== 'care' || access(c, dept) !== 'full') return stop('access', 'الطلبات من الطبيب المعالج فقط', 'Only the treating doctor can place orders')
  const w = warnings(item, c, pregnant, now), hard = w.find((x) => x.hard), r = why.trim()
  if (hard) return { control: hard.control, msg: hard.msg }
  if (w.length && !r) return { control: w[0].control, msg: l(`${w[0].msg.ar}. اكتب السبب إن كان لا بد من الاستمرار`, `${w[0].msg.en}. Write a reason to go ahead`) }
  const n = ITEMS[item].name
  return note({ ...c, orders: [...c.orders, { id, item, from: dept, ts: now, status: 'new', why: r || undefined, checks: [] }] }, dept, l(`طلب ${n.ar}${r ? ` · السبب: ${r}` : ''}`, `Ordered ${n.en}${r ? ` · reason: ${r}` : ''}`), now)
}

export function orderOps(o: Order, c: Chart, dept: string): OrderOp[] {
  const it = ITEMS[o.item], mine = dept === it.to, sender = dept === o.from || (dept === c.at && DEPTS[dept].kind === 'care')
  if (o.status === 'new') return [...(sender && it.consent && !o.consent ? (['consent', 'decline'] as const) : []), ...(mine ? (['accept', 'reject'] as const) : [])]
  if (o.status === 'accepted' && mine) return [...(o.checks.length < (it.checks?.length ?? 0) ? (['check'] as const) : []), 'result', ...(it.critical ? (['critical'] as const) : [])]
  return waitingAck(o) && sender ? ['ack'] : []
}

export function orderStep(c: Chart, oid: string, op: OrderOp, dept: string, person: number, text: string, now: number): Chart | Stop {
  const o = c.orders.find((x) => x.id === oid)
  if (!o || !orderOps(o, c, dept).includes(op)) return stop('access', 'هذه الخطوة ليست من صلاحية هذا القسم', 'This department may not take this step')
  const it = ITEMS[o.item], n = it.name, why = text.trim()
  const done = (p: Partial<Order>, ar: string, en: string, kind: EntryKind = 'note', more: Partial<Chart> = {}) => note({ ...c, ...more, orders: c.orders.map((x) => (x.id === oid ? { ...x, ...p } : x)) }, dept, l(ar, en), now, kind)
  switch (op) {
    case 'consent': return done({ consent: true }, `المريض وافق على ${n.ar} بعد الشرح`, `Patient consented to ${n.en} after explanation`)
    case 'decline': return done({ status: 'rejected' }, `المريض رفض ${n.ar}`, `Patient declined ${n.en}`)
    case 'reject': return why ? done({ status: 'rejected' }, `رفض ${n.ar}: ${why}`, `${n.en} refused: ${why}`) : stop('reason', 'يجب أن يكون الرفض بسبب مكتوب', 'A refusal needs a written reason')
    case 'accept': return it.consent && !o.consent ? stop('consent', 'لا توجد موافقة من المريض بعد', 'The patient has not consented yet') : done({ status: 'accepted' }, `استلام طلب ${n.ar}`, `${n.en} accepted`)
    case 'check': {
      if (it.two && o.checks.includes(person)) return stop('twoperson', 'لا يؤكد الشخص نفسه مرتين، ويلزم تأكيد زميل آخر', 'The same person cannot confirm twice. A colleague must')
      const k = it.checks![o.checks.length]
      return done({ checks: [...o.checks, person] }, `✓ ${k.ar}`, `✓ ${k.en}`)
    }
    case 'ack': return done({ ack: true }, `الطبيب اطّلع على النتيجة الحرجة: ${n.ar}`, `Critical result seen by the doctor: ${n.en}`)
    default: {
      const k = it.checks?.[o.checks.length]
      if (k) return stop(it.two ? 'twoperson' : 'checklist', `خطوات الأمان ناقصة: ${k.ar}`, `Safety steps incomplete: ${k.en}`)
      const bad = op === 'critical', r = bad ? it.critical! : it.ok
      const meds = it.kind === 'med' && !activeMeds(c).some((m) => m.id === o.item) ? { meds: [...c.meds, { id: o.item, name: n, dose: it.dose!, from: now, site: DEPTS[o.from].site }] } : {}
      return done({ status: 'done', result: r, critical: bad || undefined }, `${n.ar}: ${r.ar}${bad ? ' · نتيجة حرجة' : ''}`, `${n.en}: ${r.en}${bad ? ' · critical' : ''}`, it.kind, { ...(it.moves ? { at: it.to } : {}), ...meds })
    }
  }
}

export interface Leaving { dx: string; meds: boolean; follow: boolean }
/** Everything that must be settled before the patient can leave. */
export function beforeDischarge(c: Chart, p: Leaving): L[] {
  // A follow-up test planned for a later date does not keep the patient in.
  const o = c.orders.filter((x) => isOpenOrder(x) && !x.due), k = c.orders.some(waitingAck)
  return [
    ...(o.length ? [l(`طلبات ما زالت مفتوحة (${o.map((x) => ITEMS[x.item].name.ar).join('، ')})`, `open orders (${o.map((x) => ITEMS[x.item].name.en).join(', ')})`)] : []),
    ...(k ? [l('نتيجة حرجة لم يطّلع عليها أحد', 'a critical result nobody has seen')] : []),
    ...(p.dx.trim() ? [] : [l('التشخيص', 'the diagnosis')]), ...(p.meds ? [] : [l('مراجعة الأدوية', 'the medicine review')]), ...(p.follow ? [] : [l('موعد المتابعة', 'the follow-up date')]),
  ]
}
export function discharge(c: Chart, dept: string, p: Leaving, now: number): Chart | Stop {
  if (c.at !== dept || DEPTS[dept].kind !== 'care') return stop('access', 'إنهاء الزيارة من المكان الذي فيه المريض فقط', 'Only the team holding the patient can end the visit')
  const left = beforeDischarge(c, p)
  if (left.length) return stop('discharge', `لا يمكن خروجه. ينقصه: ${left.map((x) => x.ar).join('، ')}`, `Cannot leave yet. Missing: ${left.map((x) => x.en).join(', ')}`)
  return note({ ...c, at: null, glass: [], problems: c.problems.some((x) => x.ar === p.dx.trim()) ? c.problems : [...c.problems, l(p.dx.trim(), p.dx.trim())] }, dept, l(`انتهت الزيارة، وأُرسل ملخصها. التشخيص: ${p.dx.trim()}`, `Visit ended and summary sent. Diagnosis: ${p.dx.trim()}`), now, 'visit')
}
export function arrive(c: Chart, to: string, now: number, why?: L): Chart | Stop {
  if (c.at) return stop('dup', `المريض مسجل بالفعل في ${DEPTS[c.at].name.ar}`, `The patient is already at ${DEPTS[c.at].name.en}`)
  return note({ ...c, at: to }, to, l(`وصول: ${DEPTS[to].name.ar}${why ? ` · ${why.ar}` : ''}`, `Arrived: ${DEPTS[to].name.en}${why ? ` · ${why.en}` : ''}`), now, 'visit')
}
export function breakGlass(c: Chart, dept: string, why: string, now: number): Chart | Stop {
  if (DEPTS[dept].kind === 'admin') return stop('access', 'الأقسام الإدارية لا تطّلع على البيانات الطبية أبدًا', 'Administrative departments never open medical data')
  if (!why.trim()) return stop('glass', 'الفتح الطارئ يحتاج إلى سبب مكتوب', 'Emergency access needs a written reason')
  return note({ ...c, glass: [...c.glass, dept] }, dept, l(`فتح طارئ للملف. السبب: ${why.trim()}`, `Emergency access. Reason: ${why.trim()}`), now)
}
export function addAllergy(c: Chart, dept: string, type: AllergyType, name: string, now: number): Chart | Stop {
  if (DEPTS[dept].kind === 'admin' || access(c, dept) !== 'full') return stop('access', 'الحساسية يسجلها الفريق المعالج', 'Allergies are recorded by the treating team')
  const n = name.trim(), known = type === 'contrast' ? 'contrast' : /بنسل|أموكس|penic|amox/i.test(n) ? 'penicillin' : n
  if (!n && type !== 'contrast') return stop('reason', 'اكتب سبب الحساسية', 'Write what the allergy is to')
  if (c.allergies.some((a) => a.id === known)) return stop('dup', 'هذه الحساسية مسجّلة بالفعل', 'This allergy is already recorded')
  const nm = n ? l(n, n) : ALLERGY_TYPES.contrast
  return note({ ...c, allergies: [...c.allergies, { id: known, type, name: nm, reaction: l('لم توصف بعد', 'Not described yet') }] }, dept, l(`تسجيل حساسية: ${nm.ar}`, `Allergy recorded: ${nm.en}`), now)
}
export function stopMed(c: Chart, dept: string, id: string, now: number): Chart | Stop {
  const m = activeMeds(c).find((x) => x.id === id)
  if (!m || DEPTS[dept].kind !== 'care' || access(c, dept) !== 'full') return stop('access', 'إيقاف الدواء من الطبيب المعالج فقط', 'Only the treating doctor can stop a medicine')
  return note({ ...c, meds: c.meds.map((x) => (x === m ? { ...x, stopped: now } : x)) }, dept, l(`إيقاف ${m.name.ar}`, `Stopped ${m.name.en}`), now, 'med')
}
/** A doctor confirms or removes a line copied from old paper. */
export function confirmOld(c: Chart, dept: string, i: number, right: boolean, now: number): Chart | Stop {
  if (!c.entries[i]?.old || DEPTS[dept].kind !== 'care' || access(c, dept) !== 'full') return stop('unverified', 'يؤكد الطبيب المعالج وحده الأوراق القديمة', 'Only the treating doctor can confirm old paper')
  return note({ ...c, entries: right ? c.entries.map((e, k) => (k === i ? { ...e, old: undefined } : e)) : c.entries.filter((_, k) => k !== i) }, dept, right ? l('مراجعة ورقة قديمة وتأكيدها', 'Old paper checked and confirmed') : l('استبعاد ورقة قديمة غير صحيحة', 'Wrong old paper removed'), now)
}
/** A temporary record of an unidentified patient joins their real one. Nothing is lost. */
export function merge(temp: Chart, real: Chart, now: number): Chart | Stop {
  if (real.at) return stop('dup', 'هذا الشخص مسجّل الآن في مكان آخر. راجع الهوية', 'This person is already at another department. Check the identity')
  const fresh = temp.allergies.filter((a) => !real.allergies.some((b) => b.id === a.id)), meds = temp.meds.filter((m) => !activeMeds(real).some((b) => b.id === m.id))
  return note({ ...real, at: temp.at, glass: [...new Set([...real.glass, ...temp.glass])], allergies: [...real.allergies, ...fresh], meds: [...real.meds, ...meds], orders: [...real.orders, ...temp.orders], entries: [...real.entries, ...temp.entries].sort((a, b) => a.ts - b.ts) }, temp.at ?? 'desk', l('عُرفت الهوية، ودُمج الملف المؤقت', 'Identity confirmed; temporary record merged'), now)
}

const blank: Chart = { allergies: [], blood: '؟', creatinine: 0.9, problems: [], family: [], meds: [], entries: [], orders: [], at: null, glass: [], delegates: [], docs: [] }
export const emptyChart = (at: string | null = null): Chart => ({ ...blank, at })
export function seedCharts(now: number): Record<string, Chart> {
  const ago = (d: number) => now - d * 86_400_000
  const e = (d: number, site: Site, dept: string, kind: EntryKind, ar: string, en: string, p: Partial<Entry> = {}): Entry => ({ ts: ago(d), site, dept, kind, text: l(ar, en), ...p })
  const m = (id: string, d: number, site: Site, stopped?: number, dose?: L): Med => ({ id, name: ITEMS[id].name, dose: dose ?? ITEMS[id].dose!, from: ago(d), site, stopped: stopped === undefined ? undefined : ago(stopped) })
  const aml = (d: number): Med => ({ id: 'amlodipine', name: l('أملوديبين', 'Amlodipine'), dose: l('5 مجم يوميًا', '5 mg daily'), from: ago(d), site: 'unit' })
  const o = (item: string, d: number, from = 'unit', res: L = DONE_ON_FILE): Order => ({ id: `h${item}${d}`, item, from, ts: ago(d), status: 'done', checks: [], result: res })
  const HTN = l('ضغط مرتفع', 'Hypertension'), DM = l('سكري من النوع الثاني', 'Type 2 diabetes')
  return {
    p1: { ...blank, blood: 'A+', creatinine: 1.7, tags: ['htn'], orders: [o('kidney', 30, 'unit', l('كرياتينين 1.7', 'Creatinine 1.7')), o('bpvisit', 12), o('bloodtype', 2900, 'er', l('A+', 'A+'))], problems: [HTN, l('قصور بسيط في الكلى', 'Mild kidney impairment')], family: [l('الأب: جلطة قلب في سن 58', 'Father: heart attack at 58')],
      allergies: [{ id: 'penicillin', type: 'drug', name: l('البنسلين', 'Penicillin'), reaction: l('طفح وضيق نفس', 'Rash, short of breath') }, { id: 'egg', type: 'food', name: l('البيض', 'Egg'), reaction: l('طفح بسيط', 'Mild rash') }],
      meds: [m('losartan', 420, 'unit'), m('aspirin', 900, 'clinic', 300)], delegates: [l('ابنه كريم', 'His son Karim')],
      entries: [e(7200, 'old', 'records', 'op', 'استئصال الزائدة الدودية', 'Appendix removed', { old: true }), e(2900, 'hosp', 'or', 'op', 'استئصال المرارة', 'Gallbladder removed'), e(700, 'clinic', 'clinic', 'note', 'طفح بعد أموكسيسيللين، وسُجّلت الحساسية', 'Rash after amoxicillin. Allergy recorded'), e(200, 'hosp', 'psych', 'visit', 'جلسة متابعة', 'Follow-up session', { secret: true }),
        e(95, 'clinic', 'clinic', 'img', 'أشعة صدر: سليمة', 'Chest X-ray: clear'), e(30, 'unit', 'unit', 'lab', 'كرياتينين 1.7', 'Creatinine 1.7'), e(12, 'home', 'unit', 'visit', 'ضغط في المنزل 160/98', 'Home BP 160/98')] },
    p2: { ...blank, blood: 'B+', at: 'unit', female: true, tags: ['dm', 'htn'], problems: [DM, HTN], allergies: [{ id: 'contrast', type: 'contrast', name: ALLERGY_TYPES.contrast, reaction: l('هبوط في الضغط', 'Drop in blood pressure') }], meds: [m('metformin', 800, 'unit')], orders: [o('hba1c', 3, 'unit', l('8.1%', '8.1%')), o('eyes', 40, 'clinic', l('بداية تأثر من السكر', 'Early diabetic changes')), o('flu', 365), o('bpvisit', 22), o('kidney', 350)],
      entries: [e(365, 'unit', 'unit', 'vacc', 'تطعيم الأنفلونزا', 'Flu vaccine'), e(40, 'clinic', 'clinic', 'visit', 'كشف عيون: بداية تأثر من السكر', 'Eye check: early diabetic changes'), e(3, 'unit', 'lab', 'lab', 'سكر تراكمي: 8.1%', 'HbA1c: 8.1%')] },
    p3: { ...blank, blood: 'O-', at: 'obgyn', female: true, tags: ['preg'], orders: [o('anc', 16), o('fetal', 60, 'obgyn'), o('tetanus', 20), o('bloodtype', 200, 'obgyn', l('O-', 'O-'))], problems: [l('حامل أسبوع 32', 'Pregnant, week 32'), l('ضغط الحمل', 'High BP in pregnancy')], allergies: [{ id: 'latex', type: 'latex', name: ALLERGY_TYPES.latex, reaction: l('حكة وتورم', 'Itching and swelling') }], meds: [{ id: 'methyldopa', name: l('ميثيل دوبا', 'Methyldopa'), dose: l('250 مجم', '250 mg'), from: ago(30), site: 'hosp' }],
      entries: [e(1470, 'hosp', 'obgyn', 'visit', 'ولادة طبيعية لطفلها الأول', 'Normal birth of her first child'), e(190, 'unit', 'unit', 'visit', 'بداية متابعة الحمل', 'Antenatal care began'), e(60, 'hosp', 'obgyn', 'img', 'موجات صوتية: الجنين طبيعي', 'Ultrasound: baby is well'), e(20, 'unit', 'unit', 'vacc', 'تطعيم التيتانوس', 'Tetanus vaccine')] },
    p4: { ...blank, blood: 'AB+', tags: ['htn'], orders: [o('bpvisit', 5), o('kidney', 120)], problems: [HTN, l('خشونة ركبة', 'Knee osteoarthritis')], meds: [aml(500)], entries: [e(50, 'clinic', 'clinic', 'img', 'أشعة ركبة: خشونة متوسطة', 'Knee X-ray: moderate arthritis'), e(21, 'hosp', 'physio', 'visit', 'بداية برنامج تمارين الركبة', 'Knee exercise programme started')] },
    p5: { ...blank, blood: 'A-', at: 'clinic', female: true, tags: ['dm'], orders: [o('hba1c', 130)], problems: [DM], allergies: [{ id: 'bee', type: 'env', name: l('لسع النحل', 'Bee stings'), reaction: l('تورم شديد', 'Severe swelling') }], meds: [m('metformin', 600, 'unit')], entries: [e(90, 'hosp', 'diet', 'visit', 'خطة تغذية لمريض سكر', 'Diabetic meal plan')] },
    f1: { ...blank, blood: 'O+', tags: ['htn'], orders: [o('bpvisit', 33)], problems: [HTN], meds: [aml(700)], delegates: [l('ابنته هالة', 'His daughter Hala')], entries: [e(33, 'unit', 'unit', 'visit', 'زيارة متابعة', 'Follow-up visit')] },
    g1: { ...blank, blood: 'B+', tags: ['premarital'], orders: [o('bloodtype', 1500, 'unit', l('B+', 'B+')), o('cbc', 40), o('hcv', 40), o('hbv', 40), o('thalassemia', 900)], entries: [e(40, 'unit', 'unit', 'visit', 'كشف عمل', 'Work check')] },
    f2: { ...blank, blood: 'O+', female: true, tags: ['dm'], problems: [DM], meds: [m('metformin', 900, 'unit')], entries: [e(33, 'unit', 'lab', 'lab', 'سكر تراكمي: 6.9%', 'HbA1c: 6.9%')] },
  }
}
