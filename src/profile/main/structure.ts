import type { Level } from '../../org'
import { l, type L } from '../../rules'
import type { Role } from '../../flow'

// The structure, the unit that answers for each service and the unit behind each role.
export const LEVELS: Record<Level, L> = { sector: l('قطاع', 'Sector'), central: l('إدارة مركزية', 'Central administration'), general: l('إدارة عامة', 'General department'), unit: l('إدارة', 'Department') }
/** Depth is the number of leading dots: none = sector or central under the minister, then the levels below. */
export const TREE = `
s 1|الطب العلاجي|Curative medicine
.c 13|الشئون العلاجية|Curative affairs
..g 56|شئون الخدمات الطبية|Medical services
..g 57|المجالس الطبية المتخصصة|Specialised medical councils
..g 58|الأشعة|Radiology
..g 59|شئون طب الأسنان|Dental affairs
..g 60|شئون المستشفيات|Hospital affairs
..g 61|العلاج الطبيعي|Physiotherapy
..u 111|القوافل الطبية|Medical convoys
..u 112|التغذية العلاجية|Clinical nutrition
.c 14|عمليات الدم وتجميع البلازما|Blood operations and plasma collection
..g 62|مراكز عمليات الدم|Blood operation centres
..g 63|تجميع البلازما|Plasma collection
..g 64|المعايير والتقييم الفني ومتابعة التشغيل|Standards, technical evaluation and operations follow-up
.c 15|الطوارئ والرعاية الحرجة|Emergency and critical care
..g 65|التعبئة الصحية|Health mobilisation
..g 66|التشغيل والعمليات|Operations
..g 67|الطوارئ والتخصصات الطبية الحرجة|Emergency and critical specialities
.g 55|الشئون الصيدلية|Pharmaceutical affairs
s 2|الطب الوقائي والصحة العامة|Preventive medicine and public health
.c 16|معامل الصحة العامة|Public health laboratories
..g 69|فحوص المياه|Water testing
..g 70|الباثولوجيا الإكلينيكية|Clinical pathology
..g 71|الميكروبيولوجيا الإكلينيكية|Clinical microbiology
..g 72|فحوص الأغذية|Food testing
..g 73|فحوص نواقل الأمراض والتصنيف الحشري|Disease vector testing and insect classification
.c 17|شئون البيئة|Environmental affairs
..g 74|صحة البيئة|Environmental health
..g 75|الرصد البيئي والتغيير المناخي|Environmental monitoring and climate change
..g 76|الصحة المهنية والصناعية|Occupational and industrial health
.c 18|الأمراض المدارية وناقلات الأمراض|Tropical diseases and disease vectors
..g 77|مكافحة الأمراض المدارية|Tropical disease control
..g 78|ناقلات الأمراض|Disease vectors
.c 19|الصحة العامة|Public health
..g 79|مكافحة العدوى|Infection control
..g 80|الحجر الصحي|Quarantine
..g 81|مكافحة الأمراض المعدية|Infectious disease control
..g 82|الترصد والوبائيات|Surveillance and epidemiology
.g 68|الصحة الواحدة|One Health
s 3|الرعاية الصحية الأولية وتنمية الأسرة|Primary health care and family development
.c 20|الرعاية الصحية المتكاملة|Integrated health care
..g 83|صحة المرأة والطفل|Women's and children's health
..g 84|الصحة المدرسية والشباب|School and youth health
..g 85|الحد من الأمراض الوراثية والإعاقة|Reducing genetic diseases and disability
..g 86|خدمات تكامل الرعاية الصحية الأولية|Integrated primary care services
..g 87|الأمراض غير السارية|Non-communicable diseases
.c 21|تنمية الأسرة|Family development
..g 88|مشروعات تنمية الأسرة|Family development projects
..g 89|خدمات الصحة الإنجابية|Reproductive health services
..g 90|متابعة المستهدفات والمنتفعات والخدمة المجتمعية|Beneficiary follow-up and community service
s 4|تنمية المهن الطبية|Medical professions development
.c 22|التطوير المهني المستمر|Continuing professional development
..g 91|الشئون الفنية والمهنية|Technical and professional affairs
..g 92|مراكز التدريب|Training centres
..g 93|المنح والبعثات|Grants and missions
.c 23|شئون مقدمي الخدمة|Service provider affairs
..g 94|شئون التكليف|Assignment affairs
..g 95|التمريض|Nursing
..g 96|شئون المعاهد الفنية الصحية|Technical health institutes
s 5|الوكيل الدائم|Permanent undersecretary
.c 24|نظم المعلومات والتحول الرقمي|Information systems and digital transformation
..g 97|البنية الأساسية الصحية وتأمين المعلومات|Health infrastructure and information security
..g 98|النظم والتطبيقات والدعم الفني|Systems, applications and support
..g 99|الإحصاء والتقارير والنشر الإلكتروني|Statistics, reports and e-publishing
.c 25|الشئون المالية والإدارية|Financial and administrative affairs
..g 100|الموازنة والحسابات|Budget and accounts
..g 101|التعاقدات|Contracting
..g 102|شئون السفر وتمويل علاج المواطنين|Travel and funding of citizens' treatment
..g 103|الشئون الإدارية|Administrative affairs
.c 26|الشئون الهندسية والتجهيزات|Engineering and equipment
..g 104|تنسيق ومتابعة المشروعات|Project coordination and follow-up
..g 105|الشئون الهندسية والصيانة|Engineering and maintenance
..g 106|التجهيزات|Equipment
.c 27|الموارد البشرية|Human resources
..g 107|التطوير المؤسسي|Institutional development
..g 108|إدارة وتنمية المواهب|Talent management
..g 109|الاستحقاقات والمزايا|Entitlements and benefits
..g 110|عمليات الموارد البشرية|Human resources operations
c 7|الإدارة الاستراتيجية|Strategic management
.g 38|التخطيط الصحي والسياسات|Health planning and policy
.g 39|المتابعة والتقييم|Monitoring and evaluation
.g 40|اقتصاديات الصحة ودعم الاستثمار|Health economics and investment support
.g 41|إدارة الأزمات والكوارث والحد من المخاطر|Crisis, disaster and risk reduction
c 8|المؤسسات العلاجية غير الحكومية والتراخيص|Non-governmental facilities and licensing
.g 42|التراخيص الطبية|Medical licensing
.g 43|المؤسسات العلاجية غير الحكومية|Non-governmental facilities
.g 44|تراخيص مراكز الدم ومراكز تجميع البلازما|Licensing of blood and plasma centres
c 12|جودة الرعاية الصحية|Quality of health care
.g 52|سلامة المرضى|Patient safety
.g 53|المبادرات الصحية|Health initiatives
.g 54|متابعة المديريات|Directorate follow-up
c 9|أمانة المراكز الطبية المتخصصة|Secretariat of specialised medical centres
.g 45|الرعاية الطبية المتخصصة|Specialised medical care
.g 46|شبكة المعلومات الطبية|Medical information network
.g 47|الشئون المالية والإدارية|Financial and administrative affairs
c 10|الأمانة العامة للصحة النفسية|General secretariat of mental health
.g 48|شئون مستشفيات الصحة النفسية|Mental health hospitals
.g 49|خدمات الطب النفسي التخصصية|Specialised psychiatric services
c 11|الأمانة الفنية للمجلس القومي للصحة النفسية|Technical secretariat, National Mental Health Council
.g 50|شئون مجالس الصحة النفسية|Mental health councils
.g 51|شئون المجلس الإقليمي (عدد 5)|Regional council affairs (5)
c 6|شئون مكتب الوزير|Minister's office affairs
.g 31|السكرتارية التنفيذية|Executive secretariat
.g 32|المكتب الفني|Technical office
.g 33|العلاقات العامة والمراسم|Public relations and protocol
.g 34|المكتب الإعلامي والمتحدث الرسمي|Media office and spokesperson
.g 35|الاتصال السياسي والشئون البرلمانية|Political communication and parliamentary affairs
.g 36|العلاقات الدولية والاتفاقيات|International relations and agreements
.g 37|خدمة المواطنين|Citizen service
g 28|المراجعة الداخلية والحوكمة|Internal audit and governance
g 29|الشئون القانونية|Legal affairs
g 30|الأمن|Security`
/** Which approved department answers for each service. Our proposal, to be confirmed with the Ministry. */
export const OWNS = `
60 clinic refer oplist estimate copy fix sick report tele explain
67 bed transport
57 second approval state appeal device disability research
86 unitvisit dental homevisit palliative death
70 labtest
58 scan
61 rehab
55 refill deliver missing sideeffect expiry
89 planning pregnancy
83 childvacc newborn birthfix
102 refund
43 enrol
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
/** Where each role in a request sits in the approved structure. No number means it is outside it, and we say so. */
export const SEAT: Partial<Record<Role, number>> = {
  minister: 6, budget: 100, buy: 101, pay: 100, store: 103, legal: 29, hr: 110, takleef: 94, profs: 4, it: 24, audit: 28, unit: 86, hospital: 60, pharm: 55, council: 57, fund: 102, license: 42, prevent: 2, quality: 52,
}
/** What the platform changes in the way a department works. Nobody's job disappears: the work changes. */
export const SHIFT: Record<number, L> = {
  53: l('نتائج كل برنامج في ملف المريض، وتذكير لكل شخص', 'Programme results in the patient file, with a reminder for each person'),
  111: l('خدمات القافلة في ملف المريض، وأماكن الاحتياج بالأرقام', 'Convoy services in the patient file, and areas of need in numbers'),
  94: l('عجز معلن، وقاعدة معلنة، وسبب مكتوب لكل نتيجة', 'Published shortages, a published rule and a written reason for every result'),
  99: l('الأرقام من الخدمة نفسها، ويشرح الموظف الفرق', 'Numbers come from the service, and staff explain differences'),
  37: l('شباك واحد، وكل طلب يصل إلى جهته', 'One window, and each request reaches its department'),
  28: l('ضوابط تمنع المخالفة، وسجل مختوم بكل محاولة', 'Controls that block violations, and a sealed log of every attempt'),
}

// How the levels are named, and what the head of each may approve. Proposed values.
/** Units named by their own title, without the name of their level. */
export const PLAIN = [9, 10, 11]
/** Units whose name is the title of their head. */
export const SELF_NAMED = [5]
/** The level whose head approves what is above a manager's limit. */
export const BIG: Level = 'sector'
export const LEVEL_LIMITS: Record<Level, number> = { sector: 1_000_000, central: 500_000, general: 100_000, unit: 25_000 }
export const UNIT_NAMES: Record<Level, (n: L) => L> = {
  sector: (n) => l(`قطاع ${n.ar}`, `${n.en} sector`), central: (n) => l(`الإدارة المركزية · ${n.ar}`, `Central administration · ${n.en}`),
  general: (n) => l(`الإدارة العامة · ${n.ar}`, `General department · ${n.en}`), unit: (n) => l(`إدارة ${n.ar}`, `${n.en} department`),
}
export const HEADS: Record<Level, L> = { sector: l('رئيس قطاع', 'Head of sector'), central: l('رئيس إدارة مركزية', 'Head of central administration'), general: l('مدير عام', 'Director general'), unit: l('مدير إدارة', 'Department manager') }
export const RUNG_NAMES: Partial<Record<Level, L>> = { sector: l('الوكيل الدائم ورئيس القطاع', 'Permanent undersecretary and sector head'), central: l('رئيس إدارة مركزية أو أمانة', 'Head of a central administration or secretariat'), general: l('مدير عام', 'Director general'), unit: l('مدير إدارة', 'Department manager') }
