import { typeOf } from './catalog'
import { holder, type Step, type Tx } from './flow'
import { DAY, did, halt, no, swap } from './kit'
import { dep, OWNER } from './org'
import { affiliationAt, facOf, isSample } from './places'
import { l, type L } from './rules'
import type { State } from './state'

// One card for each service: what the person receives, who answers for it, and what to do when it fails.
// Fees, times and posts are proposals for the owner of the service to confirm.
export type From = 'record' | 'body' | 'person'
export type Way = 'platform' | 'desk' | 'assisted'
export interface Card {
  result: L; who: L; needs: { what: L; from: From }[]
  /** Pounds, or null until the owner sets it. */
  fee: number | null
  /** The post that answers for the service: the head of one department. More than one is a mistake the test catches. */
  posts: number[]
  informed: number[]; ask: Way[]
  /** The department that hears a complaint. */
  hears: number
  down: L; time: L; quality: L
  /** The plan activity that pays, a note, or null until it is set. */
  paid: string | L | null
}
export const FROM: Record<From, L> = { record: l('من الملف', 'From the record'), body: l('من جهة أخرى', 'From another body'), person: l('من مقدم الطلب', 'From the person') }
export const WAYS: Record<Way, L> = { platform: l('من المنصة', 'On the platform'), desk: l('من مكتب المنشأة', 'At the facility desk'), assisted: l('بمساعدة موظف لمن ليس لديه هاتف', 'With staff help, for people without a phone') }
const ALL: Way[] = ['platform', 'desk', 'assisted'], rec = (ar: string, en: string) => ({ what: l(ar, en), from: 'record' as const }), body = (ar: string, en: string) => ({ what: l(ar, en), from: 'body' as const }), own = (ar: string, en: string) => ({ what: l(ar, en), from: 'person' as const })
const PAPER = l('نموذج ورقي مرقّم، ويُسجَّل خلال يوم من عودة النظام.', 'A numbered paper form, entered within a day of the system’s return.')
const ID = rec('بيانات الهوية', 'Identity details')

