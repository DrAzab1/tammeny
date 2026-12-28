import { areasIn, control, pct } from './areas'
import { typeOf } from './catalog'
import { count } from './count'
import type { Cap } from './accounts'
import { DAY, did, halt, nameOf, no, tell } from './kit'
import { chartOf } from './platform'
import { KPIS } from './kpi'
import { activeMeds, isOpenOrder, ITEMS } from './hospital'
import { FEW, waits } from './decide'
import { fits as suits } from './person'
import { districtName, facOf } from './places'
import { MISSING } from './profile/main/grid'
import { seedCalls, seedPaths, seedReviews } from './profile/sample/ahead'
import { DANGER, HEARD } from './profile/sample/heard'
import { shares } from './proof'
import { l, type L } from './rules'
import { allRx, rx, rxOf, rxWarnings } from './rx'
import { plain } from './search'
import type { Patient, State } from './state'
import { apptsOf, markedToday } from './citizen'

// What comes next: advice that explains itself and can be called wrong, and results that replace a count of requests.
export type WarnKind = 'late' | 'med' | 'dev' | 'busy'
export type Dis = 'move' | 'see' | 'hear'
export interface Path { id: string; gov: string; sex: Patient['sex']; age: number; dis?: Dis; said: number; right: number; found?: number; began?: number }
export interface Given { id: string; pid: string; order: string; at: 1 | 2; ts: number }
export interface Share2 { code: string; pid: string; ts: number; until: number }
export interface AheadState {
  /** Advice a person called wrong, by its id. */ wrong: { id: string; by: string; ts: number }[]
  /** The services each person agreed to, by event. */ plans: Record<string, string[]>
  home: Record<string, boolean>; sent: { pid: string; ts: number; sys: number; dia: number }[]
  shared: Share2[]; cut: { since: number; q: Given[] } | null; clash: (Given & { why: L })[]
  paths: Path[]; deaths: { id: string; ts: number; avoid: 'late' | 'miss' | null }[]; calls: { id: string; kind: WarnKind; ok: boolean; ts: number }[]
}
export type AheadAction = { t: 'fwWrong'; id: string } | { t: 'fwPlan'; id: string; take: string[] } | { t: 'fwWarn'; id: string; ok: boolean } | { t: 'fwHome'; on: boolean } | { t: 'fwRead'; sys: number; dia: number }
  | { t: 'fwShare'; agree: boolean } | { t: 'fwShareEnd'; code: string } | { t: 'fwCut'; on: boolean } | { t: 'fwGive'; pid: string; order: string; at: 1 | 2 } | { t: 'fwFix'; id: string; keep: boolean }
export const seedAhead = (now: number): AheadState => ({ wrong: [], plans: {}, home: {}, sent: [], shared: [], cut: null, clash: [], paths: seedPaths(now), deaths: seedReviews(now), calls: seedCalls(now) })

/** Every automatic line carries its reason and its source. Nobody has approved these rules yet, and the card says so. */
export interface Advice { id: string; x: L; why: L; src: L }
const open = (s: State, id: string) => !s.wrong.some((w) => w.id === id)

// 1. A service starts from an event.
const EVENTS: { id: string; name: L; why: L; on: (s: State, pid: string, now: number) => boolean; take: string[] }[] = [
  { id: 'preg', name: l('خطة الحمل', 'Pregnancy plan'), why: l('حمل مسجل في الملف', 'A pregnancy is on the record'), on: (s, p) => !!s.patients.find((x) => x.id === p)?.pregnant, take: ['m17', 'm82', 'm158'] },
  { id: 'born', name: l('خطة المولود', 'Newborn plan'), why: l('ميلاد مسجل خلال عام', 'A birth recorded within a year'), on: (s, p, now) => { const x = s.patients.find((y) => y.id === p); return !!x && !p.startsWith('u') && now - x.born < 365 * DAY }, take: ['m19', 'childvacc', 'm83', 'm84'] },
  { id: 'dm', name: l('خطة السكر', 'Diabetes plan'), why: l('تشخيص سكر في الملف', 'Diabetes is on the record'), on: (s, p) => !!s.charts[p]?.tags?.includes('dm'), take: ['m41', 'refill', 'labtest'] },
  { id: 'htn', name: l('خطة الضغط', 'Blood pressure plan'), why: l('تشخيص ضغط في الملف', 'High blood pressure is on the record'), on: (s, p) => !!s.charts[p]?.tags?.includes('htn'), take: ['m91', 'refill'] },
  { id: 'out', name: l('خطة ما بعد الخروج', 'After discharge'), why: l('خروج من المستشفى خلال شهر', 'Left hospital within a month'), on: (s, p, now) => now - (s.charts[p]?.left ?? 0) < 30 * DAY, take: ['m49', 'refill'] },
  { id: 'age', name: l('بلوغ 18 عامًا', 'Turning 18'), why: l('يبلغ 18 خلال ستة أشهر', 'Turns 18 within six months'), on: (s, p, now) => { const x = s.patients.find((y) => y.id === p), d = x ? x.born + 18 * 365.25 * DAY - now : -1; return d > 0 && d < 183 * DAY }, take: ['m22', 'copy'] },
]
export interface PlanOf extends Advice { take: string[]; said?: string[] }
export const plansOf = (s: State, pid: string, now: number): PlanOf[] => (s.patients.find((p) => p.id === pid)?.died ? [] : EVENTS.filter((e) => e.on(s, pid, now)).map((e) => ({ id: `plan:${pid}:${e.id}`, x: e.name, why: e.why, src: l('سجلات ملفك', 'Your record'), take: e.take.filter((t) => typeOf(t) && suits(s, pid, { svc: t }, now).v !== 'no'), said: s.plans[`plan:${pid}:${e.id}`] })).filter((p) => p.take.length && open(s, p.id)))

