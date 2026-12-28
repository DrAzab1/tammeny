import type { Cap } from './accounts'
import type { Stop } from './controls'
import { ROLES, STEP_NAMES, type ActInput, type Role, type Step, type Tx, type TxType, type Verb } from './flow'
import { no } from './kit'
import { NODES } from './org'
import { parse } from './people'
import { postById } from './posts'
import { bodyOf } from './fit'
import { cleaned, limitStop, limOf, workday, type Around, type Lim } from './values'
import { SETS, WORK_TEXT } from './profile/main/work'
import { l, type L } from './rules'
import type { State } from './state'

// Work that belongs to one department, one post or one specialty. Each is an ordinary request in the same engine: named steps,
// one holder at a time, a period, what must be written at each step, and a record at the end. A row of text defines it.
export interface Ask { k: string; kind: 'text' | 'number' | 'date'; name: L; opts?: [string, L][]; try: string; free?: boolean; /** What a number or a date may be. Text has none. */ lim?: Lim; /** Only the first choice lets the work go on. */ must?: boolean }
export interface WorkStep { name: L; asks: Ask[]; /** Someone who has not done an earlier step. */ other?: boolean; /** May be written again and again before it is finished. */ many?: boolean }
export type WorkKind = 'dept' | 'care' | 'staff' | 'body' | 'citizen'
export interface Work { id: string; no: string; kind: WorkKind; name: L; from: string[]; owner: number; steps: Step[]; at: WorkStep[]; /** What the person who starts it writes first. */ first: Ask[]; sample: L; pid?: string; fac?: string; /** The specialty that keeps the record. */ in?: string; secret?: boolean }

const CORE = ['citizen', 'head', 'minister', 'governor', 'pay', 'store', 'insurer', 'budget', 'legal', 'audit']
/** "56" is a department, "@areg" a post in a body, "@h:acc" its head, and anything else a post in a facility or a directorate. */
const roleOf = (x: string): Role => (/^\d+$/.test(x) ? `d_${x}` : x.startsWith('@h:') ? `b_h_${x.slice(3)}` : x[0] === '@' ? `b_${x.slice(1)}` : CORE.includes(x) ? (x as Role) : `p_${x.replace(/^p_/, '')}`)
const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
/** "[wt# الوزن/Weight ~54]": a key, its kind (# number, @ date, =SET choices, nothing for text), its name, and a sample value. "?" makes it optional. */
function askOf(x: string): Ask {
  const m = /^(\w+)(\?)?(?:#(\S*)|@(\S*)|=(\w+)(!)?)?\s+([^~]+?)(?:\s*~(.*))?$/.exec(x)
  if (!m) throw new Error(`bad field ${x}`)
  const opts = m[5] ? SETS[m[5]] : undefined
  if (m[5] && !opts) throw new Error(`unknown choices ${m[5]}`)
  const kind = m[3] !== undefined ? 'number' : m[4] !== undefined ? 'date' : 'text'
  // A number or a date without a limit stops the build.
  return { k: m[1], kind, name: two(m[7]), opts, ...(kind === 'text' ? {} : { lim: limOf(m[3] ?? m[4]) }), try: m[8]?.trim() || (opts?.[0]?.[0] ?? (kind === 'date' ? '30' : kind === 'number' ? '1' : 'تم')), ...(m[2] ? { free: true } : {}), ...(m[6] ? { must: true } : {}) }
}
const DO: Record<string, Verb> = { c: 'check', a: 'act', v: 'visit', p: 'approve', d: 'decide', i: 'issue' }
/** "56.c3 Study/Study [field]": who, what kind of step, in how many days. "^" asks for another person, "*" for a step written many times. */
function stepOf(x: string, own: number): { step: Step; at: WorkStep } {
  const m = /^(?:(@?[\w:]+)\.)?([cavpdi])(\d+)([\^*]*)\s+([^[]+?)\s*((?:\[[^\]]+\]\s*)*)$/.exec(x.trim())
  if (!m) throw new Error(`bad step ${x}`)
  return { step: { role: roleOf(m[1] ?? String(own)), verb: DO[m[2]], days: +m[3] }, at: { name: two(m[5]), asks: asksOf(m[6]), ...(m[4].includes('^') ? { other: true } : {}), ...(m[4].includes('*') ? { many: true } : {}) } }
}
const asksOf = (x: string): Ask[] => [...x.matchAll(/\[([^\]]+)\]/g)].map((y) => askOf(y[1]))
const EXISTS = new Set(NODES.map((n) => n.n))
const known = (r: string) => r in ROLES && !(r.startsWith('p_') && postById(r.slice(2)).only && !EXISTS.has(postById(r.slice(2)).only!))
/** A department that this profile does not have takes its work with it. */
const fits = (w: Work) => EXISTS.has(w.owner) && w.steps.every((x) => known(x.role))
const kindOf = (kind: string, id: string): WorkKind => (kind !== 'more' ? (kind as WorkKind) : id[0] === 'm' ? 'citizen' : id[0] === 'e' || id[0] === 'p' ? 'staff' : 'body')
export const parsedAll: Work[] = WORK_TEXT.flatMap(({ kind, text }) => text.trim().split('\n').filter((r) => r.trim()).map((row): Work => {
  const [id, num, name, steps, sample, more = ''] = row.split('|').map((x) => x.trim()), opt = Object.fromEntries(more.split(' ').map((x) => { const i = x.indexOf(':'); return i < 0 ? [x, '1'] : [x.slice(0, i), x.slice(i + 1)] })), owner = +opt.own, ys = steps.split(' > ').map((y) => stepOf(y, owner))
  return { id, no: num, kind: kindOf(kind, id), name: two(name), from: opt.from ? opt.from.split(',') : [String(owner)], owner, steps: ys.map((y) => y.step), at: ys.map((y) => y.at), first: opt.ask ? asksOf(opt.ask.replace(/_/g, ' ')) : [], sample: two(sample), ...(opt.pid ? { pid: opt.pid } : {}), ...(opt.fac ? { fac: opt.fac } : {}), ...(opt.in ? { in: opt.in } : {}), ...(opt.secret ? { secret: true } : {}) }
}))
export const WORKS: Work[] = parsedAll.filter(fits)
/** Left out here because this profile has no such department or post. */
export const LEFT_OUT = parsedAll.filter((w) => !fits(w)).map((w) => w.id)
const BY = new Map(WORKS.map((w) => [w.id, w]))
for (const w of WORKS) STEP_NAMES.set(w.id, w.at.map((x) => x.name))
/** The services with a step that this post carries out. */
export const doesOf = (post: string): string[] => WORKS.filter((w) => w.steps.some((x) => x.role === `p_${post}` || x.role === `b_${post}`)).map((w) => w.id)
export const workOf = (id: string): Work | undefined => BY.get(id)
export const WORK_TYPES: TxType[] = WORKS.map((w) => ({ id: w.id, side: w.kind === 'citizen' ? 'patient' : 'staff', group: w.kind === 'care' ? `w_${w.in}` : `w_${w.kind}`, name: w.name, steps: w.steps, cuts: [], from: w.kind === 'citizen' ? ['citizen'] : w.from, ...(w.secret ? { secret: true } : {}) }))
/** What a step asks for, when the route was not edited away from it. */
export const stepAt = (x: Pick<Tx, 'type' | 'at' | 'steps'>, i = x.at): WorkStep | undefined => { const w = BY.get(x.type); return w && w.steps[i]?.role === x.steps[i]?.role ? w.at[i] : undefined }