export const CARDS: Record<string, Card> = {
  clinic: { result: l('موعد محدد في العيادة المطلوبة', 'A set date at the clinic'), who: l('كل من له ملف', 'Anyone with a record'), needs: [ID, own('سبب الزيارة', 'The reason for the visit')], fee: null, posts: [60], informed: [], ask: ALL, hears: 37, down: PAPER,
    time: l('الأيام من الطلب إلى الموعد', 'Days from request to date'), quality: l('نسبة المواعيد التي تمت في وقتها', 'Share of dates kept on time'), paid: 'ac12' },
  refer: { result: l('قبول في مستشفى محدد، وموعد وصول', 'Acceptance at a named hospital, with an arrival date'), who: l('من يقرر طبيبه أن حالته تحتاج إلى مستوى أعلى', 'A patient whose doctor decides on higher care'), needs: [rec('ملخص الحالة', 'Case summary'), rec('آخر النتائج', 'Latest results')], fee: null, posts: [60], informed: [86], ask: ['desk'], hears: 37, down: l('اتصال بين الطبيبين، ونموذج ورقي يُسجَّل خلال يوم.', 'The doctors call each other. A paper form is entered within a day.'),
    time: l('الساعات من الطلب إلى رد المستشفى', 'Hours from request to the hospital’s answer'), quality: l('نسبة المرضى الذين وصلوا', 'Share of patients who arrived'), paid: 'ac12' },
  bed: { result: l('سرير محجوز في أقرب مستشفى متاح', 'A bed held at the nearest hospital with space'), who: l('من يطلب له الطبيب رعاية مركزة أو حضّانة', 'A patient whose doctor asks for intensive or neonatal care'), needs: [rec('ملخص الحالة', 'Case summary'), rec('العلامات الحيوية', 'Vital signs')], fee: null, posts: [67], informed: [60], ask: ['desk'], hears: 37, down: l('اتصال بغرفة الطوارئ، وسجل ورقي للأسرّة كل ساعة.', 'A call to the emergency room, and an hourly paper bed list.'),
    time: l('الدقائق من الطلب إلى تأكيد السرير', 'Minutes from request to a confirmed bed'), quality: l('نسبة الطلبات التي وجدت سريرًا', 'Share of requests that found a bed'), paid: 'ac12' },
  refill: { result: l('علاج شهر كامل من الوحدة', 'A full month of medicine from the unit'), who: l('مريض مزمن له روشتة سارية', 'A long-term patient with a valid prescription'), needs: [rec('الروشتة السارية', 'The valid prescription'), rec('آخر قياس', 'The latest reading')], fee: null, posts: [55], informed: [87], ask: ALL, hears: 37, down: l('صرف من الروشتة الورقية، ويُسجَّل خلال يوم.', 'Dispense from the paper prescription, and enter it within a day.'),
    time: l('الأيام من الطلب إلى الصرف', 'Days from request to dispensing'), quality: l('نسبة الروشتات التي صُرفت كاملة', 'Share of prescriptions filled in full'), paid: 'ac11' },
  homevisit: { result: l('زيارة في المنزل ونتيجتها في الملف', 'A visit at home, with its result in the record'), who: l('كبار السن ومن يصعب عليه الوصول', 'Older people and those who cannot travel'), needs: [ID, rec('العنوان المسجل', 'The registered address'), own('وقت مناسب', 'A suitable time')], fee: null, posts: [86], informed: [87], ask: ALL, hears: 37, down: l('خط سير ورقي للرائدة، ويُسجَّل عند العودة.', 'A paper route for the visitor, entered on return.'),
    time: l('الأيام من الطلب إلى الزيارة', 'Days from request to the visit'), quality: l('نسبة الزيارات التي أُثبت حدوثها', 'Share of visits with proof'), paid: 'ac1' },
  childvacc: { result: l('التطعيم المستحق، وموعد التالي', 'The vaccine that is due, and the next date'), who: l('كل طفل حسب جدول التطعيم', 'Every child, by the vaccine schedule'), needs: [rec('سجل التطعيمات', 'The vaccine record'), own('حضور الطفل مع ولي أمره', 'The child, with a parent or guardian')], fee: null, posts: [83], informed: [86], ask: ALL, hears: 37, down: l('بطاقة ورقية ورقم التشغيلة، وتُسجَّل خلال يوم.', 'A paper card with the batch number, entered within a day.'),
    time: l('الأيام بين موعد الجدول والتطعيم', 'Days between the scheduled date and the vaccine'), quality: l('نسبة الأطفال المكتملة جرعاتهم', 'Share of children fully vaccinated'), paid: 'ac6' },
  approval: { result: l('قرار مكتوب بالموافقة أو الرفض وسببه', 'A written yes or no, with the reason'), who: l('المشترك في التأمين الصحي', 'A person with health insurance'), needs: [rec('خطة العلاج', 'The treatment plan'), body('سريان الاشتراك', 'Valid membership')], fee: null, posts: [40], informed: [60], ask: ['desk', 'platform'], hears: 37, down: l('تُقدَّم الخدمة العاجلة أولًا، ويُسجَّل الطلب خلال يوم.', 'Urgent care comes first, and the request is entered within a day.'),
    time: l('الأيام من الطلب إلى القرار', 'Days from request to decision'), quality: l('نسبة القرارات التي أُلغيت بعد اعتراض', 'Share of decisions reversed on appeal'), paid: null },
  state: { result: l('قرار علاج وجهة تنفيذه', 'A treatment decision, and where it is given'), who: l('من ليس له تأمين يغطي العلاج', 'A person whose treatment no insurance covers'), needs: [rec('التقرير الطبي', 'The medical report'), body('بيان عدم وجود تأمين', 'A statement of no insurance')], fee: null, posts: [102], informed: [57, 60], ask: ALL, hears: 37, down: PAPER,
    time: l('الأيام من الطلب إلى القرار', 'Days from request to decision'), quality: l('نسبة الطلبات التي عادت للاستكمال', 'Share of requests sent back for completion'), paid: null },
  report: { result: l('تقرير طبي موقّع برمز تحقق', 'A signed medical report with a check code'), who: l('صاحب الملف أو من يفوضه', 'The owner of the record, or a delegate'), needs: [rec('الملف الطبي', 'The medical record'), own('الجهة المقدَّم إليها', 'The body it is for')], fee: null, posts: [57], informed: [60], ask: ALL, hears: 37, down: l('تقرير ورقي مرقّم، ويُسجَّل خلال يوم.', 'A numbered paper report, entered within a day.'),
    time: l('الأيام من الطلب إلى الإصدار', 'Days from request to issue'), quality: l('نسبة التقارير التي احتاجت إلى تصحيح', 'Share of reports that needed correction'), paid: 'ac12' },
  complaint: { result: l('إجراء مكتوب يعالج الشكوى', 'A written action that answers the complaint'), who: l('كل من تلقى خدمة أو طلبها', 'Anyone who received or asked for a service'), needs: [own('المنشأة والخدمة', 'The facility and the service'), own('ما حدث', 'What happened')], fee: 0, posts: [37], informed: [12], ask: ALL, hears: 6, down: PAPER,
    time: l('الأيام من الشكوى إلى الإجراء', 'Days from complaint to action'), quality: l('نسبة من قالوا إن مشكلتهم حُلّت', 'Share who said it was solved'), paid: 'ac12' },
  purchase: { result: l('الصنف في مكانه، ومسجل في الرصيد', 'The item in place and in the stock ledger'), who: l('مدير المنشأة أو الإدارة الطالبة', 'The head of the facility or department that asks'), needs: [rec('النشاط والبند', 'The activity and line'), rec('الصنف في خطة الشراء', 'The item in the purchase plan'), own('الكمية والسعر المتوقع', 'The quantity and expected price')], fee: 0, posts: [101], informed: [100, 103], ask: ['platform'], hears: 29, down: l('دفتر مرقّم للطلبات، ولا صرف قبل عودة النظام.', 'A numbered request book, and no payment until the system returns.'),
    time: l('الأيام من الطلب إلى الاستلام', 'Days from request to receipt'), quality: l('نسبة المشتريات من داخل الخطة', 'Share of purchases inside the plan'), paid: l('من نشاط الإدارة الطالبة', 'From the activity of the department that asks') },
  grievance: { result: l('قرار مكتوب بالأسباب من جهة لم توزّع', 'A written decision, with reasons, from a separate body'), who: l('كل من شمله التوزيع', 'Everyone in the placement'), needs: [rec('نتيجة التوزيع وأسبابها', 'The placement result and its reasons'), own('سبب التظلم', 'The reason for the appeal')], fee: 0, posts: [94], informed: [27], ask: ['platform', 'desk'], hears: 37, down: PAPER,
    time: l('الأيام من التظلم إلى القرار', 'Days from appeal to decision'), quality: l('نسبة القرارات التي تغيّرت بعد التظلم', 'Share of results changed on appeal'), paid: 'ac12' },
}
export const cardOf = (id: string): Card | undefined => CARDS[id]
/** The longest a service may take: the days of its steps together. */
export const cardDays = (steps: Step[]): number => steps.reduce((n, x) => n + x.days, 0)
export const stepsOf = (s: Pick<State, 'flows'>, id: string): Step[] => s.flows?.[id]?.live ?? typeOf(id).steps
export const hearDays = (s: Pick<State, 'flows'>) => cardDays(stepsOf(s, 'complaint'))
export const postName = (n: number): L => l(`مدير ${dep(n).ar}`, `Head of ${dep(n).en}`)
/** What stops a card from being complete. */
export function cardProblems(c: Card, steps: Step[]): string[] {
  const out: string[] = []
  if (c.posts.length !== 1) out.push('owner')
  if (!steps.length || !steps.every((x) => Number.isFinite(x.days) && x.days >= 0)) out.push('time')
  if (!c.hears) out.push('complaint')
  if (!c.needs.length || !c.ask.length || !c.down.ar || !c.time.ar || !c.quality.ar) out.push('empty')
  return out
}

