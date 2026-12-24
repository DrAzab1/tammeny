import { ITEMS, type Chart } from './hospital'
import { l, type L } from './rules'

/** Diagnoses are picked in words. The code is what is stored and exchanged; the clinical record shows it beside the words. */
export interface Dx { code: string; name: L }
export const DX: Dx[] = `
I10 | ضغط مرتفع | High blood pressure
E11 | سكري من النوع الثاني | Type 2 diabetes
E10 | سكري من النوع الأول | Type 1 diabetes
N18 | قصور مزمن في الكلى | Chronic kidney disease
O13 | ضغط الحمل | High blood pressure in pregnancy
Z34 | متابعة حمل طبيعي | Normal pregnancy follow-up
O80 | ولادة طبيعية | Normal birth
K02 | تسوس الأسنان | Tooth decay
K05 | التهاب اللثة | Gum disease
M17 | خشونة الركبة | Knee osteoarthritis
M54 | ألم أسفل الظهر | Low back pain
R07 | ألم في الصدر | Chest pain
I20 | ذبحة صدرية | Angina
I21 | جلطة في القلب | Heart attack
I50 | ضعف عضلة القلب | Heart failure
I63 | جلطة في المخ | Stroke
J18 | التهاب رئوي | Pneumonia
J45 | ربو | Asthma
J44 | انسداد رئوي مزمن | Chronic obstructive lung disease
J06 | عدوى في الجهاز التنفسي العلوي | Upper respiratory infection
K35 | التهاب الزائدة الدودية | Appendicitis
K80 | حصوات المرارة | Gallstones
K25 | قرحة المعدة | Stomach ulcer
K40 | فتق إربي | Inguinal hernia
N39 | عدوى في مجرى البول | Urinary tract infection
N20 | حصوات الكلى | Kidney stones
D50 | أنيميا نقص الحديد | Iron deficiency anaemia
D56 | أنيميا البحر المتوسط | Thalassaemia
E03 | خمول الغدة الدرقية | Underactive thyroid
E78 | ارتفاع دهون الدم | High blood lipids
B18 | التهاب كبدي مزمن | Chronic viral hepatitis
H25 | مياه بيضاء | Cataract
H36 | تأثر الشبكية بالسكر | Diabetic eye disease
G40 | صرع | Epilepsy
G43 | صداع نصفي | Migraine
R51 | صداع | Headache
R10 | ألم في البطن | Abdominal pain
S06 | إصابة في الرأس | Head injury
S82 | كسر في الساق | Leg fracture
C50 | سرطان الثدي | Breast cancer
D24 | ورم حميد في الثدي | Benign breast tumour
F32 | اكتئاب | Depression
Z00 | كشف عام | General check-up`.trim().split('\n').map((r) => { const [code, ar, en] = r.split('|').map((x) => x.trim()); return { code, name: l(ar, en) } })
export const dxName = (code?: string): L | undefined => DX.find((x) => x.code === code)?.name
const plain = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim()
export const findDx = (q: string): Dx[] => (plain(q) ? DX.filter((x) => plain(x.name.ar).includes(plain(q)) || plain(x.name.en).includes(plain(q))) : DX)
/** The diagnosis the record already holds, so the form opens filled in. */
export const knownDx = (c: Chart): string => DX.find((x) => c.problems.some((p) => p.en === x.name.en || plain(p.ar) === plain(x.name.ar)))?.code ?? ({ Hypertension: 'I10', 'High BP in pregnancy': 'O13', 'Pregnant, week 32': 'Z34' } as Record<string, string>)[c.problems[0]?.en] ?? ''
/** Orders that need a medical reason: imaging, procedures, and anything that needs consent. The form asks for nothing else. */
export const needsReason = (item: string): boolean => { const x = ITEMS[item]; return !!x && (x.kind === 'img' || (x.kind === 'op' && !!x.consent)) }