// 2. One line for today.
export function todayOf(s: State, pid: string, now: number): (Advice & { no?: number; ask?: string }) | null {
  const a = apptsOf(s, pid).find((x) => (x.st === 'on' || x.st === 'here') && x.at > now - DAY / 2 && x.at < now + 2 * DAY), m = chartOf(s, pid) && activeMeds(chartOf(s, pid)).find((x) => !markedToday(s, pid, x.id, now)), end = ends(s, now).find((x) => x.pid === pid)
  const all: (Advice & { no?: number; ask?: string } | false | undefined)[] = [
    a && { id: `day:${a.id}`, x: l(`استعد لموعدك: ${typeOf(a.type).name.ar}`, `Get ready for: ${typeOf(a.type).name.en}`), why: l('الموعد خلال يومين', 'It is within two days'), src: l(`الحجز ${a.no}`, `Booking ${a.no}`), no: 28 },
    end && { id: `day:end:${end.pid}:${end.id}`, x: l(`اطلب صرف ${end.name.ar}`, `Ask for a refill of ${end.name.en}`), why: end.why, src: l('آخر صرف مسجل', 'The last dispensing recorded'), ask: 'refill' },
    m && { id: `day:med:${pid}:${m.id}:${new Date(now).toDateString()}`, x: l(`خذ جرعة اليوم: ${m.name.ar}`, `Take today’s dose: ${m.name.en}`), why: l('لم تُسجل جرعة اليوم', 'Today’s dose is not recorded'), src: l('قائمة أدويتك', 'Your medicine list'), no: 35 },
  ]
  return all.filter((x): x is Advice & { no?: number; ask?: string } => !!x && open(s, x.id))[0] ?? null
}

