import { l, type L } from '../../rules'

// What each leader sees first. id | Arabic | English | where it comes from | tool. The order is the order on the page.
export interface FrontRow { id: string; name: L; from: string[]; tool?: 'order' | 'visit' | 'ask' }
const rows = (x: string): FrontRow[] => x.trim().split('\n').map((r) => { const [id, ar, en, from, tool] = r.split('|').map((y) => y.trim()); return { id, name: l(ar, en), from: from.split(' '), ...(tool ? { tool: tool as FrontRow['tool'] } : {}) } })

/** The work of the Minister's day, each with what the office prepares for it. */
export const MINISTER: FrontRow[] = rows(`
today | موقف اليوم | Today’s situation | tx:w41_2,w75_1,outbreak,shortage,w34_1
sign | حقيبة التوقيع | Signing folder | mine tx:w31_2,w32_1
agenda | الأجندة | Agenda | tx:w31_1 meets
quick | توجيه سريع | Quick directive | sent orders | order
visit | ملف زيارة | Visit file | tx:w33_1 | visit
promises | دفتر الالتزامات | Commitments | tx:w35_2,w35_1,w36_1
crisis | غرفة الأزمة | Crisis room | tx:w41_2,w41_1,w65_1
leaders | الوظائف القيادية | Leading posts | posts tx:w108_1,w108_2
proxy | التفويض | Delegation | grants
funds | المال | Money | money
bodies | طلب إلى هيئة | Request to a body | reqs | ask
voice | الرسالة الإعلامية | Public message | tx:w34_1,w34_2,w34_3
effect | مراجعة الأثر | Effect review | reviews
`)
/** What every head of a body may ask of another body. It leaves as a numbered letter with a date. */
export const ASK: FrontRow = { id: 'ask', name: l('طلب إلى جهة أخرى', 'Request to another body'), from: ['sent'], tool: 'ask' }
/** By post and place, by body, by post, or by the level of the unit it heads. */
export const FRONTS: Record<string, FrontRow[]> = {
  'head@n5': rows(`
funds | المال | Money | money
people | العاملون | Workforce | units:4
projects | المشروعات | Projects | tx:project,w104_1
systems | النظم | Systems | units:24`),
  vice: rows(`
sectors | القطاعات المسندة | Assigned sectors | follows
drafts | مسودات تنتظر رأيي | Drafts waiting for my opinion | mine tx:w31_2,w32_1,w38_1
proxy | ما فُوضت فيه | What I am delegated | grants`),
  assistant: rows(`
files | ملفاتي ومراحلها | My files and their stages | follows
blocks | عقبات تحتاج تصعيدًا | Obstacles to raise | tx:project,w104_1 late`),
  aide: rows(`
replies | ردود لم تصل | Replies not received | reqs tx:w31_3
memos | مذكرات تحت الإعداد | Memos in preparation | tx:w32_1,w31_2`),
  advisor: rows(`
ask | موضوعات تنتظر رأيي | Subjects waiting for my opinion | mine follows
past | آراء سابقة وما أُخذ به | Past opinions and what was used | tx:w38_1,w40_2`),
  'head.sector': rows(`
units | إدارات القطاع | Departments of the sector | units
raise | يحتاج قراري | Needs my decision | mine
effect | قرارات أتابع أثرها | Decisions I follow | reviews`),
  'head.any': rows(`
own | سجل الإدارة | Department register | own
units | الوحدات التابعة | Units under it | units`),
  under: rows(`
hospitals | مستشفيات ووحدات {governorate.a} | Facilities of the {governorate} | sites
moves | التحويلات | Transfers | tx:refer,refuniv,refteach,w60_1,bed
gaps | العجز | Shortages | tx:shortage,w95_2,bproc3
late | متأخر | Late | late`),
  governor: rows(`
licence | منشآت تنتظر الترخيص أو الغلق | Facilities waiting for a licence or closure | tx:licclinic,lichosp,liclab,licrad,licchange,pvmanager,pvclose,violation
health | صحة {governorate.a} في أرقام | The {governorate}’s health in figures | figures
env | مياه وبيئة وأزمات | Water, environment and crises | tx:bgov1,w69_1,w69_2,w74_1,w75_1,w41_2`),
  dhead: rows(`
visit | من يحتاج زيارة | Who needs a visit | team
late | متأخر | Late | late`),
  hhead: rows(`
three | مشكلات اليوم | Today’s problems | problems
beds | الأسرّة والطوارئ | Beds and emergency | beds
devices | أجهزة متوقفة | Devices down | devices`),
  uhead: rows(`
three | مشكلات اليوم | Today’s problems | problems
team | فريق الوحدة | The unit’s team | team`),
  'b:uhia': rows(`
solvency | الملاءة: مطالبات وسداد وتقارير | Solvency: claims, payment and reports | claims tx:claimpay,insreport,buhia3
members | سجل المشتركين والأسر | Members and families | tx:buhia1,hiomove
prices | الأسعار وحزمة الخدمات | Prices and benefits | tx:buhia2
network | شبكة المقدمين | Provider network | tx:buhia4,contract,exclude,insdispute`),
  'b:eha': rows(`
regions | أداء الأقاليم والفروع | Performance of regions and branches | tx:perfreport,beha3
sites | منشآت تنضم وتُؤهل | Facilities joining and preparing | tx:join,govjoin,beha1
supply | إمداد الفروع | Branch supply | tx:beha2`),
  'b:acc': rows(`
visited | ما زُرناه وما اعتُمد | Visited and accredited | tx:accvisit,accdecide,accreg
ends | متابعة وتصحيح | Follow-up and correction | tx:accfollow,bacc2,accevent
standards | المعايير والمقيّمون | Standards and assessors | tx:bacc3,bacc4,accappeal`),
  'b:drug': rows(`
short | النقص | Shortages | tx:shortage
recall | السحب والأمان | Recalls and safety | tx:recall,vigil,bdrug4
register | المستحضرات والتراخيص | Products and licences | tx:drugreg,trackreg,bdrug1,bdrug2,bdrug3,bdrug5,pharmlic`),
  'b:proc': rows(`
asked | ما طُلب | What was asked for | tx:need,bproc1,necessity
moving | ما في الطريق وما تأخر | On the way and late | tx:distribute,shortage,beha2
stock | الموردون والمخزون والأجهزة | Suppliers, stock and devices | tx:bproc2,bproc3,bproc4,devfix`),
  'b:hio': rows(`
branches | الفروع والعيادات | Branches and clinics | tx:hiomonth,bhio2,bhio4,hioref
members | المنتفعون بفئاتهم | Members by group | tx:hiomove,bhio1
moving | انتقال {governorates} | Governorates moving | tx:bhio3`),
  'b:gothi': rows(`
rare | الجراحات الدقيقة والإحالات | Advanced surgery and referrals | tx:refteach,bgothi2,bgothi3
train | أماكن التدريب | Training places | tx:places,bgothi1
research | الأبحاث | Research | tx:gresearch`),
  'b:cco': rows(`
income | الأسعار والحالات | Prices and cases | tx:ccoprice,bcco1,bcco2
deals | سجل التعاقدات | Contracts register | tx:bcco3,contract,hioref`),
  'b:univ': rows(`
beds | حالات تنتظر سريرًا | Cases waiting for a bed | tx:refuniv,buniv4
research | البحث والتدريب | Research and training | tx:buniv1,buniv2,gresearch,places
convoy | القوافل الجامعية | University convoys | tx:buniv3`),
  'b:council': rows(`
renew | من يحتاج إلى تجديد | Who needs renewal | tx:regmatch,points,qualeq,bcouncil4
exams | الاختبارات | Exams | tx:exam,bcouncil3,board
trainers | جهات التدريب والأدلة | Training bodies and guides | tx:bcouncil1,bcouncil2,places`),
  'b:synd': rows(`
roll | القيد والإيقاف | Registration and suspension | tx:regmatch,suspend,bsynd2,bsynd4
conduct | السلوك المهني | Professional conduct | tx:bsynd1
service | خدمات الأعضاء | Member services | tx:bsynd3,licclinic`),
  'b:liab': rows(`
near | شكاوى قرب موعدها | Complaints near their date | tx:mederr
panel | اللجان والتعويض | Panels and compensation | tx:bliab1,bliab2,settle2,liabappeal
fund | الصندوق والدروس | The fund and lessons | tx:bliab4,bliab3,fundjoin`),
  'b:amb': rows(`
now | البلاغات الآن | Calls now | tx:ambcall,bamb2,bamb4
cars | السيارات والأطقم | Vehicles and crews | tx:bamb1,ambplace
moves | النقل بين المستشفيات | Transfers between hospitals | tx:bamb3`),
  'b:fsafe': rows(`
reports | بلاغات الغذاء | Food reports | tx:bfs1,w72_1
labs | نتائج المعامل | Laboratory results | tx:bfs2`),
  'b:dpc': rows(`
licence | طلبات الترخيص | Licence requests | tx:bdp1
breach | الخروقات | Breaches | tx:bdp2,bdp3`),
  'b:ethics': rows(`
high | أبحاث عالية الخطورة | High-risk research | tx:beth1,gresearch
follow | متابعة الأبحاث | Following studies | tx:beth2,bdrug1`),
}
/** The executive head of a body starts from its departments and what is late in them. */
for (const x of ['uexec', 'eexec', 'aexec']) FRONTS[x] = rows(`
late | متأخر | Late | late
mine | ينتظر اعتمادي | Waiting for my approval | mine`)
