import type { IconName } from '../../Icon'
import { l, type L } from '../../rules'

// What a researcher may ask for, which approvals it needs, and what each dataset can and cannot answer. Every condition is
// proposed until Legal Affairs confirms it, and the screen says so.
const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
const table = (x: string) => x.trim().split('\n').map((r) => r.split('|').map((y) => y.trim()))
export const LABEL = l('بيانات مصطنعة للتدريب، ولا تصلح كنتائج', 'Synthetic data for training. Not valid as results')
export const TO_CONFIRM = l('يحتاج تأكيدًا قانونيًا', 'Needs legal confirmation')

/** id | name | who is in it | who is not | good for | biggest warning | owner | total only */
export interface DataSet { id: string; name: L; has: L; not: L; good: L; warn: L; owner: number; total: boolean; /** Has synthetic rows in the demo. */ rows: boolean }
export const DATASETS: DataSet[] = table(`
visits | الزيارات والتشخيصات/Visits and diagnoses | من زار منشأة/People who visited a facility | من لم يحضر/People who never came | عبء المرض واستخدام الخدمة/Burden of disease and use of services | من لم يحضر لا يظهر/Whoever never came does not appear | 99 | | rows
measure | القياسات والتحاليل/Measurements and tests | من له قراءة أو نتيجة/People with a reading or result | من لم يُقس/People never measured | انضباط الضغط والسكر/Control of blood pressure and diabetes | من يُقاس أكثر هو الأشد مرضًا/Sicker people are measured more | 99 | | rows
drugs | الأدوية والصرف/Medicines and dispensing | من صُرف له دواء من المنصة/People given medicine through the platform | من اشترى من خارجها/People who bought elsewhere | الانتظام وأنماط الوصف/Regular use and prescribing patterns | الصرف ليس تناولًا/Collecting is not taking | 55 | | rows
admit | الدخول والعمليات/Admissions and operations | من دخل مستشفى/People admitted to hospital | العلاج خارج المستشفى/Care outside hospital | المضاعفات والعودة/Complications and return | اختلاف شدة الحالات/Cases differ in severity | 99 | |
birth | الحمل والولادة والطفل/Pregnancy, birth and child | من تابعت أو ولدت في منشأة/Women followed or delivered in a facility | الولادة خارج المنشآت/Births outside facilities | نتائج الأم والمولود/Outcomes for mother and baby | ولادة خارج المنشآت لا تظهر/Births outside facilities are missing | 99 | |
vacc | التطعيم والمبادرات/Vaccination and initiatives | من طُعّم أو فُحص/People vaccinated or screened | من لم يُدعَ/People never invited | التغطية ومن فُقد/Coverage and who was lost | من يتطوع للفحص أكثر اهتمامًا بصحته/Volunteers care more about health | 99 | |
cancer | الأورام/Cancer | من سُجل تشخيصه/People with a registered diagnosis | من لم يصل إلى تشخيص/People never diagnosed | الزمن حتى العلاج والبقاء/Time to treatment and survival | الوفاة خارج المستشفى/Deaths outside hospital | 99 | |
mind | الصحة النفسية/Mental health | أعداد مجمعة/Totals only | السجلات الفردية/Individual records | استخدام الخدمة/Use of services | أعلى حساسية، لذلك مجمّع فقط/Most sensitive, so totals only | 99 | total |
safe | السلامة والعدوى والمقاومة/Safety, infection and resistance | ما أُبلغ عنه/What was reported | ما لم يُبلغ عنه/What was not reported | أنماط المخاطر/Patterns of risk | الإبلاغ ناقص دائمًا/Reporting is always incomplete | 99 | |
voice | الشكاوى والرضا/Complaints and satisfaction | من قيّم أو اشتكى/People who rated or complained | من لم يرد/People who did not answer | تجربة المريض/Patient experience | من يرد يختلف عمن لا يرد/Those who answer differ from others | 99 | |
people | العاملون والمنشآت/Staff and facilities | العاملون بأعدادهم/Staff, as numbers | تقييم الأفراد/Rating of persons | أثر العجز على الخدمة/Effect of shortages on service | لا يُستخدم لتقييم شخص/Never used to rate a person | 27 | total |
cost | المطالبات والتكلفة/Claims and cost | الخدمات المدفوعة/Services that were paid | ما دُفع خارجها/What was paid elsewhere | اقتصاديات الصحة/Health economics | الكود كُتب للدفع لا للبحث/Codes were written for payment | 100 | |
place | البيئة والمياه والطقس/Environment, water and weather | قياسات الأماكن/Readings of places | قياسات الأشخاص/Readings of persons | علاقة البيئة بالمرض/Environment and disease | على مستوى المكان لا الشخص/At the level of place, not person | 99 | total |`).map(([id, n, a, b, g, w, o, tot, rows]) => ({ id, name: two(n), has: two(a), not: two(b), good: two(g), warn: two(w), owner: +o, total: tot === 'total', rows: rows === 'rows' }))