// 3. Words instead of lists. The rules are local and nothing leaves the device.
export interface Said { id: string; ask: L[]; svc: string; name: L }
const q = (xs: string): L[] => xs.split('|').map((x) => { const i = x.indexOf('/'); return l(x.slice(0, i), x.slice(i + 1)) })
const TALK: (Said & { words: string[] })[] = [
  { id: 'fever', words: HEARD.fever, svc: 'clinic', name: l('حرارة', 'Fever'), ask: q('العمر أقل من ثلاثة أشهر؟/Under three months old?|تشنج أو صعوبة في الإيقاظ؟/A fit, or hard to wake?|صعوبة في التنفس؟/Trouble breathing?|طفح لا يختفي بالضغط؟/A rash that does not fade when pressed?') },
  { id: 'tooth', words: HEARD.tooth, svc: 'dental', name: l('ألم أسنان', 'Tooth pain'), ask: q('تورم يصعّب البلع أو التنفس؟/Swelling that makes swallowing or breathing hard?') },
  { id: 'preg', words: HEARD.preg, svc: 'm17', name: l('حمل', 'Pregnancy'), ask: q('نزيف؟/Bleeding?|صداع شديد أو زغللة؟/Bad headache or blurred sight?|حركة الجنين أقل من المعتاد؟/Is the baby moving less than usual?') },
  { id: 'head', words: HEARD.head, svc: 'clinic', name: l('صداع', 'Headache'), ask: q('أشد صداع في حياتك، وبدأ فجأة؟/The worst ever, and sudden?|ضعف في جانب أو صعوبة كلام؟/Weakness on one side, or trouble speaking?|تيبس في الرقبة مع حرارة؟/A stiff neck with fever?') },
  { id: 'belly', words: HEARD.belly, svc: 'clinic', name: l('ألم بالبطن', 'Belly pain'), ask: q('قيء أو براز به دم؟/Blood in vomit or stool?|بطن صلب مع ألم شديد؟/A hard belly with severe pain?|احتمال حمل؟/Could it be a pregnancy?') },
  { id: 'vacc', words: HEARD.vacc, svc: 'childvacc', name: l('تطعيم', 'Vaccination'), ask: [] },
  { id: 'med', words: HEARD.med, svc: 'refill', name: l('دواء شهري', 'Monthly medicine'), ask: [] },
  { id: 'lab', words: HEARD.lab, svc: 'labtest', name: l('تحليل', 'Lab test'), ask: [] },
  { id: 'scan', words: HEARD.scan, svc: 'scan', name: l('أشعة', 'Scan'), ask: [] },
]
/** `red` opens emergency care at once. Null means the words were not understood, and a person helps. */
export function hear(text: string): { red: true } | { red: false; said: Said } | null {
  const x = plain(text).replace(/\s+/g, ' ')
  if (DANGER.some((w) => x.includes(plain(w)))) return { red: true }
  const r = TALK.find((y) => y.words.some((w) => x.includes(plain(w))))
  return r ? { red: false, said: r } : null
}
export const SAYINGS = TALK
export const aboutChild = (text: string) => /ابني|بنتي|طفلي|my son|my daughter|my child|my baby/i.test(text)

// 4. What the doctor needs before the visit. Each line names its source.
export interface Line4 extends Advice { need?: boolean }
export function readyOf(s: State, pid: string, now: number): Line4[] {
  const c = chartOf(s, pid), k = s.clin[pid], last = Math.max(0, ...c.entries.filter((e) => e.kind === 'visit' && e.ts < now - DAY / 2).map((e) => e.ts)), day = (ts: number) => new Date(ts).toLocaleDateString('en-GB'), out: Line4[] = [], src = (ar: string, en: string) => l(ar, en), prep = s.appts.find((a) => a.pid === pid && ['on', 'here'].includes(a.st) && a.prep)
  if (c.allergies.length) out.push({ id: `rd:${pid}:al`, need: true, x: l(`حساسية: ${c.allergies.map((a) => a.name.ar).join('، ')}`, `Allergy: ${c.allergies.map((a) => a.name.en).join(', ')}`), why: l('تُراجع قبل أي طلب', 'Check it before any order'), src: src('قائمة الحساسية', 'Allergy list') })
  if (prep) out.push({ id: `rd:${pid}:prep:${prep.id}`, x: l(`كتب قبل الزيارة: ${prep.prep}`, `Wrote before the visit: ${prep.prep}`), why: l('شكواه بكلامه', 'The complaint in their own words'), src: src(`الحجز ${prep.no}`, `Booking ${prep.no}`) })
  for (const o of c.orders.filter((y) => y.status === 'done' && y.result && y.ts >= last && ITEMS[y.item].kind !== 'med').slice(0, 3)) out.push({ id: `rd:${pid}:${o.id}`, need: !!o.critical, x: l(`${ITEMS[o.item].name.ar}: ${o.result!.ar}`, `${ITEMS[o.item].name.en}: ${o.result!.en}`), why: o.critical ? l('نتيجة حرجة', 'A critical result') : l('نتيجة منذ آخر زيارة', 'A result since the last visit'), src: src(`نتيجة ${day(o.ts)}`, `Result of ${day(o.ts)}`) })
  for (const o of c.orders.filter(isOpenOrder).slice(0, 3)) out.push({ id: `rd:${pid}:w:${o.id}`, need: true, x: l(`لم يكتمل: ${ITEMS[o.item].name.ar}`, `Not finished: ${ITEMS[o.item].name.en}`), why: l('طلب مفتوح يحتاج متابعة', 'An open order needs follow-up'), src: src(`طلب ${day(o.ts)}`, `Order of ${day(o.ts)}`) })
  const got = s.sent.filter((y) => y.pid === pid).at(-1), v = k?.vit[0]
  if (got) out.push({ id: `rd:${pid}:home:${got.ts}`, need: got.sys >= 140 || got.dia >= 90, x: l(`ضغط المنزل ${got.sys}/${got.dia}`, `Home blood pressure ${got.sys}/${got.dia}`), why: l('آخر قياس من جهازه', 'The latest from their own device'), src: src(`جهاز المنزل ${day(got.ts)}`, `Home device, ${day(got.ts)}`) })
  if (v) out.push({ id: `rd:${pid}:v:${v.id}`, x: l(`آخر ضغط ${v.sys}/${v.dia}`, `Last blood pressure ${v.sys}/${v.dia}`), why: l('آخر قياس في الملف', 'The latest on the record'), src: src(`قياس ${day(v.at)}`, `Reading of ${day(v.at)}`) })
  return out.filter((x) => open(s, x.id)).sort((a, b) => +!!b.need - +!!a.need)
}

