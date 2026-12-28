import { SAMPLE_GOVS } from '../../places'
import { l, type L } from '../../rules'

// Invented people for learning a method. Every row comes from one fixed number, so two people get the same table.
// Nothing here may be shown as a result about patients, and the screen says so beside every table.
export const SIZE = 2000
export interface Row { n: number; sex: 'f' | 'm'; age: number; gov: string; ds: string; job: 'desk' | 'field' | 'home'; cond: 'bp' | 'both'; drug: 'one' | 'two' | 'three'; reg: 'yes' | 'no'; smoke: 'yes' | 'no'; sys: number; visits: number }
/** People who chose, before today, that their data is not used in research. */
export const SAID_NO = Array.from({ length: SIZE / 50 }, (_, i) => i * 50 + 7)
/** Demo patients stand for one row each, so their choice can be seen in the next copy. */
export const rowOf = (pid: string) => { let h = 0; for (const c of pid) h = (h * 31 + c.charCodeAt(0)) % (SIZE / 50); return h * 50 + 11 }
let made: Row[] | null = null
export function cohort(): Row[] {
  if (made) return made
  let h = 20260117
  const at = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296 }, bell = () => (at() + at() + at() + at() + at() + at() - 3) * 1.4, govs = SAMPLE_GOVS.map((g) => g.id)
  let old = 0
  made = Array.from({ length: SIZE }, (_, n) => {
    const aged = n % 77 === 0, k = aged ? old++ : 0, g = govs[at() < 0.55 ? 0 : 1] ?? govs[0], age = aged ? 80 + (k % 6) : 30 + Math.floor(Math.sqrt(at()) * 50), drug = at() < 0.5 ? 'one' as const : at() < 0.75 ? 'two' as const : 'three' as const
    const u = at(), reg = (aged ? [3, 9, 14, 20].includes(k) : u < 0.24 + (drug === 'three' ? 0.18 : drug === 'two' ? 0.06 : 0)) ? 'no' as const : 'yes' as const
    return { n, sex: aged ? (k % 2 ? 'f' : 'm') : at() < 0.54 ? 'f' : 'm', age, gov: g, ds: `${g}-${at() < 0.5 ? 1 : 2}`, job: at() < 0.3 ? 'desk' : at() < 0.6 ? 'field' : 'home', cond: at() < 0.35 ? 'both' : 'bp', drug, reg, smoke: at() < 0.22 ? 'yes' : 'no', sys: Math.round(133 + (age - 55) * 0.2 + (reg === 'no' ? 9 : 0) + (drug === 'three' ? 5 : 0) + bell() * 9), visits: Math.max(1, Math.round(5 + (reg === 'yes' ? 1.5 : -1) + bell() * 2)) }
  })
  return made
}
/** A reminder tried in one health district, and the same months in one that had none. Shares of regular collection. */
export const TRIAL = { n: [620, 610], before: [406, 402], after: [484, 414] } as const

/** What a new study starts with in the demo, so nobody types a page to see the journey. */
export const TRY = {
  title: 'انتظام صرف دواء الضغط وعلاقته بالقراءة', q: 'هل يرتبط انتظام صرف دواء الضغط بقراءة أقل؟', design: 'دراسة رصدية لسجلات موجودة', group: 'المنتظمون في الصرف أمام غير المنتظمين', plan: 'مقارنة متوسط القراءة بين المجموعتين بمدى ثقة 95%', bias: 'الصرف ليس تناولًا، ومن يُقاس أكثر قد يكون أشد مرضًا',
  fund: 'تمويل ذاتي', why: 'لازم للإجابة عن السؤال', plain: 'من يصرف دواء الضغط بانتظام كانت قراءته أقل في هذه البيانات المصطنعة.', advice: 'تجربة رسالة تذكير بموعد الصرف في إدارة صحية واحدة',
}
export const SEEDS: { id: string; title: L; org: L; fund: L; dep: number; st: 'closed' | 'refused' | 'open' | 'done'; ago: number; plain?: L; why?: L; reply?: L }[] = [
  { id: 'ST-01', title: l('أسباب انقطاع مرضى السكر عن المتابعة', 'Why people with diabetes stop follow-up'), org: l('جامعة توضيحية', 'A sample university'), fund: l('منحة جامعية', 'University grant'), dep: 87, st: 'done', ago: 90, plain: l('الانقطاع يزيد بعد تغيير مكان المتابعة.', 'More people stop after their clinic changes.'), reply: l('نأخذ به: يُحجز أول موعد في المكان الجديد قبل النقل', 'Adopted: the first new visit is booked before the move') },
  { id: 'ST-02', title: l('ترتيب المستشفيات من الأفضل إلى الأسوأ', 'Ranking hospitals from best to worst'), org: l('جهة بحثية توضيحية', 'A sample research body'), fund: l('غير معلن', 'Not stated'), dep: 1, st: 'refused', ago: 60, why: l('البيانات لا تصلح للترتيب، لاختلاف شدة الحالات', 'The data cannot rank hospitals, as cases differ in severity') },
  { id: 'ST-03', title: l('زمن الانتظار في العيادات المسائية', 'Waiting times in evening clinics'), org: l('جامعة توضيحية', 'A sample university'), fund: l('تمويل ذاتي', 'Self-funded'), dep: 1, st: 'closed', ago: 400 },
  { id: 'ST-04', title: l('التدخين وانتظام العلاج', 'Smoking and regular treatment'), org: l('جامعة توضيحية', 'A sample university'), fund: l('تمويل ذاتي', 'Self-funded'), dep: 87, st: 'open', ago: 370 },
]
