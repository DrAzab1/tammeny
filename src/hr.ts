import { say } from './say'
import type { Stop } from './controls'
import { DAY, did, halt, no, swap } from './kit'
import { nodeOf } from './org'
import { facOf } from './places'
import { manages } from './roles'
import { l, type L } from './rules'
import type { State } from './state'

// The employee side of the platform. People, documents, courses and dates are invented.
export type Job = 'doctor' | 'nurse' | 'pharm' | 'tech' | 'admin'
export const JOBS: Record<Job, L> = { doctor: l('طبيب', 'Doctor'), nurse: l('تمريض', 'Nurse'), pharm: l('صيدلي', 'Pharmacist'), tech: l('فني', 'Technician'), admin: l('إداري', 'Administrator') }
export interface Posting { node: number; fac?: string; title: L; from: number; to?: number }
export interface Employee { id: string; name: L; job: Job; grade: number; hired: number; posts: Posting[]; notes: { ts: number; text: L }[]; aim?: string }
export type QualSt = 'submitted' | 'checking' | 'ok' | 'rejected'
export interface Qual { id: string; emp: string; kind: 'degree' | 'diploma' | 'cert' | 'licence'; title: string; issuer: string; no: string; ts: number; due: number; st: QualSt; ref?: string; note?: string; by?: number; until?: number }
export interface Course { id: string; name: L; node: number; day: number; seats: number }
export interface Seat { course: string; emp: string; here?: number; pre?: number; post?: number }
export type AskKind = 'allow' | 'promo' | 'cert'
export interface HrAsk { id: string; emp: string; kind: AskKind; qual?: string; ts: number; due: number; st: 'open' | 'done' | 'refused'; note?: string; code?: string }
export type HrView = 'me' | 'verify' | 'train' | 'team' | 'board'
export interface HrState { staff: Employee[]; quals: Qual[]; courses: Course[]; seats: Seat[]; asks: HrAsk[]; hr: { me: string; view: HrView; dept: number } }
export type HrAction = { t: 'hr'; me?: string; view?: HrView; dept?: number }
  | { t: 'qualNew'; kind: Qual['kind']; title: string; issuer: string; no: string } | { t: 'qualOp'; id: string; op: 'start' | 'ok' | 'reject'; text?: string }
  | { t: 'hrAsk'; kind: AskKind; qual?: string } | { t: 'hrRule'; id: string; ok: boolean; note?: string }
  | { t: 'seatNew'; course: string; emp: string } | { t: 'seatHere'; course: string; emp: string } | { t: 'seatScore'; course: string; emp: string; pre: number; post: number }
export const KINDS: Record<Qual['kind'], L> = { degree: l('درجة علمية', 'Degree'), diploma: l('دبلوم', 'Diploma'), cert: l('شهادة', 'Certificate'), licence: l('ترخيص مزاولة', 'Practice licence') }
export const QUAL_ST: Record<QualSt, [string, L]> = { submitted: ['yellow', l('مقدَّم', 'Submitted')], checking: ['blue', l('قيد التحقق', 'Under verification')], ok: ['green', l('تم التحقق', 'Verified')], rejected: ['red', l('مرفوض', 'Rejected')] }
export const ASKS: Record<AskKind, L> = { allow: l('علاوة مؤهل', 'Qualification allowance'), promo: l('ترقية', 'Promotion'), cert: l('شهادة عمل', 'Certificate of employment') }
export const VERIFY_DAYS = 10, WARN_DAYS = 60, PASS = 60
/** The two departments that may verify a document. Which one does depends on where the employee works. */
export const CHECKERS = [109, 28]
export const HR_DEPT = 110

