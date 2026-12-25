import type { SiteKind } from '../sample/sites'
import { l, type L } from '../../rules'

// Limits and periods of licensing, inspection and accreditation. A number that a text gives carries its article.
// The others are proposed, and the settings card says so.
export const YEAR = 365
/** Beds allowed for each kind: at least, at most. */
export const BEDS: Partial<Record<SiteKind, [number, number]>> = { clinic: [0, 3], special: [0, 5], center: [0, 25], hospital: [15, 1000] }
export const FIX_DAYS = 30, INSPECT_DAYS = 365, MANAGER_DAYS = 14, ACC_YEARS = 3, REG_YEARS = 4, PRELIM_YEARS = 1, APPEAL_DAYS = 90, FUND_DAYS = 365, WAIT_DAYS = 15
const A = (n: string) => l(`مادة ${n}`, `Article ${n}`), P = l('مقترح', 'Proposed')
export const PERIODS: { name: L; days?: number; value?: L; src: L }[] = [
  { name: l('المرور الدوري على المنشأة', 'Routine inspection'), days: INSPECT_DAYS, src: A('11') },
  { name: l('أقصى مهلة لإزالة المخالفة', 'Longest time to fix a violation'), days: FIX_DAYS, src: A('11') },
  { name: l('الإخطار بتغيير المدير', 'Notice of a new manager'), days: MANAGER_DAYS, src: A('3') },
  { name: l('أسرّة العيادة: 3، والتخصصية: 5، والمركز: 25', 'Beds: clinic 3, specialised clinic 5, centre 25'), src: A('1') },
  { name: l('المستشفى الخاص: 15 سريرًا على الأقل', 'Private hospital: at least 15 beds'), src: A('1') },
  { name: l('شهادة الاعتماد: 3 سنوات', 'Accreditation certificate: 3 years'), src: A('30') },
  { name: l('التسجيل للعمل بالنظام: 4 سنوات', 'Registration to work in the system: 4 years'), src: A('28') },
  { name: l('البت في تظلم الاعتماد', 'Deciding an accreditation appeal'), days: APPEAL_DAYS, src: A('33') },
  { name: l('الاعتماد المبدئي: سنة', 'Provisional accreditation: one year'), src: P },
  { name: l('شهادة الصندوق: سنة', 'Fund certificate: one year'), src: P },
  { name: l('انتظار التظلم قبل نشر المخالفة', 'Wait for an appeal before publishing a violation'), days: WAIT_DAYS, src: P },
]
export interface Item { id: string; name: L; grave?: boolean; only?: SiteKind[] }
/** What the inspector looks at. Sample items, until the official lists are entered in the settings. */
export const ITEMS: Item[] = [
  { id: 'licence', name: l('الترخيص معلّق في مكان ظاهر', 'The licence is on display') },
  { id: 'manager', name: l('المدير المسئول موجود ومرخص', 'The responsible manager is present and licensed'), grave: true },
  { id: 'steril', name: l('سجل التعقيم مكتمل', 'The sterilisation record is complete'), grave: true },
  { id: 'waste', name: l('النفايات الخطرة مفصولة', 'Hazardous waste is separated') },
  { id: 'fire', name: l('مخارج الطوارئ مفتوحة', 'Emergency exits are clear'), grave: true },
  { id: 'prices', name: l('قائمة الأسعار معلنة', 'The price list is on display') },
  { id: 'theatre', name: l('غرف العمليات والإفاقة مجهزة', 'Theatres and recovery are equipped'), grave: true, only: ['hospital', 'center'] },
  { id: 'dose', name: l('العاملون يحملون مقياس الإشعاع', 'Staff carry radiation badges'), grave: true, only: ['rad'] },
  { id: 'cold', name: l('ثلاجة الأدوية في المدى الصحيح', 'The medicine fridge is in range'), grave: true, only: ['pharmacy'] },
  { id: 'quality', name: l('ضبط جودة الأجهزة مسجل', 'Device quality control is recorded'), only: ['lab'] },
]
export const itemsFor = (k?: SiteKind) => ITEMS.filter((x) => !x.only || (k && x.only.includes(k)))
/** Assessors of the accreditation body, and the facilities each one has trained or has an interest in. */
export const ASSESSORS: { id: string; name: L; tied: string[] }[] = [
  { id: 'as1', name: l('د. شيرين فؤاد (توضيحي)', 'Dr. Shereen Fouad (sample)'), tied: ['tun', 'pv1'] },
  { id: 'as2', name: l('د. مدحت سليم (توضيحي)', 'Dr. Medhat Selim (sample)'), tied: ['mal'] },
  { id: 'as3', name: l('د. نهلة عزت (توضيحي)', 'Dr. Nahla Ezzat (sample)'), tied: [] },
]
