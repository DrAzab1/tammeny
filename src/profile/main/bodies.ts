import type { IconName } from '../../Icon'
import type { Cls, Family, Post, Tier } from '../../posts'
import { l, type L } from '../../rules'

// The bodies around the Ministry: who each one reports to, its units, its posts and what it may see.
// Posts, units and limits are proposed, for each body to approve.
export type Root = 'pres' | 'cab' | 'top' | 'edu' | 'free'
export type Sees = 'number' | 'none' | 'case'
export interface BodyDef { id: string; role: string; over: Root; name: L; short: L; head: L; line: L; units: [string, L][]; /** How a person appears in its work: a fixed number, nothing, or the case it examines. */ person: Sees; sees: L; publishes: L }
const units = (x: string): [string, L][] => x.trim().split('\n').map((r) => { const [id, ar, en] = r.split('|').map((y) => y.trim()); return [id, l(ar, en)] })
const B = (id: string, role: string, over: Root, person: Sees, name: L, short: L, head: L, line: L, sees: L, publishes: L, u: string): BodyDef => ({ id, role, over, person, name, short, head, line, sees, publishes, units: units(u) })
const CHAIR = l('رئيس الهيئة', 'Head of the authority')

export const ROOTS: Record<Root, L> = { pres: l('{root.pres}', '{root.pres}'), cab: l('{root.cab}', '{root.cab}'), top: l('{ministry}', '{ministry.a}'), edu: l('{root.edu}', '{root.edu}'), free: l('جهات مستقلة', 'Independent bodies') }
/** The four branches the structure starts from. The syndicates stand alone and appear in the list of bodies only. */
export const BRANCHES: Root[] = ['pres', 'cab', 'top', 'edu']
export const BODY_DEFS: BodyDef[] = [
  B('uhia', 'insurer', 'cab', 'number', l('{body.ins}', '{body.ins}'), l('التأمين الشامل', 'Universal insurance'), CHAIR, l('تموّل العلاج وتتعاقد وتسدد', 'Funds care, contracts and pays'), l('رقم ثابت للشخص وسبب الاستحقاق والمطالبة، دون الملاحظات الطبية', 'A fixed number, the entitlement and the claim, not medical notes'), l('تقرير نصف سنوي وقوائم مالية سنوية', 'A half-yearly report and yearly accounts'), `
board | مجلس الإدارة | Board
exec | الإدارة التنفيذية | Executive management
branch | الفروع | Branches
members | الاشتراكات والعضوية | Membership
contracts | التعاقدات | Contracting
pre | الموافقات المسبقة | Pre-authorization
claims | المطالبات | Claims
pay | السداد | Payment
actuary | الدراسات الاكتوارية | Actuarial studies
disputes | المنازعات | Disputes`),
  B('eha', 'eha', 'top', 'none', l('{body.care}', '{body.care}'), l('الرعاية الصحية', 'Healthcare Authority'), CHAIR, l('تشغيل المستشفيات والوحدات في محافظات النظام', 'Delivers care in the governorates of the system'), l('مؤشرات ومال وعاملون في منشآتها، دون أسماء المرضى', 'Indicators, money and staff of its facilities, no patient names'), l('تقرير أداء نصف سنوي', 'A half-yearly performance report'), `
board | مجلس الإدارة | Board
exec | الإدارة التنفيذية | Executive management
regions | الأقاليم | Regions
branch | الفروع | Branches
hosp | شئون المستشفيات | Hospitals
primary | الرعاية الأولية | Primary care
join | استلام المنشآت | Taking over facilities
staff | القوى العاملة | Workforce
quality | الجودة والتأهيل | Quality and readiness`),
  B('acc', 'acc', 'pres', 'none', l('{body.acc2}', '{body.acc2}'), l('الاعتماد', 'Accreditation'), CHAIR, l('تضع المعايير وتسجل المنشآت وتعتمدها', 'Sets standards, registers and accredits facilities'), l('مؤشرات وعينات بلا هوية، والمؤهلات والتراخيص', 'Indicators and samples without identity, qualifications and licences'), l('حالة اعتماد كل منشأة بعد القرار', 'Each facility’s accreditation, after the decision'), `
board | مجلس الإدارة | Board
exec | الإدارة التنفيذية | Executive management
high | اللجنة العليا للاعتماد | Higher accreditation committee
standards | المعايير | Standards
reg | التسجيل | Registration
visits | الزيارات التقييمية | Assessment visits
follow | المتابعة بعد الاعتماد | Follow-up after accreditation
events | الأحداث الجسيمة | Serious events
appeals | التظلمات | Appeals`),
  B('drug', 'drug', 'cab', 'none', l('{body.drug}', '{body.drug}'), l('هيئة الدواء', 'Drug authority'), CHAIR, l('تسجل الدواء وتسعّره وتتتبعه', 'Registers, prices and tracks medicines'), l('الصنف والكمية والعرض الجانبي، دون اسم المريض', 'The item, quantity and side effect, never the patient’s name'), l('المستحضرات المسجلة وأوامر السحب', 'Registered products and recalls'), `
board | مجلس الإدارة | Board
reg | التسجيل | Registration
price | التسعير | Pricing
track | التتبع | Tracking
inspect | التفتيش الصيدلي | Pharmacy inspection
short | النواقص | Shortages
vigil | اليقظة الدوائية | Pharmacovigilance
recall | السحب والمرتجع | Recalls and returns
labs | المعامل الرقابية | Control laboratories`),
  B('proc', 'proc', 'cab', 'none', l('{body.proc2}', '{body.proc2}'), l('الشراء الموحد', 'Unified procurement'), CHAIR, l('الشراء والتخزين والتوزيع للجهات الحكومية', 'Buys, stores and distributes for government bodies'), l('الأوامر والعقود والمخازن والأجهزة، دون بيانات المرضى', 'Orders, contracts, stores and devices, no patient data'), l('خطة الاحتياج السنوية وما ورد منها', 'The yearly needs plan and what arrived'), `
board | مجلس الإدارة | Board
plan | تخطيط الاحتياج | Needs planning
contracts | التعاقدات | Contracts
stores | المخازن والتوزيع | Stores and distribution
tech | التكنولوجيا الطبية | Medical technology
service | الصيانة الموحدة | Unified maintenance
gifts | المنح العينية | In-kind grants`),
  B('hio', 'hio', 'top', 'number', l('{body.hio}', '{body.hio}'), l('التأمين الصحي', 'Health insurance'), CHAIR, l('تخدم المنتفعين الحاليين', 'Serves current members'), l('رقم ثابت للمنتفع واستحقاقه، دون الملاحظات الطبية', 'A fixed member number and entitlement, not medical notes'), l('عدد المنتفعين ومن انتقل إلى النظام الجديد', 'Members, and those moved to the new system'), `
board | مجلس الإدارة | Board
branch | الفروع | Branches
clinics | العيادات الشاملة | Polyclinics
members | القيد والمنتفعون | Members
refer | التحويل للجهات المتعاقدة | Referral to contracted bodies
review | المراجعة الطبية | Medical review
monthly | العلاج الشهري | Monthly treatment`),
  B('gothi', 'gothi', 'top', 'number', l('{body.gothi}', '{body.gothi}'), l('التعليمية', 'Teaching hospitals'), CHAIR, l('علاج متقدم وتدريب وبحث', 'Advanced care, training and research'), l('الإحالة برقمها، والأسرّة وأماكن التدريب', 'The referral by number, beds and training places'), l('قوائم انتظار الجراحات الدقيقة', 'Waiting lists for complex surgery'), `
board | مجلس الإدارة | Board
care | الشئون العلاجية | Clinical affairs
train | التدريب والبحث | Training and research
institutes | المعاهد | Institutes
hosp | المستشفيات | Hospitals
refer | الإحالات المتقدمة | Advanced referrals`),
  B('cco', 'cco', 'top', 'number', l('{body.cco}', '{body.cco}'), l('المؤسسة العلاجية', 'Curative organisation'), l('رئيس مجلس الإدارة', 'Chair of the board'), l('علاج مدفوع بأسعار معلنة', 'Paid care with an approved price list'), l('الخدمة وسعرها وجهة الدفع', 'The service, its price and who pays'), l('لائحة الأسعار المعتمدة', 'The approved price list'), `
board | مجلس الإدارة | Board
med | الشئون الطبية | Medical affairs
hosp | المستشفيات | Hospitals
price | التسعير والتعاقدات | Pricing and contracts
finance | الإيراد والصرف | Income and spending
quality | الجودة | Quality`),
  B('univ', 'univ', 'edu', 'number', l('{body.univ}', '{body.univ}'), l('المستشفيات الجامعية', 'University hospitals'), l('أمين المجلس الأعلى للمستشفيات الجامعية', 'Secretary of the higher council'), l('علاج وتعليم وبحث', 'Care, teaching and research'), l('الإحالة برقمها، والأسرّة وأماكن التدريب', 'The referral by number, beds and training places'), l('الأسرّة المتاحة للإحالة', 'Beds open to referral'), `
council | المجلس الأعلى للمستشفيات الجامعية | Higher council of university hospitals
manage | إدارة المستشفيات | Hospital management
hosp | المستشفيات | Hospitals
beds | تنسيق الأسرّة | Bed coordination
train | التدريب والتكليف | Training and placement
research | الأبحاث | Research`),
  B('council', 'hcouncil', 'pres', 'none', l('{body.council}', '{body.council}'), l('المجلس الصحي', 'Health Council'), l('أمين المجلس', 'Secretary of the council'), l('اختبار الترخيص والبورد ونقاط التطوير', 'Licensing exam, board and development points'), l('القيد والتدريب فقط', 'Registration and training only'), l('جدول الاختبارات ونتائجها المعتمدة', 'The exam calendar and approved results'), `
board | المجلس | Council
exam | الاختبارات | Exams
board2 | البورد | Specialty board
cpd | التطوير المهني | Professional development
places | أماكن التدريب | Training places
roll | سجل الممارسين | Register of practitioners`),
  B('synd', 'synd', 'free', 'none', l('{body.synd}', '{body.synd}'), l('النقابات', 'Syndicates'), l('النقيب', 'Head of the syndicate'), l('القيد في الجدول وتسجيل المنشأة قبل الترخيص', 'Keeps the roll and registers a facility before its licence'), l('القيد والتدريب فقط', 'Registration and training only'), l('المقيدون في الجدول', 'Members on the roll'), `
board | مجلس النقابة | Board
roll | القيد | Roll
sites | تسجيل المنشآت | Facility registration
fees | الأجور والأسعار | Fees and prices
ethics | آداب المهنة | Professional conduct
service | خدمات الأعضاء | Member services`),
  B('liab', 'liab', 'cab', 'case', l('{body.liab}', '{body.liab}'), l('المسئولية الطبية', 'Medical liability'), l('الأمين العام للأمانة الفنية', 'Secretary general of the technical secretariat'), l('شكاوى الأخطاء الطبية والتقرير والتسوية', 'Medical error complaints, reports and settlement'), l('الحالة المشكو منها فقط', 'Only the case complained about'), l('أعداد الشكاوى ومدد الفصل فيها', 'Complaints and how long they take'), `
high | اللجنة العليا | Higher committee
office | الأمانة الفنية | Technical secretariat
desks | مكاتب {governorates} | {Governorates} desks
subs | اللجان الفرعية | Subcommittees
settle | لجان التسوية | Settlement committees
appeals | التظلمات | Appeals
fund | صندوق التأمين | Insurance fund`),
  B('amb', 'amb', 'top', 'case', l('{body.amb}', '{body.amb}'), l('الإسعاف', 'Ambulance'), CHAIR, l('البلاغ والنقل والتسليم', 'Call, transport and handover'), l('حالة البلاغ فقط، ولا يُسأل عن التأمين', 'The call only. Insurance is never asked about'), l('زمن الوصول في كل محافظة', 'Arrival time in each area'), `
board | مجلس الإدارة | Board
room | غرفة البلاغات | Call room
branch | الفروع | Branches
crews | الأطقم | Crews
cars | السيارات | Vehicles
handover | التسليم للمستشفيات | Hospital handover`),
  B('fsafe', 'fsafe', 'pres', 'none', l('هيئة سلامة الغذاء', 'Food safety authority'), l('سلامة الغذاء', 'Food safety'), CHAIR, l('تفتش على الغذاء وتقرر سلامته', 'Inspects food and decides whether it is safe'), l('المكان والعينة، دون بيانات المرضى', 'The place and the sample, no patient data'), l('قرارات السحب والإيقاف', 'Withdrawal and stop decisions'), `
board | مجلس الإدارة | Board
reports | البلاغات | Reports
inspect | التفتيش | Inspection
labs | المعامل | Laboratories
risk | تقييم المخاطر | Risk assessment
follow | المتابعة | Follow-up`),
  B('dpc', 'dpc', 'cab', 'none', l('مركز حماية البيانات', 'Data protection centre'), l('حماية البيانات', 'Data protection'), l('رئيس المركز', 'Head of the centre'), l('يرخص معالجة البيانات ويراجع الخروقات', 'Licenses data processing and reviews breaches'), l('الغرض ونوع البيانات، دون الملفات', 'The purpose and kind of data, never the files'), l('الجهات المرخصة', 'Licensed bodies'), `
board | مجلس الإدارة | Board
lic | التراخيص | Licences
breach | الخروقات | Breaches
inspect | المراجعة | Review
aware | التوعية | Awareness
legal | الشئون القانونية | Legal affairs`),
  B('ethics', 'ethics', 'cab', 'none', l('المجلس الأعلى لأخلاقيات البحوث', 'Higher council for research ethics'), l('أخلاقيات البحوث', 'Research ethics'), l('رئيس المجلس', 'Head of the council'), l('يراجع البحث على المرضى قبل بدايته', 'Reviews research on patients before it starts'), l('خطة البحث والموافقات، دون الأسماء', 'The study plan and consents, not names'), l('الأبحاث التي وافق عليها', 'Approved studies'), `
board | المجلس | Council
office | الأمانة الفنية | Technical secretariat
review | مراجعة الأبحاث | Study review
risk | الأبحاث عالية الخطورة | High-risk studies
follow | المتابعة | Follow-up
appeals | التظلمات | Appeals`),
]