export const postOf = (e: Employee): Posting => e.posts.find((p) => !p.to) ?? e.posts[e.posts.length - 1]
export const empOf = (s: State, id: string) => s.staff.find((e) => e.id === id)!
export const boss = (n: number): number => { const p = nodeOf(n).parent; return p ? boss(p) : n }
export const daysLeft = (q: Qual, now: number) => Math.ceil(((q.until ?? 0) - now) / DAY)
export const expiring = (s: State, now: number) => s.quals.filter((q) => q.kind === 'licence' && q.until && daysLeft(q, now) <= WARN_DAYS).sort((a, b) => a.until! - b.until!)
export const verified = (s: State, emp: string) => s.quals.filter((q) => q.emp === emp && q.st === 'ok')
const sameDay = (a: number, b: number) => new Date(a).setHours(0, 0, 0, 0) === new Date(b).setHours(0, 0, 0, 0)
/** From the scores alone: who still needs the subject, by department. */
export function trainingNeeds(s: State): { node: number; course: string; n: number; pre: number; post: number; need: number }[] {
  const by = new Map<string, Seat[]>()
  for (const x of s.seats) if (x.pre !== undefined && x.post !== undefined) { const k = `${postOf(empOf(s, x.emp)).node}|${x.course}`; by.set(k, [...(by.get(k) ?? []), x]) }
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
  return [...by].map(([k, xs]) => { const [node, course] = k.split('|'); return { node: +node, course, n: xs.length, pre: avg(xs.map((x) => x.pre!)), post: avg(xs.map((x) => x.post!)), need: xs.filter((x) => x.post! < PASS).length } }).sort((a, b) => b.need - a.need || a.post - b.post)
}
/** Key posts, how many each should have, and what the next person needs. An example list. */
export const KEY: { id: string; name: L; node: number; fac?: string; job: Job; grade: number; want: number }[] = [
  { id: 'nurse-head', name: l('مشرف تمريض · مستشفى ملوي', 'Nursing supervisor · Mallawi Hospital'), node: 95, fac: 'mal', job: 'nurse', grade: 3, want: 2 },
  { id: 'pharm-head', name: l('رئيس صيدلية · مستشفى المنيا', 'Head pharmacist · Minya Hospital'), node: 55, fac: 'min', job: 'pharm', grade: 3, want: 2 },
  { id: 'unit-head', name: l('مدير وحدة · تونا الجبل', 'Unit manager · Tuna El-Gebel'), node: 86, fac: 'tun', job: 'doctor', grade: 3, want: 2 },
  { id: 'plan-lead', name: l('أخصائي تخطيط أول', 'Senior planning officer'), node: 38, job: 'admin', grade: 3, want: 3 },
]
/** Who could fill it next: same profession, right grade or one below, with every document verified. */
export const nextFor = (s: State, k: (typeof KEY)[number]) => s.staff.filter((e) => e.job === k.job && e.grade >= k.grade - 1).map((e) => { const q = s.quals.filter((x) => x.emp === e.id), trained = s.seats.filter((x) => x.emp === e.id && (x.post ?? 0) >= PASS).length; return { e, trained, ready: e.grade >= k.grade && q.some((x) => x.st === 'ok' && x.kind !== 'licence') && q.every((x) => x.st === 'ok') && trained > 0 } }).sort((a, b) => +b.ready - +a.ready || b.e.grade - a.e.grade)
export const inPost = (s: State, k: (typeof KEY)[number]) => s.staff.filter((e) => { const p = postOf(e); return p.node === k.node && p.fac === k.fac && e.job === k.job }).length

const code = (id: string, n: number) => { let h = 5381; for (const c of `work:${id}`) h = (h * 33 + c.charCodeAt(0)) % 2_176_782_336; return `TM-${h.toString(36).toUpperCase().padStart(6, '0')}-${n}` }