/** Whether this post may start it: a post, a post in one place, a department by its number, or anyone at work. */
export const startsWork = (from: string[], c: Cap): boolean => { const p = parse(c.id); return from.some((f) => f === p.post.id || f === `${p.post.id}@${p.place}` || (/^\d+$/.test(f) && c.place === `n${f}`) || f === 'any' || f === `seat:${p.post.seat}`) }

/** Extra rules of single steps, by "type.step". */
type Rule = (s: State, x: Tx, data: Record<string, string | number>, c: Cap | null, now: number) => Stop | null
export const RULES_AT = new Map<string, Rule>()
const said = (x: Tx, p: ActInput, k: string) => String(p.data?.[k] ?? x.data?.[k] ?? '').trim()
/** What is wrong with the values of one step, whether it ends the step or adds a row to it. */
function valuesStop(asks: Ask[], x: Tx, p: ActInput): Stop | null {
  const gap = asks.find((f) => !f.free && said(x, p, f.k) === '')
  if (gap) return no('reason', `أكمل: ${gap.name.ar}`, `Complete: ${gap.name.en}`)
  const shut = asks.find((f) => f.must && said(x, p, f.k) !== f.opts![0][0])
  return shut ? no('checklist', `توقف: ${shut.name.ar} يلزم: ${shut.opts![0][1].ar}`, `Stop: ${shut.name.en} It must be: ${shut.opts![0][1].en}`) : null
}
/** What is already known about the person a value is written for. */
export function aroundOf(s: State, pid: string | undefined, now: number, rows?: Around['rows'], cap?: number): Around {
  const p = pid ? s.patients.find((x) => x.id === pid) : undefined, k = pid ? s.clin?.[pid] : undefined
  return { now, rows, cap, ...(p ? { body: { ...bodyOf(p, now), born: p.born } } : {}), ...(k?.weight ? { kg: { v: k.weight, ts: k.weighed ?? k.since } } : {}) }
}
const rowsAt = (x: Tx) => (x.rows ?? []).filter((r) => r.at === x.at)
export function workStop(s: State, x: Tx, c: Cap | null, p: ActInput, now: number): Stop | null {
  const at = x.status === 'open' ? stepAt(x) : undefined
  if (!at) return null
  // A second check is by another person than the one who did the step just before it.
  if (at.other && c && x.did?.[x.at - 1] === c.id) return no('sod', 'نفّذت الخطوة السابقة بنفسك. يلزم شخص آخر', 'You did the previous step yourself. Someone else must do this one')
  const data = { ...x.data, ...p.data }
  if (at.many && !rowsAt(x).length) return no('reason', 'سجّل مرة واحدة على الأقل قبل إنهاء الخطوة', 'Record it at least once before ending the step')
  const bad = at.many ? null : valuesStop(at.asks, x, p)
  if (bad) return bad
  return RULES_AT.get(`${x.type}.${x.at}`)?.(s, x, data, c, now) ?? null
}
/** Adds one reading, session or visit to the step, without ending it. */
export function addRow(s: State, x: Tx, c: Cap | null, raw: Record<string, string>, now: number, note?: string): Stop | Tx {
  const at = x.status === 'open' ? stepAt(x) : undefined
  if (!at?.many) return no('access', 'هذه الخطوة لا تُسجل أكثر من مرة', 'This step is not recorded more than once')
  const data = cleaned(at.asks, raw), bad = valuesStop(at.asks, { ...x, data: undefined }, { data }) ?? limitStop(at.asks, data, aroundOf(s, x.pid, now, rowsAt(x).map((r) => r.data)), note) ?? RULES_AT.get(`${x.type}.${x.at}`)?.(s, x, { ...x.data, ...data }, c, now)
  return bad ?? { ...x, data: { ...x.data, ...data }, rows: [...(x.rows ?? []), { ts: now, at: x.at, by: c?.id ?? '', data }] }
}
/** What a new request of this kind must say before it starts. */
export const firstStop = (type: string, p: { data?: Record<string, string | number> }): Stop | null => { const w = BY.get(type), gap = w?.first.find((f) => String(p.data?.[f.k] ?? '').trim() === ''); return gap ? no('reason', `أكمل: ${gap.name.ar}`, `Complete: ${gap.name.en}`) : null }
/** The last weight on the person’s own record, so an example never contradicts it. */
export const kgOf = (s: State, pid?: string) => (pid ? s.clin?.[pid]?.weight : undefined)
/** Sample values for one step, for the demo button and for the sample records. */
export const tryData = (asks: Ask[], now: number, kg?: number): Record<string, string> => Object.fromEntries(asks.map((f) => [f.k, kg && f.lim?.cls === 'kg' ? String(Math.round(kg)) : f.kind === 'date' ? workday(now, +f.try) : f.try]))
/** Everything written on the record so far, in the order of the steps. */
export function written(x: Tx): { name: L; value: string; opt?: L }[] {
  const w = BY.get(x.type)
  if (x.type === 'leave' && x.data?.from) return [{ name: l('أول يوم', 'First day'), value: String(x.data.from) }, { name: l('آخر يوم', 'Last day'), value: String(x.data.to) }]
  return w && x.data ? [...w.first, ...w.at.flatMap((y) => y.asks)].filter((f, i, all) => x.data![f.k] !== undefined && all.findIndex((g) => g.k === f.k) === i).map((f) => ({ name: f.name, value: String(x.data![f.k]), opt: f.opts?.find(([k]) => k === String(x.data![f.k]))?.[1] })) : []
}
/** The work of one account: what it starts, and what passes through its hands. */
export const worksOf = (c: Cap): { start: Work[]; all: Work[] } => {
  const start = c.pid ? [] : WORKS.filter((w) => w.kind !== 'citizen' && startsWork(w.from, c)), own = WORKS.filter((w) => !start.includes(w) && w.steps.some((x) => c.roles.includes(x.role)))
  return { start, all: [...start, ...own].sort((a, b) => rank(a, c) - rank(b, c)) }
}
/** Its own first, then what everyone may ask for. */
const rank = (w: Work, c: Cap) => (c.place === `n${w.owner}` ? 0 : w.from.includes('any') || w.kind === 'staff' ? 2 : 1)

/** Where the desk of a step sits, for a role written as a post or a department. */
export function seatOf(role: string, x: Pick<Tx, 'fac' | 'data'>, near: { gov: string; dist: string; hosp: string; unit: string }, verb: Verb): string | null {
  if (role.startsWith('d_')) return `${verb === 'approve' || verb === 'decide' ? 'head' : 'spec'}@n${role.slice(2)}`
  if (!role.startsWith('p_')) return null
  const p = postById(role.slice(2)), dept = p.dept === 'ward' && x.data?.dept ? `/${x.data.dept}` : ''
  return `${p.id}@${p.seat === 'top' ? 'top' : p.seat === 'node' ? `n${p.only}` : p.seat === 'gov' ? near.gov : p.seat === 'dist' ? near.dist : p.seat === 'unit' ? near.unit : near.hosp}${dept}`
}
