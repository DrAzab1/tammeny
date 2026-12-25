import type { TxType } from '../../flow'
import { BODY_DEFS, BODY_POSTS, PRIV_POSTS } from './bodies'
import type { UnitKey } from './units'

// The procedures that cross the bodies around the Ministry. Each one is an ordinary request: steps, holders, times and a trail.
// A step names the post that does it, so it reaches one desk and nobody decides twice. Times without an article are proposed.
/** Who may ask for it, and the department of the Ministry that keeps it in its list. */
export interface Work { from: string[]; owner: UnitKey; sample: [string, string]; pid?: string }
export const BODY_WORK: Record<string, Work> = {}
export const BODY_ROWS: [TxType['side'], string, string][] = []
/** Posts whose name is also a role of the engine keep the short name. The head of a body is written as "head:body". */
const POST = new Set([...BODY_POSTS, ...PRIV_POSTS].map((p) => p.id)), step = (x: string) => x.replace(/^head:(\w+)\./, 'b_h_$1.').replace(/^(\w+)\./, (m, r: string) => (POST.has(r) ? `b_${r}.` : m))
/** id | Arabic | English | steps | who asks | owner | sample request | in English */
const add = (side: TxType['side'], group: string, rows: string) => BODY_ROWS.push([side, group, rows.trim().split('\n').map((row) => {
  const [id, ar, en, steps, from, owner, sar, sen, pid] = row.split('|').map((x) => x.trim())
  BODY_WORK[id] = { from: from.split(' ').map((x) => (x.startsWith('head:') ? `bodyhead@b:${x.slice(5)}` : x)), owner: owner as UnitKey, sample: [sar, sen], ...(pid ? { pid } : {}) }
  return `${id} | ${ar} | ${en} | ${steps.split(' ').map(step).join(' ')} | carry`
}).join('\n')])
/** Kept with the others, so the second list of one group is not lost. */
export const BODY_ROLE_NAMES = (): [string, string][] => [...[...BODY_POSTS, ...PRIV_POSTS].map((p): [string, string] => [`b_${p.id}`, p.at!]), ...BODY_DEFS.map((b): [string, string] => [`b_h_${b.id}`, b.id])]