// 5. A warning before the problem. A person decides, and false alarms are counted.
const MONTH = 30
/** Medicines whose month is nearly over, with no newer prescription waiting. */
const ends = (s: State, now: number) => allRx(s).filter((x) => x.o.status === 'done').filter((x, i, all) => all.findIndex((y) => y.pid === x.pid && y.o.item === x.o.item) === i).filter((x) => now - x.o.ts > (MONTH - 5) * DAY && !s.patients.find((p) => p.id === x.pid)?.died && !allRx(s).some((y) => y.pid === x.pid && y.o.item === x.o.item && isOpenOrder(y.o)))
  .map((x) => ({ id: x.o.id, pid: x.pid, pharm: x.pharm, name: ITEMS[x.o.item].name, why: l(`آخر صرف منذ ${count(Math.round((now - x.o.ts) / DAY), 'day').ar}`, `Last dispensed ${count(Math.round((now - x.o.ts) / DAY), 'day').en} ago`) }))
export interface Warn extends Advice { kind: WarnKind; pid?: string; place: string }
/** Each warning goes to the profession that can act on it. Leaders see all of them. */
const ACTS_ON: Partial<Record<Cap['kind'], WarnKind[]>> = { pharm: ['med'], doctor: ['late', 'med'], nurse: ['late', 'busy'], stock: ['dev', 'med'], desk: ['late', 'busy'] }
export function warnsOf(s: State, c: Cap | null, now: number): Warn[] {
  const w: Warn[] = []
  for (const a of s.appts.filter((x) => x.st === 'on' && x.at > now && x.at < now + 7 * DAY)) { const gone = s.appts.filter((y) => y.pid === a.pid && y.st === 'gone').length, far = s.patients.find((p) => p.id === a.pid)?.fac !== a.fac; if (gone || far) w.push({ id: `wn:late:${a.id}`, kind: 'late', pid: a.pid, place: `f:${a.fac}`, x: l('قد يتأخر عن موعده', 'May be late for the appointment'), why: gone ? l('غاب عن موعد سابق', 'Missed an earlier appointment') : l('الموعد خارج وحدته', 'It is away from their own unit'), src: l(`الحجز ${a.no}`, `Booking ${a.no}`) }) }
  for (const x of ends(s, now)) w.push({ id: `wn:med:${x.pid}:${x.id}`, kind: 'med', pid: x.pid, place: `f:${x.pharm}`, x: l(`سينفد: ${x.name.ar}`, `Running out: ${x.name.en}`), why: x.why, src: l('سجل الصرف', 'Dispensing record') })
  for (const v of s.devs) { const n = v.rows.filter((r) => r.k === 'fault' && now - r.ts < 365 * DAY).length; if (n && v.rows.at(-1)?.k === 'fix') w.push({ id: `wn:dev:${v.no}:${v.rows.length}`, kind: 'dev', place: `f:${v.place}`, x: l(`قد يتعطل: ${v.name.ar}`, `May fail: ${v.name.en}`), why: l(`أعطال هذا العام: ${n}`, `Faults this year: ${n}`), src: l(`سجل الجهاز ${v.no}`, `Device record ${v.no}`) }) }
  for (const x of waits(s).filter((y) => y.r.median > KPIS[0].target).slice(0, 3)) w.push({ id: `wn:busy:${x.fac}:${x.r.n}`, kind: 'busy', place: `f:${x.fac}`, x: l('قد تزدحم العيادات غدًا', 'Clinics may be crowded tomorrow'), why: l(`الانتظار المعتاد ${count(x.r.median, 'minute').ar}`, `The usual wait is ${count(x.r.median, 'minute').en}`), src: l('أوقات الزيارات المسجلة', 'Recorded visit times') })
  const mine = (x: Warn) => !c || c.pid || !(c.lead || ACTS_ON[c.kind]?.includes(x.kind)) ? false : x.place === c.place || (c.lead && !c.place.startsWith('f:'))
  // Leaders above a facility see the warning without the person.
  return w.filter((x) => mine(x) && open(s, x.id) && !s.calls.some((y) => y.id === x.id)).map((x) => (c?.place === x.place ? x : { ...x, pid: undefined }))
}
export const WARN_NAME: Record<WarnKind, L> = { late: l('تأخر مريض', 'A late patient'), med: l('نفاد دواء', 'A medicine ending'), dev: l('عطل جهاز', 'A device failing'), busy: l('ازدحام قسم', 'A crowded department') }
/** Of the warnings people judged, how many were false. */
export const falseShare = (s: State, kind?: WarnKind) => { const xs = s.calls.filter((x) => !kind || x.kind === kind); return { n: xs.length, bad: xs.filter((x) => !x.ok).length, pct: pct(xs.filter((x) => !x.ok).length, xs.length) } }

