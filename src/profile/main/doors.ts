import type { IconName } from '../../Icon'
import { l, type L } from '../../rules'

/** Clinic hours and slots in the demo. They are proposals. */
export const SLOT = { from: 9, count: 10, minutes: 30, days: 6 }
const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
export type DoorId = 'keep' | 'book' | 'file' | 'meds' | 'rights'
export const DOORS5: { id: DoorId; i: IconName; name: L }[] = [
  { id: 'keep', i: 'heart', name: l('أحافظ على صحتي', 'Staying well') }, { id: 'book', i: 'dates', name: l('أحجز وأتابع', 'Book and follow') },
  { id: 'file', i: 'me', name: l('ملفي ونتائجي', 'My record and results') }, { id: 'meds', i: 'rx', name: l('أدويتي', 'My medicines') }, { id: 'rights', i: 'papers', name: l('وثائقي وحقوقي', 'Documents and rights') },
]
/** What a service opens: a request (a new path or an existing one), a page, a tab of the record, a short article or a tool. */
export type Way5 = 'ask' | 'go' | 'me' | 'art' | 'tool'
export interface Service5 { no: number; door: DoorId; name: L; way: Way5; to: string }
// number | door | name | what it opens
const ROWS = `
1 | keep | نصائح التغذية/Nutrition advice | art:food
2 | keep | مؤشر كتلة الجسم/Body mass index | tool:bmi
3 | keep | النشاط البدني/Physical activity | art:move
4 | keep | التوعية الصحية/Health topics | art:
5 | keep | قافلة قريبة مني/A convoy near me | ask:m5
6 | keep | المبادرات الصحية/Health initiatives | tool:init
7 | keep | تطعيم الكبار/Adult vaccines | ask:m7
8 | keep | الإقلاع عن التدخين/Stop smoking | ask:m8
9 | keep | أحتاج إلى كلام/I need to talk | tool:talk
10 | keep | الإسعافات الأولية/First aid | art:aid
11 | keep | التبرع بالدم/Give blood | ask:m11
12 | rights | اللياقة وشهادة الأغذية/Fitness and food handler | me:home
13 | keep | تطعيمات السفر/Travel vaccines | ask:travel
14 | keep | تنبيهات في منطقتي/Alerts in my area | tool:alert
15 | keep | فحص المقبلين على الزواج/Premarital check | ask:m15
16 | keep | تنظيم الأسرة/Family planning | ask:m16
17 | keep | متابعة الحمل/Pregnancy care | ask:m17
18 | keep | بعد الولادة والرضاعة/After birth and feeding | ask:m18
19 | keep | فحوص المولود/Newborn checks | ask:m19
20 | keep | تطعيمات الطفل ونموه/Child vaccines and growth | ask:childvacc
21 | keep | صحة الطالب/Pupil health | ask:m21
22 | keep | صحة المراهق/Teenage health | ask:m22
23 | keep | كبار السن/Older people | ask:m23
24 | rights | ذوو الإعاقة/People with disabilities | ask:m24
25 | file | أرعى مريضًا في البيت/I care for someone at home | ask:m25
26 | book | إلى أين أذهب؟/Where do I go? | tool:where
27 | book | موعد بيوم وساعة/A day and an hour | tool:slot
28 | book | دوري الآن/My turn now | tool:turn
29 | book | التجهيز قبل الزيارة/Before the visit | tool:turn
30 | book | استشارة عن بعد/Remote consultation | ask:tele
31 | book | رأي طبي ثانٍ/Second opinion | ask:second
32 | book | إحالة إلى مستشفى أعلى/Referral to a higher hospital | ask:refer
33 | book | قيّم زيارتك/Rate your visit | ask:m33
34 | file | خطة علاجي/My care plan | tool:plan
35 | meds | مواعيد أدويتي/Medicine times | tool:dose
36 | file | قياساتي في المنزل/Readings at home | go:family
37 | meds | الصرف الشهري/Monthly medicines | ask:refill
38 | meds | دوائي في 3 أسطر/My medicine in 3 lines | tool:lines
39 | meds | سؤال الصيدلي/Ask the pharmacist | ask:m39
40 | file | نتائجي وشرحها/Results explained | tool:results
41 | file | متابعة السكر/Diabetes follow-up | ask:m41
42 | file | الكلى والغسيل/Kidneys and dialysis | ask:m42
43 | file | يومي في المستشفى/My day in hospital | tool:day
44 | file | وجباتي وحساسيتي/Meals and allergy | ask:m44
45 | file | موافقتي على إجراء/My consent | ask:m45
46 | book | مرافق أو زيارة/Companion or visit | ask:m46
47 | book | قائمة الجراحة/Surgery list | ask:m47
48 | file | الخروج الآمن/Safe discharge | tool:day
49 | book | متابعة بعد الخروج/After discharge | ask:m49
50 | file | علاج الأورام/Cancer care | ask:m50
51 | book | عيادة التغذية/Nutrition clinic | ask:m51
52 | book | العلاج الطبيعي/Physiotherapy | go:physio
53 | book | خطة وجلسات نفسية/Mental health plan | ask:m53
54 | file | مرض نادر أو وراثي/Rare or genetic illness | ask:m54
55 | file | زراعة الأعضاء/Transplant file | ask:m55
56 | rights | طرف صناعي أو جهاز/Limb or device | ask:m56
57 | book | رعاية تلطيفية/Palliative care | ask:m57
58 | meds | هل العبوة سليمة؟/Is the pack sound? | tool:pack
59 | meds | أين أجد دوائي؟/Where is my medicine? | tool:find
60 | meds | بلاغ نقص أو عرض جانبي/Shortage or side effect | ask:missing
61 | meds | توصيل الدواء/Medicine delivery | ask:deliver
62 | rights | من يدفع عني؟/Who pays for me? | go:payer
63 | rights | السعر قبل الخدمة/Price before the service | tool:price
64 | rights | علاج على نفقة الدولة/State-funded care | ask:state
65 | rights | اعتراض أو استرداد/Appeal or refund | ask:appeal
66 | rights | مطالباتي/My claims | tool:claims
67 | rights | وثائقي برمز تحقق/Documents with a code | me:home
68 | rights | ميلاد أو وفاة/Birth or death | ask:birthfix
69 | rights | نسخة وتصحيح وخصوصية/Copy, correction, privacy | me:privacy
70 | rights | شكوى من خدمة/Complaint | ask:complaint
71 | rights | شكوى خطأ طبي/Medical error complaint | go:liab
72 | rights | بلاغ فساد سري/Confidential corruption report | ask:whistle
73 | book | طلب الإسعاف/Call an ambulance | tool:sos
74 | book | سرير رعاية أو حضّانة/ICU or incubator bed | ask:bed
75 | book | رقم واحد للوزارة/One Ministry number | tool:line
76 | rights | زائر للعلاج/Visitor for treatment | ask:m76
`
export const SERVICES5: Service5[] = ROWS.trim().split('\n').map((r) => { const [no, door, name, way] = r.split('|').map((x) => x.trim()), i = way.indexOf(':'); return { no: +no, door: door as DoorId, name: two(name), way: way.slice(0, i) as Way5, to: way.slice(i + 1) } })
/** One number for the Ministry. The person says what they need, and the switch sends them to the right desk. */
export const ONE_NUMBER = l('رقم واحد لكل خدمات الوزارة', 'One number for every Ministry service')
/** A desk given as a number is a department of the approved structure, and takes its name from there. */
export const SWITCH: { name: L; to: string; desk: L | number }[] = [
  { name: l('إسعاف', 'Ambulance'), to: '73', desk: l('غرفة الإسعاف', 'Ambulance room') }, { name: l('سرير رعاية أو حضّانة', 'ICU or incubator bed'), to: '74', desk: l('غرفة الطوارئ', 'Emergency room desk') },
  { name: l('دعم نفسي', 'Someone to talk to'), to: '9', desk: l('الدعم النفسي', 'Psychological support') }, { name: l('موعد', 'Appointment'), to: '27', desk: l('مكتب المواعيد', 'Appointments desk') },
  { name: l('سؤال عن دواء', 'Medicine question'), to: '39', desk: l('معلومات الدواء', 'Medicine information') }, { name: l('شكوى', 'Complaint'), to: '70', desk: 37 },
  { name: l('نقص دواء', 'Medicine shortage'), to: '60', desk: l('متابعة الدواء', 'Medicine follow-up') }, { name: l('موظف يسمعني', 'A person'), to: 'ask:m75', desk: l('مركز الاتصال', 'Call desk') },
]
// id | search group | title | who it suits: age from-to, and a word in the problems | three lines | responsible department | reviewed, months ago
const ARTS = `
food1 | food | تغذية الطفل/Feeding a child | 0-11 | خضار وفاكهة كل يوم./Vegetables and fruit every day. ; ماء بدل المشروبات المحلاة./Water instead of sweet drinks. ; وجبة إفطار قبل المدرسة./Breakfast before school. | 112
food2 | food | تغذية المراهق/Feeding a teenager | 12-18 | ثلاث وجبات منتظمة./Three regular meals. ; قلل الوجبات السريعة./Eat less fast food. ; لا تتبع نظامًا قاسيًا دون طبيب./No strict diet without a doctor. | 112
food3 | food | تغذية الحامل/Eating in pregnancy | 18-49 | نوّع طعامك كل يوم./Vary your food every day. ; خذي المكملات كما وصفها طبيبك./Take supplements as prescribed. ; تجنبي الطعام غير المطهو جيدًا./Avoid undercooked food. | 112
food4 | food | تغذية كبار السن/Eating in later life | 60-120 | وجبات صغيرة متكررة./Small, frequent meals. ; اشرب ماءً بانتظام./Drink water regularly. ; أخبر طبيبك إذا نقص وزنك./Tell your doctor if you lose weight. | 112
food5 | food | طعامك مع السكر أو الضغط/Food with diabetes or blood pressure | 18-120 | قلل الملح والسكر./Less salt and sugar. ; وزّع النشويات على اليوم./Spread starch through the day. ; لا توقف دواءك بسبب الطعام./Do not stop medicine because of food. | 112
move | move | تحرك كل يوم/Move every day | 0-120 | ابدأ بعشر دقائق مشي./Start with ten minutes of walking. ; زد الوقت بالتدريج./Add time slowly. ; مريض القلب يسأل طبيبه أولًا./With heart disease, ask your doctor first. | 61
aid1 | aid | حرق بسيط/A small burn | 0-120 | برّد الحرق بماء جارٍ فاتر./Cool it under running lukewarm water. ; لا تضع معجونًا أو دهنًا./No toothpaste or grease. ; حرق كبير أو في الوجه: طوارئ./Large or on the face: emergency. | 52
aid2 | aid | نزيف/Bleeding | 0-120 | اضغط على الجرح بقماش نظيف./Press with a clean cloth. ; ارفع الجزء المصاب./Raise the injured part. ; نزيف لا يتوقف: طوارئ./Bleeding that goes on: emergency. | 52
aid3 | aid | إغماء/Fainting | 0-120 | مدّده على ظهره وارفع ساقيه./Lay them down and raise the legs. ; لا تعطه طعامًا أو شرابًا./Give no food or drink. ; لا يستجيب أو لا يتنفس: طوارئ./No response or breathing: emergency. | 52
sleep | mind | نوم أفضل/Better sleep | 12-120 | نم في موعد ثابت./Keep a fixed bedtime. ; ابعد الهاتف قبل النوم بساعة./Put the phone away an hour before. ; أرق يستمر أسابيع: احجز موعدًا./Weeks of poor sleep: book a visit. | 59
hand | clean | غسل اليدين/Washing hands | 0-120 | بالماء والصابون قبل الأكل./Soap and water before eating. ; وبعد الحمام والسعال./After the toilet and coughing. ; عوّد أطفالك عليه./Teach your children. | 72
heat | clean | الحر الشديد/Very hot days | 0-120 | اشرب قبل أن تعطش./Drink before you are thirsty. ; تجنب الشمس وقت الظهر./Avoid the midday sun. ; ارتباك أو إغماء: طوارئ./Confusion or fainting: emergency. | 72
`
export interface Article { id: string; group: string; name: L; ages: [number, number]; lines: L[]; owner: number; seen: number }
export const ARTICLES: Article[] = ARTS.trim().split('\n').map((r, i) => { const [id, group, name, ages, lines, owner] = r.split('|').map((x) => x.trim()), [a, b] = ages.split('-').map(Number); return { id, group, name: two(name), ages: [a, b], lines: lines.split(' ; ').map(two), owner: +owner, seen: 1 + (i % 5) } })
/** An article disappears when its review is older than this. */
export const REVIEW_MONTHS = 12
export const ART_NOTE = l('محتوى توضيحي، ولا يغني عن الطبيب', 'Sample content. It does not replace a doctor')
/** Official names, as published in the press. Everything beside them on a screen is invented. */
export const INITIATIVES: { name: L; ages: [number, number]; next: L; woman?: boolean }[] = [
  { name: l('القضاء على فيروس سي', 'Eliminating hepatitis C'), ages: [18, 120], next: l('تحليل دم، ثم علاج عند الحاجة', 'A blood test, then treatment if needed') },
  { name: l('فحص الأمراض المزمنة والكشف المبكر عن الاعتلال الكلوي', 'Chronic disease check and early detection of kidney disease'), ages: [40, 120], next: l('قياس وتحليل، ثم طبيب الأسرة', 'A reading and a test, then the family doctor') },
  { name: l('الكشف المبكر عن الأورام السرطانية', 'Early detection of cancer'), ages: [18, 120], next: l('استبيان، ثم فحص لمن يحتاجه', 'A questionnaire, then a check for those who need it') },
  { name: l('فحص المقبلين على الزواج', 'Premarital check'), ages: [18, 60], next: l('نتيجة سرية لكل طرف، ثم مشورة', 'A private result for each, then advice') },
  { name: l('«صحتك سعادة» لدعم الصحة النفسية', '“Your health is happiness” for mental health'), ages: [12, 120], next: l('استبيان قصير، ثم موعد بسرية', 'A short questionnaire, then a private visit') },
  { name: l('العناية بصحة كبار السن', 'Care for older people'), ages: [65, 120], next: l('تقييم سنوي وخطة', 'A yearly assessment and a plan') },
  { name: l('العناية بصحة الأم والجنين', 'Care for mother and unborn child'), ages: [18, 49], next: l('فحص في زيارة الحمل', 'A test at the pregnancy visit'), woman: true },
]
/** The 30 affairs every employee shares. `ask` starts a request, `go` opens a page. */
const STAFF_ROWS = `
1 | ما ينتظرني اليوم/Waiting for me today | go:work
2 | معاملة جديدة/New request | go:hub
3 | إجازة/Leave | ask:leave
4 | الحضور وتصحيحه/Attendance | ask:e4
5 | تبديل نوبة/Swap a shift | ask:e5
6 | الراتب والمستحقات/Pay and dues | ask:e6
7 | بدل سفر ومأمورية/Travel and mission | ask:travel2
8 | سلفة/Advance | ask:advance
9 | العهدة/Items in my care | ask:e9
10 | تدريب/Training | ask:train
11 | الترخيص المهني/Professional licence | go:pracs
12 | أهدافي وتقييمي/Goals and assessment | ask:e12
13 | ترقية أو علاوة/Promotion or allowance | ask:promote
14 | نقل أو ندب/Transfer or secondment | ask:second2
15 | تظلم من قرار/Appeal a decision | ask:e15
16 | شهادة عمل/Employment certificate | go:hr
17 | تحديث بياناتي/Update my details | ask:e17
18 | رعايتي الصحية/My own health care | ask:e18
19 | بلاغ حادثة/Report an incident | ask:incident
20 | عطل أو صيانة/Fault or repair | ask:bug
21 | مستلزمات من المخزن/Supplies from the store | ask:e21
22 | البريد والتعميمات/Mail and circulars | go:letters
23 | اجتماع وتكليفات/Meeting and tasks | ask:e23
24 | تفويض عند الغياب/Delegate while away | go:tree
25 | بيان أو رأي من إدارة/Information or opinion | go:letters
26 | صلاحية على النظام/System access | ask:accessreq
27 | اقتراح تحسين/Suggest an improvement | go:built
28 | الرد على ما نُسب إليّ/Answer a charge | ask:e28
29 | إخلاء طرف وتسليم/Handover and clearance | ask:e29
30 | بلاغ فساد سري/Confidential corruption report | ask:e30
`
export const AFFAIRS = STAFF_ROWS.trim().split('\n').map((r) => { const [no, name, way] = r.split('|').map((x) => x.trim()), i = way.indexOf(':'); return { no: +no, name: two(name), way: way.slice(0, i) as 'ask' | 'go', to: way.slice(i + 1) } })
