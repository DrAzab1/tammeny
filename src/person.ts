import { DX, findDx, knownDx, type Dx } from './dx'
import { DX_OF } from './profile/main/fit'
import { activeMeds, DEPTS, isOpenOrder, ITEMS } from './hospital'
import { bodyOf, chartHas, fit, type Fit, type Person, type Thing } from './fit'
import { chartOf } from './platform'
import type { State } from './state'

const DAY = 86_400_000
/** A person with everything the record says about them, so one question can be asked: does this suit them? */
export function personOf(s: State, pid: string, now: number): Person {
  const p = s.patients.find((x) => x.id === pid), b = bodyOf(p, now), c = chartOf(s, pid), k = s.clin?.[pid], tag = (t: string) => !!c.tags?.includes(t)
  const planned = (f: (k: string) => boolean) => c.orders.some((o) => f(o.item) && isOpenOrder(o)), listed = () => s.tx.some((x) => x.pid === pid && x.type === 'oplist' && x.by !== 'citizen'), says = (re: RegExp) => c.problems.some((x) => re.test(x.ar))
  return { ...b, has: (n) => {
    switch (n) {
      case 'monthly': return activeMeds(c).length > 0
      case 'inside': return !!c.at && DEPTS[c.at].site === 'hosp'
      case 'left': return !!c.left && now - c.left < 3 * DAY
      case 'surgery': return planned((k) => ITEMS[k]?.to === 'or') || listed()
      case 'act': return planned((k) => ITEMS[k]?.kind === 'op') || listed()
      case 'ease': return tag('ease')
      case 'device': return tag('device')
      case 'smoke': return tag('smoke')
      case 'food': return tag('dm') || tag('htn') || says(/كلى|سمنة|نحافة/) || !!b.pregnant || (!!k?.weight && !!k.height && b.age >= 18 && (k.weight / (k.height / 100) ** 2 >= 30 || k.weight / (k.height / 100) ** 2 < 18.5))
      case 'seen': return c.entries.some((e) => e.kind === 'visit' && now - e.ts < 30 * DAY)
      case 'visited': return c.entries.some((e) => e.kind === 'visit' && now - e.ts < 30 * DAY) || s.appts.some((a) => a.pid === pid && a.st === 'done')
      case 'result': return c.orders.some((o) => o.result) || c.entries.some((e) => e.kind === 'lab' || e.kind === 'img') || !!k?.labs.length
      case 'refusal': return s.tx.some((x) => x.pid === pid && x.status === 'refused' && ['approval', 'state', 'refund', 'enrol'].includes(x.type))
      case 'rare': return tag('rare')
      case 'graft': return tag('graft')
      case 'visitor': return !!p?.visitor
      case 'parent': return !!c.births?.some((x) => !x.lost) || b.age < 1
      case 'other': return !!s.acct && s.acct !== `pt:${pid}` || s.user !== pid
      case 'donor': return !b.pregnant && !c.at && !c.births?.some((x) => now - x.ts < 180 * DAY) && !chartHas('onco', b, c, now) && !chartHas('ckd', b, c, now) && !(k?.weight && k.weight < 50) && !c.orders.some((o) => o.item === 'donation' && now - o.ts < 90 * DAY)
      default: return chartHas(n, b, c, now)
    }
  } }
}
export const fits = (s: State, pid: string, x: Thing, now: number): Fit => fit(personOf(s, pid, now), x)
/** What a doctor picks from: the person's own diagnoses, then what the specialty usually sees, then the rest. What cannot be theirs never shows. */
export function dxFor(s: State, pid: string | undefined, at: string | undefined, q: string, now: number): Dx[] {
  if (!pid) return findDx(q)
  const me = personOf(s, pid, now), c = chartOf(s, pid), own = new Set([knownDx(c), ...(s.clin?.[pid]?.conds.filter((x) => !x.end).map((x) => x.code) ?? [])]), usual = at ? DX_OF[at] ?? [] : []
  const rank = (d: Dx) => (own.has(d.code) ? 0 : usual.includes(d.code) ? 1 : 2) + (fit(me, { dx: d.code }).v === 'ask' ? 3 : 0)
  return (q.trim() ? findDx(q) : DX).filter((d) => fit(me, { dx: d.code }).v !== 'no').sort((a, b) => rank(a) - rank(b))
}