// ---- Complaints ----
export type CardAction = { t: 'cmpSay'; id: string; ok: boolean }
/** Complaints about one service in one place, within this many days, that open a review. */
export const REPEAT = { times: 3, days: 90 }
const CITIZEN = l('المواطن', 'Citizen')
/** A complaint names a sample facility and a service, and closes only with a written action. */
export function complaintStop(s: State, fac: string | undefined, about: string | undefined) {
  const f = facOf(s, fac)
  return f && isSample(f.gov) && about && typeOf(about)?.side === 'patient' ? null : no('reason', 'حدد المنشأة والخدمة', 'Name the facility and the service')
}
export const needsAction = (x: Tx) => x.type === 'complaint' && x.status === 'open' && x.at === x.steps.length - 1
export function cards(s: State, a: { t: string }, now: number): State | null {
  const x = a as CardAction
  if (x.t !== 'cmpSay') return null
  const y = s.tx.find((z) => z.id === x.id)
  if (!y || y.type !== 'complaint' || y.status !== 'done' || y.solved !== undefined) return s
  if (y.pid !== s.me) return halt(s, now, CITIZEN, no('access', 'صاحب الشكوى فقط يجيب', 'Only the person who complained can answer'))
  const what = x.ok ? l('قال صاحب الشكوى: حُلّت', 'The person said: solved') : l('قال صاحب الشكوى: لم تُحل. فُتحت من جديد', 'The person said: not solved. Opened again'), mark = { ts: now, role: 'citizen' as const, what }
  return did(s, now, CITIZEN, `${y.no}: ${what.ar}`, `${y.no}: ${what.en}`, { tx: swap(s.tx, y.id, x.ok ? { solved: true, trail: [...y.trail, mark] } : { status: 'open', due: now + y.steps[y.at].days * DAY, escalated: false, trail: [...y.trail, mark] }) })
}
/** The third complaint about the same service and place opens a review. Nobody has to notice. */
export function cardTick(prev: State, next: State, now: number): State {
  const x = next.tx[0]
  if (next.tx.length <= prev.tx.length || x?.type !== 'complaint') return next
  const same = next.tx.filter((y) => y.type === 'complaint' && y.fac === x.fac && y.about === x.about && now - y.ts < REPEAT.days * DAY)
  if (same.length < REPEAT.times || next.tx.some((y) => y.type === 'inspect' && y.fac === x.fac && y.about === x.about && holder(y))) return next
  const seq = next.seq + 1, steps = stepsOf(next, 'inspect'), n = typeOf(x.about!).name, f = facOf(next, x.fac)!
  const title = `مراجعة بعد شكاوى متكررة: ${n.ar}`
  return { ...next, seq, tx: [...next.tx.slice(0, 1), { id: `t${seq}`, no: `M-2026/${String(300 + seq).padStart(4, '0')}`, type: 'inspect', by: 'emp', title, about: x.about, fac: f.id, body: affiliationAt(f, now).body, steps, at: 0, status: 'open', ts: now, due: now + steps[0].days * DAY, escalated: false, files: [],
    trail: [{ ts: now, role: 'system', what: l(`${same.length} شكاوى عن الخدمة نفسها. فُتحت المراجعة تلقائيًا`, `${same.length} complaints about one service. The review opened by itself`) }] }, ...next.tx.slice(1)], log: [...next.log, { ts: now, who: l('النظام', 'System'), what: l(`مراجعة تلقائية: ${f.name.ar}`, `Automatic review: ${f.name.en}`) }] }
}
export const ownerOf = (id: string): number => OWNER[id]
