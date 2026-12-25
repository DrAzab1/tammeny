import type { IconName } from './Icon'
import { typeOf } from './catalog'
import { decisions, dueReview, measureOf, progress, value, waitingFor } from './decide'
import { accAt, dueBy, good, isPriv, lastVisit, sitesOf, ST } from './facility'
import { isLateTx, ROLES, holder, type Tx } from './flow'
import { DAY } from './kit'
import { amountsOf, goodName, MEDS, PLACES, stockOf } from './money'
import { payerAt } from './payer'
import { progress as reached } from './plan'
import { facOf, govName, SAMPLE_GOVS } from './places'
import { SYS, type Sys } from './profile/main/payer'
import { LEAST, MONTH, YEAR_DAYS } from './profile/main/now'
import { l, type L } from './rules'
import type { Action, State } from './state'
import { FACILITIES, need, SPECS, vacancies } from './workforce'
export { seedNow } from './profile/sample/now'

// Six figures for the whole country, each opened down to its last record. A figure is never typed: a parent is the sum of
// the rows under it, so the top can only say what the records say. No person appears at any level.
export interface NowState { covRolls: { gov: string; sys: Sys; n: number }[] }
export interface Node { id: string; name: L; n: number; of: number; sub?: L; kids?: Node[]; run?: Action[] }
export interface Top extends Node { i: IconName; what: L; /** A share of what is needed, or a count of what is missing. */ kind: 'share' | 'count' | 'money'; kids: Node[] }

const up = (id: string, name: L, kids: Node[], more: Partial<Node> = {}): Node => ({ id, name, kids, n: kids.reduce((a, x) => a + x.n, 0), of: kids.reduce((a, x) => a + x.of, 0), ...more })
const top = (x: Omit<Top, 'n' | 'of'>): Top => ({ ...x, ...up(x.id, x.name, x.kids), kids: x.kids })
const byGov = (f: (gov: string) => Node[]): Node[] => SAMPLE_GOVS.map((g) => up(g.id, govName(g.id), f(g.id))).filter((x) => x.kids!.length)
const date = (ts?: number) => (ts ? new Date(ts).toISOString().slice(0, 10) : '')
const site = (id: string): Action[] => [{ t: 'site', id }, { t: 'nav', to: 'sites' }]

/** Everyone in the registers of the insurance bodies, and the citizens of the platform itself. */
const coverage = (s: State, now: number) => byGov((gov) => (Object.keys(SYS) as Sys[]).map((sys) => { const n = s.covRolls.filter((x) => x.gov === gov && x.sys === sys).reduce((a, x) => a + x.n, 0) + s.patients.filter((p) => facOf(s, p.fac)?.gov === gov && payerAt(s, p.id, now) === sys).length; return { id: `${gov}-${sys}`, name: SYS[sys], n: sys === 'cash' ? 0 : n, of: n } }).filter((x) => x.of))
/** Those that must be accredited: registered, contracted, or accredited before. */
export const mustAcc = (s: State, id: string) => s.siteEvs.some((e) => e.site === id && ['reg', 'deal', 'acc'].includes(e.k))
const safety = (s: State, now: number) => byGov((gov) => sitesOf(s).filter((x) => x.gov === gov && mustAcc(s, x.id)).map((x) => { const a = accAt(s, x.id, now), st = ST[a.st][1], d = date(a.ev?.to); return { id: x.id, name: x.name, n: +good(a), of: 1, sub: d ? l(`${st.ar} · ${d}`, `${st.en} · ${d}`) : st, run: site(x.id) } }))
const visits = (s: State, now: number) => byGov((gov) => sitesOf(s).filter((x) => x.gov === gov && (!isPriv(x.id) || dueBy(s, x.id) !== null)).map((x) => { const v = lastVisit(s, x.id); return { id: x.id, name: x.name, n: +(!!v && now - v.ts <= YEAR_DAYS * DAY), of: 1, sub: v ? l(`آخر مرور ${date(v.ts)}`, `Last visit ${date(v.ts)}`) : l('لا مرور مسجل', 'No visit on record'), run: site(x.id) } }))
/** Less than one month of what the place gives out, and never less than a small reserve. */
export const isLow = (s: State, place: string, item: string, now: number): boolean => stockOf(s, place, item, now) < Math.max(LEAST, s.moves.filter((m) => m.place === place && m.item === item && ['give', 'use'].includes(m.kind) && now - m.ts < MONTH * DAY).reduce((n, m) => n + m.qty, 0))
const medicine = (s: State, now: number) => MEDS().map((item) => up(item, goodName(item), PLACES.map((p) => { const have = stockOf(s, p, item, now); return { id: `${item}-${p}`, name: facOf(s, p)?.name ?? l(p, p), n: +isLow(s, p, item, now), of: 1, sub: l(`الرصيد ${have}`, `Balance ${have}`), run: [{ t: 'nav', to: 'stock' }] as Action[] } })))
export const lowMeds = (s: State, now: number) => medicine(s, now).reduce((n, x) => n + x.n, 0)
const staff = (s: State) => Object.keys(SPECS).map((k) => up(k, SPECS[k].name, SAMPLE_GOVS.map((g) => { const xs = FACILITIES.filter((f) => facOf(s, f.id)?.gov === g.id); return { id: `${k}-${g.id}`, name: govName(g.id), n: xs.reduce((n, f) => n + vacancies(s.wf.have, f.id, k), 0), of: xs.reduce((n, f) => n + need(f, k), 0), run: [{ t: 'nav', to: 'staff' }] as Action[] } }).filter((x) => x.of))).filter((x) => x.of)
const M = 1_000_000
const spend = (s: State) => s.acts.filter((a) => a.st === 'approved' && s.lines.some((y) => y.act === a.id)).map((a) => up(a.id, a.name, s.lines.filter((y) => y.act === a.id).map((y) => { const m = amountsOf(s, y.id); return { id: y.id, name: l(`${y.program.ar} · ${y.year}`, `${y.program.en} · ${y.year}`), n: m.paid, of: m.approved, sub: y.chapter, run: [{ t: 'mo', k: 'line', id: y.id }, { t: 'nav', to: 'money' }] as Action[] } }), { sub: l(`${a.ind.name.ar}: ${a.ind.at} من ${a.ind.target} · تحقق ${reached(a)}%`, `${a.ind.name.en}: ${a.ind.at} of ${a.ind.target} · ${reached(a)}% achieved`) }))
export const inMillions = (n: number) => (n / M).toFixed(1)

