import type { Sex } from './fit'
import { activeMeds, DONE_ON_FILE, G, ITEMS, type Chart, type Item } from './hospital'
import { l, type L } from './rules'

// The open list of care services. "Data once": each row feeds the one record, and documents and reminders come out of it.
/** id | Arabic | English | extra: v=days a result stays valid, r=radiation, c=contrast, k=consent */
function add(group: L, kind: Item['kind'], to: string, rows: string) {
  for (const row of rows.trim().split('\n')) {
    const [id, ar, en, x = ''] = row.split('|').map((y) => y.trim()), valid = /v(\d+)/.exec(x)?.[1], contrast = /\bc\b/.test(x)
    if (ITEMS[id]) throw new Error(`duplicate item ${id}`)
    ITEMS[id] = { name: l(ar, en), to, group, kind, ok: DONE_ON_FILE, test: kind === 'lab' || kind === 'img' || undefined, valid: valid ? +valid : undefined, radiation: /\br\b/.test(x) || undefined, contrast: contrast || undefined, allergy: contrast ? 'contrast' : undefined, consent: /\bk\b/.test(x) || undefined }
  }
}
add(G.lab, 'lab', 'lab', `
bloodtype | فصيلة الدم (مرة في العمر) | Blood group (once in a lifetime) | v36500
sugar | سكر صائم | Fasting glucose
sugar2 | سكر بعد الأكل بساعتين | Glucose after 2 hours
sugarcurve | منحنى سكر الحمل | Pregnancy glucose test | v60
lipids | دهون الدم | Blood lipids | v90
liver | وظائف كبد | Liver function | v30
thyroid | غدة درقية | Thyroid function | v60
inr | تجلط الدم (INR) | INR (blood clotting test) | v3
iron | مخزون الحديد | Iron stores | v60
vitd | فيتامين د | Vitamin D | v120
b12 | فيتامين ب12 | Vitamin B12 | v120
uric | حمض البوليك | Uric acid | v30
calcium | كالسيوم | Calcium | v30
magnesium | ماغنسيوم | Magnesium
crp | دلالات التهاب | Inflammation markers (CRP, ESR)
dimer | دي-دايمر | D-dimer
gases | غازات الدم | Blood gases | v1
urine | تحليل بول | Urine test
urineculture | مزرعة بول | Urine culture
albumin | زلال البول | Urine albumin | v90
stool | تحليل براز | Stool test | v30
occult | دم خفي في البراز | Hidden blood in stool | v365
hbv | فيروس الالتهاب الكبدي B | Hepatitis B | v180
hcv | فيروس الالتهاب الكبدي C | Hepatitis C | v180
hiv | فيروس نقص المناعة البشرية (بسرية) | HIV (confidential) | v180
syphilis | الزهري | Syphilis | v180
tb | الدرن | Tuberculosis | v180
hpylori | جرثومة المعدة (الملوية البوابية) | Helicobacter pylori | v60
covid | فيروسات تنفسية | Respiratory viruses
thalassemia | أنيميا البحر المتوسط والأنيميا المنجلية | Thalassaemia and sickle cell | v36500
g6pd | نقص إنزيم G6PD (أنيميا الفول) | G6PD deficiency | v36500
rheuma | عامل الروماتويد والأجسام المضادة | Rheumatoid and immune tests | v90
pregtest | اختبار حمل | Pregnancy test
hormones | هرمونات الخصوبة | Fertility hormones | v60
semen | تحليل سائل منوي | Semen analysis | v60
heel | مسح حديثي الولادة من عينة الكعب | Newborn heel prick | v36500
crossmatch | اختبار توافق الدم | Crossmatch | v3
drugs | الكشف عن تعاطي المخدرات | Drug screen | v30
tumor | دلالات الأورام | Tumour markers | v60
genes | تحليل جيني | Genetic test | v36500`)
add(G.lab, 'lab', 'path', `
pap | مسحة عنق الرحم | Cervical smear | v1000
cytology | فحص الخلايا في سوائل الجسم | Fluid cytology`)
add(G.img, 'img', 'rad', `
bones | أشعة عظام | Bone X-ray | r
mammo | أشعة ثدي | Mammogram | r v365
ctplain | أشعة مقطعية دون صبغة | CT without contrast | r
doppler | دوبلر أوعية | Vascular Doppler | v30
density | هشاشة العظام | Bone density | r v700
barium | أشعة بالباريوم | Barium study | r
nuclear | مسح ذري (طب نووي) | Nuclear scan | r k v60
pet | تصوير مقطعي بالإصدار البوزيتروني | PET scan | r k v60
fetal | موجات صوتية للجنين | Fetal ultrasound | v10`)
add(G.img, 'img', 'cardio', `
ecg | رسم القلب الكهربائي | ECG | v2
echo | موجات صوتية على القلب | Echocardiogram | v60
stress | رسم القلب بالمجهود | Stress test | v60 k
holter | هولتر 24 ساعة | 24-hour Holter | v60`)
add(G.img, 'img', 'opd', `
eeg | رسم المخ الكهربائي | EEG | v60
emg | رسم الأعصاب والعضلات | Nerve and muscle study | v60
lungs | وظائف التنفس | Lung function | v60
hearing | قياس السمع | Hearing test | v180
eyes | فحص النظر وقاع العين | Eye and retina check | v180`)
add(G.img, 'op', 'endo', `
colon | منظار قولون | Colonoscopy | k
ercp | منظار القنوات المرارية والبنكرياسية | ERCP | k
bronch | منظار الشعب الهوائية | Bronchoscopy | k
bladder | منظار المثانة | Cystoscopy | k
nose | منظار الأنف والحنجرة | Nose and throat scope | k`)
add(G.ref, 'visit', 'opd', `
kInternal | عيادة الباطنة العامة | Internal medicine clinic
kPed | عيادة طب الأطفال | Paediatrics clinic
kEye | عيادة طب العيون | Eye clinic
kEnt | أنف وأذن وحنجرة | Ear, nose and throat
kSkin | جلدية | Dermatology
kBones | عظام | Orthopaedics
kNeuro | مخ وأعصاب | Neurology
kChest | صدرية | Chest clinic
kKidney | كلى | Kidney clinic
kUro | مسالك بولية | Urology
kGastro | جهاز هضمي وكبد | Digestive and liver
kEndo | غدد وسكر | Diabetes and endocrine
kBlood | أمراض دم | Haematology
kRheum | روماتيزم | Rheumatology
kSurg | جراحة عامة | General surgery clinic
kVasc | أوعية دموية | Vascular clinic
kPain | علاج ألم | Pain clinic
kGer | طب المسنين | Older people's clinic
kFertile | علاج تأخر الإنجاب | Fertility clinic
kGenetic | وراثة | Genetics clinic
kSpeech | تخاطب | Speech therapy
kFoot | فحص القدم السكري | Diabetic foot check
kPremarital | مشورة ما قبل الزواج | Premarital counselling | v180`)
add(G.ref, 'visit', 'unit', `
anc | متابعة حمل | Antenatal visit
postnatal | متابعة بعد الولادة | Postnatal visit
growth | متابعة نمو طفل | Child growth check
bpvisit | متابعة ضغط | Blood pressure check
familyplan | تنظيم أسرة | Family planning
school | الكشف الطبي المدرسي | School health check | v365
fitness | الكشف الطبي للياقة للعمل | Fitness for work check | v180
quit | إقلاع عن التدخين | Stop smoking support`)
add(G.med, 'vacc', 'vacc', `
babyvacc | جدول تطعيمات الأطفال | Childhood vaccines
flu | تطعيم الأنفلونزا | Flu vaccine
tetanus | تطعيم التيتانوس | Tetanus vaccine
hbvvacc | تطعيم فيروس بي | Hepatitis B vaccine
meningitis | تطعيم الحمى الشوكية | Meningitis vaccine
rabies | مصل وتطعيم السعار | Rabies vaccine`)
add(G.act, 'op', 'or', `
caesar | ولادة قيصرية | Caesarean section | k
heart | جراحة القلب المفتوح | Open heart surgery | k
joint | جراحة تغيير المفاصل | Joint replacement | k
cataract | جراحة المياه البيضاء | Cataract surgery | k
hernia | فتق | Hernia repair | k
keyhole | جراحة بالمنظار | Keyhole surgery | k
brain | جراحة مخ وأعصاب | Neurosurgery | k
burn | جراحة الحروق والتجميل | Burns and plastic surgery | k
kidneytx | زراعة الكلى | Kidney transplant | k
livertx | زراعة الكبد | Liver transplant | k
cochlear | زراعة القوقعة | Cochlear implant | k`)
add(G.act, 'op', 'er', `
ambulance | إسعاف طارئ | Emergency ambulance
resus | إنعاش قلب وتنفس | Resuscitation
stitch | خياطة جرح | Wound stitching
cast | تجبيس | Plaster cast
burncare | إسعاف حروق | Burn care
poison | علاج تسمم | Poisoning treatment`)
add(G.act, 'op', 'cardio', `
pacemaker | تركيب منظم ضربات القلب | Pacemaker | k`)
add(G.act, 'op', 'onco', `
radio | علاج إشعاعي | Radiotherapy | k`)
add(G.act, 'op', 'dental', `
filling | حشو | Filling
rootcanal | علاج جذور الأسنان | Root canal
extract | خلع | Extraction | k`)

