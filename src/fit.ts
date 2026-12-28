import type { Chart } from './hospital'
import { ADULT, ARTICLE_FIT, DX_FIT, DX_OF, FERTILE, ITEM_FIT, NOTES_FIT as N, RAYS, SERVICE_FIT, WHY_NOT, type Need, type Rule } from './profile/main/fit'
import type { L } from './rules'

// One question for everything a person can be offered: does it suit them? The service lists, diagnoses, requests, referrals,
// medicines, documents, reminders and articles all ask here, and so does the sample data.
export type Sex = 'f' | 'm' | 'unknown'
const YEAR = 365.25 * 86_400_000
/** A birth date for an age that is only known in years: the middle of that year. */
export const bornAt = (age: number, now: number) => now - (age + 0.5) * YEAR
export const yearsAt = (born: number, now: number) => Math.max(0, Math.floor((now - born) / YEAR))
/** What is known about the body: enough for medicines and tests. */
export interface Body { sex: Sex; age: number; days?: number; pregnant?: boolean; /** Age or sex is only estimated, so nothing urgent is held back. */ guess?: boolean; dead?: boolean }
/** The person with what the record says about them. */
export interface Person extends Body { has: (need: Need) => boolean }
export interface Fit { v: 'ok' | 'ask' | 'no'; why?: L }
export type Thing = { svc: string } | { item: string } | { dx: string; at?: string } | { art: string } | { ages: [number, number]; woman?: boolean }
export const OK: Fit = { v: 'ok' }
const worst = (xs: Fit[]): Fit => xs.find((x) => x.v === 'no') ?? xs.find((x) => x.v === 'ask') ?? OK
/** An unknown sex or age never stops care: it only asks the doctor to confirm. */
function judge(p: Person, r?: Rule): Fit {
  if (!r) return OK
  const out: Fit[] = []
  if (r.sex && p.sex !== r.sex) out.push(p.sex === 'unknown' || r.softSex ? { v: 'ask', why: N.sexAsk } : { v: 'no', why: N[r.sex] })
  if (r.days !== undefined && (p.days ?? p.age * 365) > r.days) out.push({ v: 'no', why: N.newborn })
  if ((r.from !== undefined && p.age < r.from) || (r.to !== undefined && p.age >= r.to + 1)) out.push(r.softAge || p.guess ? { v: 'ask', why: N.ageAsk } : { v: 'no', why: N.age })
  if (r.need && !p.has(r.need)) out.push({ v: r.softNeed || p.guess ? 'ask' : 'no', why: WHY_NOT[r.need] })
  return worst(out)
}
/** The body of a registered person on a given day. A person with no known identity has only an estimate. */
export const bodyOf = (p: { id: string; sex: Sex; born: number; pregnant?: boolean; died?: number } | undefined, now: number): Body => (!p ? { sex: 'unknown', age: 40, guess: true } : { sex: p.sex, age: yearsAt(p.born, now), days: Math.floor((now - p.born) / 86_400_000), pregnant: p.sex === 'f' && p.pregnant, guess: p.id.startsWith('u') || undefined, dead: !!p.died || undefined })
/** Whether something suits a person: yes, yes with a written reason, or no. */
export function fit(p: Person, x: Thing): Fit {
  if (p.dead) return { v: 'no', why: N.dead }
  if ('svc' in x) return judge(p, SERVICE_FIT[x.svc])
  if ('item' in x) return judge(p, ITEM_FIT[x.item])
  if ('art' in x) return judge(p, ARTICLE_FIT[x.art])
  if ('ages' in x) return judge(p, { from: x.ages[0], to: x.ages[1], ...(x.woman ? { sex: 'f' as const, need: 'preg' as const } : {}) })
  const own = judge(p, DX_FIT[x.dx]), usual = x.at ? DX_OF[x.at] : undefined
  return worst([own, usual?.length && !usual.includes(x.dx) ? { v: 'ask', why: N.other } : OK])
}
/** What a medicine or a scan needs, from the body and the chart alone. */
export function bodyFit(id: string, med: boolean, b: Body, c: Chart, now: number): Fit {
  const p: Person = { ...b, has: (n) => chartHas(n, b, c, now) }, out = [fit(p, { item: id })]
  if (med && !b.guess && b.age < ADULT) out.push({ v: 'no', why: N.child })
  if (RAYS.includes(id) && b.sex === 'f' && !b.pregnant && b.age >= FERTILE[0] && b.age <= FERTILE[1] && !c.orders.some((o) => o.item === 'pregtest' && o.status === 'done' && now - o.ts < 7 * 86_400_000)) out.push({ v: 'ask', why: N.test })
  return worst(out)
}
const says = (c: Chart | undefined, re: RegExp) => !!c?.problems.some((x) => re.test(`${x.ar} ${x.en}`))
/** What the chart itself can answer. */
export function chartHas(n: Need, b: Body, c: Chart | undefined, now: number): boolean {
  switch (n) {
    case 'preg': return !!b.pregnant
    case 'birth': return !!c?.births?.some((x) => !x.lost && now - x.ts < 366 * 86_400_000)
    case 'dm': return !!c?.tags?.includes('dm') || says(c, /سكر|diabet/i)
    case 'ckd': return says(c, /قصور.*كل|kidney disease/i)
    case 'onco': return says(c, /ورم|سرطان|tumou?r|cancer/i)
    case 'premature': return (b.days ?? b.age * 365) <= 28 || c?.at === 'nicu'
    default: return false
  }
}
