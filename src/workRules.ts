import { chartOf } from './platform'
import { DAY, no } from './kit'
import { mayWork, pracOf } from './practice'
import { WORK_LIMITS } from './profile/main/clinical'
import { RULES_AT } from './work'
import type { Tx } from './flow'
import type { State } from './state'

// The refusals that depend on the record and not only on the form. The limits themselves are in the clinical file, for a committee to approve.
const past = (d: string | number | undefined, now: number) => !!d && Date.parse(String(d)) + DAY <= now
const plain = (x: string) => x.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/(^|\s)(ال|وال|بال)/g, '$1')
/** Meals are matched with every allergy on the patient's record. */
function allergyIn(s: State, x: Tx, has: string) {
  const a = x.pid ? chartOf(s, x.pid).allergies.find((y) => plain(has).includes(plain(y.name.ar)) || has.toLowerCase().includes(y.name.en.toLowerCase())) : undefined
  return a ? no('allergy', `الوجبة تحتوي على ما يسبب حساسية للمريض: ${a.name.ar}`, `The meal contains what the patient is allergic to: ${a.name.en}`) : null
}
export function setRules(): void {
  for (const k of ['diet2.0', 'm44.1']) RULES_AT.set(k, (s, x, d) => allergyIn(s, x, String(d.has ?? '')))
  RULES_AT.set('iv1.1', (_s, _x, d, _c, now) => (past(d.exp, now) ? no('checklist', 'مكوّن منتهي الصلاحية. لا يبدأ التحضير', 'An ingredient has expired. Preparation cannot start') : null))
  RULES_AT.set('iv1.5', (_s, _x, d, _c, now) => (past(d.use, now) ? no('checklist', 'انتهت صلاحية المحلول. أعده إلى الصيدلية', 'This mixture has expired. Return it to the pharmacy') : null))
  RULES_AT.set('on2.1', (_s, _x, d, _c, now) => (Date.parse(String(d.lab)) < now - WORK_LIMITS.chemoLab * DAY || !d.lab ? no('checklist', `التحليل أقدم من ${WORK_LIMITS.chemoLab} أيام. اطلب تحليلًا جديدًا قبل الدورة`, `The blood test is older than ${WORK_LIMITS.chemoLab} days. Order a new one before the cycle`) : null))
  RULES_AT.set('on2.5', (_s, _x, d, _c, now) => (past(d.use, now) ? no('checklist', 'انتهت صلاحية التحضير. أوقف الجلسة', 'This preparation has expired. Stop the session') : null))
  // A small group can be recognised even without names.
  RULES_AT.set('w99_3.1', (_s, _x, d) => (+(d.min ?? 0) < 10 ? no('checklist', 'أصغر مجموعة أقل من 10. ادمجها مع غيرها قبل التسليم', 'The smallest group is under 10. Join it with another before handing over') : null))
  RULES_AT.set('e5.0', (s, _x, d, _c, now) => { const p = pracOf(s, String(d.with)); return p && !mayWork(p, now) ? no('licvalid', 'ترخيص الزميل البديل غير سارٍ', 'The colleague’s licence is not valid') : null })
}
