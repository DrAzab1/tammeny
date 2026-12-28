import { l, type L } from '../../rules'

// Who each service, item, diagnosis and article suits. Proposed values: a medical committee has to approve them.
// "age" is in years, and "d28" means days. "~" after a condition turns a refusal into a question that a written reason answers.
export type Need = 'preg' | 'birth' | 'dm' | 'ckd' | 'onco' | 'monthly' | 'rare' | 'graft' | 'inside' | 'left' | 'surgery' | 'ease' | 'device' | 'smoke' | 'seen' | 'result' | 'refusal' | 'act' | 'visited' | 'visitor' | 'parent' | 'other' | 'donor' | 'single' | 'food' | 'premature'
export interface Rule { sex?: 'f' | 'm'; softSex?: boolean; from?: number; to?: number; softAge?: boolean; days?: number; need?: Need; softNeed?: boolean }
/** `ids | f or m | ages | condition`. A dash means no limit. */
const parse = (rows: string): Record<string, Rule> => Object.fromEntries(rows.trim().split('\n').flatMap((r) => {
  const [ids, sex, age, need] = r.split('|').map((x) => x.trim()), soft = (x?: string) => !!x?.endsWith('~'), bare = (x: string) => x.replace('~', '')
  const rule: Rule = {
    ...(sex && sex !== '-' ? { sex: bare(sex) as 'f' | 'm', softSex: soft(sex) } : {}),
    ...(age && age !== '-' ? (age.startsWith('d') ? { days: +bare(age).slice(1) } : { from: +bare(age).split('-')[0], to: +(bare(age).split('-')[1] || 200), softAge: soft(age) }) : {}),
    ...(need && need !== '-' ? { need: bare(need) as Need, softNeed: soft(need) } : {}),
  }
  return ids.split(' ').map((id) => [id, rule] as const)
}))

