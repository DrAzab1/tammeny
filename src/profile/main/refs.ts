import { l, type L } from '../../rules'
import { PROFILE } from '../id'

// References to open before any clinical figure is approved. A chapter is named; no dose number is copied from it.
const main = PROFILE === 'main'
export const REFS: { name: L; note: L; url?: string }[] = !main ? [] : [
  { name: l('الدليل الوطني للأدوية، هيئة الدواء', 'National formulary, the medicines authority'), note: l('قُرئت العناوين والمقدمات فقط', 'Only titles and introductions were read'), url: 'https://www.edaegypt.gov.eg' },
  { name: l('جدول التطعيمات، منشور في الصحافة، يناير 2025', 'Vaccination schedule, from the press, January 2025'), note: l('يُراجع على جدول الوزارة الحالي', 'To be checked against the current schedule') },
  { name: l('الصيدلة الإكلينيكية: القرار الوزاري 391 لسنة 2012', 'Clinical pharmacy: ministerial decision 391 of 2012'), note: l('لم يُقرأ نص المواد', 'The articles were not read'), url: 'https://manshurat.org/node/8316' },
  { name: l('التركيبات الصيدلية: قرار هيئة الدواء 868 لسنة 2025', 'Compounding: medicines authority decision 868 of 2025'), note: l('لم يُقرأ الدليل الملحق', 'The attached guide was not read'), url: 'https://www.edaegypt.gov.eg/media/qkmfvc4y/868-2025-en.pdf' },
  { name: l('معايير اعتماد المستشفيات، دليل 2025', 'Hospital accreditation standards, 2025 guide'), note: l('يُربط كل مؤشر بفصله عند المراجعة', 'Each measure is tied to its chapter at review'), url: 'https://gahar.gov.eg/upload/gahar-handbook-for-hospitals-accreditation-standards-2025---v2.pdf' },
  { name: l('وثائق المجلس الأعلى لأخلاقيات البحوث', 'Documents of the supreme council for research ethics'), note: l('قائمة مستندات البحث، 11/2024', 'The list of study documents, 11/2024'), url: 'https://www.edaegypt.gov.eg/media/d5dnwg0n/3-sccre-documents-and-checklist-11-2024.pdf' },
]
const BUG = l('مضادات الميكروبات 2023', 'Antimicrobials 2023'), HEART = l('القلب 2024', 'Cardiology 2024'), GLAND = l('الغدد 2024', 'Endocrine 2024'), BLOOD = l('الدم 2025', 'Haematology 2025'), LUNG = l('التنفسي 2026', 'Respiratory 2026')
export const CHAPTER: Record<string, L> = !main ? {} : { amox: BUG, ceftriaxone: BUG, metronidazole: BUG, losartan: HEART, amlodipine: HEART, bisoprolol: HEART, furosemide: HEART, metformin: GLAND, insulin: GLAND, warfarin: BLOOD, heparin: BLOOD, ferrous: BLOOD, salbutamol: LUNG }

/** The job grade of a unit, from its number in the approved structure. */
export function gradeOf(place: string): L | null {
  const n = main && /^n\d+$/.test(place) ? +place.slice(1) : 0
  return !n ? null : n <= 5 ? l('الممتاز', 'Excellent') : n <= 27 ? l('العالي', 'High') : n <= 110 ? l('مدير عام', 'Director general') : l('الأول (أ)', 'First (A)')
}