// 6. Trying a decision before it is issued. Every assumption is on the screen.
export const ASSUME = { doctors: 10, hours: 6, days: 25, pay: 20 * 1000, hour: 300 }
export interface Try { wait: number; then: number; cost: number; hours: number; places: number }
export function tryIt(s: State, docs: number, more: number): Try {
  const xs = waits(s).map((x) => x.r.median).sort((a, b) => a - b), wait = xs[Math.floor(xs.length / 2)] ?? 0, places = xs.length, room = places ? (1 + docs / (places * ASSUME.doctors)) * (1 + more / ASSUME.hours) : 1
  return { wait, then: Math.round(wait / room), cost: docs * ASSUME.pay + more * places * ASSUME.days * ASSUME.hour, hours: more * places * ASSUME.days, places }
}

// 8 and the results. Small groups never show.
export const IN_TIME = 14
const days = (x: Path) => Math.max(0, Math.round((x.right - x.said) / DAY)), median = (xs: number[]) => { const y = [...xs].sort((a, b) => a - b); return y.length ? y[Math.floor(y.length / 2)] : 0 }
const started = (xs: Path[]) => { const f = xs.filter((x) => x.found); return { n: f.length, ok: f.filter((x) => x.began && x.began - x.found! <= IN_TIME * DAY).length } }
export interface Group { name: L; n: number; days: number | null; ok: number | null }
const DIS: Record<Dis, L> = { move: l('إعاقة حركية', 'Mobility disability'), see: l('إعاقة بصرية', 'Visual disability'), hear: l('إعاقة سمعية', 'Hearing disability') }
export function fair(s: State, govs: { id: string; name: L }[]): { name: L; xs: Group[] }[] {
  const g = (name: L, f: (x: Path) => boolean): Group => { const xs = s.paths.filter(f), k = started(xs); return { name, n: xs.length, days: xs.length < FEW ? null : median(xs.map(days)), ok: k.n < FEW ? null : pct(k.ok, k.n) } }
  return [
    { name: l('المكان', 'Place'), xs: govs.map((y) => g(y.name, (x) => x.gov === y.id)) },
    { name: l('النوع', 'Sex'), xs: [g(l('ذكور', 'Men and boys'), (x) => x.sex === 'm'), g(l('إناث', 'Women and girls'), (x) => x.sex === 'f')] },
    { name: l('العمر', 'Age'), xs: [g(l('أقل من 18', 'Under 18'), (x) => x.age < 18), g(l('من 18 إلى 59', '18 to 59'), (x) => x.age >= 18 && x.age < 60), g(l('60 فأكثر', '60 and over'), (x) => x.age >= 60)] },
    { name: l('الإعاقة', 'Disability'), xs: (Object.keys(DIS) as Dis[]).map((k) => g(DIS[k], (x) => x.dis === k)) },
  ]
}
export interface Measure { id: string; name: L; ask: L; v: L; how: L; rows: { x: L; v: L }[] }
const p = (n: number) => l(`${n}%`, `${n}%`), num = (n: number) => l(n.toLocaleString('en'), n.toLocaleString('en')), dayN = (n: number) => count(n, 'day')
/** The first page of the leader: what changed for people, not how many requests moved. */
export function results(s: State): Measure[] {
  const area = areasIn(s), sum = (k: 'ok' | 'seen') => area.reduce((n, x) => n + x[k], 0), pos = started(s.paths), bad = s.deaths.filter((x) => x.avoid), of = (k: 'late' | 'miss') => bad.filter((x) => x.avoid === k).length, few = (n: number) => (n < FEW ? l('أقل من 10', 'Fewer than 10') : num(n)), way = s.paths.map(days)
  const remote = s.tx.filter((x) => x.status === 'done' && x.pid && typeOf(x.type).side === 'patient').length, booked = s.appts.filter((x) => x.st !== 'off').length, papers = Object.values(s.charts).reduce((n, c) => n + c.docs.length, 0), pf = shares(s), pn = pf.reduce((n, x) => n + x.n, 0), pm = pf.reduce((n, x) => n + x.n - x.why, 0)
  const dist = [...new Set(area.map((x) => x.dist))].map((d) => ({ d, v: control(s, { dist: d }), n: areasIn(s, { dist: d }).reduce((n, x) => n + x.seen, 0) })).filter((x) => x.n >= FEW).sort((a, b) => b.v - a.v), miss = s.tx.filter((x) => MISSING.includes(x.type))
  return [
    { id: 'control', name: l('مرضهم مزمن وحالتهم منضبطة', 'Long-term patients under control'), ask: l('هل المريض تحسن؟', 'Did the patient get better?'), v: p(control(s)), how: l('من تحسن قياسه من بين من زارهم الفريق', 'Those on target, of those visited'), rows: [{ x: l('حالتهم منضبطة', 'On target'), v: num(sum('ok')) }, { x: l('تمت زيارتهم', 'Visited'), v: num(sum('seen')) }] },
    { id: 'began', name: l('نتيجتهم إيجابية وبدأوا العلاج في موعده', 'Found by screening and treated in time'), ask: l('هل الفحص أفاد؟', 'Did screening help?'), v: p(pct(pos.ok, pos.n)), how: l(`بداية العلاج خلال ${IN_TIME} يومًا من النتيجة`, `Treatment started within ${IN_TIME} days of the result`), rows: [{ x: l('بدأوا في الموعد', 'Started in time'), v: num(pos.ok) }, { x: l('نتيجتهم إيجابية', 'Positive results'), v: num(pos.n) }] },
    { id: 'deaths', name: l('وفيات كان يمكن منعها', 'Deaths that could be prevented'), ask: l('أين نفقد الناس؟', 'Where do we lose people?'), v: p(pct(bad.length, s.deaths.length)), how: l('حسب قرار لجنة المراجعة، دون أسماء', 'By decision of the review committee, without names'), rows: [{ x: l('راجعتها اللجنة', 'Reviewed'), v: num(s.deaths.length) }, { x: l('وصول متأخر', 'Late arrival'), v: few(of('late')) }, { x: l('علامة خطر فاتت', 'A missed danger sign'), v: few(of('miss')) }] },
    { id: 'way', name: l('من أول شكوى إلى أول علاج صحيح', 'From first complaint to right treatment'), ask: l('كم يضيع من الوقت؟', 'How much time is lost?'), v: dayN(median(way)), how: l('الوسيط، أي نصف الناس أسرع منه', 'The median: half the people were faster'), rows: [{ x: l('رحلات مسجلة', 'Journeys recorded'), v: num(way.length) }] },
    { id: 'saved', name: l('رحلات وأوراق وفّرناها', 'Trips and papers saved'), ask: l('هل سهّلنا؟', 'Did we make it easier?'), v: num(remote + booked + papers), how: l('كل طلب أو حجز من المنزل رحلة، وكل وثيقة ورقة', 'A request or booking from home is a trip'), rows: [{ x: l('طلبات انتهت من المنزل', 'Requests finished from home'), v: num(remote) }, { x: l('حجوزات', 'Bookings'), v: num(booked) }, { x: l('وثائق رقمية', 'Digital documents'), v: num(papers) }] },
    { id: 'proof', name: l('أفعال بدليلها المطلوب', 'Actions with the evidence they need'), ask: l('هل نصدق أرقامنا؟', 'Can we trust our figures?'), v: p(pct(pm, pn)), how: l('مسح رمز أو توقيع أو طرفان، حسب الفعل', 'A scan, a signature or two parties, by action'), rows: [{ x: l('بدليل كامل', 'Full evidence'), v: num(pm) }, { x: l('كل الأفعال', 'All actions'), v: num(pn) }] },
    { id: 'gap', name: l('الفرق بين أفضل وأسوأ إدارة صحية', 'Gap between best and worst district'), ask: l('هل الخدمة عادلة؟', 'Is the service fair?'), v: l(`${dist.length ? dist[0].v - dist.at(-1)!.v : 0} نقطة`, `${dist.length ? dist[0].v - dist.at(-1)!.v : 0} points`), how: l('الفرق في نسبة المنضبطين', 'The difference in patients under control'), rows: dist.map((x) => ({ x: districtName(x.d), v: p(x.v) })) },
    { id: 'miss', name: l('لم أجد ما أحتاجه', 'I did not find what I need'), ask: l('ماذا نسينا؟', 'What did we forget?'), v: num(miss.length), how: l('طلبات خدمات غير موجودة من المواطن والعامل', 'Requests for services we do not have'), rows: miss.slice(0, 5).map((x) => ({ x: l(String(x.data?.need ?? x.title), String(x.data?.need ?? x.title)), v: x.status === 'done' ? l('رُد عليها', 'Answered') : l('قيد المراجعة', 'Under review') })) },
  ]
}

