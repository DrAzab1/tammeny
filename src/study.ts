import { capNow, type Cap } from './accounts'
import { DAY, did, halt, nameOf, no, tell } from './kit'
import { govName } from './places'
import { NODES } from './org'
import { nameOfPerson, parse } from './people'
import { ASKED, DATASETS, NEEDS, PLEDGE, type Need, type RouteKey } from './profile/main/research'
import { cohort, rowOf, SAID_NO, SEEDS, TRIAL, type Row } from './profile/sample/cohort'
import { UN } from './profile/main/units'
import { l, type L } from './rules'
import type { State } from './state'

// One path for every study on the platform's data. The researcher never holds rows: they work on a copy with no identity,
// and only a checked total leaves. Each approval carries its number and its last day, and the study stops the day one ends.
export type VarId = 'age' | 'sex' | 'gov' | 'ds' | 'job' | 'cond' | 'drug' | 'reg' | 'smoke' | 'sys' | 'visits'
type Cat = [string, L]
export interface Var { id: VarId; set: string; name: L; /** How it leaves the record. */ as: L; num?: boolean; cats?: Cat[]; /** Fewer, wider groups for a small table. */ wide?: { cats: Cat[]; of: Record<string, string> }; /** With age, sex and place it could point to a person. */ close?: boolean }
const YES: Cat[] = [['yes', l('نعم', 'Yes')], ['no', l('لا', 'No')]], same = l('كما هو', 'As recorded')
const AGES: Cat[] = [['a', l('أقل من 40', 'Under 40')], ['b', l('40 إلى 49', '40 to 49')], ['c', l('50 إلى 59', '50 to 59')], ['d', l('60 إلى 69', '60 to 69')], ['e', l('70 إلى 79', '70 to 79')], ['f', l('80 فأكثر', '80 or over')]]
export const VARS: Var[] = [
  { id: 'age', set: 'visits', name: l('العمر', 'Age'), as: l('فئة عمر، لا تاريخ ميلاد', 'An age group, not a birth date'), cats: AGES, wide: { cats: [['x', l('أقل من 50', 'Under 50')], ['y', l('50 إلى 69', '50 to 69')], ['z', l('70 فأكثر', '70 or over')]], of: { a: 'x', b: 'x', c: 'y', d: 'y', e: 'z', f: 'z' } }, close: true },
  { id: 'sex', set: 'visits', name: l('النوع', 'Sex'), as: same, cats: [['f', l('أنثى', 'Female')], ['m', l('ذكر', 'Male')]], close: true },
  { id: 'gov', set: 'visits', name: l('{governorate}', '{governorate}'), as: l('بدل العنوان', 'Instead of the address'), cats: [...new Set(cohort().map((r) => r.gov))].sort().map((g) => [g, govName(g)]), close: true },
  { id: 'ds', set: 'visits', name: l('مكان السكن بالتفصيل', 'Detailed place of residence'), as: l('يحتاج إلى سبب قوي', 'Needs a strong reason'), cats: [...new Set(cohort().map((r) => r.ds))].sort().map((x) => [x, l(`منطقة ${x.slice(-1)}، ${govName(x.slice(0, -2)).ar}`, `Area ${x.slice(-1)}, ${govName(x.slice(0, -2)).en}`)]), close: true },
  { id: 'job', set: 'visits', name: l('نوع العمل', 'Kind of work'), as: same, cats: [['desk', l('مكتبي', 'Desk')], ['field', l('ميداني', 'Field')], ['home', l('في المنزل', 'At home')]], close: true },
  { id: 'cond', set: 'visits', name: l('التشخيص', 'Diagnosis'), as: l('بتعريف منشور', 'By a published definition'), cats: [['bp', l('ضغط', 'Blood pressure')], ['both', l('ضغط وسكر', 'Blood pressure and diabetes')]] },
  { id: 'drug', set: 'drugs', name: l('عدد أدوية الضغط', 'Blood pressure medicines'), as: same, cats: [['one', l('دواء واحد', 'One')], ['two', l('دواءان', 'Two')], ['three', l('ثلاثة أو أكثر', 'Three or more')]], wide: { cats: [['one', l('دواء واحد', 'One')], ['more', l('أكثر من دواء', 'More than one')]], of: { one: 'one', two: 'more', three: 'more' } } },
  { id: 'reg', set: 'drugs', name: l('منتظم في الصرف', 'Regular collection'), as: l('نعم أو لا، لا تواريخ', 'Yes or no, not dates'), cats: YES },
  { id: 'smoke', set: 'measure', name: l('مدخن', 'Smoker'), as: same, cats: YES },
  { id: 'sys', set: 'measure', name: l('الضغط الانقباضي', 'Systolic pressure'), as: l('متوسط آخر ثلاث قراءات', 'Mean of the last three readings'), num: true },
  { id: 'visits', set: 'visits', name: l('الزيارات في السنة', 'Visits in a year'), as: same, num: true },
]
export const varOf = (id: string) => VARS.find((v) => v.id === id)!
/** What may never be asked for, whatever the reason. */
export const DIRECT = [l('الاسم', 'Name'), l('الرقم القومي', 'National ID'), l('الهاتف والعنوان', 'Phone and address'), l('رقم الملف', 'Record number'), l('الصورة والصوت', 'Picture and voice')]