/** The questions that settle which approvals a study needs. */
export type RouteKey = 'fresh' | 'kids' | 'genes' | 'abroad' | 'treat'
export const ROUTE: [RouteKey, L][] = [['fresh', l('جمع بيانات جديدة أو استبيان', 'New data or a survey')], ['kids', l('أشخاص دون 18 سنة', 'People under 18')], ['genes', l('بيانات جينية', 'Genetic data')], ['abroad', l('طرف خارج {country}، ولو للاطلاع', 'Someone outside {country}, even to view')], ['treat', l('تدخل علاجي', 'A treatment is tried')]]
export type Need = 'irb' | 'waive' | 'dpc' | 'council' | 'abroad' | 'stats'
/** Who gives each approval: a body’s post. The statistics agency is outside the platform, so its number is registered. */
export const NEEDS: Record<Need, { name: L; by: string; when: (r: Partial<Record<RouteKey, boolean>>) => boolean }> = {
  irb: { name: l('لجنة أخلاقيات البحث', 'Research ethics committee'), by: 'ethsec@b:ethics', when: () => true },
  waive: { name: l('الموافقة المستنيرة أو الإعفاء منها', 'Informed consent, or a waiver'), by: 'ethsec@b:ethics', when: () => true },
  dpc: { name: l('تصريح حماية البيانات', 'Data protection permit'), by: 'dpreview@b:dpc', when: () => true },
  council: { name: l('المجلس الأعلى لأخلاقيات البحوث', 'Higher council for research ethics'), by: 'bodyhead@b:ethics', when: (r) => !!(r.treat || r.genes || r.abroad) },
  abroad: { name: l('ترخيص نقل أو اطلاع خارج {country}', 'Licence to move or view data abroad'), by: 'dpreview@b:dpc', when: (r) => !!r.abroad },
  stats: { name: l('جهاز الإحصاء، ويُقيّد رقمه هنا', 'Statistics agency, its number registered here'), by: 'dkeeper@n99', when: (r) => !!r.fresh },
}
export const SAFE5: [IconName, L, L][] = [
  ['gov', l('مشروع', 'Project'), l('فائدة واضحة وموافقات سارية', 'A clear benefit and valid approvals')], ['staff', l('أشخاص', 'People'), l('تدريب واتفاقية لكل عضو', 'Training and an agreement for each member')], ['papers', l('بيانات', 'Data'), l('أقل ما يلزم، دون هوية', 'The least needed, with no identity')],
  ['lock', l('مكان', 'Place'), l('لا نسخ ولا تنزيل للصفوف', 'No copy or download of rows')], ['done', l('مخرجات', 'Results'), l('تُفحص قبل أن تخرج', 'Checked before they leave')],
]
/** Three statements each member signs. Only the first answer opens the study. */
export const PLEDGE: L[] = [l('لن أحاول معرفة أي شخص في البيانات', 'I will not try to identify anyone in the data'), l('لن أنسخ البيانات أو أشارك حسابي', 'I will not copy the data or share my account'), l('سأنشر النتيجة حتى لو كانت سلبية', 'I will publish the result, even a negative one')]
/** One meaning for each condition, with a version, so two studies count the same people. */
export const CASES: { id: string; v: number; name: L; is: L }[] = [
  { id: 'bp', v: 2, name: l('مريض ضغط', 'High blood pressure'), is: l('تشخيص مسجل مرتين، أو دواء ضغط صُرف مرتين', 'Two recorded diagnoses, or medicine collected twice') },
  { id: 'dm', v: 1, name: l('مريض سكر', 'Diabetes'), is: l('تشخيص مسجل مرتين، أو دواء سكر صُرف مرتين', 'Two recorded diagnoses, or medicine collected twice') },
  { id: 'reg', v: 1, name: l('منتظم في الصرف', 'Regular collection'), is: l('صرف 80% من الأيام المقررة أو أكثر', 'Collected for 80% of the planned days or more') },
]
export const CODES: [L, string][] = [[l('التشخيص', 'Diagnosis'), 'ICD'], [l('التحليل', 'Laboratory test'), 'LOINC'], [l('الدواء', 'Medicine'), 'ATC'], [l('التبادل', 'Exchange'), 'HL7 FHIR'], [l('نموذج البحث', 'Research model'), 'OMOP']]
export const FITS: [L, L][] = [
  [l('كم، وأين، ومتى يتغير؟', 'How many, where, and when does it change?'), l('أي الدواءين أفضل؟ دون تصميم يعالج اختلاف المرضى', 'Which medicine is better, with no design for patient differences')],
  [l('من ينقطع عن المتابعة، وبعد أي حدث؟', 'Who stops follow-up, and after what event?'), l('لماذا ينقطع؟ يحتاج إلى مقابلات', 'Why do they stop? It needs interviews')],
  [l('هل تغير الرقم بعد قرار، بمجموعة مقارنة؟', 'Did it change after a decision, against a comparison group?'), l('القرار هو السبب، من رقم قبل ورقم بعد', 'The decision is the cause, from one before and after')],
  [l('ما الفرق بين مكانين بعد توحيد العمر؟', 'How do two places differ at equal ages?'), l('ترتيب المستشفيات من الأفضل إلى الأسوأ', 'Ranking hospitals from best to worst')],
]
/** Questions the departments would like answered. A postgraduate student may start from any of them. */
export const ASKED: { id: string; dep: number; q: L }[] = [
  { id: 'q1', dep: 87, q: l('ما الذي يعيد مريض الضغط بعد انقطاعه؟', 'What brings back a blood pressure patient who stopped?') }, { id: 'q2', dep: 55, q: l('أي أدوية تتأخر عن موعد صرفها أكثر؟', 'Which medicines are collected late most often?') },
  { id: 'q3', dep: 99, q: l('أين ينقص تسجيل القياسات، ومتى؟', 'Where and when are measurements left unrecorded?') }, { id: 'q4', dep: 112, q: l('هل يصل النظام الغذائي إلى من يحتاج إليه؟', 'Does the diet plan reach those who need it?') },
]