export const SERVICE_FIT = parse(`
pregnancy m17 | f | 12-56 | preg~
m18 | f | 12-56 | birth
planning m16 | - | 15-60 | -
newborn m19 | - | d28 | -
childvacc | - | 0-12 | -
m21 | - | 4-18 | -
m22 | - | 10-19 | -
m15 | - | 18-120 | -
homevisit m23 | - | 60-~ | -
m7 | - | 18- | -
m6 | - | 6- | -
m8 | - | 18- | smoke~
m11 donate | - | 18-60 | donor
screen | - | 18- | -
sick | - | 6-65 | seen~
m41 | - | - | dm
m42 | - | - | ckd
m50 | - | - | onco
refill deliver | - | - | monthly
m54 | - | - | rare
m55 | - | - | graft
m44 m46 | - | - | inside
m49 | - | - | left
oplist m47 | - | - | surgery
palliative m57 | - | - | ease~
device m56 | - | - | device~
m51 | - | - | food~
delegate m25 | - | 18- | -
birthfix | - | - | parent
death | - | - | other
explain | - | - | result
appeal | - | - | refusal~
m45 | - | - | act
m33 | - | - | visited
m76 | - | - | visitor
ob1 | f | 12-56 | preg
ob2 | f | 12-56 | preg
ob4 | f | 12-56 | -
nic1 | - | - | premature
on1 on2 on3 on4 on5 on6 | - | - | onco
dy1 | - | - | ckd
diet2 diet3 | - | - | -
er1 icu1 | - | - | inside
m80 | f | 15-50 | -
m81 | - | 18-60 | -
m82 | f | 12-56 | preg
m83 | f | 12-56 | -
m84 | - | 0-2~ | -
m85 m86 | - | 0-12 | -
m87 m88 m89 | - | 0-18 | -
m90 m91 m108 m136 m144 m145 m146 | - | 18- | -
m95 | f | 40- | -
m96 | f | 18-~ | -
m97 | m | 40-~ | -
m103 | - | 15-~ | -
m105 | - | 50-~ | -
m106 m107 m124 | - | 60-~ | -
m115 m116 m118 m119 m120 m121 m122 | - | - | inside
m128 | - | - | monthly
m129 | - | - | ease~
m130 | - | - | rare~
m137 | - | 15- | -
m141 | - | - | visitor
m162 | f | 12-56 | -
va1 | - | 0-12~ | -
`)
export const ITEM_FIT = parse(`
anc fetal birth caesar sugarcurve | f | 10-56 | preg~
postnatal | f | 10-56 | birth~
pregtest | f | 10-56 | -
cOb pap | f | 18-~ | -
mammo | f~ | 18-~ | -
semen | m | 14- | -
heel cNicu toNicu | - | - | premature
kPed | - | 0-18~ | -
babyvacc | - | 0-12 | -
growth | - | 0-18 | -
school | - | 4-18 | -
kGer | - | 60-~ | -
fitness | - | 18-65~ | -
quit kPremarital hormones kFertile | - | 18- | -
familyplan | - | 15-60 | -
kFoot insulin | - | - | dm~
dialyse epo | - | - | ckd~
chemo radio | - | - | onco
`)
/** Diagnoses: who may have them, and the specialties that usually see them. The rest suits everyone. */
export const DX_FIT: Record<string, Rule & { by?: string[] }> = {
  O13: { sex: 'f', from: 10, to: 56, need: 'preg' }, Z34: { sex: 'f', from: 10, to: 56, need: 'preg' }, O80: { sex: 'f', from: 10, to: 56, need: 'birth', softNeed: true },
  H25: { from: 18, softAge: true }, H36: { from: 10, softAge: true, need: 'dm', softNeed: true }, M17: { from: 30, softAge: true }, I20: { from: 18, softAge: true }, I21: { from: 18, softAge: true }, E11: { from: 10, softAge: true }, D24: { from: 10, softAge: true },
}
/** What each specialty usually sees. An empty list means every diagnosis suits it. */
export const DX_OF: Record<string, string[]> = {
  cCardio: ['I10', 'I20', 'I21', 'I50', 'R07'], cOb: ['O13', 'Z34', 'O80', 'D50'], kEye: ['H25', 'H36', 'E11', 'E10'], kKidney: ['N18', 'I10', 'N20', 'E11', 'E10'], kBones: ['M17', 'M54', 'S82'], kPed: [], bpvisit: ['I10', 'O13', 'N18'],
}
/** Women of these ages are asked about pregnancy before anything with radiation. */
export const FERTILE: [number, number] = [15, 49]
export const ADULT = 18
/** Every item with radiation in it, whatever the list of items says. */
export const RAYS = ['xray', 'ct', 'ctplain', 'bones', 'barium', 'nuclear', 'pet', 'mammo', 'density', 'radio']
/** Articles written for a state and not only for an age. */
export const ARTICLE_FIT: Record<string, Rule> = { food3: { sex: 'f', from: 12, to: 56, need: 'preg' } }
/** Why something does not suit a person, in a few words. */
export const WHY_NOT: Record<Need, L> = {
  preg: l('لمن لديها حمل مسجل', 'For a registered pregnancy'), birth: l('لمن ولدت خلال سنة', 'For someone who gave birth within a year'), dm: l('لمن في ملفه تشخيص سكر', 'For a diagnosis of diabetes in the record'),
  ckd: l('لمن في ملفه قصور كلوي', 'For chronic kidney disease in the record'), onco: l('لمن في ملفه تشخيص ورم', 'For a tumour diagnosis in the record'), monthly: l('لمن له دواء شهري سارٍ', 'For someone with a current monthly medicine'),
  rare: l('لمن في ملفه مرض نادر أو وراثي', 'For a rare or genetic disease in the record'), graft: l('بقرار طبيب للزراعة', 'After a doctor’s transplant decision'), inside: l('لمن هو داخل المستشفى الآن', 'For someone in hospital now'),
  left: l('لمن خرج من المستشفى خلال 3 أيام', 'For someone discharged within 3 days'), surgery: l('بعد قرار عملية من طبيب', 'After a doctor decides on surgery'), ease: l('بقرار طبيب، أو طلب الأسرة مع السبب', 'After a doctor’s decision, or the family’s request with a reason'),
  device: l('بعد وصفة، أو اذكر الاحتياج', 'After a prescription, or state the need'), smoke: l('لمن يدخن الآن. اذكر ذلك', 'For someone who smokes now. Say so'), seen: l('بعد كشف طبي. اذكر سبب الطلب', 'After a medical visit. State the reason'),
  result: l('لمن له نتيجة في ملفه', 'For someone with a result in the record'), refusal: l('لمن له قرار تأمين بالرفض', 'For someone with a refused insurance decision'), act: l('لمن له إجراء مطلوب', 'For someone with a planned procedure'),
  visited: l('بعد زيارة انتهت خلال 30 يومًا', 'After a visit that ended within 30 days'), visitor: l('لمن ليس له قيد مواطن', 'For someone without a citizen record'), parent: l('لوالدي المولود من ملفه', 'For the parents, from the baby’s record'),
  other: l('يبلغها قريب أو منشأة، لا صاحب الحساب', 'Reported by a relative or a facility, not by the account’s owner'), donor: l('شروط بنك الدم لا تنطبق الآن', 'The blood bank’s conditions are not met now'), single: l('', ''),
  food: l('لمن يحتاج نظامًا غذائيًا. اذكر السبب', 'For someone who needs a diet plan. State the reason'), premature: l('لمولود حتى 28 يومًا، أو ما زال في الحضّانة', 'For a baby up to 28 days, or still in the nursery'),
}
export const NOTES_FIT = {
  f: l('هذه الخدمة للنساء', 'This is for women'), m: l('هذه الخدمة للرجال', 'This is for men'), sexAsk: l('غير معتاد لهذا النوع. اكتب السبب', 'Unusual for this sex. Write the reason'),
  age: l('لا يناسب هذا العمر', 'Does not suit this age'), ageAsk: l('خارج العمر المعتاد. اكتب السبب', 'Outside the usual age. Write the reason'), newborn: l('لمولود حتى 28 يومًا', 'For a baby up to 28 days'),
  child: l('جرعة طفل: تحتاج مرجعًا معتمدًا', 'Child dose: needs an approved reference'), test: l('قبل الإشعاع: اختبار حمل، أو اكتب سبب عدم الحاجة إليه', 'Before radiation: a pregnancy test, or write why it is not needed'),
  other: l('تشخيص غير معتاد لهذا التخصص. اكتب السبب', 'Unusual diagnosis for this specialty. Write the reason'), dead: l('الملف للقراءة فقط بعد الوفاة', 'The record is read-only after death'), needAsk: l('اكتب السبب', 'Write the reason'),
}