export interface Spec { kind: 'one' | 'cross' | 'diff'; a: VarId; b?: VarId; wide?: boolean; only?: [VarId, string] }
export interface Out { id: string; spec: Spec; st: 'wait' | 'ok' | 'no'; ts: number; why?: string; by?: string }
export type StudySt = 'draft' | 'keeper' | 'approve' | 'access' | 'change' | 'refused' | 'appeal' | 'sign' | 'prepare' | 'second' | 'open' | 'done' | 'closed'
export const STUDY_ST: Record<StudySt, L> = {
  draft: l('مسودة عند الباحث', 'A draft with the researcher'), keeper: l('أمين البيانات يراجع أقل بيانات', 'The data steward checks the least data'), approve: l('تنتظر الموافقات', 'Waiting for approvals'), access: l('أمام لجنة إتاحة البيانات', 'With the data access committee'),
  change: l('اللجنة طلبت تعديلًا', 'The committee asked for a change'), refused: l('رُفضت بسبب', 'Refused, with a reason'), appeal: l('تظلم من الرفض', 'The refusal is appealed'), sign: l('اتفاقية وتدريب كل عضو', 'Agreement and training for each member'), prepare: l('تجهيز نسخة بلا هوية', 'Preparing a copy with no identity'), second: l('شخص ثانٍ يفحص النسخة', 'A second person checks the copy'), open: l('التحليل داخل البيئة الآمنة', 'Analysis in the safe environment'), done: l('نُشرت النتيجة', 'The result is published'), closed: l('أُغلقت وأُغلق الدخول', 'Closed, and access has ended'),
}
export interface Approval { no: string; until: number; by: string; ts: number }
export interface Proto { q: string; design: string; group: string; plan: string; bias: string }
export type Reply = 'take' | 'try' | 'not'
export interface Study {
  id: string; title: L; org: L; fund: L; by: string; mate?: string; dep: number; from?: string; st: StudySt; ts: number; due: number; v: number; proto: Proto | null
  route: Partial<Record<RouteKey, boolean>>; vars: { id: VarId; why: string }[]; ok: Partial<Record<Need, Approval>>; signed: string[]; drop?: VarId[]; why?: L; appealed?: boolean
  copy?: { no: string; ts: number; by: string; second?: string; left: number[]; wide: boolean; noPlace: boolean }; outs: Out[]; stop?: { why: L; ts: number }
  plain?: L; advice?: string; end?: number; reply?: { res: Reply; why: L; by: string; ts: number }; replyBy?: number; trial?: { ts: number; seen: boolean; end?: { ok: boolean; why: string } }
}
export interface StudyState { rs: { list: Study[]; no: string[]; ask: string[]; look: string | null } }
export type StudyAction = { t: 'rsNew'; title: string; proto: Proto; vars: { id: VarId; why: string }[]; route: Partial<Record<RouteKey, boolean>>; fund: string; mate?: string; from?: string; dep?: number } | { t: 'rsLook'; id: string | null } | { t: 'rsSend' | 'rsDrop' | 'rsAppeal' | 'rsSign' | 'rsCopy' | 'rsSecond' | 'rsClose' | 'rsLeave' | 'rsRows' | 'rsAbroad' | 'rsSeen'; id: string }
  | { t: 'rsKeep'; id: string; ok: boolean; why?: string } | { t: 'rsVar'; id: string; v: VarId; why: string } | { t: 'rsOk'; id: string; need: Need; no: string; days: number; ok?: boolean; why?: string } | { t: 'rsBoard'; id: string; res: 'yes' | 'change' | 'no'; why?: string; drop?: VarId[] } | { t: 'rsGo'; id: string; why: string } | { t: 'rsBreach'; id: string; why: string }
  | { t: 'rsOut'; id: string; spec: Spec } | { t: 'rsJudge'; id: string; out: string; ok: boolean; why?: string } | { t: 'rsAgainFor'; id: string; q: string } | { t: 'rsPub'; id: string; plain: string; advice: string } | { t: 'rsReply'; id: string; res: Reply; why: string } | { t: 'rsRule'; id: string; ok: boolean; why: string } | { t: 'rsNo'; on: boolean } | { t: 'rsAsk'; on: boolean }
const T = 'rsNew rsLook rsSend rsDrop rsAppeal rsSign rsCopy rsSecond rsClose rsLeave rsRows rsAbroad rsSeen rsKeep rsVar rsOk rsBoard rsGo rsBreach rsOut rsJudge rsAgainFor rsPub rsReply rsRule rsNo rsAsk'.split(' ')

