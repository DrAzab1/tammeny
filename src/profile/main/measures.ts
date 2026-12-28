import { l, type L } from '../../rules'

// The one dictionary of figures. A figure with two meanings is a mistake, and a figure that is not here is not shown.
export type Unit = 'p' | 'k' | 'min' | 'day' | 'hour' | 'n' | 'avg' | 'pt'
export type Group = 'out' | 'time' | 'med' | 'safe' | 'say' | 'prev' | 'staff' | 'money' | 'fair'
export interface Measure {
  id: string; group: Group; name: L; ask: L; num: L; den: L; unit: Unit; owner: number; pair: L; target: number; up: boolean; src: L; not: L; act: L; v: number
  /** Where it is counted, the usual level, and how many records a month one place has. */
  at: 'h' | 'u' | 'a'; base: number; size: number
}
export const GROUP_NAME: Record<Group, L> = { out: l('النتيجة للمريض', 'Results for the patient'), time: l('الوصول والوقت', 'Access and time'), med: l('الدواء', 'Medicines'), safe: l('السلامة', 'Safety'), say: l('رأي الناس', 'What people say'), prev: l('الوقاية', 'Prevention'), staff: l('العاملون', 'Staff'), money: l('المال والأصول', 'Money and assets'), fair: l('العدالة والثقة', 'Fairness and trust') }
/** Whom a group leaves out, where its records come from, and what to do outside the limit. */
const G: Record<Group, [L, L, L]> = {
  out: [l('من توفي أو انتقل إلى مكان آخر', 'People who died or moved away'), l('الملف الطبي', 'The medical record'), l('مراجعة ملفات من خرجوا عن الهدف', 'Review the records outside the target')],
  time: [l('زيارة بلا وقت مسجل', 'A visit with no recorded time'), l('أوقات الزيارات والمواعيد', 'Visit and booking times'), l('إضافة ساعات أو تحويل إلى مكان أقرب', 'Add hours, or send people to a nearer place')],
  med: [l('دواء أوقفه الطبيب', 'Medicine stopped by the doctor'), l('خطة الجرعات وسجل الصرف', 'Dose plan and dispensing record'), l('سؤال الصيدلية عن السبب وتوفير البديل', 'Ask the pharmacy why, and supply an alternative')],
  safe: [l('بلاغ مكرر', 'A repeated report'), l('سجل السلامة وقوائم الأمان', 'Safety record and checklists'), l('تحليل السبب خلال أسبوعين', 'Find the cause within two weeks')],
  say: [l('رسالة ليست شكوى', 'A message that is not a complaint'), l('الشكاوى وتقييم الزيارات', 'Complaints and visit ratings'), l('رد مكتوب وحل السبب المتكرر', 'A written reply, and fix what repeats')],
  prev: [l('مانع طبي مسجل', 'A recorded medical reason'), l('سجل التطعيم والمبادرات والمعمل', 'Vaccination, screening and laboratory records'), l('زيارة من فاته الموعد', 'Visit those who missed it')],
  staff: [l('من في إجازة معتمدة', 'Staff on approved leave'), l('النوبات والملف الوظيفي', 'Shifts and staff records'), l('ندب أو تعيين حسب العجز', 'Second or hire by the shortage')],
  money: [l('عملية أُلغيت', 'A cancelled transaction'), l('المشتريات والمخازن والمطالبات', 'Purchases, stores and claims'), l('مراجعة البند مع مالكه', 'Review the item with its owner')],
  fair: [l('سجل بلا مكان', 'A record with no place'), l('السجلات مع درجة الدليل', 'Records with their evidence'), l('توجيه الموارد إلى الأقل', 'Move resources to the lowest')],
}
const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
// number | group | name | question | numerator | denominator | unit | owner | paired with | target | better | where | usual | size
const ROWS = `
1 | out | ضغط منضبط/Blood pressure on target | هل ضغط المرضى تحت السيطرة؟/Is blood pressure under control? | آخر قراءة داخل الهدف/Last reading on target | مرضى الضغط بقراءة خلال 6 أشهر/Patients with a reading in 6 months | p | 87 | فقد المتابعة/Lost to follow-up | 70 | up | a | 62 | 40
2 | out | سكر منضبط/Diabetes on target | هل السكر تحت السيطرة؟/Is diabetes under control? | آخر سكر تراكمي داخل الهدف/Last HbA1c on target | مرضى السكر بتحليل خلال 6 أشهر/Patients tested in 6 months | p | 87 | هبوط السكر/Low blood sugar | 60 | up | a | 52 | 22
3 | out | عودة غير مخططة خلال 30 يومًا/Unplanned return within 30 days | هل خرج المريض قبل أوانه؟/Did patients leave too early? | دخول طارئ بعد الخروج/Emergency return after discharge | كل خروج حي/All live discharges | p | 60 | مدة الإقامة/Length of stay | 8 | down | h | 9 | 24
4 | out | وفاة داخل المستشفى/Deaths in hospital | كم توفي ممن دخلوا؟/How many admitted people died? | وفيات/Deaths | حالات الدخول/Admissions | p | 60 | تحويل قبل الوفاة/Transfer before death | 3 | down | h | 3 | 60
5 | out | وفيات كان يمكن منعها/Deaths that could be prevented | أين نفقد الناس؟/Where do we lose people? | قررت اللجنة أنها كان يمكن منعها/The committee said preventable | وفيات روجعت/Deaths reviewed | p | 52 | نسبة ما روجع/Share reviewed | 10 | down | h | 24 | 3
6 | out | وفيات الأمهات/Maternal deaths | هل الحمل والولادة آمنان؟/Are pregnancy and birth safe? | وفيات حتى 42 يومًا بعد الولادة/Deaths up to 42 days after birth | مواليد أحياء/Live births | k | 83 | اكتمال الإبلاغ/Complete reporting | 0.4 | down | h | 0.5 | 90
7 | out | من الاشتباه في ورم إلى أول علاج/From suspected cancer to treatment | كم يومًا يضيع قبل العلاج؟/How many days are lost before treatment? | الأيام حتى أول علاج/Days to first treatment | من تأكد تشخيصه/Confirmed diagnoses | day | 1 | من لم يبدأ/Never started | 45 | down | h | 52 | 2
8 | out | ألم أُعيد تقييمه بعد العلاج/Pain checked again after treatment | هل سألنا المريض مرة ثانية؟/Did we ask again? | قيس ألمه مرة ثانية في المدة/Checked again in time | عولج من ألم شديد/Treated for severe pain | p | 52 | لا شيء/None | 90 | up | h | 74 | 18
9 | time | الانتظار حتى الطبيب/Waiting for the doctor | كم ينتظر المريض؟/How long do patients wait? | الدقائق من الوصول إلى التشخيص/Minutes from arrival to diagnosis | زيارات بها الوقتان/Visits with both times | min | 60 | غادر قبل الكشف/Left before being seen | 30 | down | a | 31 | 4
9.1 | time | الانتظار حتى الفرز/Waiting for triage | متى يُقاس الخطر؟/When is the risk measured? | الدقائق من الوصول إلى الفرز/Minutes from arrival to triage | زيارات بها الوقتان/Visits with both times | min | 60 | غادر قبل الكشف/Left before being seen | 10 | down | a | 8 | 4
9.2 | time | زمن المعمل/Laboratory time | متى تظهر النتيجة؟/When is the result ready? | الدقائق من العينة إلى النتيجة/Minutes from sample to result | عينات لها نتيجة/Samples with a result | min | 48 | عينة أُعيدت/Repeated samples | 60 | down | a | 58 | 3
9.3 | time | زمن الصيدلية/Pharmacy time | كم ينتظر المريض دواءه؟/How long for the medicine? | الدقائق من الروشتة إلى الصرف/Minutes from prescription to dispensing | روشتات صُرفت/Prescriptions dispensed | min | 55 | أخطاء الدواء/Medicine errors | 15 | down | a | 12 | 4
9.4 | time | مدة الزيارة/Length of the visit | كم تستغرق الزيارة كلها؟/How long is the whole visit? | الدقائق من الوصول إلى الخروج/Minutes from arrival to exit | زيارات انتهت/Finished visits | min | 60 | رضا المريض/Patient satisfaction | 120 | down | a | 98 | 4
10 | time | غادر قبل الكشف/Left before being seen | من يئس من الانتظار؟/Who gave up waiting? | وصل ولم يُكشف عليه/Arrived and was not seen | كل من وصل/All arrivals | p | 60 | الانتظار/Waiting time | 3 | down | a | 4 | 120
11 | time | غياب عن موعد/Missed appointments | كم موعدًا ضاع؟/How many appointments were lost? | لم يحضر ولم يُلغِ/Did not come or cancel | مواعيد حان وقتها/Appointments due | p | 86 | تذكير وصل/Reminders delivered | 10 | down | a | 14 | 45
12 | time | أول موعد متاح/First free appointment | متى أقرب موعد؟/How soon is the next one? | الأيام حتى أقرب موعد/Days to the nearest slot | عيادات كل تخصص/Clinics of each specialty | day | 60 | غياب عن موعد/Missed appointments | 7 | down | a | 8 | 2
13 | time | إحالة وصلت وعاد ردها/Referrals answered | هل عرف الطبيب ما حدث لمريضه؟/Did the doctor hear back? | إحالات بها رد للمحيل/Referrals with a reply | كل الإحالات/All referrals | p | 60 | إحالات رُفضت/Refused referrals | 80 | up | a | 66 | 14
14 | time | وصول الإسعاف/Ambulance arrival | كم دقيقة حتى تصل السيارة؟/How many minutes to arrive? | الدقائق من البلاغ إلى الوصول/Minutes from call to arrival | بلاغات عاجلة/Urgent calls | min | 66 | بلاغ بلا سيارة/Calls with no vehicle | 12 | down | h | 13 | 4
15 | time | قائمة انتظار الجراحة/Waiting for surgery | كم ينتظر من يحتاج عملية؟/How long to an operation? | الأيام حتى العملية/Days to the operation | من ينتظر الآن/People waiting now | day | 60 | عمليات أُلغيت/Cancelled operations | 60 | down | h | 71 | 3
16 | med | جرعات فائتة في المستشفى/Doses missed in hospital | هل أخذ المريض جرعته؟/Did patients get their dose? | لم تُعطَ أو تأخرت عن المسموح/Not given, or too late | كل الجرعات المستحقة/All doses due | p | 55 | سبب التفويت/Reason missed | 5 | down | h | 5 | 260
17 | med | انتظام استلام الدواء/Steady collection of medicine | هل يستلم المريض دواءه كل شهر؟/Is medicine collected monthly? | غطى الدواء 80% من الأيام فأكثر/Covered for 80% of days or more | مرضى لهم علاج شهري/Patients on monthly medicine | p | 55 | نقص الدواء/Medicine shortage | 80 | up | a | 68 | 32
17.1 | med | جرعة فاتت في المنزل/Dose missed at home | من نسي جرعته في المنزل؟/Who forgot a dose at home? | سجّل «نسيت» مرة على الأقل/Recorded a missed dose | سجّلوا أي إجابة/Recorded any answer | p | 55 | من لم يسجل شيئًا/Recorded nothing | 15 | down | u | 21 | 24
18 | med | مطابقة أدوية خلال 24 ساعة/Medicines matched within 24 hours | هل عرفنا أدويته قبل العلاج؟/Did we know their medicines? | دخول تمت مطابقته/Admissions matched | كل دخول/All admissions | p | 55 | فروق وُجدت/Differences found | 90 | up | h | 71 | 30
19 | med | تدخلات صيدلية قُبلت/Pharmacy advice accepted | هل يسمع الطبيب للصيدلي؟/Do doctors accept the advice? | توصيات قبلها الطبيب/Advice accepted | توصيات رُد عليها/Advice answered | p | 55 | تدخلات لكل 100 يوم/Advice per 100 days | 80 | up | h | 77 | 14
20 | med | مضاد حيوي روجع بعد 48 ساعة/Antibiotics reviewed at 48 hours | هل ما زال المضاد لازمًا؟/Is the antibiotic still needed? | مضادات روجعت/Antibiotics reviewed | استمرت أكثر من 48 ساعة/Continued beyond 48 hours | p | 55 | أيام المضاد/Days of antibiotics | 90 | up | h | 63 | 16
21 | med | أخطاء الدواء/Medicine errors | كم خطأ أبلغنا عنه؟/How many errors were reported? | بلاغات خطأ/Error reports | أيام إقامة/Days of stay | k | 52 | نسبة ما وصل للمريض/Share that reached patients | 4 | down | h | 4 | 240
22 | med | أيام نفاد صنف أساسي/Days without a basic medicine | كم يومًا غاب دواء أساسي؟/How many days was one missing? | أيام كان الرصيد فيها صفرًا/Days with no stock | أصناف في أيام/Items by days | p | 55 | منتهي الصلاحية/Expired stock | 2 | down | a | 3 | 150
23 | safe | بلاغات سلامة/Safety reports | هل يبلّغ العاملون عن الخطر؟/Do staff report danger? | بلاغات/Reports | أيام إقامة/Days of stay | k | 52 | نسبة ما به ضرر/Share with harm | 12 | up | h | 9 | 240
24 | safe | سقوط مع إصابة/Falls with injury | هل المكان آمن للمريض؟/Is the place safe? | حالات سقوط بإصابة/Falls with injury | أيام إقامة/Days of stay | k | 52 | فحص خطر السقوط/Fall risk checks | 0.5 | down | h | 0.8 | 240
25 | safe | عدوى مكتسبة/Infections caught in care | هل سبّب العلاج عدوى؟/Did care cause an infection? | حالات عدوى/Infections | أيام استخدام الجهاز/Device days | k | 79 | نظافة الأيدي/Hand hygiene | 2 | down | h | 3 | 160
26 | safe | قائمة أمان العملية كاملة/Complete surgery checklist | هل راجعنا كل شيء قبل العملية؟/Was everything checked first? | اكتملت قبل البدء/Complete before starting | كل العمليات/All operations | p | 52 | عمليات أُلغيت/Cancelled operations | 100 | up | h | 91 | 16
27 | safe | نتيجة حرجة قرأها طبيب في مدتها/Critical results read in time | هل وصل الخطر إلى الطبيب؟/Did the danger reach a doctor? | نتائج قُرئت في المدة/Results read in time | كل النتائج الحرجة/All critical results | p | 52 | نتيجة بلا قارئ/Results nobody read | 95 | up | h | 86 | 9
28 | safe | فحص تغذية خلال 24 ساعة/Nutrition check within 24 hours | هل عرفنا من يحتاج تغذية؟/Do we know who needs nutrition? | دخول فُحص/Admissions checked | دخول أطول من يوم/Stays longer than a day | p | 112 | معرض للخطر وله خطة/At risk with a plan | 85 | up | h | 58 | 24
29 | say | شكاوى لكل 1,000 زيارة/Complaints per 1,000 visits | أين يشتكي الناس أكثر؟/Where do people complain most? | شكاوى/Complaints | زيارات/Visits | k | 37 | نسبة من قيّم/Share who rated | 5 | down | a | 5 | 260
30 | say | شكاوى حُلت في مدتها/Complaints solved in time | هل نحل ما يشتكون منه؟/Do we solve them? | أُغلقت بحل/Closed with a solution | شكاوى حان موعدها/Complaints due | p | 37 | أُعيد فتحها/Opened again | 85 | up | a | 73 | 4
31 | say | رضا عن الزيارة/Satisfaction with the visit | كيف كانت الزيارة؟/How was the visit? | مجموع الدرجات من 5/Total of scores out of 5 | من قيّم/People who rated | avg | 37 | شكاوى/Complaints | 4.2 | up | a | 3.9 | 26
32 | say | لم أجد ما أحتاجه/I did not find what I need | ماذا نسينا؟/What did we forget? | طلبات بلا خدمة/Requests with no service | كل عمليات البحث/All searches | k | 37 | لا شيء/None | 5 | down | a | 6 | 40
33 | prev | تطعيم مكتمل في عمره/Vaccinated on time | هل أطفالنا محميون؟/Are our children protected? | أكملوا الجدول/Completed the schedule | وصلوا إلى العمر/Reached the age | p | 81 | موانع/Medical reasons | 95 | up | u | 91 | 26
34 | prev | إيجابي بدأ العلاج في موعده/Found by screening and treated in time | هل الفحص أفاد؟/Did screening help? | بدأوا خلال 14 يومًا/Started within 14 days | نتيجتهم إيجابية/Positive results | p | 53 | من فُقد/People lost | 85 | up | a | 64 | 8
35 | prev | حامل بزيارات كاملة/All antenatal visits made | هل تتابع الحوامل؟/Are pregnancies followed? | أتممن الزيارات حسب الأسبوع/Visits complete for the week | حوامل مسجلات/Registered pregnancies | p | 83 | حمل خطر/High-risk pregnancies | 80 | up | u | 71 | 16
36 | prev | مخالط أكمل المتابعة/Contacts followed to the end | هل أوقفنا العدوى؟/Did we stop the spread? | أكملوا المدة/Finished the period | كل المخالطين/All contacts | p | 81 | حالات ثانوية/Secondary cases | 90 | up | u | 82 | 9
37 | prev | عينة مياه غير مطابقة أُغلقت/Failed water samples closed | هل صُحح الخلل؟/Was the fault fixed? | صُححت وأُعيد قياسها/Fixed and tested again | كل غير المطابق/All failed samples | p | 69 | زمن الإغلاق/Time to close | 95 | up | u | 84 | 4
38 | staff | مريض لكل ممرض في النوبة/Patients for each nurse | هل التمريض يكفي؟/Are there enough nurses? | مرضى/Patients | ممرضون حضروا/Nurses present | avg | 95 | عمل إضافي/Overtime | 6 | down | h | 7.4 | 12
39 | staff | عجز التخصصات/Specialty shortage | أي وظيفة لا نجد لها أحدًا؟/Which posts are empty? | وظائف شاغرة/Vacant posts | وظائف معتمدة/Approved posts | p | 110 | ترك الخدمة/Leaving service | 10 | down | a | 17 | 24
40 | staff | ترك الخدمة/Leaving service | كم يتركنا كل سنة؟/How many leave each year? | تركوا الخدمة/Left | متوسط العاملين/Average staff | p | 110 | سبب الترك/Reason for leaving | 5 | down | a | 6 | 60
41 | staff | غياب عن العمل/Absence from work | كم يوم عمل ضاع؟/How many work days were lost? | أيام غياب/Days absent | أيام عمل/Work days | p | 110 | إصابات العمل/Work injuries | 4 | down | a | 5 | 220
42 | staff | ترخيص ينتهي خلال 90 يومًا/Licences ending in 90 days | من يحتاج إلى تجديد؟/Who needs to renew? | ممارسون/Practitioners | العاملون المرخصون/Licensed staff | p | 42 | عمل بترخيص منتهٍ/Work on an expired licence | 5 | down | a | 7 | 30
43 | staff | إصابة أو اعتداء على العاملين/Staff hurt or attacked | هل العاملون آمنون؟/Are staff safe? | حالات/Cases | العاملون/Staff | k | 76 | بلاغ أُغلق/Reports closed | 5 | down | a | 8 | 60
44 | money | تكلفة الحالة/Cost of a case | كم تكلف الحالة الواحدة؟/What does one case cost? | التكلفة بالمئات/Cost in hundreds | حالات من النوع نفسه/Cases of the same type | avg | 40 | نتيجة الحالة/Result of the case | 42 | down | h | 46 | 14
45 | money | مطالبات مردودة/Claims returned | لماذا تعود المطالبات؟/Why do claims come back? | مطالبات رُدت/Claims returned | مطالبات أُرسلت/Claims sent | p | 100 | زمن السداد/Time to payment | 8 | down | a | 13 | 34
46 | money | المنصرف من المعتمد/Spent from the budget | هل نصرف في وقته؟/Do we spend on time? | المدفوع والمرتبط به/Paid and committed | المعتمد/Approved | p | 100 | تقدم المشروع/Project progress | 90 | up | a | 78 | 40
47 | money | شراء بمنافسة/Competitive purchase | هل قارنّا العروض؟/Did we compare offers? | عقود بأكثر من عرض/Contracts with several offers | كل العقود/All contracts | p | 101 | زمن الشراء/Time to buy | 90 | up | a | 81 | 6
48 | money | جهاز متوقف/Equipment stopped | كم ساعة ضاعت؟/How many hours were lost? | ساعات توقف/Hours stopped | ساعات تشغيل مخططة/Planned hours | p | 105 | صيانة وقائية تمت/Planned maintenance done | 5 | down | h | 8 | 180
49 | money | هالك وانتهاء صلاحية/Waste and expiry | كم أتلفنا؟/How much was wasted? | قيمة ما أُتلف/Value destroyed | قيمة المخزون/Value of stock | p | 103 | نفاد الدواء/Medicines out of stock | 2 | down | a | 3 | 160
50 | fair | الفرق بين أفضل وأسوأ إدارة صحية/Gap between best and worst district | هل الخدمة عادلة؟/Is the service fair? | الفرق في انضباط الضغط/Difference in blood pressure control | الإدارات الصحية/Health districts | pt | 39 | حجم كل إدارة/Size of each district | 10 | down | a | 0 | 0
51 | fair | نتيجة ذوي الإعاقة/Results for people with disability | هل يصل العلاج إلى الجميع؟/Does care reach everyone? | حالتهم منضبطة/On target | مرضى لهم إعاقة مسجلة/Patients with a recorded disability | p | 39 | فئة صغيرة/Small groups | 62 | up | a | 51 | 5
52 | fair | أفعال بدليلها المطلوب/Actions with the evidence they need | هل نصدق أرقامنا؟/Can we trust our figures? | أفعال لها درجة الدليل/Actions with full evidence | أفعال تحتاج دليلًا/Actions that need evidence | p | 28 | مسجل «بسبب»/Recorded with a reason | 95 | up | a | 78 | 24
53 | fair | فتح ملف بلا علاقة علاج/Records opened without a care reason | من يفتح ملفًا لا يخصه؟/Who opens a record without cause? | بلا سبب مقبول/Without an accepted reason | كل مرات الفتح/All openings | p | 97 | زمن المراجعة/Time to review | 0.5 | down | a | 0.8 | 420
`
export const MEASURES: Measure[] = ROWS.trim().split('\n').map((r) => {
  const c = r.split('|').map((x) => x.trim()), g = c[1] as Group
  return { id: c[0], group: g, name: two(c[2]), ask: two(c[3]), num: two(c[4]), den: two(c[5]), unit: c[6] as Unit, owner: +c[7], pair: two(c[8]), target: +c[9], up: c[10] === 'up', at: c[11] as Measure['at'], base: +c[12], size: +c[13], not: G[g][0], src: G[g][1], act: G[g][2], v: 1 }
})
export const measureOf = (id: string) => MEASURES.find((m) => m.id === id)!
/** Figures on other pages, and the definition each one follows. */
export const SHOWN: Record<string, string> = { control: '1', began: '34', deaths: '5', proof: '52', gap: '50', miss: '32', door2doc: '9', triage: '9.1', lab: '9.2', pharm: '9.3', stay: '9.4' }
/** One sentence can ask for four different things about a missed dose. */
export const DOSE = ['16', '17.1', '17', '33']
export const DOSE_NAME: Record<string, [L, L]> = {
  16: [l('جرعة لم تُعطَ في المستشفى', 'A dose not given in hospital'), l('ثقة عالية: بمسح الرمز', 'High trust: scanned')],
  17.1: [l('جرعة فاتت في المنزل', 'A dose missed at home'), l('ثقة منخفضة: قول المريض', 'Low trust: what the patient said')],
  17: [l('دواء لم يُستلم', 'Medicine not collected'), l('ثقة متوسطة: استلم، ولا نعرف هل تناوله', 'Medium trust: collected, perhaps not taken')],
  33: [l('تطعيم فات موعده', 'A vaccine missed'), l('ثقة عالية: سجل التطعيم', 'High trust: vaccination record')],
}
/** Words people use for a measure, beside its own name. */
export const WORDS: Record<string, string> = { 1: 'ضغط pressure hypertension', 2: 'سكر diabetes sugar', 3: 'عودة دخول readmission', 4: 'وفاه وفيات deaths died', 9: 'انتظار ينتظر wait waiting', 10: 'غادر left', 11: 'غياب موعد مواعيد missed appointments', 14: 'اسعاف ambulance', 15: 'جراحه عمليات surgery', 22: 'نفاد نقص دواء shortage stock', 23: 'بلاغات سلامه safety', 25: 'عدوي infection', 29: 'شكوي شكاوي اشتكي يشتكي complaints complained', 31: 'رضا تقييم satisfaction', 33: 'تطعيم vaccinated vaccination', 35: 'حامل حوامل pregnant antenatal', 38: 'تمريض ممرض nurse nurses', 39: 'عجز vacancies', 45: 'مطالبات claims', 48: 'جهاز اجهزه متوقف equipment', 53: 'ملف خصوصيه privacy' }
export const REASONS: Record<string, L> = { night: l('غير متوفر ليلًا', 'Not available at night'), stock: l('نقص دواء', 'Medicine shortage'), side: l('عرض جانبي', 'A side effect'), cost: l('التكلفة', 'Cost'), forgot: l('نسيان', 'Forgotten'), far: l('بُعد المكان', 'Too far') }
export const DEPTS4: Record<string, L> = { med: l('الباطنة', 'Internal medicine'), surg: l('الجراحة', 'Surgery'), icu: l('الرعاية المركزة', 'Intensive care'), kids: l('الأطفال', 'Children') }
export const AGES: L[] = [l('أقل من 18', 'Under 18'), l('18 إلى 39', '18 to 39'), l('40 إلى 59', '40 to 59'), l('60 فأكثر', '60 and over')]
export const COVERS: Record<string, L> = { uhi: l('التأمين الشامل', 'Universal insurance'), hio: l('التأمين الصحي', 'Health insurance'), state: l('نفقة الدولة', 'State funding') }