/** id | body | unit | tier | family | icon | Arabic | English | what it does | in English | limit */
const ROWS = `
uexec | uhia | exec | upper | lead | manager | مدير تنفيذي | Executive director | يتابع الفروع والقرارات | Follows branches and decisions | 2000000
ubranch | uhia | branch | middle | lead | manager | مدير فرع | Branch manager | يتابع المشتركين ومقدمي الخدمة | Follows members and providers | 250000
ucontract | uhia | contracts | middle | lead | papers | مدير التعاقدات | Contracting manager | يتعاقد مع المنشآت المعتمدة | Contracts accredited facilities | 500000
upre | uhia | pre | staff | control | insurer | مراجع موافقات مسبقة | Pre-authorization reviewer | يقرر الموافقة بسبب مكتوب | Decides approvals with a written reason |
upay | uhia | pay | middle | admin | money | مدير السداد | Payment manager | يصرف المطالبات المقبولة | Pays accepted claims | 500000
uactuary | uhia | actuary | staff | control | kpis | محلل اكتواري | Actuary | يعد التقرير نصف السنوي | Prepares the half-yearly report |
udispute | uhia | disputes | staff | control | controls | مسئول المنازعات | Disputes officer | يعرض المنازعة على اللجنة | Takes disputes to the committee |
eexec | eha | exec | upper | lead | manager | مدير تنفيذي | Executive director | يتابع الأقاليم والأداء | Follows regions and performance | 2000000
eregion | eha | regions | middle | lead | manager | رئيس إقليم | Head of region | يتابع فروع الإقليم | Follows the region’s branches | 1000000
ebranch | eha | branch | middle | lead | hospital | مدير فرع {governorate.by} | {Governorate} branch manager | يستلم المنشأة ويشغلها | Takes over and runs facilities | 250000
ejoin | eha | join | staff | admin | papers | مسئول استلام المنشآت | Takeover officer | يحصر الأصول والعاملين | Counts assets and staff |
aexec | acc | exec | upper | lead | manager | مدير تنفيذي | Executive director | يتابع الزيارات والشهادات | Follows visits and certificates | 1000000
ahigh | acc | high | upper | lead | decision | أمين اللجنة العليا للاعتماد | Secretary of the higher accreditation committee | يصدر قرار اللجنة | Issues the committee’s decision |
areg | acc | reg | middle | lead | papers | مدير التسجيل | Registration manager | يسجل المنشأة للعمل بالنظام | Registers facilities |
acoord | acc | visits | staff | admin | dates | منسق زيارات | Visit coordinator | يختار فريقًا بلا مصلحة | Picks a team with no interest |
assessor | acc | visits | staff | control | controls | مراجع مقيّم | Assessor | يسجل كل معيار ودليله | Records each standard and its evidence |
afollow | acc | follow | middle | lead | done | مدير المتابعة بعد الاعتماد | Follow-up manager | يتابع سريان الاعتماد | Follows accreditations in force |
aevent | acc | events | staff | control | controls | مسئول الأحداث الجسيمة | Serious events officer | يتابع البلاغ وتحليل السبب | Follows reports and root causes |
aappeal | acc | appeals | staff | control | gov | مسئول التظلمات | Appeals officer | يعرض التظلم على اللجنة المركزية | Takes appeals to the central committee |
dreg | drug | reg | middle | pharmacy | papers | مدير التسجيل | Registration manager | يسجل المستحضر بعد التحليل | Registers products after analysis |
dprice | drug | price | middle | pharmacy | money | مدير التسعير | Pricing manager | يصدر سعر المستحضر | Sets product prices |
dtrack | drug | track | middle | pharmacy | between | مدير التتبع | Tracking manager | يتابع حركة العبوات | Follows pack movements |
dinspect | drug | inspect | staff | pharmacy | controls | مفتش صيدلي | Pharmacy inspector | يفتش الصيدليات والمخازن | Inspects pharmacies and stores |
dshort | drug | short | middle | pharmacy | unit | مدير النواقص | Shortages manager | يحدد سبب النقص والبديل | Finds the cause and the alternative |
dvigil | drug | vigil | staff | pharmacy | heart | مسئول اليقظة الدوائية | Pharmacovigilance officer | يحلل الأعراض الجانبية | Analyses side effects |
drecall | drug | recall | staff | pharmacy | controls | مسئول السحب | Recall officer | يوقف التشغيلة ويتابع المرتجع | Stops batches and follows returns |
pplan | proc | plan | middle | lead | plan | مدير تخطيط الاحتياج | Needs planning manager | يجمع احتياج الجهات | Adds up the needs of all bodies | 1000000
pcontract | proc | contracts | middle | lead | papers | مدير التعاقدات | Contracts manager | يتعاقد ويتابع التوريد | Contracts and follows supply | 2000000
pstore | proc | stores | middle | admin | unit | مدير المخازن والتوزيع | Stores and distribution manager | يوزع على المخازن | Distributes to stores | 500000
ptech | proc | tech | middle | support | flows | مدير التكنولوجيا الطبية | Medical technology manager | يمسك سجل الأجهزة | Keeps the device register | 500000
pservice | proc | service | middle | support | flows | مدير الصيانة الموحدة | Unified maintenance manager | يتابع الأعطال والعقود | Follows faults and contracts | 500000
ibranch | hio | branch | middle | lead | manager | مدير فرع | Branch manager | يتابع عيادات الفرع | Follows the branch’s clinics | 250000
iclinic | hio | clinics | middle | lead | hospital | مدير عيادة شاملة | Polyclinic manager | يتابع العيادة والعلاج الشهري | Follows the clinic and monthly treatment | 50000
imembers | hio | members | middle | admin | papers | مدير القيد والمنتفعين | Members manager | يقيد المنتفع وينقله | Registers and moves members |
irefer | hio | refer | staff | admin | refer | مسئول التحويل للجهات المتعاقدة | Contracted referral officer | يحوّل بسقف ومدة | Refers with a ceiling and a period |
ireview | hio | review | staff | control | insurer | مراجع طبي | Medical reviewer | يراجع الاستحقاق | Reviews entitlement |
gcare | gothi | care | upper | lead | hospital | نائب للشئون العلاجية | Deputy for clinical affairs | يتابع الجراحات والأسرّة | Follows surgery and beds | 1000000
gtrain | gothi | train | upper | lead | gov | نائب للتدريب والبحث | Deputy for training and research | يتابع أماكن التدريب والأبحاث | Follows training places and research | 500000
gdean | gothi | institutes | middle | lead | manager | عميد معهد | Institute dean | يدير المعهد | Runs the institute | 500000
grefer | gothi | refer | staff | admin | refer | منسق الإحالات المتقدمة | Advanced referral coordinator | يؤكد السرير قبل التحرك | Confirms the bed before the move |
cmed | cco | med | middle | lead | hospital | مدير الشئون الطبية | Medical affairs manager | يتابع الخدمة في المستشفيات | Follows hospital services | 250000
cprice | cco | price | middle | admin | money | مدير التسعير والتعاقدات | Pricing and contracts manager | يعد لائحة الأسعار | Prepares the price list | 250000
vmanage | univ | manage | upper | lead | manager | مدير عام مستشفيات جامعة | Director of university hospitals | يتابع مستشفيات الجامعة | Follows the university’s hospitals | 1000000
vbeds | univ | beds | staff | admin | refer | منسق الإحالات والأسرّة | Referral and bed coordinator | يؤكد السرير ويستقبل المحوّل | Confirms the bed and receives the patient |
uresearch | univ | train | staff | admin | gov | باحث علمي | Researcher | يرى دراسته فقط، دون هوية | Sees only their own study, with no identity |
vtrain | univ | train | staff | admin | gov | منسق التدريب والتكليف | Training and placement coordinator | يوزع أماكن التدريب | Shares training places |
hexam | council | exam | middle | control | papers | مدير الاختبارات | Exams manager | يعتمد نتيجة الاختبار | Approves exam results |
hcpd | council | cpd | middle | lead | gov | مدير التطوير المهني | Professional development manager | يعتمد النقاط | Approves development points |
hroll | council | roll | staff | admin | papers | مسئول السجل | Register officer | يطابق القيد والتجديد | Matches registration and renewal |
sroll | synd | roll | staff | admin | papers | مسئول القيد بالنقابة | Syndicate roll officer | يقيد العضو ويوقف القيد | Enters and suspends members |
ssites | synd | sites | staff | admin | hospital | مسئول تسجيل المنشآت | Facility registration officer | يسجل المنشأة قبل الترخيص | Registers a facility before its licence |
ldesk | liab | desks | staff | admin | office | موظف تلقي الشكاوى {governorate.by} | {Governorate} complaints officer | يقيد الشكوى ويعطي رقمها | Registers the complaint and gives its number |
lsub | liab | subs | upper | control | gov | رئيس لجنة فرعية | Subcommittee chair | يصدر التقرير المسبب | Issues the reasoned report |
lsettle | liab | settle | staff | control | legal | عضو لجنة تسوية | Settlement committee member | يعرض التسوية على الطرفين | Offers settlement to both sides |
lappeal | liab | appeals | staff | control | gov | مسئول التظلمات | Appeals officer | يعرض التظلم على اللجنة العليا | Takes appeals to the higher committee |
lfund | liab | fund | middle | admin | money | مسئول صندوق التأمين | Insurance fund officer | يصدر شهادة الاشتراك | Issues membership certificates | 500000
broom | amb | room | middle | control | sos | مدير غرفة البلاغات | Call room manager | يتابع زمن الوصول | Follows arrival times | 50000
bcall | amb | room | staff | support | sms | متلقي بلاغ | Call taker | يسجل البلاغ ويوجّه السيارة | Records the call and sends the car |
bcrew | amb | crews | staff | support | heart | مسعف | Paramedic | ينقل ويسلّم بتوقيع الطرفين | Transports and hands over with both signatures |
bdriver | amb | crews | staff | support | flows | سائق إسعاف | Ambulance driver | يفحص السيارة ويسجل الرحلة | Checks the vehicle and records the trip |
fsinsp | fsafe | inspect | staff | control | controls | مفتش أغذية | Food inspector | يعاين المكان ويأخذ العينة | Inspects the place and takes the sample |
fsafe | fsafe | reports | middle | control | findings | مدير البلاغات | Reports manager | يتابع البلاغ حتى إغلاقه | Follows the report until it is closed |
fslab | fsafe | labs | staff | support | lab | مسئول معامل الغذاء | Food laboratory officer | يطابق نتيجة العينة | Matches the sample result |
dpreview | dpc | lic | staff | control | lock | مراجع حماية البيانات | Data protection reviewer | يراجع الغرض وأقل بيانات | Reviews the purpose and least data |
dpbreach | dpc | breach | middle | control | lock | مدير الخروقات | Breach manager | يتابع إخطار الخرق | Follows breach notices |
ethsec | ethics | review | middle | control | gov | مقرر مراجعة الأبحاث | Research review secretary | يعرض البحث ويسجل القرار | Presents the study and records the decision |
ethfollow | ethics | follow | staff | control | done | مسئول متابعة الأبحاث | Study follow-up officer | يتابع البحث بعد الموافقة | Follows the study after approval |
bbranch | amb | branch | middle | lead | manager | مدير فرع | Branch manager | يوزع السيارات | Places the vehicles | 100000`
const USUAL: Record<string, Cls> = { upper: 'leading', middle: 'supervisory', staff: 'none' }
export const BODY_POSTS: Post[] = ROWS.trim().split('\n').map((r) => {
  const [id, at, unit, tier, family, i, ar, en, dar, den, limit] = r.split('|').map((x) => x.trim())
  return { id, seat: 'body', tier: tier as Tier, cls: USUAL[tier], family: family as Family, i: i as IconName, name: l(ar, en), sees: BODY_DEFS.find((b) => b.id === at)!.sees, does: l(dar, den), limit: +limit || 0, job: 'body', at, unit }
})
/** The owner and the technical manager of a private facility. */
const V = (id: string, tier: Tier, i: IconName, name: L, does: L): Post => ({ id, seat: 'priv', tier, cls: 'none', family: 'admin', i, name, sees: l('المنشأة فقط', 'The facility only'), does, limit: 0, job: 'body', at: 'priv', unit: 'priv' })
export const PRIV_POSTS: Post[] = [V('owner', 'staff', 'office', l('صاحب منشأة خاصة', 'Owner of a private facility'), l('يقدم طلبات الترخيص', 'Files the licence requests')), V('pvmgr', 'exec', 'doctorJob', l('مدير فني لمنشأة خاصة', 'Technical manager of a private facility'), l('يزيل المخالفات ويوقع المرور', 'Fixes violations and signs inspections'))]