export const INFRA = UN.infra, KEEPER = `dkeeper@${UN.stats}`, BOARD = `accsec@${UN.stats}`, CHECKER = `outcheck@${INFRA}`, STATS = +UN.stats.slice(1)
const HERE = NODES.some((n) => n.n === STATS)
export const headOf = (dep: number) => `head@n${dep}`
const seedOne = (x: (typeof SEEDS)[number], now: number, i: number): Study => {
  const ts = now - x.ago * DAY, vars: Study['vars'] = (['age', 'sex', 'smoke', 'reg'] as VarId[]).map((id) => ({ id, why: 'لازم للسؤال' })), live = x.st !== 'refused', until = ts + 365 * DAY, by = 'uresearch@b:univ'
  return { id: x.id, title: x.title, org: x.org, fund: x.fund, by, dep: x.dep, st: x.st, ts, due: ts + 30 * DAY, v: 1, proto: null, route: {}, vars, signed: live ? [by] : [], outs: [], ...(x.why ? { why: x.why } : {}), ...(x.plain ? { plain: x.plain, end: ts + 30 * DAY } : {}), ...(x.st === 'closed' ? { end: now - 380 * DAY } : {}),
    ok: live ? { irb: { no: `E-${40 + i}`, until, by: NEEDS.irb.by, ts }, waive: { no: `W-${40 + i}`, until, by: NEEDS.waive.by, ts }, dpc: { no: `D-${40 + i}`, until, by: NEEDS.dpc.by, ts } } : {}, ...(live ? { copy: { no: `C-${40 + i}`, ts, by: `spec@${INFRA}`, second: `head@${INFRA}`, left: SAID_NO, wide: true, noPlace: false } } : {}), ...(x.reply ? { reply: { res: 'take' as const, why: x.reply, by: headOf(x.dep), ts: ts + 45 * DAY } } : {}) }
}
export const seedStudies = (now: number): StudyState => ({ rs: { list: HERE ? SEEDS.map((x, i) => seedOne(x, now, i)) : [], no: [], ask: [], look: null } })

/** Who may start a study: a researcher, a coordinator, those who treat, and the department that keeps the data. */
export const mayStudy = (c: Cap | null) => !!c && HERE && (['uresearch', 'resco', 'vtrain', 'gdean', 'gtrain', 'biostat', 'epi'].includes(parse(c.id).post.id) || ['doctor', 'allied'].includes(c.kind))
export const needsOf = (x: Study) => (Object.keys(NEEDS) as Need[]).filter((k) => NEEDS[k].when(x.route))
const LIVE: StudySt[] = ['sign', 'prepare', 'second', 'open']
/** Why a study is stopped now. Nobody has to remember the date: the last day of an approval is enough. */
export function haltOf(x: Study, now: number): L | null {
  if (!LIVE.includes(x.st)) return null
  if (x.stop) return x.stop.why
  const k = needsOf(x).find((n) => (x.ok[n]?.until ?? 0) < now)
  return k ? l(`انتهت: ${NEEDS[k].name.ar}`, `Ended: ${NEEDS[k].name.en}`) : null
}
/** Whose turn it is. */
export function turnOf(x: Study, now: number): string[] {
  if (LIVE.includes(x.st) && x.stop) return [KEEPER]
  const late = needsOf(x).filter((k) => (x.ok[k]?.until ?? 0) < now).map((k) => NEEDS[k].by)
  if (LIVE.includes(x.st) && late.length) return [...new Set(late)]
  switch (x.st) {
    case 'draft': case 'change': return [x.by]
    case 'keeper': return [KEEPER]
    case 'approve': return [...new Set(late)]
    case 'access': return [BOARD]
    case 'appeal': return [headOf(STATS)]
    case 'sign': return [x.by, ...(x.mate ? [x.mate] : [])].filter((m) => !x.signed.includes(m))
    case 'prepare': return [`spec@${INFRA}`]
    case 'second': return [`head@${INFRA}`]
    case 'open': return x.outs.some((o) => o.st === 'wait') ? [CHECKER, x.by] : [x.by]
    case 'done': return x.reply?.res === 'try' && !x.trial?.end || !x.reply ? [headOf(x.dep)] : [KEEPER]
    default: return []
  }
}
export const mineNow = (s: State, id: string, now: number) => s.rs.list.filter((x) => turnOf(x, now).includes(id))
export const lateReply = (x: Study, now: number) => x.st === 'done' && !x.reply && now > (x.replyBy ?? Infinity)
/** Finished more than a year ago, and nothing was published. The register says so. */
export const silent = (x: Study, now: number) => x.st === 'closed' && !x.plain && now - (x.end ?? now) > 365 * DAY

// ---- The number of people, before any data ----
export type Conds = Partial<Record<VarId, string>>
const bandOf = (n: number) => 'abcdef'[Math.min(5, Math.max(0, Math.floor((n - 30) / 10)))]
const raw = (r: Row, v: VarId): string => (v === 'age' ? bandOf(r.age) : String(r[v]))
export const leftOut = (s: State) => [...new Set([...SAID_NO, ...s.rs.no.map(rowOf)])].sort((a, b) => a - b)
/** Rounded to ten, and never shown when it is under ten. */
export function aboutHow(s: State, w: Conds): number | null { const out = new Set(leftOut(s)), n = cohort().filter((r) => !out.has(r.n) && (Object.entries(w) as [VarId, string][]).every(([k, v]) => raw(r, k) === v)).length; return n < 10 ? null : Math.round(n / 10) * 10 }