export function six(s: State, now: number): Top[] {
  return [
    top({ id: 'cover', i: 'cover', kind: 'share', name: l('التغطية', 'Coverage'), what: l('لهم نظام تأمين واضح', 'have a clear insurance system'), kids: coverage(s, now) }),
    top({ id: 'safe', i: 'privacy', kind: 'share', name: l('الأمان', 'Safety'), what: l('معتمدة من المطلوب اعتمادها', 'accredited, of those that must be'), kids: safety(s, now) }),
    top({ id: 'visit', i: 'visits', kind: 'share', name: l('الالتزام', 'Compliance'), what: l('مرّ عليها التفتيش خلال سنة', 'inspected within a year'), kids: visits(s, now) }),
    top({ id: 'med', i: 'rx', kind: 'count', name: l('الدواء', 'Medicine'), what: l('أرصدة أقل من شهر', 'balances under a month'), kids: medicine(s, now) }),
    top({ id: 'staff', i: 'staff', kind: 'count', name: l('القوى العاملة', 'Workforce'), what: l('أماكن شاغرة في التخصصات', 'vacant places in the specialties'), kids: staff(s) }),
    top({ id: 'money', i: 'money', kind: 'money', name: l('المال', 'Money'), what: l('مدفوع من المعتمد', 'paid, of what is approved'), kids: spend(s) }),
  ]
}
export const shareIn = (x: Pick<Node, 'n' | 'of'>) => (x.of ? Math.round((100 * x.n) / x.of) : 0)
/** The rows of one level: what needs attention comes first. */
export const sorted = (t: Top, xs: Node[]) => [...xs].sort((a, b) => (t.kind === 'count' ? b.n - a.n : shareIn(a) - shareIn(b)))

export interface Due { x: L; sub: L; run: Action[] }
const txDue = (x: Tx, more: string, en: string): Due => ({ x: l(`${typeOf(x.type).name.ar} · ${x.no}`, `${typeOf(x.type).name.en} · ${x.no}`), sub: l(more, en), run: [{ t: 'hub', sel: x.id }, { t: 'nav', to: 'hub' }] })
const cross = (x: Tx) => new Set(x.steps.map((y) => (y.role.startsWith('b_') ? y.role : 'in'))).size > 1 && x.steps.some((y) => y.role.startsWith('b_'))
/** Titles are not shown here: a title may carry what a patient wrote. */
export function three(s: State, now: number): { id: 'today' | 'between' | 'effect'; name: L; xs: Due[] }[] {
  const day = (ts: number) => date(ts)
  return [
    { id: 'today', name: l('يحتاج قرارًا اليوم', 'Needs a decision today'), xs: waitingFor(s, 'minister').sort((a, b) => a.due - b.due).map((x) => txDue(x, `الموعد ${day(x.due)}`, `Due ${day(x.due)}`)) },
    { id: 'between', name: l('تأخر بين جهتين', 'Late between two bodies'), xs: s.tx.filter((x) => isLateTx(x, now) && cross(x)).sort((a, b) => a.due - b.due).map((x) => txDue(x, `عند ${ROLES[holder(x)!].ar} · كان موعده ${day(x.due)}`, `With: ${ROLES[holder(x)!].en} · was due ${day(x.due)}`)) },
    { id: 'effect', name: l('قرارات حان وقت مراجعة أثرها', 'Decisions whose effect is due for review'), xs: decisions(s).filter((o) => dueReview(o.card, now)).map((o) => { const m = measureOf(s, o.card.ind)!, p = progress(s, o.card, now); return { x: l(`${o.no} · ${o.text.ar}`, `${o.no} · ${o.text.en}`), sub: l(`${m.name.ar}: كان ${value(m, o.card.was)}، والآن ${value(m, p.at)}`, `${m.name.en}: was ${value(m, o.card.was)}, now ${value(m, p.at)}`), run: [{ t: 'net', tab: 'orders', sel: o.id }, { t: 'nav', to: 'between' }] } }) },
  ]
}
