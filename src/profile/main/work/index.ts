import { l, type L } from '../../../rules'
import { CARE, SPECIALTIES as SP } from './care'
import { DEPT } from './dept'
import { MORE } from './more'

// Choices that several forms share.
const S = (x: string): [string, L][] => x.trim().split('\n').map((r) => { const [k, ar, en] = r.split('|').map((y) => y.trim()); return [k, l(ar, en)] })
export const SETS: Record<string, [string, L][]> = {
  /** Filled from the professional register when the form opens. */ PRACS: [],
  SEX: S('f|أنثى|Female\nm|ذكر|Male'), YES: S('yes|نعم|Yes\nno|لا|No'), RISK: S('low|منخفض|Low\nmid|متوسط|Medium\nhigh|مرتفع|High'), RES: S('ok|مطابقة|Within limits\nbad|غير مطابقة|Outside limits'),
  DEC: S('ok|موافقة|Approved\nno|رفض بسبب|Refused with a reason\nlater|تأجيل|Postponed'), TEND: S('renew|تجديد|Renew\ntender|طرح جديد|New tender'),
  LATE: S('home|رعاية منزلية غير جاهزة|Home care not ready\nplace|ينتظر مكانًا آخر|Waiting for another place\ntest|ينتظر تحليلًا أو تقريرًا|Waiting for a test or report'),
  BED: S('full|لا يوجد سرير|No free bed\nstaff|عجز تمريض|Nursing shortage\nother|تخصص غير متوفر|Specialty not available'), BLOOD: S('Oneg|O سالب|O negative\nOpos|O موجب|O positive\nAneg|A سالب|A negative\nBneg|B سالب|B negative\nABneg|AB سالب|AB negative'),
  ABLE: S('none|لا يستطيع|Cannot\nhelp|بمساعدة|With help\nalone|وحده|Alone'), AIR: S('heat|موجة حر|Heat wave\nair|تلوث هواء|Air pollution\ncold|موجة برد|Cold wave'),
  PORT: S('ok|سماح بمتابعة|Allowed with follow-up\nrefer|إحالة لمستشفى|Sent to a hospital'), CURE: S('cured|اكتمل العلاج|Treatment completed\nstop|انقطع|Stopped\nmove|انتقل|Moved'),
  DELAY: S('ask|تأخر طلب الرعاية|Late in seeking care\nreach|تأخر الوصول|Late arrival\ncare|تأخر العلاج|Late treatment'), LEAVE: S('side|عرض جانبي|A side effect\nfar|بُعد المكان|Distance\ntime|موعد غير مناسب|Unsuitable time'),
  CALL: S('bed|سرير رعاية أو حضّانة|Critical care or incubator bed\namb|إسعاف|Ambulance\nmind|دعم نفسي|Mental health support\ndrug|سؤال عن دواء|A question on medicine\nbook|موعد أو خدمة|Appointment or service\ncomp|شكوى|Complaint'),
  DESK: S('beds|غرفة الأسرّة|Bed room\namb|غرفة الإسعاف|Ambulance room\nmind|فريق الدعم النفسي|Mental health team\npharm|معلومات الدواء|Medicine information\nunit|الوحدة الأقرب|Nearest unit\ncomp|خدمة المواطنين|Citizen service'),
  LVL: S('0|لا يوجد|None\n1|بسيط|Mild\n2|متوسط|Moderate\n3|شديد|Severe'), WAY: S('mouth|بالفم|By mouth\nsupp|مكمل غذائي|Supplement\ntube|بالأنبوب|By tube\nvein|بالوريد|By vein'),
  FOOD: S('ok|سليم|Safe\nstop|إيقاف وسحب|Stop and withdraw'), MOVE: S('in|الدخول|Admission\nmove|النقل|Transfer\nout|الخروج|Discharge'), ANTI: S('keep|استمرار|Continue\nswap|تغيير حسب المزرعة|Change by culture\nstop|إيقاف|Stop'), REUSE: S('use|يُعاد استخدامه|Reuse\nend|إتلاف|Destroy'),
  LEFT: S('home|خروج|Went home\nin|دخول المستشفى|Admitted\nown|مغادرة ضد النصيحة|Left against advice'), STAY: S('stay|يبقى|Stay\nout|ينتقل للقسم|Move to the ward'), CANCEL: S('fit|حالة المريض|Patient’s condition\nroom|غرفة أو جهاز|Room or device\nblood|دم غير جاهز|Blood not ready'),
  TUBE: S('red|حمراء|Red\nlav|بنفسجية|Lavender\nblue|زرقاء|Blue'), ISO: S('touch|تلامس|Contact\ndrop|رذاذ|Droplet\nair|هواء|Airborne'),
  GO: S('go|ابدأ|Start\nwait|أجّل|Postpone\nchange|عدّل|Change'), DOCANS: S('yes|قبل الطبيب|Accepted by the doctor\nno|لم يقبل بسبب|Not accepted, with a reason'), LINE: S('central|خط مركزي|Central line\nside|خط طرفي|Peripheral line'),
  SCHOOL: S('nursery|حضانة|Nursery\nschool|مدرسة|School\ncamp|رحلة أو نشاط|Trip or activity'), GUARD: S('parent|أحد الوالدين|A parent\nfoster|كفيل|A foster family\nhome|دار رعاية|A care home\ncourt|بقرار محكمة|By court order'),
  THER: S('talk|تخاطب|Speech therapy\nmove|علاج طبيعي|Physiotherapy\nmind|دعم سلوكي|Behaviour support\nwait|متابعة فقط|Follow-up only'), CHRON: S('thy|الغدة|Thyroid\nepi|الصرع|Epilepsy\nrheu|الروماتيزم|Rheumatic illness\nother|مرض آخر|Another illness'),
  WOMEN: S('exam|كشف سريري|Clinical examination\nmammo|أشعة الثدي|Mammogram\npap|مسحة عنق الرحم|Cervical smear'), INJ: S('burn|حرق|Burn\nbroken|كسر|Fracture\ncut|جرح|Wound\nother|إصابة أخرى|Another injury'),
  CAUSE: S('ill|مرض معروف|Known illness\nsudden|وفاة مفاجئة|Sudden death\nacc|حادث|Accident\nunk|غير معروف|Unknown'), LANG: S('sign|لغة إشارة|Sign language\nen|إنجليزية|English\nfr|فرنسية|French\nother|لغة أخرى|Another language'), LANG2: S('en|إنجليزية|English\nfr|فرنسية|French\nother|لغة أخرى|Another language'),
  FAITH: S('imam|إمام|An imam\npriest|قسيس|A priest\nlisten|شخص يستمع|Someone to listen'), NURSE: S('wound|غيار جرح|Dressing\nshot|حقن|Injections\ntube|متابعة قسطرة|Catheter care\ncare|رعاية يومية|Daily care'), HOMEDEV: S('oxy|جهاز أكسجين|Oxygen device\nbed|سرير طبي|Hospital bed\nchair|كرسي متحرك|Wheelchair\nair|مرتبة هوائية|Air mattress'),
  PAYER: S('priv|التأمين الخاص|Private insurance\npub|التأمين العام|Public insurance'), REACH: S('call|مكالمة|A call\nkin|قريب موثوق|A trusted relative\nbig|ورق بخط كبير|Large print\nsign|لغة إشارة|Sign language\nread|قراءة صوتية|Read aloud'),
}
/** A department’s register and who it works with. */
export const DESKS: Record<number, { rec: L; near: number[] }> = {}
const rows: string[] = []
let own = 0, k = 0
const two = (x: string) => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
for (const r of DEPT.trim().split('\n')) {
  if (r.startsWith('+')) { rows.push(`w${own}_${++k} | ${own}.${k} |${r.slice(1)}${r.split('|').length > 3 ? ' ' : ' | '}own:${own}`); continue }
  const [n, rec, near] = r.split('|').map((x) => x.trim())
  own = +n; k = 0
  DESKS[own] = { rec: two(rec), near: near.split(' ').map(Number) }
}
/** id | number | name | steps | example | options */
export const WORK_TEXT: { kind: 'dept' | 'care' | 'more'; text: string }[] = [{ kind: 'dept', text: rows.join('\n') }, { kind: 'care', text: CARE }, { kind: 'more', text: MORE }]

export const SPECIALTIES: Record<string, L> = Object.fromEntries(SP.trim().split('\n').map((r) => { const [k, n] = r.split('|').map((y) => y.trim()); return [k, two(n)] }))
