import { l, type L } from './rules'
import { MONEY } from './profile/words'

// Arabic counting: 1 and 2 are said with the noun alone, 3 to 10 take the plural, 11 to 99 the accusative singular.
interface Noun { one: string; two: string; obl: string; few: string; many: string; all: string; en: [string, string] }
/** one | two (subject) | two (after a verb or preposition) | 3 to 10 | 11 to 99 | 100 | English one, many */
const noun = (row: string): Noun => { const [one, two, obl, few, many, all, a, b] = row.split('|').map((x) => x.trim()); return { one, two, obl, few, many, all, en: [a, b] } }
export const NOUNS = {
  person: noun('شخص واحد | شخصان | شخصين | أشخاص | شخصًا | شخص | person | people'),
  row: noun('سطر واحد | سطران | سطرين | أسطر | سطرًا | سطر | row | rows'),
  reading: noun('قراءة واحدة | قراءتان | قراءتين | قراءات | قراءة | قراءة | reading | readings'),
  rep: noun('تكرار واحد | تكراران | تكرارين | تكرارات | تكرارًا | تكرار | rep | reps'),
  blink: noun('رمشة واحدة | رمشتان | رمشتين | رمشات | رمشة | رمشة | blink | blinks'),
  reminder: noun('تذكير واحد | تذكيران | تذكيرين | تذكيرات | تذكيرًا | تذكير | reminder | reminders'),
  right: noun('حق واحد | حقّان | حقّين | حقوق | حقًا | حق | entitlement | entitlements'),
  party: noun('جهة واحدة | جهتان | جهتين | جهات | جهة | جهة | party | parties'),
  procedure: noun('إجراء واحد | إجراءان | إجراءين | إجراءات | إجراءً | إجراء | procedure | procedures'),
  request: noun('معاملة واحدة | معاملتان | معاملتين | معاملات | معاملة | معاملة | request | requests'),
  service: noun('خدمة واحدة | خدمتان | خدمتين | خدمات | خدمة | خدمة | service | services'),
  day: noun('يوم واحد | يومان | يومين | أيام | يومًا | يوم | day | days'),
  dose: noun('جرعة واحدة | جرعتان | جرعتين | جرعات | جرعة | جرعة | dose | doses'),
  minute: noun('دقيقة واحدة | دقيقتان | دقيقتين | دقائق | دقيقة | دقيقة | minute | minutes'),
  step: noun('خطوة واحدة | خطوتان | خطوتين | خطوات | خطوة | خطوة | step | steps'),
  file: noun('ملف واحد | ملفان | ملفين | ملفات | ملفًا | ملف | file | files'),
  attempt: noun('محاولة واحدة | محاولتان | محاولتين | محاولات | محاولة | محاولة | attempt | attempts'),
  control: noun('ضابط واحد | ضابطان | ضابطين | ضوابط | ضابطًا | ضابط | control | controls'),
  visit: noun('زيارة واحدة | زيارتان | زيارتين | زيارات | زيارة | زيارة | visit | visits'),
  kind: noun('نوع واحد | نوعان | نوعين | أنواع | نوعًا | نوع | type | types'),
  facility: noun('منشأة واحدة | منشأتان | منشأتين | منشآت | منشأة | منشأة | facility | facilities'),
  letter: noun('خطاب واحد | خطابان | خطابين | خطابات | خطابًا | خطاب | letter | letters'),
  place: noun('مكان واحد | مكانان | مكانين | أماكن | مكانًا | مكان | place | places'),
  employee: noun('موظف واحد | موظفان | موظفين | موظفين | موظفًا | موظف | employee | employees'),
  leave: noun('يوم إجازة واحد | يوما إجازة | يومي إجازة | أيام إجازة | يوم إجازة | يوم إجازة | day of leave | days of leave'),
  hour: noun('ساعة واحدة | ساعتان | ساعتين | ساعات | ساعة | ساعة | hour | hours'),
  village: noun('قرية واحدة | قريتان | قريتين | قرى | قرية | قرية | village | villages'),
  month: noun('شهر واحد | شهران | شهرين | أشهر | شهرًا | شهر | month | months'),
  year: noun('سنة واحدة | سنتان | سنتين | سنوات | سنة | سنة | year | years'),
  time: noun('مرة واحدة | مرتان | مرتين | مرات | مرة | مرة | time | times'),
  pound: noun(MONEY),
} satisfies Record<string, Noun>
export type NounId = keyof typeof NOUNS

/** A number with its noun. Pass `obl` after a verb or a preposition: "أُرسل تذكيران" but "خلال يومين". */
export function count(n: number, id: NounId, obl = false): L {
  const x = NOUNS[id], r = n % 100, num = n.toLocaleString('en')
  const ar = n === 1 ? x.one : n === 2 ? (obl ? x.obl : x.two) : `${num} ${r >= 3 && r <= 10 ? x.few : r >= 11 ? x.many : x.all}`
  return l(ar, `${num} ${n === 1 ? x.en[0] : x.en[1]}`)
}