// 9. The record travels with its owner, in the HL7 FHIR format.
export const HOURS = 24
export function bundle(s: State, pid: string, now: number) {
  const x = s.patients.find((y) => y.id === pid)!, c = chartOf(s, pid), subject = { reference: `Patient/${pid}` }, res = (r: object) => ({ resource: r })
  return { resourceType: 'Bundle', type: 'collection', timestamp: new Date(now).toISOString(), meta: { tag: [{ display: 'Invented sample data' }] }, entry: [
    res({ resourceType: 'Patient', id: pid, name: [{ text: x.name.en }], gender: x.sex === 'f' ? 'female' : 'male', birthDate: new Date(x.born).toISOString().slice(0, 10) }),
    ...c.allergies.map((a) => res({ resourceType: 'AllergyIntolerance', id: `${pid}-${a.id}`, patient: subject, code: { text: a.name.en } })),
    ...c.problems.map((y, i) => res({ resourceType: 'Condition', id: `${pid}-c${i}`, subject, code: { text: y.en } })),
    ...activeMeds(c).map((m) => res({ resourceType: 'MedicationStatement', id: `${pid}-${m.id}`, status: 'active', subject, medicationCodeableConcept: { text: m.name.en }, dosage: [{ text: m.dose.en }] })),
  ] }
}
export const shareOf = (s: State, code: string, now: number) => s.shared.find((x) => x.code === code && x.until > now)