add('staff', 'license', `
licclinic | ترخيص عيادة خاصة | Licence for a private clinic | ssites.check.3 pcare.check.10 pcare.visit.15 governor.decide.10 license.issue.2 | owner ssites | licensing | ترخيص عيادة باطنة توضيحية | Licence for a sample internal medicine clinic
lichosp | ترخيص مستشفى خاص | Licence for a private hospital | ssites.check.3 pcare.check.20 pcare.visit.20 areg.check.10 governor.decide.15 license.issue.2 | owner ssites | licensing | ترخيص مستشفى خاص توضيحي بسعة 20 سريرًا | Licence for a sample private hospital with 20 beds
liclab | ترخيص معمل تحاليل | Licence for a laboratory | ssites.check.3 pcare.check.10 pcare.visit.10 governor.decide.10 license.issue.2 | owner ssites | licensing | ترخيص معمل تحاليل توضيحي | Licence for a sample laboratory
licrad | ترخيص مركز أشعة | Licence for an imaging centre | ssites.check.3 dreg.check.10 pcare.visit.10 governor.decide.10 license.issue.2 | owner ssites | licensing | ترخيص مركز أشعة توضيحي وجهاز أشعة مقطعية | Licence for a sample imaging centre with a CT machine
licchange | تعديل ترخيص منشأة | Amend a facility licence | pcare.check.7 pcare.visit.7 governor.decide.10 license.issue.2 | owner pvmgr | licensing | إضافة خدمة جراحة اليوم الواحد إلى الترخيص | Add day surgery to the licence
pvmanager | تكليف الطبيب المسئول عن منشأة | Name the doctor responsible for a facility | sroll.check.3 pcare.check.5 governor.approve.2 | owner | licensing | مدير جديد لعيادة توضيحية | New manager for a sample clinic
pvroom | مطابقة المكان والتجهيزات | Match the premises and equipment | pcare.check.5 pcare.visit.5 pcare.issue.2 | owner pvmgr | licensing | مطابقة غرفة عمليات صغرى | Check of a minor surgery room
pvchange | إخطار بتغيير بيانات منشأة | Report a change in a facility | pcare.check.3 ssites.check.7 pcare.issue.5 | owner pvmgr | licensing | تغيير مواعيد العمل ورقم التواصل | New opening hours and contact number
pvprice | إعلان أسعار منشأة خاصة | Declare private prices | pcare.check.1 governor.approve.5 | owner pvmgr | licensing | قائمة أسعار الكشف والإجراءات | Price list for visits and procedures
pvclose | غلق منشأة أو إيقافها | Close or suspend a facility | governor.decide.5 pcare.visit.3 license.issue.2 | pcare inspector | licensing | وقف غرفة عمليات لحين إزالة المخالفة | Suspend an operating room until the violation is fixed
violation | إزالة مخالفة خلال مهلة | Fix a violation within its deadline | pvmgr.act.30 pcare.visit.5 governor.decide.5 | inspector | licensing | سجل تعقيم غير مكتمل | Incomplete sterilisation record`)
add('staff', 'accred', `
accreg | تسجيل منشأة للعمل بالنظام | Register a facility to work in the system | areg.check.10 aexec.approve.5 | hhead uhead pvmgr | quality | تسجيل مستشفى توضيحي | Registration of a sample hospital
accvisit | زيارة تقييم للاعتماد | Accreditation assessment visit | acoord.check.10 assessor.visit.60 | areg hhead uhead pvmgr | quality | زيارة تقييم لوحدة توضيحية | Assessment visit to a sample unit
accdecide | قرار الاعتماد وشهادته | Accreditation decision and certificate | ahigh.decide.15 aexec.issue.30 | assessor | quality | قرار بعد تقرير الزيارة | Decision after the visit report
accfollow | إيقاف الاعتماد أو إلغاؤه | Suspend or cancel an accreditation | afollow.check.5 ahigh.decide.10 ucontract.act.0 | afollow aevent | quality | متابعة انخفاض في التزام مكافحة العدوى | Follow-up of a drop in infection control
accappeal | تظلم من قرار اعتماد | Appeal an accreditation decision | aappeal.check.10 head:acc.decide.80 | hhead uhead pvmgr | quality | تظلم من تأجيل الاعتماد | Appeal against a deferred accreditation
accevent | بلاغ حدث جسيم | Report a serious event | aevent.check.2 hospital.act.43 afollow.check.5 | quality hhead pvmgr | quality | سقوط أدى إلى كسر، دون بيانات المريض | A fall that caused a fracture, without patient details
accprac | تسجيل ممارس للعمل بالنظام | Register a practitioner to work in the system | areg.check.5 aexec.issue.3 | hhead uhead dhr | quality | تسجيل 6 أطباء أسرة | Registration of 6 family doctors`)
add('staff', 'payer', `
contract | التعاقد مع مقدم خدمة | Contract with a provider | ucontract.check.5 areg.check.3 uexec.decide.10 ucontract.issue.3 | hhead uhead pvmgr | contracts | تعاقد على خدمات الأشعة | Contract for imaging services
exclude | استبعاد مقدم خدمة | Exclude a provider | ucontract.check.5 hospital.act.10 uexec.decide.5 | ucontract upay | contracts | مراجعة تعاقد بعد انتهاء الاعتماد | Contract review after accreditation expired
claimpay | سداد مطالبات منشأة | Pay a facility’s claims | insurer.check.10 upay.act.15 | accounts | budget | مطالبات شهر واحد لمستشفى توضيحي | One month of claims from a sample hospital
insdispute | منازعة مع مقدم خدمة | Dispute with a provider | udispute.check.5 head:uhia.decide.30 | hhead uhead pvmgr | legal | خلاف على سعر إقامة رعاية مركزة | Disagreement on the price of an intensive care stay
insreport | تقرير التأمين نصف السنوي | Half-yearly insurance report | uactuary.act.20 uexec.approve.5 head:uhia.issue.5 | uactuary | follow | تقرير النصف الأول | First half report
join | ضم منشأة إلى النظام | Bring a facility into the system | ejoin.visit.20 areg.check.10 eexec.attach.30 ebranch.receive.10 | under eexec | permanent | ضم وحدة طب أسرة توضيحية | A sample family medicine unit joins
govjoin | دخول محافظة إلى التأمين الشامل | A governorate joins the universal system | ejoin.check.60 areg.check.60 eexec.attach.30 ebranch.receive.30 imembers.check.30 ubranch.act.1 eregion.issue.100 | under eexec | permanent | دخول المحافظة التوضيحية الأولى | The first sample governorate joins
perfreport | تقرير أداء نصف سنوي للمنشآت | Half-yearly facility performance report | eregion.act.10 eexec.approve.5 head:eha.issue.3 | eregion | follow | أداء منشآت الإقليم التوضيحي | Performance of the sample region
hioref | تحويل منتفع إلى جهة متعاقدة | Refer a member to a contracted body | irefer.check.1 ireview.decide.2 cmed.act.3 iclinic.check.2 | iclinic irefer | councils | جراحة مياه بيضاء بسقف ومدة | Cataract surgery, with a ceiling and a period
hiomove | نقل منتفع إلى النظام الجديد | Move a member to the new system | imembers.check.5 ibranch.approve.3 ubranch.receive.5 | imembers | permanent | نقل 40 منتفعًا مع سجلاتهم | 40 members move with their records
hiomonth | العلاج الشهري لعيادة شاملة | Monthly treatment for a polyclinic | iclinic.check.2 ibranch.approve.2 head:hio.approve.2 | iclinic | primary | احتياج أدوية القلب للشهر القادم | Heart medicines needed next month`)
add('staff', 'pharma', `
drugreg | تسجيل مستحضر | Register a product | dreg.check.20 dinspect.visit.15 dprice.decide.10 dreg.issue.5 | dreg | licensing | مستحضر ضغط توضيحي | A sample blood pressure product
trackreg | تسجيل مستحضر في التتبع | Register a product for tracking | dtrack.check.5 dreg.issue.2 | dtrack | digital | تسجيل مستحضر حان موعده في الجدول | A product whose date in the schedule has come
shortage | بلاغ نقص دواء | Report a medicine shortage | dshort.check.2 pstore.act.5 dshort.issue.1 | hpharm dpharm upharm dshort | contracts | نقص أنسولين في ثلاث منشآت توضيحية | Insulin shortage in three sample facilities
recall | سحب تشغيلة | Recall a batch | head:drug.decide.0 pstore.receive.15 drecall.issue.5 | dvigil dinspect drecall | quality | نتيجة تحليل غير مطابقة لتشغيلة توضيحية | A sample batch failed its analysis
expback | مرتجع دواء منتهي الصلاحية | Return expired medicines | pharm.act.15 pstore.receive.15 pstore.act.15 drecall.issue.30 | hpharm upharm pharm | contracts | مرتجع 4 أصناف منتهية | Return of 4 expired items
pharmlic | ترخيص صيدلية | Pharmacy licence | ssites.check.3 dinspect.visit.10 dreg.decide.10 | owner ssites | licensing | ترخيص صيدلية توضيحية | Licence for a sample pharmacy
vigil | تحليل أعراض جانبية | Analyse side effects | dvigil.check.3 head:drug.decide.5 | dvigil | quality | طفح جلدي متكرر مع مضاد حيوي | Repeated rash with an antibiotic`)
add('staff', 'supply', `
need | الاحتياج السنوي | Yearly needs | pplan.check.10 budget.check.5 head:proc.approve.5 pcontract.act.30 | hhead under pplan | contracts | احتياج مستهلكات الغسيل الكلوي | Dialysis supplies for the year
necessity | شراء للضرورة خارج الشراء الموحد | Necessity purchase outside unified procurement | pplan.check.2 head:proc.decide.5 pcontract.attach.5 | hhead under | contracts | قطعة لجهاز تنفس لا بديل لها | A ventilator part with no alternative
distribute | توزيع شحنة على المخازن | Distribute a shipment to stores | pstore.act.5 store.receive.3 | pplan pstore | contracts | توزيع أمبولات طوارئ على 6 مستشفيات | Emergency ampoules to 6 hospitals
grantkind | قبول منحة عينية | Accept an in-kind grant | pcontract.check.5 dreg.check.5 head:proc.approve.5 pstore.receive.5 | pcontract | world | عشرة أسرّة رعاية مركزة | Ten intensive care beds
devfix | صيانة جهاز بالعقد الموحد | Repair a device under the unified contract | ptech.check.2 pservice.act.10 hospital.receive.2 | engineer hhead | contracts | عطل بجهاز أشعة مقطعية | A CT machine is down`)
add('staff', 'prof', `
qualeq | فحص مؤهل أو معادلته | Check or equate a degree | license.check.3 hroll.check.5 profs.approve.5 | sroll hroll | professions | معادلة بكالوريوس تمريض من الخارج | Equate a foreign nursing degree
regmatch | مطابقة السجل وجدول النقابة | Match the register and the roll | license.check.2 sroll.approve.7 license.issue.5 | hroll sroll | professions | فرق في تاريخ القيد لممارسين اثنين | Different registration dates for two practitioners
exam | اختبار الترخيص | Licensing exam | hroll.check.3 hexam.decide.10 hroll.issue.5 | hroll | professions | دور ديسمبر لأطباء الامتياز | December sitting for house officers
suspend | إيقاف ممارس أو شطبه | Suspend or remove a practitioner | head:synd.decide.5 license.act.2 | sroll lsub license | professions | إيقاف مؤقت بقرار تأديبي | Temporary suspension by a disciplinary decision
points | اعتماد نقاط التطوير | Approve development points | hcpd.check.3 hroll.issue.1 | hroll dhr | training | يوم تدريبي في الإنعاش القلبي | A training day on resuscitation
board | شهادة البورد | Specialty board certificate | hroll.check.5 hexam.decide.15 head:council.issue.5 | hroll | training | دفعة طب الطوارئ | Emergency medicine class
places | سعة أماكن التدريب | Training places | vtrain.check.5 gtrain.check.5 head:univ.approve.5 hcpd.decide.5 | vtrain gtrain | training | أماكن تدريب التخدير والعناية المركزة | Training places in anaesthesia and intensive care
gresearch | موافقة على بحث علمي | Approve a study | gdean.check.5 gtrain.decide.14 head:gothi.approve.3 | gdean | training | دراسة عن قوائم انتظار جراحة القلب | A study of heart surgery waiting lists`)
add('staff', 'across', `
refuniv | إحالة إلى مستشفى جامعي | Refer to a university hospital | vbeds.check.0 vmanage.decide.1 vbeds.act.1 unit.act.3 | irefer grefer consult ward | councils | حالة زراعة كبد، وملخصها مرفق | A liver transplant case, with its summary | p1
refteach | إحالة إلى معهد تعليمي | Refer to a teaching institute | grefer.check.0 gcare.decide.1 grefer.act.2 unit.act.3 | irefer vbeds consult ward | councils | جراحة صمام قلب، وملخصها مرفق | Heart valve surgery, with its summary | p1
ccoprice | لائحة أسعار المؤسسة العلاجية | Curative organisation price list | cprice.act.5 head:cco.approve.5 minister.approve.7 | cprice | funding | تعديل سعر جلسة الغسيل الكلوي | New price for a dialysis session
ambcall | بلاغ إسعاف وتسليم المريض | Ambulance call and handover | bcall.check.0 bcrew.act.0 hospital.receive.0 | bcall | permanent | ألم شديد بالصدر، رجل بالغ | Severe chest pain, adult man
ambplace | توزيع سيارات الإسعاف | Place ambulances | bbranch.act.2 broom.check.1 head:amb.approve.1 | broom bbranch | permanent | نقل سيارتين إلى طريق سريع توضيحي | Move two cars to a sample highway`)
add('staff', 'rights', `
settle2 | تسوية ودية وتعويض | Settlement and compensation | lsettle.decide.30 head:liab.approve.5 lfund.act.15 | lsub | legal | تسوية بعد تقرير نهائي | Settlement after a final report
liabappeal | تظلم من تقرير المسئولية الطبية | Appeal a liability report | lappeal.check.5 head:liab.decide.30 | lappeal | legal | تظلم من تقرير لجنة فرعية | Appeal against a subcommittee report
fundjoin | شهادة صندوق أخطاء المهن الطبية | Medical errors fund certificate | lfund.check.2 lfund.issue.1 | pvmgr owner uhead hhead | licensing | اشتراك عيادة توضيحية | Membership of a sample clinic`)
add('patient', 'rights', `
mederr | شكوى خطأ طبي | Medical error complaint | ldesk.check.2 lsub.decide.30 head:liab.approve.5 ldesk.issue.3 | citizen | legal | مضاعفة بعد عملية، وأطلب مراجعتها | A complication after surgery that I want reviewed | p1`)

/** The post and the place behind a part: "b_areg" is one desk in the accreditation body. */
const DESKS = new Map<string, { post: string; at: string }>([...[...BODY_POSTS, ...PRIV_POSTS].map((p) => [`b_${p.id}`, { post: p.id, at: p.at! }] as const), ...BODY_DEFS.map((b) => [`b_h_${b.id}`, { post: 'bodyhead', at: b.id }] as const)])
export const deskOfRole = (r: string | null | undefined) => (r ? DESKS.get(r) : undefined)
export const inBody = (id: string) => !!BODY_WORK[id]
