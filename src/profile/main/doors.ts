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
53 | book | خطة وجلسات نفسية/Mental health plan | ask:m9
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
77 | book | تحليل/A test | ask:labtest
78 | book | أشعة/A scan | ask:scan
79 | rights | إخطار وفاة/Report a death | ask:death
80 | rights | تقرير طبي/Medical report | ask:report
81 | rights | إجازة مرضية/Sick leave | ask:sick
82 | rights | الاشتراك في التأمين/Join health insurance | ask:enrol
83 | rights | بلاغ مرض معدٍ أو تسمم غذائي/Report an infection or food poisoning | ask:outbreak1
84 | rights | بلاغ مياه/Report a water problem | ask:water
85 | keep | الاستعداد للحمل/Preparing for pregnancy | ask:m80
86 | keep | تأخر الإنجاب لزوجين/Fertility care for a couple | ask:m81
87 | book | حمل عالي الخطورة/High-risk pregnancy | ask:m82
88 | book | ولادة خارج منشأة/Birth outside a facility | ask:m83
89 | keep | لبن الأطفال والمكملات/Infant formula and supplements | ask:m84
90 | keep | تأخر النمو أو الكلام أو السلوك/Delay in growth, speech or behaviour | ask:m85
91 | keep | سمع ونظر الطفل/A child’s hearing and sight | ask:m86
92 | rights | شهادة الحضانة أو المدرسة/Nursery or school certificate | ask:m87
93 | rights | طفل بلا أسرة أو مع كفيل/A child in care or with a guardian | ask:m88
94 | rights | حماية طفل من الأذى/Protecting a child from harm | ask:m89
95 | keep | الكشف الدوري السنوي/Yearly check-up | ask:m90
96 | file | متابعة الضغط والقلب/Blood pressure and heart follow-up | ask:m91
97 | file | متابعة الربو والصدر/Asthma and chest follow-up | ask:m92
98 | file | متابعة الكبد/Liver follow-up | ask:m93
99 | file | متابعة مرض مزمن آخر/Another long-term illness | ask:m94
100 | keep | صحة المرأة بعد سن الإنجاب/Women’s health in midlife | ask:m95
101 | keep | فحص الثدي وعنق الرحم/Breast and cervical check | ask:m96
102 | keep | صحة الرجل/Men’s health | ask:m97
103 | book | كشف نظر ونظارة/Eye test and glasses | ask:m98
104 | book | قياس سمع وسماعة/Hearing test and aid | ask:m99
105 | book | مشكلة جلدية بصورة/A skin problem by photo | ask:m100
106 | book | النوم والألم المزمن/Sleep and long-term pain | ask:m101
107 | book | إصابة رياضية أو كسر/Sports injury or fracture | ask:m102
108 | rights | إصابة أو مرض من العمل/Injury or illness from work | ask:m103
109 | book | عنف أسري: مساعدة بسرية/Domestic violence: confidential help | ask:m104
110 | keep | فحص الذاكرة/Memory check | ask:m105
111 | keep | السقوط والمنزل الآمن/Falls and a safe home | ask:m106
112 | book | دار مسنين أو رعاية نهارية/Care home or day care | ask:m107
113 | file | تفضيلات علاجي في المستقبل/My future care wishes | ask:m108
114 | book | سم أو جرعة زائدة/Poison or overdose | ask:m109
115 | book | عضة حيوان أو لدغة/Animal bite or sting | ask:m110
116 | book | حرق أو كسر أو جرح/Burn, fracture or wound | ask:m111
117 | book | البحث عن قريب في المستشفيات/Finding a relative in hospitals | ask:m112
118 | book | حجز الدخول وتجهيزه/Booking an admission | ask:m114
119 | file | أمانات المريض/A patient’s belongings | ask:m115
120 | file | نداء التمريض/Calling the nurse | ask:m116
121 | book | مترجم أو لغة إشارة/Interpreter or sign language | ask:m117
122 | book | دعم ديني وإنساني/Spiritual support | ask:m118
123 | file | رأيي أثناء الإقامة/My view during the stay | ask:m119
124 | book | رفض العلاج أو الخروج على مسئوليتي/Refusing treatment or leaving early | ask:m120
125 | book | النقل بطلب الأسرة/Transfer at the family’s request | ask:m121
126 | rights | الفاتورة قبل الخروج/The bill before discharge | ask:m122
127 | book | تمريض منزلي/Nursing at home | ask:m123
128 | book | سحب عينة من المنزل/A sample taken at home | ask:m124
129 | rights | أجهزة منزلية مستعارة/Borrowed home equipment | ask:m125
130 | meds | أدوية وإبر منتهية في البيت/Old medicines and needles at home | ask:m126
131 | file | رفع نتيجة من خارج المنصة/Adding an outside result | ask:m127
132 | meds | دوائي أثناء السفر/My medicine while travelling | ask:m128
133 | meds | دواء خاضع للرقابة/A controlled medicine | ask:m129
134 | meds | دواء غير موجود في مصر/A medicine not available in Egypt | ask:m130
135 | meds | دواء مغشوش أو سعر زائد/Fake medicine or overpricing | ask:m131
136 | rights | غير قادر على الاشتراك/Unable to pay the contribution | ask:m132
137 | rights | التأمين عند تغيير العمل أو المحافظة/Cover when changing job or governorate | ask:m133
138 | rights | تأمين خاص مع العام/Private and public cover together | ask:m134
139 | rights | علاج خارج مصر/Treatment outside Egypt | ask:m135
140 | book | كشف رخصة القيادة/Driving licence check | ask:m136
141 | book | كشف عمل أو جامعة/Job or university check | ask:m137
142 | rights | تقرير بلغة أخرى/A report in another language | ask:m138
143 | file | نقل ملفي إلى طبيب أو دولة أخرى/Sending my record elsewhere | ask:m139
144 | file | ملف مقيم أجنبي أو لاجئ/A record for a foreign resident or refugee | ask:m141
145 | keep | الحج والعمرة/Hajj and Umrah | ask:m142
146 | file | الانتقال إلى محافظة أخرى/Moving to another governorate | ask:m143
147 | file | مشاركتي في بحث/Taking part in a study | ask:m144
148 | rights | رغبتي في التبرع بالأعضاء/My wish on organ donation | ask:m145
149 | keep | متطوع صحي/Health volunteer | ask:m146
150 | rights | بلاغ منشأة أو ممارس غير مرخص/Reporting an unlicensed place or person | ask:m147
151 | rights | رأيي في قرار قبل صدوره/My view on a draft decision | ask:m148
152 | file | إخفاء جزء من ملفي/Hiding part of my record | ask:m149
153 | rights | لماذا رُفض طلبي؟/Why was my request refused? | ask:m150
154 | rights | وفاة في المنزل/A death at home | ask:m151
155 | rights | نقل متوفى إلى محافظة أخرى/Moving the deceased to another governorate | ask:m152
156 | rights | ما تحتاجه الأسرة بعد الوفاة/What the family needs after a death | ask:m153
157 | book | دعم الحزن/Grief support | ask:m154
158 | rights | طلب ملف متوفى/A deceased person’s record | ask:m155
159 | file | من لا يملك قراره/A person who cannot decide alone | ask:m156
160 | file | بطاقة طوارئ على الهاتف المقفول/Emergency card on a locked phone | ask:m113
161 | file | مصري يعيش بالخارج/An Egyptian living abroad | ask:m140
162 | meds | أول وصفة والبديل المتاح/A first prescription and its alternative | ask:m158
163 | meds | طعام أو أعشاب مع دوائي/Food or herbs with my medicine | ask:m159
164 | file | بلا هاتف أو قراءة، أو كفيف أو أصم/No phone or reading, or blind or deaf | ask:m160
165 | book | بعد فقد الحمل/After losing a pregnancy | ask:m162
166 | file | بياناتي والأبحاث/My data and research | tool:study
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
31 | سكن العاملين/Staff housing | ask:e34
32 | استقالة/Resignation | ask:e35
33 | بلوغ المعاش/Reaching retirement | ask:e36
34 | العودة من الإجازة/Return from leave | ask:e38
35 | عمل إضافي أو استدعاء/Overtime or call-out | ask:e39
36 | العمل في مكان آخر/Work in another place | ask:e40
37 | إفصاح عن تعارض مصالح/Conflict of interest statement | ask:e41
38 | هدية أو ضيافة/Gift or hospitality | ask:e42
39 | إثبات تقديم إقرار الذمة المالية/Proof of filing the asset statement | ask:e43
40 | قرابة في مكان العمل/A relative at work | ask:e44
41 | اعتداء على موظف/Assault on an employee | ask:e45
42 | تطعيم وفحص العاملين/Staff vaccines and checks | ask:e46
43 | دعم سري بعد حادث/Confidential support after an incident | ask:e47
44 | حماية موظفة حامل/Protecting a pregnant employee | ask:e48
45 | تسليم منصب/Handing over a post | ask:e51
46 | مؤشر خرج عن الحد/An indicator outside its limit | ask:e52
47 | بدل عدوى ونوبات/Infection and shift allowance | ask:e53
48 | لم أجد ما أحتاجه في العمل/A service missing at work | ask:e54
`
export const AFFAIRS = STAFF_ROWS.trim().split('\n').map((r) => { const [no, name, way] = r.split('|').map((x) => x.trim()), i = way.indexOf(':'); return { no: +no, name: two(name), way: way.slice(0, i) as 'ask' | 'go', to: way.slice(i + 1) } })
