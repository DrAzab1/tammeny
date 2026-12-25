import type { Level } from '../../org'
import { l, type L } from '../../rules'

// An invented agency with two levels only: branches and departments. It has fewer units than the main profile.
export const TREE = `
c 1|المستشفيات|Hospitals
.g 13|تشغيل المستشفيات|Hospital operations
.g 14|مشتقات الدم|Blood products
.g 55|الدواء|Medicines
.g 56|العيادات|Clinics
.g 57|لجان العلاج|Treatment panels
.g 58|التصوير الطبي|Medical imaging
.g 60|أقسام المستشفيات|Hospital departments
.g 61|التأهيل|Rehabilitation services
.g 62|خدمات الدم|Blood services
.g 67|الطوارئ والإسعاف|Emergency and ambulance
.g 112|غذاء المرضى|Patient meals
c 2|حماية الصحة|Health protection
.g 70|المعامل|Laboratories
.g 72|سلامة الماء والغذاء|Water and food safety
.g 79|السيطرة على العدوى|Infection prevention
.g 80|صحة المسافر|Traveller health
.g 81|الحد من العدوى|Infection reduction
.g 82|رصد الأوبئة|Outbreak monitoring
c 3|طب الأسرة|Family medicine
.g 83|الأم والطفل|Mother and child
.g 84|صحة الطلاب|Student health
.g 86|المراكز المحلية|Local centres
.g 87|الأمراض المزمنة|Chronic diseases
.g 89|تنظيم الأسرة|Family planning
c 4|الكوادر الصحية|Health workforce
.g 92|التعليم المستمر|Continuing education
.g 22|تطوير المهارات|Skills development
.g 94|توزيع الكوادر|Workforce placement
.g 95|شئون الممرضين|Nursing affairs
c 5|الخدمات المشتركة|Shared services
.g 24|التقنية|Technology
.g 25|الحسابات العامة|General accounts
.g 27|شئون الموظفين|Personnel
.g 97|أمن البيانات|Data security
.g 98|دعم الأنظمة|System support
.g 99|الأرقام والنشر|Figures and publishing
.g 100|المال|Money
.g 101|الشراء|Buying
.g 102|تمويل العلاج|Treatment funding
.g 103|المخازن المركزية|Central stores
.g 111|العيادات المتنقلة|Mobile clinics
.g 104|المشروعات|Projects
.g 105|الصيانة|Maintenance
.g 106|الأجهزة|Devices
.g 107|التنظيم الداخلي|Internal organisation
.g 109|الرواتب والمزايا|Pay and benefits
.g 110|ملفات الموظفين|Personnel files
c 12|الجودة|Quality
.g 42|تراخيص المنشآت|Facility licences
.g 52|الأمان والتفتيش|Safety and inspection
.g 53|البرامج الوطنية|National programmes
.g 54|متابعة الولايات|Provincial follow-up
c 7|الاستراتيجية|Strategy
.g 38|التخطيط|Planning
.g 39|قياس الأداء|Performance measurement
.g 40|اقتصاد الصحة|Health economy
c 9|المراكز المرجعية|Reference centres
c 10|الصحة النفسية|Mental health
.g 49|العلاج النفسي|Psychiatric care
c 6|مكتب الرئيس|Head's office
.g 32|سكرتارية القرارات|Decisions secretariat
.g 35|الشئون التشريعية|Legislative affairs
.g 36|التعاون الخارجي|External cooperation
.g 37|صوت المواطن|Citizen voice
g 28|الرقابة المستقلة|Independent review
g 29|المستشار القانوني|Legal counsel`

export const OWNS = `
56 clinic
60 refer oplist estimate copy fix sick report tele explain
67 bed transport
57 second approval state appeal device disability research
86 unitvisit dental homevisit palliative death
70 labtest
58 scan
61 rehab
55 refill deliver missing sideeffect expiry
89 planning pregnancy
83 childvacc newborn birthfix
102 refund enrol
87 screen
80 travel
82 outbreak1 outbreak
72 water
49 mental addiction
62 donate
37 complaint praise delegate
28 whistle auditrec
101 purchase service
105 repair
103 issue move count scrap
100 advance travel2 transferb settle
110 leave second2 hire promote appraise shift clear
94 grievance
92 train
29 investigate opinion case
42 facility practice advert renew renewprac
52 inspect capa incident
79 infection
38 gap
36 protocol grant
98 accessreq accessoff bug change
97 share
32 decision committee meeting
104 project
35 question
39 field`
export const LEVELS: Record<Level, L> = { sector: l('فرع', 'Branch'), central: l('فرع', 'Branch'), general: l('قسم', 'Department'), unit: l('قسم', 'Department') }

// How the levels are named, and what the head of each may approve. Proposed values.
/** Units named by their own title, without the name of their level. */
export const PLAIN = [9, 6]
/** Units whose name is the title of their head. */
export const SELF_NAMED = [] as number[]
/** The level whose head approves what is above a manager's limit. */
export const BIG: Level = 'central'
export const LEVEL_LIMITS: Record<Level, number> = { sector: 400_000, central: 400_000, general: 40_000, unit: 40_000 }
export const UNIT_NAMES: Record<Level, (n: L) => L> = { sector: (n) => l(`فرع ${n.ar}`, `${n.en} branch`), central: (n) => l(`فرع ${n.ar}`, `${n.en} branch`), general: (n) => l(`قسم ${n.ar}`, `${n.en} department`), unit: (n) => l(`قسم ${n.ar}`, `${n.en} department`) }
export const HEADS: Record<Level, L> = { sector: l('رئيس فرع', 'Branch head'), central: l('رئيس فرع', 'Branch head'), general: l('رئيس قسم إداري', 'Department head'), unit: l('رئيس قسم إداري', 'Department head') }
export const RUNG_NAMES: Partial<Record<Level, L>> = { central: l('رئيس فرع', 'Branch head'), general: l('رئيس قسم إداري', 'Department head') }