// ---- The copy of one study ----
export type Line = { code: string } & Partial<Record<VarId, string | number>>
const codeOf = (study: string, n: number) => { let h = 7; for (const c of `${study}/${n}`) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return `${h.toString(36)}${n.toString(36)}`.toUpperCase() }
const close = (vars: VarId[]) => vars.filter((v) => varOf(v).close)
const small = (xs: Line[], keys: VarId[]) => { const by = new Map<string, number>(); for (const x of xs) { const k = keys.map((v) => x[v]).join('|'); by.set(k, (by.get(k) ?? 0) + 1) } return [...by.values()].some((n) => n < 10) }
function lines(id: string, vars: VarId[], out: number[], wide: boolean, noPlace: boolean): Line[] {
  const gone = new Set(out), keep = vars.filter((v) => !(noPlace && ['gov', 'ds', 'job'].includes(v)))
  return cohort().filter((r) => !gone.has(r.n)).map((r) => ({ code: codeOf(id, r.n), ...Object.fromEntries(keep.map((v) => [v, varOf(v).num ? r[v as 'sys' | 'visits'] : v === 'age' && wide ? varOf('age').wide!.of[raw(r, v)] : raw(r, v)])) }) as Line)
}
const COPIES = new Map<string, Line[]>()
/** The rows a study sees. A group of age, sex and place under ten people is widened, and then the place is left out. */
export function copyOf(x: Study): Line[] {
  if (!x.copy) return []
  const vars = x.vars.map((v) => v.id), k = `${x.id}/${x.copy.no}/${vars}/${x.copy.left}`, got = COPIES.get(k)
  if (got) return got
  const xs = lines(x.id, vars, x.copy.left, x.copy.wide, x.copy.noPlace); COPIES.set(k, xs); return xs
}
function shape(id: string, vars: VarId[], out: number[]): { wide: boolean; noPlace: boolean } {
  const keys = close(vars)
  for (const [wide, noPlace] of [[false, false], [true, false], [true, true]] as const) if (!small(lines(id, vars, out, wide, noPlace), keys.filter((v) => !(noPlace && ['gov', 'ds', 'job'].includes(v))))) return { wide, noPlace }
  return { wide: true, noPlace: true }
}
export const catsOf = (x: Study, v: VarId, wide?: boolean): Cat[] => { const d = varOf(v); return (wide || (v === 'age' && x.copy?.wide)) && d.wide ? d.wide.cats : d.cats ?? [] }
export const has = (x: Study, v: VarId) => x.vars.some((y) => y.id === v) && !(x.copy?.noPlace && ['gov', 'ds', 'job'].includes(v))