export function hr(s: State, a: { t: string }, now: number): State | null {
  const x = a as HrAction, seq = s.seq + 1
  if (x.t === 'hr' && (x.view === 'team' || x.view === 'board') && !manages(s)) return halt(s, now, empOf(s, s.hr.me).name, no('access', 'هذه الصفحة للمديرين فقط', 'This page is for managers only'))
  if (x.t === 'hr') return { ...s, stop: null, hr: { me: x.me ?? s.hr.me, view: x.view ?? s.hr.view, dept: x.dept ?? s.hr.dept } }
  const dept = nodeOf(s.hr.dept).name, me = x.t === 'qualNew' || x.t === 'hrAsk' ? empOf(s, s.hr.me) : undefined, stopped = (z: Stop, who: L = me?.name ?? dept) => halt(s, now, who, z)
  switch (x.t) {
    case 'qualNew': {
      const title = x.title.trim(), issuer = x.issuer.trim(), num = x.no.trim().toUpperCase()
      if (!title || !issuer || !num) return stopped(no('reason', 'اكتب اسم المؤهل والجهة المانحة ورقم الشهادة', 'Write the title, the issuing body and the document number'))
      const twin = s.quals.find((q) => q.no === num && q.issuer === issuer && q.st !== 'rejected')
      if (twin) return stopped(twin.emp === me!.id ? no('dup', 'هذه الشهادة مسجلة في ملفك بالفعل', 'This document is already in your file') : no('dup', 'رقم هذه الشهادة مسجل لموظف آخر. راجع الرقم، أو تواصل مع الموارد البشرية.', 'This document number is registered to another employee. Check the number or contact human resources.'))
      const q: Qual = { id: `q${seq}`, emp: me!.id, kind: x.kind, title, issuer, no: num, ts: now, due: now + VERIFY_DAYS * DAY, st: 'submitted' }
      return did(s, now, me!.name, `تقديم مؤهل للتحقق: ${title}`, `Qualification submitted: ${say(title).en}`, { quals: [q, ...s.quals] })
    }
    case 'qualOp': {
      const q = s.quals.find((y) => y.id === x.id || (x.id === '@' && y === s.quals[0]))
      if (!q || q.st === 'ok' || q.st === 'rejected') return s
      const e = empOf(s, q.emp)
      if (boss(postOf(e).node) === boss(s.hr.dept) && postOf(e).node === s.hr.dept) return stopped(no('sod', `الموظف يتبع ${dept.ar}، فيتحقق من مؤهله قسم آخر`, `The employee works in ${dept.en}, so another department verifies the document`))
      if (!CHECKERS.includes(s.hr.dept)) return stopped(no('access', 'التحقق من المؤهلات لدى الإدارة المختصة فقط', 'Only the responsible department verifies qualifications'))
      if (x.op === 'start') return q.st === 'submitted' ? did(s, now, dept, `بدء التحقق من مؤهل ${e.name.ar}: ${q.title}`, `Verification started for ${e.name.en}: ${say(q.title).en}`, { quals: swap(s.quals, q.id, { st: 'checking', by: s.hr.dept }) }) : s
      const text = x.text?.trim()
      if (x.op === 'reject') return text ? did(s, now, dept, `رفض مؤهل ${e.name.ar}: ${text}`, `Qualification of ${e.name.en} rejected: ${say(text).en}`, { quals: swap(s.quals, q.id, { st: 'rejected', note: text, by: s.hr.dept }) }) : stopped(no('reason', 'اكتب سبب الرفض ليعرفه الموظف', 'Write the reason so the employee knows it'))
      if (!text) return stopped(no('evidence', 'اكتب رقم خطاب تأكيد الجهة المانحة', 'Write the reference of the issuing body’s confirmation'))
      return did(s, now, dept, `تحقق من مؤهل ${e.name.ar}: ${q.title}، بتأكيد ${q.issuer} رقم ${text}`, `Qualification of ${e.name.en} verified: ${say(q.title).en}, confirmed by ${say(q.issuer).en}, ref ${say(text).en}`, { quals: swap(s.quals, q.id, { st: 'ok', ref: text, by: s.hr.dept }) })
    }
    case 'hrAsk': {
      if (s.asks.some((y) => y.emp === me!.id && y.kind === x.kind && y.qual === x.qual && y.st === 'open')) return stopped(no('dup', 'هذا الطلب مفتوح بالفعل. تابعه في طلباتك.', 'This request is already open. Follow it in your requests.'))
      if (x.kind === 'cert') {
        // Issued straight from the file, with a code anyone can check.
        const c = code(me!.id, s.asks.filter((y) => y.kind === 'cert' && y.emp === me!.id).length + 1)
        return did(s, now, me!.name, `إصدار شهادة عمل ${c}`, `Certificate of employment issued ${c}`, { asks: [{ id: `a${seq}`, emp: me!.id, kind: 'cert', ts: now, due: now, st: 'done', code: c }, ...s.asks] })
      }
      const q = x.qual === '@' ? s.quals.find((y) => y.emp === me!.id) : s.quals.find((y) => y.id === x.qual && y.emp === me!.id)
      if (!q) return stopped(no('evidence', 'اختر المؤهل الذي يستند إليه الطلب', 'Choose the qualification this request rests on'))
      return did(s, now, me!.name, `طلب ${ASKS[x.kind].ar} بمؤهل ${q.title}`, `${ASKS[x.kind].en} requested for ${say(q.title).en}`, { asks: [{ id: `a${seq}`, emp: me!.id, kind: x.kind, qual: q.id, ts: now, due: now + 14 * DAY, st: 'open' }, ...s.asks] })
    }
    case 'hrRule': {
      const y = s.asks.find((z) => z.id === x.id || (x.id === '@' && z === s.asks[0]))
      if (!y || y.st !== 'open') return s
      const e = empOf(s, y.emp), q = s.quals.find((z) => z.id === y.qual), hrName = nodeOf(HR_DEPT).name
      if (!x.ok) return x.note?.trim() ? did(s, now, hrName, `رفض ${ASKS[y.kind].ar} لـ ${e.name.ar}: ${x.note.trim()}`, `${ASKS[y.kind].en} refused for ${e.name.en}: ${x.note.trim()}`, { asks: swap(s.asks, y.id, { st: 'refused', note: x.note.trim() }) }) : stopped(no('reason', 'اكتب سبب الرفض ليعرفه الموظف', 'Write the reason so the employee knows it'), hrName)
      if (q?.st !== 'ok') return stopped(no('qualify', 'المؤهل لم يكتمل التحقق منه. أكمل التحقق، ثم اعتمد الطلب.', 'The qualification is not verified yet. Finish the verification, then approve.'), hrName)
      const st = did(s, now, hrName, `اعتماد ${ASKS[y.kind].ar} لـ ${e.name.ar}`, `${ASKS[y.kind].en} approved for ${e.name.en}`, { asks: swap(s.asks, y.id, { st: 'done' }) })
      return y.kind === 'promo' ? { ...st, staff: swap(st.staff, e.id, { grade: e.grade + 1 }) } : st
    }
    case 'seatNew': {
      const c = s.courses.find((y) => y.id === x.course)!, e = empOf(s, x.emp)
      if (s.seats.some((y) => y.course === c.id && y.emp === e.id)) return stopped(no('dup', 'الموظف مرشح لهذا البرنامج بالفعل', 'The employee is already nominated'))
      if (s.seats.filter((y) => y.course === c.id).length >= c.seats) return stopped(no('limit', 'اكتمل عدد المقاعد. اختر موعدًا آخر.', 'The course is full. Choose another date.'))
      return did(s, now, dept, `ترشيح ${e.name.ar} لبرنامج ${c.name.ar}`, `${e.name.en} nominated for ${c.name.en}`, { seats: [...s.seats, { course: c.id, emp: e.id }] })
    }
    case 'seatHere': case 'seatScore': {
      const c = s.courses.find((y) => y.id === x.course)!, y = s.seats.find((z) => z.course === x.course && z.emp === x.emp), e = empOf(s, x.emp), set = (p: Partial<Seat>) => s.seats.map((z) => (z === y ? { ...z, ...p } : z))
      if (!y) return s
      if (x.t === 'seatHere') return sameDay(c.day, now) ? did(s, now, nodeOf(92).name, `حضور ${e.name.ar} في ${c.name.ar}`, `${e.name.en} attended ${c.name.en}`, { seats: set({ here: now }) }) : stopped(no('evidence', 'الحضور يُسجَّل في يوم التدريب نفسه فقط', 'Attendance is recorded on the day of the course only'), nodeOf(92).name)
      if (!y.here) return stopped(no('evidence', 'سجّل الحضور أولًا، ثم أدخل الدرجات', 'Record attendance first, then enter the scores'), nodeOf(92).name)
      if (![x.pre, x.post].every((n) => Number.isInteger(n) && n >= 0 && n <= 100)) return stopped(no('report', 'الدرجة رقم من صفر إلى 100', 'A score is a number from 0 to 100'), nodeOf(92).name)
      return did(s, now, nodeOf(92).name, `درجات ${e.name.ar} في ${c.name.ar}: ${x.pre} ثم ${x.post}`, `Scores of ${e.name.en} in ${c.name.en}: ${x.pre}, then ${x.post}`, { seats: set({ pre: x.pre, post: x.post }) })
    }
    default: return null
  }
}
/** Where somebody works, in words: post, place and department. */
export const postLine = (s: State, p: Posting): L => { const f = facOf(s, p.fac)?.name, n = nodeOf(p.node).name; return l(`${p.title.ar} · ${f ? `${f.ar} · ` : ''}${n.ar}`, `${p.title.en} · ${f ? `${f.en} · ` : ''}${n.en}`) }

