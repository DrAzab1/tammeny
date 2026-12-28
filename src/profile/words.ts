import { pick } from './id'

// Local words, in both languages. A text writes {leader} and gets the word of this profile.
// `.a` is the bare word, `.to` and `.by` are the forms after the prepositions li- and bi-.
type Words = Record<string, [ar: string, en: string]>
const main: Words = {
  leader: ['الوزير', 'the Minister'], Leader: ['', 'The Minister'], 'leader.a': ['وزير', 'Minister'], 'leader.to': ['للوزير', ''], 'leader.by': ['بالوزير', ''],
  ministry: ['الوزارة', 'the Ministry'], Ministry: ['', 'The Ministry'], 'ministry.a': ['وزارة', 'Ministry'], 'ministry.to': ['للوزارة', ''], 'ministry.by': ['بالوزارة', ''], decree: ['قرار وزاري', 'Ministerial decision'],
  governorate: ['المحافظة', 'governorate'], Governorate: ['', 'Governorate'], 'governorate.a': ['محافظة', ''], 'governorate.to': ['للمحافظة', ''], 'governorate.by': ['بالمحافظة', ''], governorates: ['المحافظات', 'governorates'], Governorates: ['', 'Governorates'], 'governorates.a': ['محافظات', ''], 'governorates.by': ['بالمحافظات', ''], 'governorates2.a': ['محافظتين', ''],
  directorate: ['المديرية', 'directorate'], Directorate: ['', 'Directorate'], 'directorate.a': ['مديرية', ''], 'directorate.to': ['للمديرية', ''], 'directorate.by': ['بالمديرية', ''], directorates: ['المديريات', 'directorates'], Directorates: ['', 'Directorates'], 'directorates.a': ['مديريات', ''], 'directorates2.a': ['مديريتين', ''],
  governor: ['المحافظ', 'the Governor'], Governor: ['', 'The Governor'],
  sector: ['القطاع', 'sector'], Sector: ['', 'Sector'], 'sector.a': ['قطاع', ''], 'sector.to': ['للقطاع', ''], 'sector.by': ['بالقطاع', ''], sectors: ['القطاعات', 'sectors'], Sectors: ['', 'Sectors'], 'sectors.a': ['قطاعات', ''],
  'money.a': ['جنيه', ''], money: ['الجنيه', ''], 'money.by': ['بالجنيه', ''], cur: ['ج.م', 'EGP'], pound: ['', 'pound'], pounds: ['', 'pounds'],
  country: ['مصر', 'Egypt'], ambulance: ['123', '123'], dialect: ['باللهجة المصرية', 'in Egyptian Arabic'], restday: ['الجمعة', 'Friday'],
  zone: ['المنطقة الطبية', 'Medical zone'], district: ['الإدارة الصحية', 'Health district'],
  'body.drug': ['هيئة الدواء المصرية', 'Egyptian Drug Authority'], 'body.ins': ['هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority'], 'body.care': ['هيئة الرعاية الصحية', 'Egypt Healthcare Authority'], 'body.acc': ['الهيئة العامة للاعتماد والرقابة الصحية', 'GAHAR'], 'body.proc': ['هيئة الشراء الموحد والإمداد والتموين الطبي', 'Unified Procurement Authority'],
  'body.acc2': ['هيئة الاعتماد والرقابة الصحية', 'Accreditation and oversight authority'], 'body.drug2': ['هيئة الدواء', 'Drug authority'], 'body.proc2': ['هيئة الشراء الموحد', 'Unified procurement authority'],
  'root.pres': ['رئاسة الجمهورية', 'Presidency'], 'root.cab': ['رئاسة مجلس الوزراء', 'Cabinet'], 'root.edu': ['وزارة التعليم العالي والبحث العلمي', 'Ministry of Higher Education'],
  'body.hio': ['الهيئة العامة للتأمين الصحي', 'Health Insurance Organisation'], 'body.gothi': ['الهيئة العامة للمستشفيات والمعاهد التعليمية', 'Teaching hospitals and institutes organisation'], 'body.cco': ['المؤسسة العلاجية', 'Curative care organisation'], 'body.univ': ['المستشفيات الجامعية', 'University hospitals'], 'body.council': ['المجلس الصحي المصري', 'Egyptian Health Council'], 'body.synd': ['نقابات المهن الطبية', 'Medical syndicates'], 'body.liab': ['اللجنة العليا للمسئولية الطبية', 'Higher Committee for Medical Liability'], 'body.amb': ['هيئة الإسعاف المصرية', 'Egyptian Ambulance Organisation'],
  insurer: ['هيئة التأمين', 'the insurer'],
  disclaimer: ['نموذج شخصي مقترح، لا يمثل وزارة الصحة والسكان ولا أي جهة.', 'A personal proposal that does not represent the Ministry of Health and Population or any other body.'],
  basis: ['الهيكل المستخدم: قرار التنظيم والإدارة رقم 5 لسنة 2024 وتعديله رقم 22 لسنة 2024.', 'Structure used: Decision 5 of 2024, amended by decision 22 of 2024.'],
  dataLaw: ['قانون حماية البيانات الشخصية رقم 151 لسنة 2020', 'Personal Data Protection Law 151 of 2020'],
}
const second: Words = {
  ...main,
  leader: ['رئيس الوكالة', 'the Agency Head'], Leader: ['', 'The Agency Head'], 'leader.a': ['رئيس الوكالة', 'Agency Head'], 'leader.to': ['لرئيس الوكالة', ''], 'leader.by': ['برئيس الوكالة', ''],
  ministry: ['الوكالة', 'the Agency'], Ministry: ['', 'The Agency'], 'ministry.a': ['وكالة', 'Agency'], 'ministry.to': ['للوكالة', ''], 'ministry.by': ['بالوكالة', ''], decree: ['قرار تنظيمي', 'Agency order'],
  governorate: ['الولاية', 'province'], Governorate: ['', 'Province'], 'governorate.a': ['ولاية', ''], 'governorate.to': ['للولاية', ''], 'governorate.by': ['بالولاية', ''], governorates: ['الولايات', 'provinces'], Governorates: ['', 'Provinces'], 'governorates.a': ['ولايات', ''], 'governorates.by': ['بالولايات', ''], 'governorates2.a': ['ولايتين', ''],
  directorate: ['الدائرة', 'provincial office'], Directorate: ['', 'Provincial office'], 'directorate.a': ['دائرة', ''], 'directorate.to': ['للدائرة', ''], 'directorate.by': ['بالدائرة', ''], directorates: ['الدوائر', 'provincial offices'], Directorates: ['', 'Provincial offices'], 'directorates.a': ['دوائر', ''], 'directorates2.a': ['دائرتين', ''],
  governor: ['والي الولاية', 'the Provincial Governor'], Governor: ['', 'The Provincial Governor'],
  sector: ['الفرع', 'branch'], Sector: ['', 'Branch'], 'sector.a': ['فرع', ''], 'sector.to': ['للفرع', ''], 'sector.by': ['بالفرع', ''], sectors: ['الفروع', 'branches'], Sectors: ['', 'Branches'], 'sectors.a': ['فروع', ''],
  'money.a': ['وحدة نقدية', ''], money: ['الوحدة النقدية', ''], 'money.by': ['بالوحدة النقدية', ''], cur: ['و.ن', 'CU'], pound: ['', 'currency unit'], pounds: ['', 'currency units'],
  country: ['البلد التوضيحي', 'the sample country'], ambulance: ['000', '000'], dialect: ['بلهجة المريض', 'in the patient’s dialect'], restday: ['الأحد', 'Sunday'],
  'body.drug': ['مجلس الدواء التوضيحي', 'Sample Medicines Board'], 'body.ins': ['صندوق الصحة التوضيحي', 'Sample Health Fund'], 'body.care': ['شبكة الرعاية التوضيحية', 'Sample Care Network'], 'body.acc': ['مجلس الجودة التوضيحي', 'Sample Quality Board'], 'body.proc': ['مكتب التوريد التوضيحي', 'Sample Supply Office'],
  'body.acc2': ['مجلس الجودة التوضيحي', 'Sample Quality Board'], 'body.drug2': ['مجلس الدواء التوضيحي', 'Sample Medicines Board'], 'body.proc2': ['مكتب التوريد التوضيحي', 'Sample Supply Office'],
  'root.pres': ['رئاسة الدولة', 'Head of State’s office'], 'root.cab': ['مجلس الحكومة', 'Government council'], 'root.edu': ['دائرة التعليم', 'Education department'],
  'body.hio': ['صندوق الأعضاء التوضيحي', 'Sample Members’ Fund'], 'body.gothi': ['شبكة المعاهد التوضيحية', 'Sample Institutes Network'], 'body.cco': ['مؤسسة العلاج التوضيحية', 'Sample Paid Care Organisation'], 'body.univ': ['مستشفيات الجامعات التوضيحية', 'Sample University Hospitals'], 'body.council': ['مجلس المهن التوضيحي', 'Sample Professions Council'], 'body.synd': ['روابط المهن التوضيحية', 'Sample Professional Associations'], 'body.liab': ['لجنة الأخطاء الطبية التوضيحية', 'Sample Medical Errors Committee'], 'body.amb': ['خدمة الإسعاف التوضيحية', 'Sample Ambulance Service'],
  insurer: ['صندوق الصحة', 'the insurer'],
  disclaimer: ['بلد مؤلف، لإثبات أن المنصة تنتقل بالإعدادات.', 'An invented country, to show that the platform moves by settings.'],
  basis: ['الهيكل المستخدم: هيكل مؤلف من مستويين.', 'Structure used: an invented structure with two levels.'],
  dataLaw: ['قانون البيانات التوضيحي رقم 3 لسنة 2031', 'Sample Data Act 3 of 2031'],
}
const W = pick(main, second), MARK = /\{([A-Za-z]+2?(?:\.[a-z]+2?)?)\}/g
const put = (text: string, i: 0 | 1) => (text.includes('{') ? text.replace(MARK, (all, k: string) => W[k]?.[i] || all) : text)
export const fill = (ar: string, en: string) => ({ ar: put(ar, 0), en: put(en, 1) })
/** Fills the words inside sample data that was written as plain text. It changes the data in place. */
export function deep<X>(x: X, seen = new Set<unknown>()): X {
  if (typeof x === 'string') return (x.includes('{') ? put(x, /[\u0600-\u06FF]/.test(x) ? 0 : 1) : x) as X
  if (x && typeof x === 'object' && !seen.has(x)) { seen.add(x); for (const k of Object.keys(x)) { const o = x as Record<string, unknown>, y = o[k], z = deep(y, seen); if (z !== y) o[k] = z } }
  return x
}
/** The counted forms of the currency. */
export const MONEY = pick('جنيه واحد | جنيهان | جنيهين | جنيهات | جنيهًا | جنيه | pound | pounds', 'وحدة نقدية واحدة | وحدتان نقديتان | وحدتين نقديتين | وحدات نقدية | وحدة نقدية | وحدة نقدية | currency unit | currency units')
/** Dates: the calendar and digits of each language, and the days when clinics close (0 is Sunday). */
export const CALENDAR = pick({ ar: 'ar-EG-u-nu-latn', en: 'en-GB', closed: [5], off: ['01-07', '01-25', '04-25', '05-01', '06-30', '07-23', '10-06'] }, { ar: 'ar-SA-u-ca-gregory-nu-latn', en: 'en-GB', closed: [0], off: ['01-01'] })