// ---- The analysis ----
export interface Table { heads: L[]; rows: { name: L; n: number[]; of: number }[]; all: number; diff?: { d: number; lo: number; hi: number; m: [number, number]; n: [number, number]; of: [L, L] } }
/** Worked out here, from the study's own copy. Nothing is sent anywhere. */
export function tableOf(x: Study, p: Spec): Table {
  const get = (r: Line, v: VarId) => { const y = String(r[v]), d = varOf(v); return p.wide && d.wide && !(v === 'age' && x.copy?.wide) ? d.wide.of[y] : y }
  const xs = copyOf(x).filter((r) => !p.only || String(r[p.only[0]]) === p.only[1])
  if (p.kind === 'diff') {
    const cats = catsOf(x, p.b!, p.wide).slice(0, 2), g = cats.map(([k]) => xs.filter((r) => get(r, p.b!) === k).map((r) => Number(r[p.a]))), mean = g.map((y) => y.reduce((t, z) => t + z, 0) / (y.length || 1)), v = g.map((y, i) => y.reduce((t, z) => t + (z - mean[i]) ** 2, 0) / Math.max(1, y.length - 1)), se = Math.sqrt(v[0] / (g[0].length || 1) + v[1] / (g[1].length || 1)), d = mean[0] - mean[1]
    return { heads: [l('العدد', 'People')], rows: cats.map(([, name], i) => ({ name, n: [g[i].length], of: xs.length })), all: xs.length, diff: { d, lo: d - 1.96 * se, hi: d + 1.96 * se, m: [mean[0], mean[1]], n: [g[0].length, g[1].length], of: [cats[0][1], cats[1][1]] } }
  }
  const a = catsOf(x, p.a, p.wide)
  if (p.kind === 'one') return { heads: [l('العدد', 'People')], rows: a.map(([k, name]) => ({ name, n: [xs.filter((r) => get(r, p.a) === k).length], of: xs.length })), all: xs.length }
  const b = catsOf(x, p.b!, p.wide)
  return { heads: b.map(([, n]) => n), rows: a.map(([k, name]) => { const ys = xs.filter((r) => get(r, p.a) === k); return { name, n: b.map(([j]) => ys.filter((r) => get(r, p.b!) === j).length), of: ys.length } }), all: xs.length }
}
/** Why a table may not leave, and what to do instead. */
export function outWrong(x: Study, p: Spec, id?: string): { msg: L; fix: L }[] {
  const t = tableOf(x, p), cells = t.rows.flatMap((r) => r.n), out: { msg: L; fix: L }[] = [], join = l('ادمج الفئات الصغيرة، ثم أرسله مرة أخرى', 'Merge the small groups, then send it again'), low = cells.filter((n) => n > 0 && n < 10)
  if (low.length) out.push({ msg: l(`خلية بها ${Math.min(...low)} أشخاص فقط، والحد 10`, `A cell with only ${Math.min(...low)} people. The limit is 10`), fix: join })
  if (cells.some((n) => n === 0) || (p.kind === 'cross' && t.rows.some((r) => r.of > 0 && r.n.includes(r.of)))) out.push({ msg: l('نسبة 0% أو 100% تكشف مجموعة كاملة', 'A share of 0% or 100% reveals a whole group'), fix: join })
  for (const o of x.outs.filter((y) => y.st === 'ok' && y.id !== id && y.spec.kind === p.kind && y.spec.a === p.a && y.spec.b === p.b && !!y.spec.wide === !!p.wide)) { const u = tableOf(x, o.spec).rows.flatMap((r) => r.n); if (u.length === cells.length && u.some((n, i) => Math.abs(n - cells[i]) > 0 && Math.abs(n - cells[i]) < 10)) { out.push({ msg: l('طرحه من جدول سابق يكشف أقل من 10 أشخاص', 'Subtracting it from an earlier table reveals under 10 people'), fix: l('اطلب جدولًا واحدًا بدل الاثنين', 'Ask for one table instead of two') }); break } }
  return out
}
/** The change in the district that tried it, minus the change in the one that did not. In points. */
export function trialOf() { const p = (k: 'before' | 'after', i: number) => (TRIAL[k][i] / TRIAL.n[i]) * 100, a = p('after', 0) - p('before', 0), b = p('after', 1) - p('before', 1), v = [0, 1].reduce((t, i) => t + (['before', 'after'] as const).reduce((u, k) => { const q = TRIAL[k][i] / TRIAL.n[i]; return u + (q * (1 - q)) / TRIAL.n[i] }, 0), 0), se = Math.sqrt(v) * 100; return { a: [p('before', 0), p('after', 0)], b: [p('before', 1), p('after', 1)], d: a - b, lo: a - b - 1.96 * se, hi: a - b + 1.96 * se } }
export const TRIAL_N = TRIAL.n