export function seedHr(now: number): HrState {
  const ago = (d: number) => now - d * DAY, p = (node: number, fac: string | undefined, ar: string, en: string, from: number, to?: number): Posting => ({ node, fac, title: l(ar, en), from: ago(from), to: to === undefined ? undefined : ago(to) })
  const e = (id: string, ar: string, en: string, job: Job, grade: number, hired: number, posts: Posting[], aim?: string, notes: Employee['notes'] = []): Employee => ({ id, name: l(ar, en), job, grade, hired: ago(hired), posts, aim, notes })
  const q = (id: string, emp: string, kind: Qual['kind'], title: string, issuer: string, no: string, days: number, st: QualSt, x: Partial<Qual> = {}): Qual => ({ id, emp, kind, title, issuer, no, ts: ago(days), due: ago(days - VERIFY_DAYS), st, ref: st === 'ok' ? `ت-${no}` : undefined, ...x })
  return {
    hr: { me: 'W-02', view: 'me', dept: 109 },
    staff: [
      e('W-01', 'سامح فوزي', 'Sameh Fawzy', 'doctor', 3, 3600, [p(86, 'ash', 'طبيب أسرة', 'Family doctor', 3600, 1400), p(86, 'tun', 'مدير وحدة', 'Unit manager', 1400)], 'unit-head'),
      e('W-02', 'نهى سالم', 'Noha Salem', 'nurse', 2, 2900, [p(95, 'dei', 'ممرضة', 'Nurse', 2900, 1100), p(95, 'mal', 'ممرضة رعاية مركزة', 'Intensive care nurse', 1100)], 'nurse-head', [{ ts: ago(90), text: l('التزام عالٍ في مكافحة العدوى', 'Strong on infection control') }]),
      e('W-03', 'رامي عادل', 'Ramy Adel', 'nurse', 3, 4100, [p(95, 'mal', 'مشرف تمريض', 'Nursing supervisor', 1500)]),
      e('W-04', 'هبة منصور', 'Heba Mansour', 'pharm', 3, 3300, [p(55, 'min', 'صيدلي أول', 'Senior pharmacist', 2000)], 'pharm-head'),
      e('W-05', 'وائل شريف', 'Wael Sherif', 'pharm', 2, 1700, [p(55, 'mal', 'صيدلي', 'Pharmacist', 1700)], 'pharm-head'),
      e('W-06', 'دينا رشاد', 'Dina Rashad', 'doctor', 2, 1300, [p(86, 'del', 'طبيب أسرة', 'Family doctor', 1300)], 'unit-head'),
      e('W-07', 'تامر حلمي', 'Tamer Helmy', 'tech', 2, 2200, [p(58, 'min', 'فني أشعة', 'Radiographer', 2200)]),
      e('W-08', 'منال عبده', 'Manal Abdo', 'admin', 3, 3900, [p(109, undefined, 'أخصائي استحقاقات', 'Entitlements officer', 2100)]),
      e('W-09', 'حازم بدر', 'Hazem Badr', 'admin', 2, 1500, [p(38, undefined, 'أخصائي تخطيط', 'Planning officer', 1500)], 'plan-lead'),
      e('W-10', 'لمياء حسن', 'Lamia Hassan', 'nurse', 3, 3500, [p(95, 'pss', 'مشرفة تمريض', 'Nursing supervisor', 900)], 'nurse-head'),
      e('W-11', 'أيمن زكي', 'Ayman Zaki', 'tech', 1, 700, [p(70, 'mal', 'فني معمل', 'Laboratory technician', 700)]),
      e('W-12', 'سلوى كامل', 'Salwa Kamel', 'admin', 3, 4400, [p(28, undefined, 'مراجع داخلي', 'Internal auditor', 1900)]),
    ],
    quals: [
      q('ql1', 'W-02', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-7781', 2900, 'ok'), q('ql2', 'W-02', 'licence', 'ترخيص مزاولة التمريض', 'نقابة توضيحية', 'L-2201', 700, 'ok', { until: now + 41 * DAY }),
      q('ql3', 'W-10', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-6014', 3500, 'ok'), q('ql4', 'W-10', 'diploma', 'دبلوم إدارة التمريض', 'معهد توضيحي', 'D-118', 400, 'ok'),
      q('ql5', 'W-03', 'degree', 'بكالوريوس تمريض', 'كلية تمريض توضيحية', 'N-5120', 4000, 'ok'), q('ql6', 'W-04', 'degree', 'بكالوريوس صيدلة', 'كلية صيدلة توضيحية', 'P-3310', 3300, 'ok'),
      q('ql7', 'W-05', 'degree', 'بكالوريوس صيدلة', 'كلية صيدلة توضيحية', 'P-4471', 1700, 'ok'), q('ql8', 'W-05', 'licence', 'ترخيص مزاولة الصيدلة', 'نقابة توضيحية', 'L-1904', 900, 'ok', { until: now + 12 * DAY }),
      q('ql9', 'W-01', 'diploma', 'دبلوم طب الأسرة', 'معهد توضيحي', 'D-090', 1500, 'ok'), q('ql10', 'W-06', 'cert', 'شهادة الإنعاش المتقدم', 'مركز توضيحي', 'C-552', 6, 'checking', { by: 109 }),
      q('ql11', 'W-09', 'diploma', 'دبلوم التخطيط الصحي', 'معهد توضيحي', 'D-204', 13, 'submitted'), q('ql12', 'W-06', 'licence', 'ترخيص مزاولة الطب', 'نقابة توضيحية', 'L-1177', 1200, 'ok', { until: now + 500 * DAY }),
    ],
    courses: [
      { id: 'c1', name: l('مكافحة العدوى', 'Infection control'), node: 79, day: ago(40), seats: 20 }, { id: 'c2', name: l('الإنعاش القلبي الرئوي', 'Cardiopulmonary resuscitation'), node: 67, day: now, seats: 6 },
      { id: 'c3', name: l('جودة البيانات', 'Data quality'), node: 99, day: now + 9 * DAY, seats: 15 }, { id: 'c4', name: l('سلامة الدواء', 'Medicine safety'), node: 55, day: ago(20), seats: 12 },
    ],
    seats: [
      { course: 'c1', emp: 'W-02', here: ago(40), pre: 55, post: 88 }, { course: 'c1', emp: 'W-10', here: ago(40), pre: 60, post: 84 }, { course: 'c1', emp: 'W-03', here: ago(40), pre: 38, post: 52 }, { course: 'c1', emp: 'W-01', here: ago(40), pre: 58, post: 79 }, { course: 'c1', emp: 'W-06', here: ago(40), pre: 41, post: 56 },
      { course: 'c4', emp: 'W-04', here: ago(20), pre: 71, post: 92 }, { course: 'c4', emp: 'W-05', here: ago(20), pre: 49, post: 58 }, { course: 'c2', emp: 'W-02' }, { course: 'c2', emp: 'W-06' }, { course: 'c3', emp: 'W-09' },
    ],
    asks: [],
  }
}
