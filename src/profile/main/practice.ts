import { l, type L } from '../../rules'

// Rules of the practice licence. A number from a text carries its source, and the others are proposed.
export const RENEW_YEARS = 5, POINTS_FROM = Date.UTC(2021, 0, 1), WARN_AT = [180, 60, 15], PASS_HOURS = 24
/** Points asked for at renewal, by the year it falls in. The last one stays. */
export const POINTS_BY: [number, number][] = [[2026, 50], [2027, 100], [2028, 150], [2029, 200], [2030, 250]]
export const PRAC_RULES: { name: L; src: L }[] = [
  { name: l('الترخيص يُجدد كل 5 سنوات من تاريخ القيد', 'The licence is renewed every 5 years from registration'), src: l('مادة 3', 'Article 3') },
  { name: l('50 نقطة تطوير للطبيب في 2026، وتزيد سنويًا حتى 250 في 2030', '50 points for physicians in 2026, rising yearly to 250 in 2030'), src: l('قرار 280/2026', 'Decision 280/2026') },
  { name: l('التنبيه قبل الانتهاء: 180 و60 و15 يومًا', 'Warnings before expiry: 180, 60 and 15 days'), src: l('مقترح', 'Proposed') },
  { name: l('استثناء الطوارئ: 24 ساعة بسبب مكتوب', 'Emergency exception: 24 hours with a written reason'), src: l('مقترح', 'Proposed') },
]
/** Activities. Points count only when an approved provider ran it, and only once for each person. */
export const ACTS_CPD: { id: string; name: L; n: number; ok: boolean }[] = [
  { id: 'cpr26', name: l('يوم الإنعاش القلبي 2026', 'Resuscitation day 2026'), n: 20, ok: true },
  { id: 'inf26', name: l('برنامج مكافحة العدوى 2026', 'Infection control programme 2026'), n: 40, ok: true },
  { id: 'saf26', name: l('مؤتمر سلامة المرضى 2026', 'Patient safety conference 2026'), n: 60, ok: true },
  { id: 'web26', name: l('ندوة لجهة غير معتمدة', 'Webinar by a provider not approved'), n: 10, ok: false },
]
/** Places approved for specialty training. */
export const TRAIN_AT: string[] = ['mal', 'a']