export function studies(s: State, a: { t: string }, now: number): State | null {
  if (!T.includes(a.t)) return null
  const x = a as StudyAction, c = capNow(s), me = c?.id ?? '', who = c?.pid ? nameOf(s, c.pid) : c ? nameOfPerson(c.id) : l('مستخدم', 'A user'), stop = (k: string, ar: string, en: string) => halt(s, now, who, no(k, ar, en)), put = (p: Partial<StudyState['rs']>) => ({ rs: { ...s.rs, ...p } })
  if (x.t === 'rsNo' || x.t === 'rsAsk') {
    if (!c?.pid) return stop('access', 'هذا الاختيار لصاحب البيانات وحده', 'Only the person can make this choice')
    const k = x.t === 'rsNo' ? 'no' : 'ask', xs = s.rs[k].filter((p) => p !== c.pid), name = x.t === 'rsNo' ? l('استخدام بياناتي في الأبحاث', 'Use of my data in research') : l('دعوتي إلى دراسة', 'Inviting me to a study'), on = x.t === 'rsNo' ? !x.on : x.on
    return did(s, now, who, `${name.ar}: ${on ? 'مسموح' : 'غير مسموح'}`, `${name.en}: ${on ? 'allowed' : 'not allowed'}`, put({ [k]: x.on ? [...xs, c.pid] : xs }))
  }
  if (x.t === 'rsLook') return { ...s, stop: null, ...put({ look: x.id === '@' ? s.rs.list[0]?.id ?? null : x.id }) }
  if (x.t === 'rsNew') {
    if (!mayStudy(c)) return stop('access', 'يبدأ الدراسة باحث أو من يعالج', 'A researcher or a clinician starts a study')
    if (x.title.trim().length < 5 || Object.values(x.proto).some((v) => v.trim().length < 5)) return stop('evidence', 'أكمل العنوان وأجزاء البروتوكول الخمسة', 'Complete the title and the five parts of the protocol')
    if (!x.vars.length || x.vars.some((v) => v.why.trim().length < 5)) return stop('reason', 'اكتب سببًا لكل متغير تطلبه', 'Write a reason for each variable you ask for')
    const id = `ST-${String(s.rs.list.length + 1).padStart(2, '0')}`, y: Study = { id, title: l(x.title.trim(), x.title.trim()), org: c!.place === 'b:univ' ? l('جامعة توضيحية', 'A sample university') : l('منشأة توضيحية', 'A sample facility'), fund: l(x.fund || 'غير معلن', x.fund || 'Not stated'), by: me, ...(x.mate && x.mate !== me ? { mate: x.mate } : {}), dep: x.dep ?? 87, ...(x.from ? { from: x.from } : {}), st: 'draft', ts: now, due: now + 30 * DAY, v: 1, proto: x.proto, route: x.route, vars: x.vars, ok: {}, signed: [], outs: [] }
    return did(s, now, who, `بدأ دراسة ${id}`, `Started study ${id}`, put({ list: [y, ...s.rs.list], look: id }))
  }
  const y = x.id === '@' ? s.rs.list[0] : s.rs.list.find((z) => z.id === x.id); if (!y) return s
  const set = (p: Partial<Study>) => put({ list: s.rs.list.map((z) => (z.id === y.id ? { ...z, ...p } : z)) }), go = (ar: string, en: string, p: Partial<Study>) => did(s, now, who, `${y.id}: ${ar}`, `${y.id}: ${en}`, set(p)), not = (k: string) => stop('access', `هذه الخطوة ليست لك: ${k}`, `This step is not yours: ${k}`), on = c?.place === INFRA, halted = haltOf(y, now), mine = me === y.by || me === y.mate
  switch (x.t) {
    case 'rsSend': return me !== y.by ? not(y.id) : y.st !== 'draft' ? s : go('أرسل البروتوكول إلى أمين البيانات', 'Sent the protocol to the data steward', { st: 'keeper', due: now + 5 * DAY })
    case 'rsVar': {
      if (me !== y.by) return not(y.id)
      if (!['draft', 'change'].includes(y.st)) return stop('study', 'متغير غير موافق عليه. عدّل البروتوكول واطلب الموافقة أولًا', 'This variable is not approved. Change the protocol and get approval first')
      return x.why.trim().length < 5 ? stop('reason', 'اكتب سببًا لكل متغير تطلبه', 'Write a reason for each variable you ask for') : has(y, x.v) ? s : go(`أضاف متغيرًا: ${varOf(x.v).name.ar}`, `Added a variable: ${varOf(x.v).name.en}`, { vars: [...y.vars, { id: x.v, why: x.why.trim() }], v: y.v + 1, ...(y.st === 'change' ? { st: 'draft' as const, ok: {} } : {}) })
    }
    case 'rsKeep': return me !== KEEPER || y.by === me ? not(y.id) : y.st !== 'keeper' ? s : x.ok ? go('أقل بيانات تكفي السؤال', 'The least data that answers the question', { st: 'approve', due: now + 30 * DAY }) : (x.why ?? '').trim().length < 5 ? stop('reason', 'اكتب ما يجب تعديله', 'Write what must change') : go(`أُعيدت إلى الباحث: ${x.why}`, `Returned to the researcher: ${x.why}`, { st: 'draft', why: l(x.why!, x.why!) })
    case 'rsOk': {
      const n = NEEDS[x.need]
      if (me !== n.by || y.by === me) return not(n.name.ar)
      if (!needsOf(y).includes(x.need) || !['approve', ...LIVE].includes(y.st)) return s
      if (x.ok === false) return (x.why ?? '').trim().length < 5 ? stop('reason', 'اكتب سبب الرفض', 'Write why it is refused') : go(`رُفضت: ${n.name.ar}`, `Refused: ${n.name.en}`, { st: 'refused', why: l(x.why!, x.why!), appealed: true })
      if (!x.no.trim() || !(x.days > 0 && x.days <= 365)) return stop('evidence', 'اكتب رقم الموافقة، ومدة لا تزيد على سنة', 'Write the approval number and a period of up to a year')
      const ok = { ...y.ok, [x.need]: { no: x.no.trim(), until: now + x.days * DAY, by: me, ts: now } }, all = needsOf(y).every((k) => ok[k])
      return go(`${n.name.ar}: ${x.no}`, `${n.name.en}: ${x.no}`, { ok, ...(y.st === 'approve' && all ? { st: 'access' as const, due: now + 14 * DAY } : {}) })
    }
    case 'rsBoard': {
      const chief = y.st === 'appeal'
      if (me !== (chief ? headOf(STATS) : BOARD) || y.by === me) return not(y.id)
      if (!['access', 'appeal'].includes(y.st)) return s
      if (x.res === 'yes') return go('وافقت لجنة إتاحة البيانات', 'The data access committee approved', { st: 'sign', due: now + 2 * DAY })
      if ((x.why ?? '').trim().length < 5) return stop('reason', 'اكتب سبب القرار', 'Write the reason for the decision')
      return x.res === 'change' ? (x.drop?.length ? go(`طلبت اللجنة حذف: ${x.drop.map((v) => varOf(v).name.ar).join('، ')}`, `The committee asked to drop: ${x.drop.map((v) => varOf(v).name.en).join(', ')}`, { st: 'change', drop: x.drop, why: l(x.why!, x.why!) }) : stop('evidence', 'حدد المتغيرات المطلوب حذفها', 'Choose the variables to drop')) : go(`رفضت اللجنة: ${x.why}`, `The committee refused: ${x.why}`, { st: 'refused', why: l(x.why!, x.why!), ...(chief ? { appealed: true } : {}) })
    }
    case 'rsDrop': return me !== y.by ? not(y.id) : y.st !== 'change' ? s : go('حذف المتغيرات المطلوبة', 'Dropped the variables', { vars: y.vars.filter((v) => !y.drop?.includes(v.id)), drop: undefined, v: y.v + 1, st: 'access', due: now + 14 * DAY })
    case 'rsAppeal': return me !== y.by ? not(y.id) : y.st !== 'refused' || y.appealed ? s : go('قدّم تظلمًا من الرفض', 'Appealed the refusal', { st: 'appeal', appealed: true, due: now + 14 * DAY })
    case 'rsSign': { if (!mine) return not(y.id); if (y.st !== 'sign' || y.signed.includes(me)) return s; const signed = [...y.signed, me], all = [y.by, ...(y.mate ? [y.mate] : [])].every((m) => signed.includes(m)); return go(`وقّع الاتفاقية وأتم التدريب: ${PLEDGE.length} تعهدات`, `Signed the agreement and finished training: ${PLEDGE.length} pledges`, { signed, ...(all ? { st: 'prepare' as const, due: now + 10 * DAY } : {}) }) }
    case 'rsCopy': {
      if (!on || me === CHECKER) return not(y.id)
      if (halted) return stop('licvalid', `الدراسة متوقفة. ${halted.ar}`, `The study is stopped. ${halted.en}`)
      if (y.st !== 'prepare') return s
      const left = leftOut(s), f = shape(y.id, y.vars.map((v) => v.id), left)
      return go('جُهزت نسخة بلا هوية', 'A copy with no identity is prepared', { st: 'second', copy: { no: `C-${y.id.slice(3)}`, ts: now, by: me, left, ...f } })
    }
    case 'rsSecond': return !on ? not(y.id) : y.st !== 'second' ? s : y.copy!.by === me ? stop('verify', 'من جهّز النسخة لا يفحصها', 'Whoever prepared the copy does not check it') : go('فُحصت النسخة، وفُتحت البيئة الآمنة', 'The copy is checked and the safe environment is open', { st: 'open', copy: { ...y.copy!, second: me }, due: Math.min(...needsOf(y).map((k) => y.ok[k]?.until ?? now)) })
    case 'rsRows': return stop('access', 'صفوف الأفراد لا تُنزَّل ولا تُنسخ. يخرج الجدول بعد فحصه', 'Rows of people are never downloaded. A table leaves after a check')
    case 'rsAbroad': return y.ok.abroad && y.ok.abroad.until > now ? stop('access', 'الترخيص للاطلاع على النتائج. الصفوف لا تُنقل', 'The licence covers results. Rows are never moved') : stop('licvalid', 'لا نقل ولا اطلاع خارج {country} دون ترخيص', 'Nothing is moved or viewed outside {country} without a licence')
    case 'rsAgainFor': return stop('study', 'البيانات لسؤالها فقط. ابدأ طلبًا جديدًا للسؤال الجديد', 'The data serve their own question. Start a new request for this one')
    case 'rsOut': {
      if (me !== y.by) return not(y.id)
      if (halted) return stop('licvalid', `الدراسة متوقفة. ${halted.ar}`, `The study is stopped. ${halted.en}`)
      if (y.st !== 'open') return s
      if (![x.spec.a, x.spec.b, x.spec.only?.[0]].every((v) => !v || has(y, v))) return stop('study', 'متغير غير موافق عليه. عدّل البروتوكول واطلب الموافقة أولًا', 'This variable is not approved. Change the protocol and get approval first')
      return tell(go('أرسل جدولًا للفحص', 'Sent a table to be checked', { outs: [{ id: `${y.id}-T${y.outs.length + 1}`, spec: x.spec, st: 'wait', ts: now }, ...y.outs] }), 'green', 'أُرسل الجدول إلى مراجع المخرجات', 'The table went to the output reviewer')
    }
    case 'rsJudge': {
      const o = x.out === '@' ? y.outs.find((z) => z.st === 'wait') : y.outs.find((z) => z.id === x.out)
      if (y.copy?.by === me) return stop('verify', 'من جهّز البيانات لا يفحص ما يخرج منها', 'Whoever prepared the data does not check what leaves')
      if (me !== CHECKER) return not(y.id)
      if (!o || o.st !== 'wait') return s
      const bad = outWrong(y, o.spec, o.id)[0]
      if (x.ok && bad) return stop('study', `${bad.msg.ar}. ${bad.fix.ar}`, `${bad.msg.en}. ${bad.fix.en}`)
      const why = x.ok ? undefined : (x.why ?? '').trim() || (bad ? `${bad.msg.ar}. ${bad.fix.ar}` : '')
      if (!x.ok && !why) return stop('reason', 'اكتب سبب الرفض', 'Write why it is refused')
      return go(x.ok ? `خرج الجدول ${o.id}` : `لم يخرج الجدول ${o.id}: ${why}`, x.ok ? `Table ${o.id} may leave` : `Table ${o.id} stays: ${bad ? bad.msg.en : why}`, { outs: y.outs.map((z) => (z === o ? { ...z, st: x.ok ? 'ok' as const : 'no' as const, by: me, ...(why ? { why } : {}) } : z)) })
    }
    case 'rsPub': return me !== y.by ? not(y.id) : y.st !== 'open' ? s : halted ? stop('licvalid', `الدراسة متوقفة. ${halted.ar}`, `The study is stopped. ${halted.en}`) : !y.outs.some((o) => o.st === 'ok') ? stop('evidence', 'لا يُنشر رقم لم يخرج من الفحص', 'No figure is published before it passes the check') : x.plain.trim().length < 10 || x.advice.trim().length < 5 ? stop('evidence', 'اكتب ملخصًا للناس، وما تقترحه على الإدارة', 'Write a plain summary, and what you suggest') : go('نُشرت النتيجة، وأُرسل ملخصها إلى الإدارة', 'The result is published and sent to the department', { st: 'done', plain: l(x.plain.trim(), x.plain.trim()), advice: x.advice.trim(), end: now, replyBy: now + 30 * DAY, due: now + 30 * DAY })
    case 'rsReply': return me !== headOf(y.dep) ? not(y.id) : y.st !== 'done' || y.reply ? s : x.why.trim().length < 5 ? stop('reason', 'اكتب سبب الرد، فهو يظهر في السجل العام', 'Write the reason. It appears in the public register') : go(`رد الإدارة: ${REPLY[x.res].ar}`, `The department’s answer: ${REPLY[x.res].en}`, { reply: { res: x.res, why: l(x.why.trim(), x.why.trim()), by: me, ts: now }, ...(x.res === 'try' ? { trial: { ts: now, seen: false } } : {}) })
    case 'rsSeen': return me !== headOf(y.dep) ? not(y.id) : !y.trial || y.trial.seen ? s : go('قيست التجربة بعد 3 أشهر (محاكاة)', 'The trial was measured after 3 months (simulated)', { trial: { ...y.trial, seen: true } })
    case 'rsRule': return me !== headOf(y.dep) ? not(y.id) : !y.trial ? s : !y.trial.seen ? stop('evidence', 'لا قرار قبل قياس التجربة', 'No decision before the trial is measured') : x.why.trim().length < 5 ? stop('reason', 'اكتب سبب القرار', 'Write the reason for the decision') : go(x.ok ? 'قرار: تعميم التجربة' : 'قرار: إيقاف التجربة', x.ok ? 'Decision: extend the trial' : 'Decision: end the trial', { trial: { ...y.trial, end: { ok: x.ok, why: x.why.trim() } } })
    case 'rsLeave': return !mine ? not(y.id) : LIVE.includes(y.st) ? go('خرج عضو من الدراسة، فتوقفت', 'A member left, so the study stopped', { stop: { why: l('خرج عضو من الفريق', 'A member left the team'), ts: now } }) : s
    case 'rsBreach': return ![KEEPER, CHECKER].includes(me) && !me.startsWith('privacy@') ? not(y.id) : x.why.trim().length < 5 ? stop('reason', 'اكتب المخالفة', 'Write what happened') : LIVE.includes(y.st) ? go(`أوقفت لمخالفة: ${x.why}`, `Stopped for a breach: ${x.why}`, { stop: { why: l(`مخالفة: ${x.why.trim()}`, `A breach: ${x.why.trim()}`), ts: now } }) : s
    case 'rsGo': return me !== KEEPER ? not(y.id) : !y.stop ? s : x.why.trim().length < 5 ? stop('reason', 'اكتب ما تغيّر', 'Write what has changed') : go(`عادت إلى العمل: ${x.why}`, `Resumed: ${x.why}`, { stop: undefined })
    case 'rsClose': return me !== KEEPER ? not(y.id) : y.st !== 'done' ? s : go('أُغلقت الدراسة والدخول، وحُفظ الكود والنسخة', 'The study and its access are closed, and its code and copy are kept', { st: 'closed' })
  }
}
export const REPLY: Record<Reply, L> = { take: l('نأخذ به', 'We adopt it'), try: l('نجربه أولًا', 'We try it first'), not: l('لا نأخذ به', 'We do not adopt it') }
/** The studies whose copy held this person’s row, with no name in it. */
export const studiesWith = (s: State, pid: string) => s.rs.list.filter((x) => x.copy && !x.copy.left.includes(rowOf(pid)))
export const setsOf = (x: Study) => DATASETS.filter((d) => x.vars.some((v) => varOf(v.id).set === d.id))
export const askedOf = (id?: string) => ASKED.find((q) => q.id === id)
