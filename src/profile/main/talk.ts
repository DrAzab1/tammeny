// How people ask for each service, spelled as they say it. These words are matched on the device and never shown.
// target | phrases. A target is the number of a service, or a request type. All the words of a phrase must be there, in any order,
// and a word also matches the start of a longer one.
export const TALK_ROWS = `
1 | تغذيه نصايح, اكل صحي, اكل ايه, تخسيس, اخس, رجيم, دايت, food advice, healthy eating, diet
2 | كتله الجسم, وزني زايد, وزني مثالي, حساب الوزن, سمنه, bmi, body mass, overweight
3 | رياضه, امشي قد, تمارين رياضيه, نشاط بدني, exercise tips, physical activity
4 | معلومات صحيه, توعيه, health topic
5 | قافله, قوافل, convoy
6 | مبادره, مبادرات, حمله الكشف, initiative
7 | تطعيم الكبار, تطعيم الانفلونزا, تطعيم انفلونزا, تطعيم كبار, تطعيم كورونا, عايز اتطعم, عايزه اتطعم, لقاح الانفلونزا, flu shot, adult vaccine
8 | ابطل سجاير, ابطل تدخين, بطل تدخين, الاقلاع عن التدخين, سجاير, السجاير, quit smoking, stop smoking
9 | مكتيب, اكتئاب, اكتياب, مخنوق, زهقان من حياتي, نفسيتي, دكتور نفسي, نفسي تعبان, قلق, قلقان, جلسات نفسيه, حزين, محتاج اتكلم, depress, anxious, mental health, therapist, i need to talk
10 | اسعافات اوليه, first aid
11 | اتبرع بالدم, اتبرع بدم, تبرع بالدم, متبرع دم, donate blood
12 | شهاده صحيه, شهاده اغذيه, لياقه, كارت صحي, كشف لياقه, fitness certificate, food handler
13 | تطعيم السفر, تطعيم سفر, تطعيمات السفر, مسافر تطعيم, حمي صفرا, travel vaccine
14 | تنبيهات منطقتي, وباء, مرض منتشر, area alert
15 | مقبل علي الزواج, قبل الجواز, قبل الزواج, هتجوز, هتجوز كشف, فحص الجواز, فحص زواج, premarital, before marriage
16 | تنظيم الاسره, منع الحمل, لولب, وسيله حمل, حبوب منع, family planning, contraception
17 | حامل, متابعه الحمل, متابعه حمل, سونار حمل, انا في الشهر, pregnan
18 | بعد الولاده, نفاس, رضاعه, ارضع, بيرضع, postnatal, after birth, breastfeed
19 | مولود جديد, فحص المولود, تحليل الغده للمولود, كعب المولود, السمع للمولود, newborn
20 | اطعم ابني, اطعم بنتي, تطعيم ابني, تطعيم بنتي, تطعيم, اطعم الواد, تطعيمات الطفل, تطعيم الاطفال, تطعيم البيبي, نمو ابني, وزن ابني, child vaccine, vaccin
21 | صحه الطالب, طبيب المدرسه, زايره صحيه, school health
22 | مراهق, سن المراهقه, teenager
23 | كبار السن, ابويا كبير, امي كبيره, جدي, جدتي, مسن, elderly
24 | اعاقه, معاق, كارت الخدمات, ذوي الهمم, disab
25 | برعي ابويا, برعي امي, مريض في البيت, راقد في السرير, قرح فراش, caregiver, caring for
26 | اروح فين, اذهب فين, اروح انهي, where do i go, where should i go
27 | حجز, احجز, ميعاد, معاد, موعد, عايز اكشف, عايزه اكشف, كشف, عايز دكتور, زياره دكتور, book, appointment, see a doctor
28 | دوري امتي, دوري, رقمي كام, قدامي كام, my turn, queue
29 | اجهز ايه, احضر ايه, اجيب ايه معايا, before the visit
30 | دكتور يكلمني, دكتوره تكلمني, يكلمني دكتور, دكتور يتصل, الدكتور يكلمني, اكلم دكتور, استشاره عن بعد, استشاره تليفون, استشاره, مكالمه مع دكتور, دكتور بالتليفون, دكتور اونلاين, doctor to call, call from a doctor, talk to a doctor, call me, online doctor, consultation
31 | راي تاني, راي دكتور تاني, دكتور تاني, اتاكد من التشخيص, second opinion
32 | تحويل, احاله, يحولني, مستشفي اكبر, تحويل لمستشفي, referral, refer me
33 | اقيم, تقييم الزياره, rate my visit
34 | خطه علاجي, خطه العلاج, care plan
35 | ميعاد الدوا, مواعيد الدوا, مواعيد ادويتي, انسي الدوا, بنسي الدوا, نسيت الدوا, فكرني بالدوا, جرعه النهارده, medicine reminder, forgot my medicine
36 | قياسات المنزل, اقيس الضغط في البيت, اقيس السكر في البيت, جهاز الضغط, home reading
37 | الدوا خلص, دوايا خلص, علاجي خلص, العلاج خلص, صرف الدوا, اصرف الدوا, اصرف العلاج, دوا الشهر, علاج الشهر, صرف شهري, روشته الشهر, اجدد الروشته, روشته, دوا, دواء, refill, ran out of medicine, monthly medicine, medicine, prescription
38 | الدوا ده لايه, باخد الدوا ليه, دوايا بيعمل ايه, what is my medicine for
39 | اسال الصيدلي, سؤال صيدلي, سؤال عن دوا, سؤال عن الدوا, اخد الدوا مع, الدوا قبل الاكل, ask the pharmacist, question about medicine
40 | النتيجه, نتيجه, نتايج, نتيجه التحليل, نتيجه التحاليل, نتيجه الاشعه, التحليل طلع, التحاليل طلعت, الاشعه طلعت, اشرحلي النتيجه, result
41 | سكر, السكر عالي, السكر واطي, انسولين, متابعه السكر, diabet, sugar, insulin
42 | كلي, الكلي, غسيل كلوي, غسيل الكلي, dialysis, kidney
43 | انا في المستشفي, يومي في المستشفي, my day in hospital
44 | وجبه المستشفي, اكل المستشفي, حساسيه اكل, hospital meal
45 | موافقه علي عمليه, اوافق علي الاجراء, اقرار, consent
46 | زياره مريض, ازور مريض, مرافق, visit a patient, companion
47 | ميعاد العمليه, عمليه, عمليات, دوري في العمليه, قايمه الجراحه, جراحه, surgery, operation
48 | الخروج من المستشفي, هخرج من المستشفي, هخرج امتي, خروج من المستشفي, leave hospital, discharge
49 | بعد ما خرجت, متابعه بعد الخروج, خرجت من المستشفي, after discharge
50 | كيماوي, كيماوي جلسه, ورم, سرطان, اورام, cancer, chemo, tumour
51 | دكتور تغذيه, عياده تغذيه, اخصايي تغذيه, dietitian, nutrition clinic
52 | علاج طبيعي, جلسات علاج طبيعي, تاهيل, physio
54 | مرض نادر, مرض وراثي, ضمور, rare disease, genetic
55 | زراعه كلي, زراعه كبد, زراعه, transplant
56 | طرف صناعي, كرسي متحرك, جهاز تعويضي, عكاز, prosthe, wheelchair
57 | رعايه تلطيفيه, مسكنات شديده, palliative
58 | العلبه سليمه, العلبه اصليه, الدوا اصلي, الدوا سليم, is this medicine genuine, check the pack
59 | الاقي الدوا فين, الاقي دوايا, فين الدوا, صيدليه قريبه, صيدليه فيها, الدوا موجود فين, find my medicine, where is my medicine, pharmacy near
60 | الدوا ناقص, دوا ناقص, الدوا مش موجود, مش لاقي الدوا, مش لاقيه الدوا, مش لاقي العلاج, نقص دوا, عرض جانبي, الدوا تعبني, side effect, medicine shortage, cannot find my medicine
61 | توصيل, توصيل الدوا, وصلولي الدوا, الدوا لحد البيت, ابعتولي الدوا, deliver
62 | مين هيدفع, مين يدفع, التامين بيغطي, التامين يغطي, هدفع ولا لا, who pays, does insurance cover
63 | بكام, تكلفه العمليه, تكلفه الكشف, سعر العمليه, سعر الكشف, السعر, سعر, تكلفه, التكلفه, هيكلفني كام, هدفع كام, تمن, price, cost, how much
64 | نفقه الدوله, نفقه, علاج علي حساب الدوله, قرار علاج, state expense
65 | فلوسي ترجع, استرداد, اعتراض, ارجع فلوسي, appeal, refund
66 | مطالباتي, مطالبه التامين, my claims
67 | وثايقي, مستنداتي, فصيله دمي, كارت فصيله, شهاده, عايز شهاده, documents, certificate
68 | شهاده ميلاد, تسجيل مولود, اسجل ابني, birth certificate, register a birth
69 | نسخه من ملفي, تصحيح ملفي, بياناتي غلط, اصلح بياناتي, خصوصيه, copy of my record, privacy
70 | اشتكي, شكوي, شكاوي, اشكي, معامله وحشه, الدكتور ما جاش, الممرضه زعقت, complain
71 | خطا طبي, غلطه طبيه, الدكتور غلط, medical error, malpractice
72 | رشوه, فساد, بيطلب فلوس, طلب مني فلوس, سرقه, corrupt, bribe
74 | حضانه للمولود, سرير رعايه, رعايه مركزه, عنايه مركزه, حضانه فاضيه, intensive care, incubator
75 | كلم الوزاره, رقم الوزاره, خط ساخن, اكلم موظف, كلم موظف, ministry number, hotline
76 | سايح, جاي مصر اتعالج, medical tourism
77 | تحليل, تحاليل, احلل, تحليل دم, صوره دم, سحب عينه, عينه دم, lab test, blood test
78 | اشعه, اشعه مقطعيه, رنين, سونار, اشعه عاديه, x-ray, xray, scan, mri, ultrasound
79 | اتوفي, متوفي, توفي, توفت, وفاه, ابويا مات, امي ماتت, مات, تصريح دفن, شهاده وفاه, death, died, passed away
80 | تقرير طبي, تقرير بحالتي, medical report
81 | اجازه مرضيه, اجازه, اجازه من الشغل, عيان ومش هروح الشغل, sick leave
82 | اشترك في التامين, اشتراك التامين, اسجل في التامين, تامين صحي, join insurance, insurance
83 | تسمم من الاكل, تسمم غذايي, ناس كتير تعبت, مرض معدي, food poisoning, infectious
84 | الميه ملوثه, الميه ريحتها, ميه الشرب, water smells, dirty water
85 | عايزه احمل, نفسي احمل, قبل الحمل, استعداد للحمل, planning a pregnancy
86 | تاخر الانجاب, مش بخلف, ما بنخلفش, حقن مجهري, infertil
87 | حمل خطر, حامل والضغط, حامل وسكر, high risk pregnan
88 | بولد, هولد دلوقتي, ولدت في البيت, طلق, in labour
89 | لبن اطفال, لبن صناعي, لبن ابني, baby milk, formula
90 | ابني ما بيتكلمش, اتاخر في الكلام, تاخر الكلام, تاخر النمو, توحد, فرط حركه, speech delay, autism
91 | نظر ابني, سمع ابني, ابني مش بيشوف, ابني مش بيسمع, child hearing, child sight
92 | شهاده الحضانه, شهاده للمدرسه, ورق المدرسه, school certificate, nursery
93 | كفاله, طفل مكفول, foster
94 | حد بيضرب الطفل, طفل بيتضرب, حمايه طفل, child abuse
95 | كشف دوري, كشف شامل, فحص شامل, تشيك اب, checkup, check-up, annual check
96 | ضغط, الضغط عالي, قلب, متابعه القلب, blood pressure, heart follow
97 | ربو, حساسيه صدر, بخاخه, asthma, inhaler
98 | كبد, فيروس سي, liver, hepatitis
99 | مرض مزمن, غده, صرع, روماتويد, chronic, thyroid
100 | سن الياس, انقطاع الدوره, menopause
101 | كتله في الثدي, كشف الثدي, فحص الثدي, عنق الرحم, breast, mammogram, cervical
102 | بروستاتا, صحه الرجل, prostate
103 | نظاره, نظر, نظري, عيني, عيون, كشف نظر, رمد, glasses, eye test, eyes
104 | سماعه, سمعي, مش بسمع, ودني, وداني, hearing
105 | طفح, جلديه, هرش, حساسيه جلد, بقع في جلدي, حبوب في وشي, skin, rash
106 | مش بنام, مش عارف انام, ارق, ضهري, ظهري بيوجعني, الم مزمن, insomnia, back pain, chronic pain
107 | اتلوي, جزع, اصابه ملاعب, ركبتي, مفصل, sprain, sports injury, knee
108 | اتعورت في الشغل, اصابه عمل, اصابه شغل, work injury
109 | جوزي بيضربني, بيضربني, عنف, معنف, domestic violence, hits me
110 | بينسي, بتنسي, زهايمر, الذاكره, memory, alzheimer, dementia
111 | بيقع, وقع في البيت, falls at home
112 | دار مسنين, nursing home, care home
115 | عضه كلب, كلب عضني, قطه خربشت, عقرب, تعبان لدغ, لدغ, عضني, dog bite, snake, scorpion
116 | حرق, اتحرق, كسر, اتكسر, جرح, اتجرح, burn, fracture, wound
117 | بدور علي قريبي, قريبي مفقود, حد تايه, missing relative
118 | حجز الدخول, ادخل المستشفي, hospital admission
121 | لغه اشاره, مترجم, sign language, interpreter
124 | اخرج علي مسيوليتي, ارفض العلاج, refuse treatment
125 | انقل ابويا مستشفي, نقل مريض, انقل المريض, move the patient
126 | فاتوره, الحساب قبل الخروج, bill, invoice
127 | ممرضه في البيت, ممرض يجي البيت, تمريض منزلي, حقنه في البيت, غيار علي الجرح, غيار جرح, home nurs
128 | تحليل من البيت, عينه من البيت, سحب من البيت, معمل يجي البيت, home blood test, sample at home
homevisit | زياره منزليه, دكتور يجي البيت, دكتور في البيت, دكتور البيت, مش قادر اروح, كشف منزلي, home visit, doctor at home
129 | اسطوانه اكسجين, جهاز تنفس في البيت, استعير جهاز, borrow equipment, oxygen
130 | ادويه منتهيه, دوا منتهي, دوا قديم, ارمي الدوا, سن الابره, expired medicine
131 | ارفع تحليل, تحليل من بره, نتيجه من معمل بره, upload a result
132 | الدوا وانا مسافر, دوايا في السفر, medicine while travelling
133 | دوا جدول, دوا مخدر, controlled medicine
134 | الدوا مش في مصر, استورد دوا, import a medicine
135 | دوا مغشوش, الدوا مغشوش, الصيدليه غلت, سعر الدوا زياده, الدوا غالي, fake medicine, overpriced
136 | مش معايا اشترك, غير قادر, مش قادر ادفع, cannot afford
137 | غيرت شغلي والتامين, نقلت محافظه والتامين, changed job insurance
138 | تامين خاص, private insurance
139 | اتعالج بره, علاج بره مصر, السفر للعلاج, treatment abroad
140 | رخصه القياده, كشف الرخصه, رخصه سواقه, driving licence, driving license
141 | كشف التعيين, كشف طبي للشغل, كشف الجامعه, كشف طبي للجامعه, job medical, university medical
142 | تقرير بالانجليزي, ترجمه تقرير, translated report
143 | انقل ملفي, ابعت ملفي لدكتور, move my record, send my record
144 | لاجي, اجنبي مقيم, refugee, foreign resident
145 | حج, عمره, الحج, hajj, umrah
146 | نقلت محافظه, هنقل محافظه, عزلت, moving to another governorate
147 | اشارك في بحث, تجربه سريريه, join a study, clinical trial
148 | اتبرع باعضاي, التبرع بالاعضاء, organ don
149 | متطوع, اتطوع, volunteer
150 | عياده مش مرخصه, دكتور مزيف, مش مرخص, unlicensed
153 | طلبي اترفض, اترفض ليه, رفضوا طلبي, why was my request refused
157 | مش قادر انسي ابويا, حزن علي, فقدت ابويا, grief
160 | بطاقه طواري, emergency card
162 | بديل الدوا, دوا بديل, البديل, alternative medicine, substitute
163 | اعشاب, عسل مع الدوا, جريب فروت, herbs with, food with my medicine
165 | سقطت, سقط الحمل, اجهاض, miscarr
166 | بياناتي في الابحاث, my data in research
where | طلبي فين, فين طلبي, اين طلبي, طلبي وصل لفين, الطلب وصل, حاله الطلب, متابعه طلبي, where is my request, request status
clinic | سخنه, سخن, سخونه, حراره, حمي, بيكح, كحه, برد, زكام, رشح, صداع, دماغي بتوجعني, مغص, بطن, معدتي, بطني, اسهال, ترجيع, بيرجع, دوخه, زوري, لوز, fever, cough, headache, stomach, belly, sore throat, diarrh
dental | ضرس, ضرسي, سنان, سناني, اسنان, سنه بتوجعني, خلع, حشو, تقويم, لثه, tooth, teeth, dental, dentist
`
/** What to offer beside the best answer. */
export const BESIDE: Record<string, string> = { 30: '27', 27: '30', clinic: '30', dental: '27', 20: '19', 37: '61', 59: '60', 60: '59', 40: '77', 77: '128', 78: '40', 17: '87', 70: '71', 9: '30', homevisit: '30', 81: '80', 67: '80', 63: '62', where: '153', 103: '27', 96: '36', 41: '36', 127: 'homevisit', 79: '156', 7: '95', 32: '31', 47: '31' }