// ---- Documents that come out of the record ----
export interface Who { age: number; sex: Sex; pregnant?: boolean }
/** `fits` says who the document is for. It is shown to, and issued for, nobody else. */
export interface Doc { id: string; name: L; needs: { any: string[]; days: number }[]; says: L; private?: boolean; fits: (p: Who, c: Chart) => boolean }
const anyone = () => true, working = (p: Who) => p.age >= 18 && p.age < 60
const n = (days: number, ...any: string[]) => ({ any, days })
export const DOCS: Doc[] = [
  { id: 'marriage', fits: (p, c) => p.age >= 18 && !!c.tags?.includes('premarital'), name: l('شهادة المقبلين على الزواج', 'Premarital certificate'), private: true, says: l('تم الفحص والمشورة. النتائج سرية لصاحبها', 'Tests and counselling completed. Results stay with the person'), needs: [n(36500, 'bloodtype'), n(180, 'cbc'), n(36500, 'thalassemia'), n(180, 'hbv'), n(180, 'hcv'), n(180, 'hiv'), n(180, 'sugar', 'hba1c'), n(180, 'kPremarital')] },
  { id: 'bloodcard', fits: anyone, name: l('بطاقة فصيلة الدم', 'Blood group card'), says: l('الفصيلة مثبتة من معمل', 'Blood group confirmed by a laboratory'), needs: [n(36500, 'bloodtype')] },
  { id: 'vaccard', fits: anyone, name: l('شهادة التطعيمات', 'Vaccination certificate'), says: l('كل التطعيمات المسجلة', 'All recorded vaccines'), needs: [n(36500, 'babyvacc', 'flu', 'tetanus', 'hbvvacc', 'vaccine')] },
  { id: 'work', fits: working, name: l('شهادة لياقة للعمل', 'Fitness for work certificate'), says: l('لائق حسب كشف الطبيب', "Fit, based on the doctor's check"), needs: [n(180, 'fitness'), n(365, 'eyes'), n(365, 'xray')] },
  { id: 'food', fits: working, name: l('الشهادة الصحية لمتداولي الأغذية', "Food handler's certificate"), says: l('خالٍ من الأمراض المعدية المطلوبة', 'Clear of the required infections'), needs: [n(180, 'fitness'), n(180, 'stool'), n(365, 'xray', 'tb')] },
  { id: 'birthdoc', fits: (p, c) => p.sex === 'f' && !!c.births?.some((x) => !x.lost), name: l('إخطار ولادة', 'Birth notification'), says: l('ولادة مسجلة في المستشفى', 'Birth recorded at the hospital'), needs: [n(36500, 'birth', 'caesar')] },
  { id: 'preg', fits: (p) => p.sex === 'f' && !!p.pregnant, name: l('بطاقة متابعة الحمل', 'Antenatal card'), says: l('زيارات وموجات الحمل', 'Antenatal visits and scans'), needs: [n(60, 'anc'), n(90, 'fetal', 'us')] },
  { id: 'schooldoc', fits: (p) => p.age >= 3 && p.age <= 18, name: l('الملف الصحي المدرسي', 'School health file'), says: l('كشف وتطعيمات', 'Check and vaccines'), needs: [n(365, 'school'), n(36500, 'babyvacc')] },
]
const lastDone = (c: Chart, any: string[]) => c.orders.filter((o) => o.status === 'done' && any.includes(o.item)).reduce((m, o) => Math.max(m, o.ts), 0)
export function docStatus(c: Chart, doc: Doc, now: number) {
  const rows = doc.needs.map((x) => { const ts = lastDone(c, x.any); return { item: x.any[0], any: x.any, ts, ok: ts > 0 && now - ts <= x.days * 86_400_000 } })
  return { rows, missing: rows.filter((x) => !x.ok), ready: rows.every((x) => x.ok) }
}

