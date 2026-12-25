import { BODY_WORK } from '../main/bodywork'

// What the sample requests of the bodies say, and where each one waits. Text only, so the translations can read it early.
/** The step each first request waits at. */
const AT: Record<string, number> = Object.fromEntries('licclinic.0 lichosp.3 liclab.3 licrad.1 licchange.2 pvmanager.0 pvroom.1 pvchange.0 pvprice.1 pvclose.0 violation.0 accreg.1 accvisit.0 accdecide.0 accfollow.0 accappeal.0 accevent.0 accprac.0 contract.0 exclude.2 claimpay.1 insdispute.0 insreport.0 join.0 perfreport.0 hioref.0 hiomove.0 hiomonth.0 drugreg.2 trackreg.0 shortage.0 recall.0 expback.3 pharmlic.1 vigil.0 need.0 necessity.1 distribute.0 grantkind.0 devfix.0 qualeq.1 regmatch.0 exam.1 suspend.0 points.0 board.2 places.0 gresearch.0 refuniv.0 refteach.0 ccoprice.0 ambcall.0 ambplace.0 settle2.0 liabappeal.0 fundjoin.0 mederr.0'.split(' ').map((x) => { const [k, n] = x.split('.'); return [k, +n] }))
/** type | step (or "done") | days ago | Arabic | English */
const MORE = `
licclinic | back | 5 | عيادة أطفال توضيحية | A sample children’s clinic
hiomove | 2 | 4 | نقل أسرة من 5 أفراد | A family of 5 moves
join | 2 | 25 | مركز طب أسرة توضيحي | A sample family medicine centre
join | 3 | 60 | مستشفى مركزي توضيحي | A sample central hospital
accvisit | 1 | 12 | زيارة مستشفى توضيحي | Visit to a sample hospital
devfix | 1 | 3 | عطل بجهاز تخدير | An anaesthesia machine is down
hiomove | 1 | 3 | نقل 12 طالبًا | 12 students move
hioref | 1 | 1 | رنين على الركبة | A knee MRI
refteach | 1 | 1 | قسطرة قلبية لطفل | Heart catheter for a child | p1
places | 1 | 4 | أماكن تدريب طب الأسرة | Training places in family medicine
hioref | 2 | 2 | جلسات علاج طبيعي | Physiotherapy sessions
refuniv | 1 | 1 | جراحة أورام دقيقة | Complex cancer surgery | p1
mederr | 1 | 9 | تأخر تشخيص كسر | A fracture diagnosed late | f1
ambplace | 1 | 2 | سيارة إضافية قرب المصانع | One more car near the factories
ambcall | 1 | 0 | حادث طريق، مصابان | Road accident, two injured
insdispute | 1 | 6 | خلاف على كود إجراء جراحي | Disagreement on a surgery code
perfreport | 1 | 12 | أداء مستشفيات الإقليم | Performance of the region’s hospitals
perfreport | 2 | 16 | أداء وحدات الإقليم | Performance of the region’s units
accappeal | 1 | 20 | تظلم من نتيجة معيار النظافة | Appeal on the hygiene standard
hiomonth | 2 | 4 | احتياج أدوية السكر | Diabetes medicines needed
gresearch | 2 | 18 | دراسة عن عدوى ما بعد الجراحة | A study of infection after surgery
ccoprice | 1 | 6 | سعر الإقامة بالقسم الداخلي | Price of a ward stay
places | 2 | 9 | أماكن تدريب جراحة العظام | Training places in orthopaedics
liabappeal | 1 | 11 | تظلم من نسبة المسئولية | Appeal on the share of liability
ambplace | 2 | 3 | نقطة إسعاف موسمية | A seasonal ambulance point
insreport | 2 | 26 | تقرير النصف الثاني | Second half report
contract | done | 90 | تعاقد على جلسات الغسيل الكلوي | Contract for dialysis sessions
join | done | 120 | وحدة صحية توضيحية | A sample health unit
accdecide | done | 100 | قرار اعتماد وحدة توضيحية | Accreditation of a sample unit
shortage | done | 40 | نقص محلول ملح | Saline shortage
distribute | done | 30 | توزيع مستلزمات الطوارئ | Emergency supplies sent out
hiomonth | done | 35 | علاج الضغط لشهر سابق | Blood pressure medicines, last month
gresearch | done | 70 | دراسة عن زمن انتظار القسطرة | A study of catheter waiting times
ccoprice | done | 80 | سعر الكشف بالعيادات | Price of a clinic visit
refuniv | done | 45 | جراحة عمود فقري | Spine surgery | p1
points | done | 25 | يوم تدريبي في مكافحة العدوى | A training day on infection control
suspend | done | 110 | إيقاف مؤقت ثلاثة أشهر | A three-month suspension
settle2 | done | 95 | تسوية عن إصابة أثناء العلاج | Settlement for an injury in care
ambplace | done | 50 | دعم نقطة إسعاف ساحلية | Support for a coastal ambulance point`
/** What each sample says, in both languages, for the English version. */
export const ROWS = [...Object.keys(BODY_WORK).map((k, i) => ({ type: k, at: String(AT[k] ?? 0), ago: 1 + (i % 4), ar: BODY_WORK[k].sample[0], en: BODY_WORK[k].sample[1], pid: BODY_WORK[k].pid })),
  ...MORE.trim().split('\n').map((r) => { const [type, at, ago, ar, en, pid] = r.split('|').map((x) => x.trim()); return { type, at, ago: +ago, ar, en, pid } })]
export const BODY_TEXT: Record<string, string> = Object.fromEntries(ROWS.map((r) => [r.ar, r.en]))
