import { l, type L } from '../../rules'

// Medical liability and the ambulance. The report period runs from the day of the complaint.
export const REPORT_DAYS = 30, ANSWER_DAYS = 15
/** Committees and the facilities their members are linked to. Invented. */
export const PANELS: { id: string; name: L; tied: string[] }[] = [
  { id: 'c1', name: l('اللجنة الفرعية الأولى', 'First subcommittee'), tied: ['mal', 'pv1'] },
  { id: 'c2', name: l('اللجنة الفرعية الثانية', 'Second subcommittee'), tied: ['pss', 'psu'] },
  { id: 'c3', name: l('اللجنة الفرعية الثالثة', 'Third subcommittee'), tied: [] },
]
export const RESULTS: [string, L][] = [['error', l('خطأ طبي', 'Medical error')], ['risk', l('مضاعفة معروفة، ولا خطأ', 'A known complication, no error')], ['gross', l('خطأ جسيم، ويُحال', 'Gross error, referred on')]]
export const CAUSES: [string, L][] = [['late', l('تأخر في التشخيص', 'Late diagnosis')], ['drug', l('خطأ في الدواء', 'Medicine error')], ['hand', l('ضعف في التسليم بين الفرق', 'Weak handover between teams')], ['consent', l('شرح غير كافٍ قبل الإجراء', 'Not enough explanation before a procedure')]]
export const CARS: { id: string; dist: string; name: L }[] = [
  { id: 'A-11', dist: 'a1', name: l('سيارة 11', 'Car 11') }, { id: 'A-12', dist: 'a2', name: l('سيارة 12', 'Car 12') }, { id: 'A-13', dist: 'a3', name: l('سيارة 13', 'Car 13') }, { id: 'B-21', dist: 'b1', name: l('سيارة 21', 'Car 21') }, { id: 'B-22', dist: 'b2', name: l('سيارة 22', 'Car 22') },
]
export const LIAB_RULES: { name: L; src: L }[] = [
  { name: l('التقرير المسبب خلال 30 يومًا من الشكوى', 'A reasoned report within 30 days of the complaint'), src: l('مادة 14، قانون 13/2025', 'Article 14, Law 13/2025') },
  { name: l('سرية الشكوى، وتنحي من له صلة', 'The complaint is confidential, and linked members step aside'), src: l('مادة 16', 'Article 16') },
  { name: l('التسوية بموافقة الطرفين المكتوبة', 'Settlement needs both written consents'), src: l('مادة 15', 'Article 15') },
]