// ---- Reminders ----
export interface Reminder { id: string; when: (c: Chart, p: Who) => boolean; any: string[]; every: number; why: L }
const tag = (t: string) => (c: Chart) => !!c.tags?.includes(t)
/** Intervals are examples. A clinical committee must set them. */
export const REMINDERS: Reminder[] = [
  { id: 'dm-hba1c', when: tag('dm'), any: ['hba1c'], every: 90, why: l('متابعة السكر', 'Diabetes follow-up') }, { id: 'dm-eye', when: tag('dm'), any: ['eyes', 'kEye'], every: 365, why: l('حماية النظر من السكر', 'Protecting sight in diabetes') },
  { id: 'dm-kidney', when: tag('dm'), any: ['albumin', 'kidney'], every: 365, why: l('حماية الكلى من السكر', 'Protecting kidneys in diabetes') }, { id: 'dm-foot', when: tag('dm'), any: ['kFoot'], every: 365, why: l('حماية القدم', 'Protecting feet') },
  { id: 'htn-kidney', when: tag('htn'), any: ['kidney'], every: 365, why: l('متابعة الضغط والكلى', 'Blood pressure and kidneys') }, { id: 'htn-bp', when: tag('htn'), any: ['bpvisit'], every: 30, why: l('متابعة الضغط', 'Blood pressure follow-up') },
  { id: 'preg-visit', when: (_, p) => !!p.pregnant, any: ['anc'], every: 14, why: l('متابعة الحمل', 'Antenatal follow-up') }, { id: 'preg-sugar', when: (_, p) => !!p.pregnant, any: ['sugarcurve'], every: 280, why: l('سكر الحمل', 'Pregnancy diabetes') },
  { id: 'inr', when: (c) => activeMeds(c).some((m) => m.id === 'warfarin'), any: ['inr'], every: 30, why: l('متابعة أدوية السيولة', 'Safe use of blood thinners') }, { id: 'mammo', when: (_, p) => p.sex === 'f' && p.age >= 45, any: ['mammo'], every: 730, why: l('كشف مبكر', 'Early detection') },
  { id: 'flu', when: (c, p) => p.age >= 60 || !!c.tags?.length, any: ['flu'], every: 365, why: l('وقاية سنوية', 'Yearly protection') },
]
export interface Due { rule: Reminder; item: string; last: number; due: number; state: 'late' | 'soon' | 'ok' }
export function dueList(c: Chart, p: Who, now: number): Due[] {
  return REMINDERS.filter((r) => r.when(c, p)).map((rule) => {
    const last = lastDone(c, rule.any), due = last ? last + rule.every * 86_400_000 : now
    return { rule, item: rule.any[0], last, due, state: due <= now ? ('late' as const) : due - now < 30 * 86_400_000 ? ('soon' as const) : ('ok' as const) }
  }).sort((a, b) => a.due - b.due)
}
/** One published price for the same service, public or contracted private. Sample figures only. */
export function priceOf(item: string): number {
  const it = ITEMS[item]
  return it.kind === 'vacc' ? 0 : it.kind === 'lab' ? 60 : it.kind === 'img' ? (it.contrast || it.radiation ? 350 : 200) : it.kind === 'visit' ? 50 : it.kind === 'med' ? 40 : 4000
}
/** A result that is still valid, so the person never repeats or pays for it twice. */
export function stillValid(c: Chart, item: string, now: number): { ts: number; until: number; result: L } | null {
  const it = ITEMS[item], o = it.test ? c.orders.filter((x) => x.item === item && x.status === 'done' && now - x.ts < (it.valid ?? 7) * 86_400_000).at(-1) : undefined
  return o ? { ts: o.ts, until: o.ts + (it.valid ?? 7) * 86_400_000, result: o.result ?? it.ok } : null
}
/** Which request a person starts when they need this service themselves. */
export const requestType = (item: string) => { const it = ITEMS[item]; return it.kind === 'lab' ? 'labtest' : it.kind === 'img' ? 'scan' : it.to === 'unit' || it.kind === 'vacc' ? 'unitvisit' : 'clinic' }
/** Services a person may ask for directly. The rest start from a doctor. */
export const selfRequest = (item: string) => { const it = ITEMS[item]; return !it.moves && it.kind !== 'op' && it.kind !== 'med' && !it.consent }