// 7, 10 and the buttons.
const T = ['fwWrong', 'fwPlan', 'fwWarn', 'fwHome', 'fwRead', 'fwShare', 'fwShareEnd', 'fwCut', 'fwGive', 'fwFix']
export function ahead(s: State, a: { t: string }, now: number): State | null {
  if (!T.includes(a.t)) return null
  const x = a as AheadAction, me = s.acct ?? `pt:${s.user}`, who = nameOf(s, s.me), place = s.acct?.split('@f:')[1]?.split(/[#/]/)[0], stop = (ar: string, en: string, k = 'evidence') => halt(s, now, who, no(k, ar, en))
  switch (x.t) {
    case 'fwWrong': return open(s, x.id) ? tell(did(s, now, who, `أبلغ عن اقتراح خاطئ ${x.id}`, `Reported a wrong suggestion ${x.id}`, { wrong: [...s.wrong, { id: x.id, by: me, ts: now }] }), 'green', 'اختفى الاقتراح، وسيراجعه مختص', 'It is hidden, and a specialist will review it') : s
    case 'fwPlan': {
      const y = plansOf(s, s.me, now).find((z) => z.id === x.id)
      if (!y) return s
      return did(s, now, who, `وافق على ${y.x.ar}`, `Agreed to: ${y.x.en}`, { plans: { ...s.plans, [x.id]: x.take.filter((t) => y.take.includes(t)) } })
    }
    case 'fwWarn': { const kind = x.id.split(':')[1] as WarnKind; return !(kind in WARN_NAME) || s.calls.some((y) => y.id === x.id) ? s : did(s, now, l('إنذار مبكر', 'Early warning'), x.ok ? 'قرر المختص التصرف' : 'إنذار خاطئ', x.ok ? 'The specialist decided to act' : 'A false alarm', { calls: [...s.calls, { id: x.id, kind, ok: x.ok, ts: now }] }) }
    case 'fwHome': return did(s, now, who, x.on ? 'وافق على وصول قياسات المنزل' : 'أوقف قياسات المنزل', x.on ? 'Agreed to send home readings' : 'Stopped home readings', { home: { ...s.home, [s.me]: x.on } })
    case 'fwRead':
      if (!s.home[s.me]) return stop('لا يصل قياس دون موافقتك', 'No reading is sent without your consent', 'consent')
      if (!(x.sys >= 50 && x.sys <= 300 && x.dia >= 20 && x.dia <= 200 && x.sys > x.dia)) return stop('غير ممكن. أعد القياس', 'Not possible. Measure again')
      return did(s, now, who, `وصل قياس المنزل ${x.sys}/${x.dia}`, `Home reading ${x.sys}/${x.dia} arrived`, { sent: [...s.sent, { pid: s.me, ts: now, sys: x.sys, dia: x.dia }].slice(-200) })
    case 'fwShare': return x.agree ? did(s, now, who, 'أنشأ رابطًا لملفه', 'Made a link to the record', { shared: [...s.shared, { code: `R-${(now % 1_679_616).toString(36).toUpperCase().padStart(4, '0')}-${s.seq}`, pid: s.me, ts: now, until: now + HOURS * 3_600_000 }] }) : stop('وافق أولًا على نقل ملفك', 'Agree first to share the record', 'consent')
    case 'fwShareEnd': return did(s, now, who, 'أوقف رابط ملفه', 'Ended the link to the record', { shared: s.shared.map((y) => (y.code === x.code && y.pid === s.me ? { ...y, until: now } : y)) })
    case 'fwCut': {
      if (x.on) return s.cut ? s : did(s, now, l('الشبكة', 'Network'), 'انقطعت الشبكة. يستمر العمل على الجهاز', 'The network is down. Work goes on', { cut: { since: now, q: [] } })
      if (!s.cut) return s
      // Each one is recorded in order through the same checks as any other day. What cannot be recorded waits for a person.
      const clash: AheadState['clash'] = []
      let y: State = { ...s, cut: null }
      s.cut.q.forEach((g, i) => {
        const o = chartOf(y, g.pid).orders.find((z) => z.id === g.order), twice = s.cut!.q.slice(0, i).some((z) => z.pid === g.pid && z.order === g.order)
        const r = !twice && o && isOpenOrder(o) ? rx(y, { t: 'rxGive', pid: g.pid, id: g.order } as { t: string }, now) : null
        if (r && chartOf(r, g.pid).orders.find((z) => z.id === g.order)?.status === 'done') y = { ...r, stop: null }
        else clash.push({ ...g, why: twice ? l('صُرف مرتين من شباكين', 'Dispensed twice, at two windows') : r?.stop?.msg ?? l('تغيّر الطلب أثناء الانقطاع', 'The order changed during the outage') })
      })
      return did(y, now, l('الشبكة', 'Network'), `عادت الشبكة: سُجل ${s.cut.q.length - clash.length}، وينتظر قرارًا ${clash.length}`, `The network is back: ${s.cut.q.length - clash.length} recorded, ${clash.length} need a decision`, { clash: [...s.clash, ...clash] })
    }
    case 'fwGive': {
      const o = rxOf(s, x.pid).find((y) => y.o.id === x.order && isOpenOrder(y.o) && y.pharm === place)
      if (!s.cut || !o) return stop('الطلب غير متاح في هذه الصيدلية', 'This order is not at this pharmacy', 'access')
      const hard = rxWarnings(s, o, now).find((y) => y.hard)
      if (hard) return halt(s, now, who, { control: hard.control, msg: hard.msg })
      return did(s, now, l('صيدلية', 'Pharmacy'), `صرف دون شبكة، شباك ${x.at}`, `Dispensed offline, window ${x.at}`, { cut: { ...s.cut, q: [...s.cut.q, { id: `of${s.seq}`, pid: x.pid, order: x.order, at: x.at, ts: now }] } })
    }
    default: { const g = s.clash.find((y) => y.id === x.id); return !g ? s : did(s, now, l('صيدلية', 'Pharmacy'), x.keep ? 'أكد إنسان أن الصرف حدث، ويتابع الطبيب المريض' : 'أكد إنسان أن الصرف لم يحدث', x.keep ? 'A person confirmed it was given. The doctor follows up' : 'A person confirmed it was not given', { clash: s.clash.filter((y) => y.id !== x.id) }) }
  }
}
/** The list that stays on the device when the network is down. */
export const paper = (s: State, fac: string) => rxWaiting(s, fac)
const rxWaiting = (s: State, fac: string) => allRx(s).filter((x) => x.pharm === fac && isOpenOrder(x.o)).map((x) => ({ pid: x.pid, order: x.o.id, name: ITEMS[x.o.item].name, allergies: chartOf(s, x.pid).allergies.map((a) => a.name) }))
export const placeNow = (s: State) => facOf(s, s.acct?.split('@f:')[1]?.split(/[#/]/)[0])
