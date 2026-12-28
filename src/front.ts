import { capOf, placeOfBody, type Cap } from './accounts'
import { causeOf } from './dash'
import { DEPTS } from './hospital'
import { isOpen, org, partyOf } from './letters'
import { UN } from './profile/main/units'
import { DEVICES } from './profile/sample/fleet'
import { count } from './count'
import { decisions, dueReview, ended, measureOf, value } from './decide'
import { opens } from './access'
import { govOfTx, isMine, nearMe } from './duty'
import { deskOfRole } from './profile/main/bodywork'
import { sitesOf } from './facility'
import { holder, isLateTx, type Tx } from './flow'
import { typeOf } from './catalog'
import { claimsIn, WAITING } from './claims'
import { meetsOf } from './meets'
import { six, type Node } from './now'
import { nodeOf, NODES } from './org'
import { nameOfPerson, parse, peopleAt, placeName, teamOf, titleOf } from './people'
import { facOf, govName } from './places'
import { ASK, FRONTS, MINISTER, type FrontRow } from './profile/main/fronts'
import { say } from './profile/sample/say'
import { bodyOf } from './relations'
import { FOLLOWS } from './profile/main/seats'
import { l, type L } from './rules'
import type { Action, State } from './state'
import { workOf } from './work'

// The first page of every leader. Each part is a short list worked out from the records themselves, and each line opens the
// record behind it. Which parts a post has is data in the profile; nothing here is a typed figure.
export interface Line { x: L; sub: L; due?: number; late?: boolean; run: Action[] }
export interface Part { id: string; name: L; n: number; late: number; xs: Line[]; /** A tool shown inside this part. */ tool?: FrontRow['tool'] }

const go = (to: string, ...first: Action[]): Action[] => [...first, { t: 'nav', to } as Action]
const openTx = (x: Tx): Action[] => go('hub', { t: 'hub', tab: 'mine', sel: x.id } as Action)
const date = (n: number) => new Date(n).toISOString().slice(0, 10)
const line = (x: Tx, now: number): Line => { const h = holder(x), n = typeOf(x.type); return { x: n.secret || x.pid ? n.name : say(x.title), sub: h ? (isLateTx(x, now) ? l(`${n.name.ar} · كان موعده ${date(x.due)}`, `${n.name.en} · was due ${date(x.due)}`) : n.name) : l(`${n.name.ar} · انتهى`, `${n.name.en} · ended`), due: h ? x.due : undefined, late: !!h && isLateTx(x, now), run: openTx(x) } }
/** Requests about a patient in this leader's area. They are counted, never listed, and a small number is not given. */
function people(s: State, c: Cap, types: string[]): Line[] {
  const n = s.tx.filter((x) => types.includes(x.type) && x.pid && holder(x) && (c.place.startsWith('gov:') ? govOfTx(x) === c.place : c.place.startsWith('b:') && x.steps.some((y) => deskOfRole(y.role)?.at === c.place.slice(2)))).length
  return c.lead && n ? [{ x: l('حالات مرضى مفتوحة', 'Open patient cases'), sub: n < 10 ? l('أقل من 10، دون أسماء', 'Fewer than 10, without names') : l(`${n}، دون أسماء`, `${n}, without names`), run: [] }] : []
}
/** Requests of these kinds that this person may open: the open ones by date, then the last that ended. */
const kinds = (s: State, c: Cap, types: string[], now: number): Line[] => [...s.tx.filter((x) => types.includes(x.type) && (isMine(c, x) || (nearMe(c, x) && !(c.lead && x.pid)))).sort((a, b) => +!holder(a) - +!holder(b) || a.due - b.due).map((x) => line(x, now)), ...people(s, c, types)]
const owned = (s: State, n: number) => s.tx.filter((x) => workOf(x.type)?.owner === n || x.unit === `n${n}`)
const under = (n: number): number[] => NODES.filter((x) => x.parent === n).flatMap((x) => [x.n, ...under(x.n)])
const tally = (xs: Tx[], now: number) => ({ open: xs.filter((x) => holder(x)).length, late: xs.filter((x) => holder(x) && isLateTx(x, now)).length, done: xs.filter((x) => x.status === 'done').length })
const totals = (x: { open: number; late: number; done: number }): L => l(`مفتوح ${x.open} · متأخر ${x.late} · انتهى ${x.done}`, `Open ${x.open} · late ${x.late} · ended ${x.done}`)
/** One line for each unit under this one: what is open, late and done. The first late request of a unit opens from its line. */
const table = (s: State, c: Cap, ns: number[], now: number): Line[] => ns.map((n) => { const xs = [n, ...under(n)].flatMap((k) => owned(s, k)), y = tally(xs, now), first = xs.filter((x) => holder(x) && !x.pid && (isMine(c, x) || nearMe(c, x) || !typeOf(x.type).secret)).sort((a, b) => a.due - b.due)[0]; return { x: nodeOf(n).name, sub: totals(y), late: y.late > 0, run: first ? openTx(first) : go('tree', { t: 'tree', tab: 'tree', at: `n${n}` } as Action) } })
const children = (n: number) => NODES.filter((x) => x.parent === n).map((x) => x.n)
/** The leaves of a figure that belong to one governorate. */
const leaves = (s: State, x: Node, gov: string): Node[] => (x.id === gov ? [x] : x.kids ? x.kids.flatMap((k) => leaves(s, k, gov)) : x.id.endsWith(`-${gov}`) || facOf(s, x.id.split('-').at(-1)!)?.gov === gov ? [x] : [])
const figures = (s: State, c: Cap, now: number): Line[] => six(s, now).map((x) => { if (!c.place.startsWith('gov:')) return x; const xs = leaves(s, x, c.place.slice(4)); return { ...x, n: xs.reduce((a, y) => a + y.n, 0), of: xs.reduce((a, y) => a + y.of, 0) } }).filter((x) => x.of).map((x) => ({ x: x.name, sub: x.kind === 'share' ? l(`${x.of ? Math.round((x.n / x.of) * 100) : 0}% · ${x.n} من ${x.of}`, `${x.of ? Math.round((x.n / x.of) * 100) : 0}% · ${x.n} of ${x.of}`) : x.kind === 'money' ? count(x.n, 'pound') : l(String(x.n), String(x.n)), run: opens(c, 'now') ? go('now') : [] }))

/** A colleague's own papers are not a problem of the place. */
const AFFAIRS = ['leave', 'advance', 'settle', 'grievance', 'promote', 'clear', 'travel2', 'second2', 'train']
/** Every source a part can be made of. The word after the colon narrows it. */
function source(s: State, c: Cap, k: string, now: number): Line[] {
  const at = k.indexOf(':'), w = at < 0 ? k : k.slice(0, at), v = at < 0 ? '' : k.slice(at + 1), here = c.place, n = +here.slice(1)
  switch (w) {
    case 'tx': return kinds(s, c, v.split(','), now)
    case 'own': return kinds(s, c, [...new Set(owned(s, n).map((x) => x.type))], now)
    case 'mine': return s.tx.filter((x) => isMine(c, x)).sort((a, b) => a.due - b.due).map((x) => line(x, now))
    case 'problems': return s.tx.filter((x) => holder(x) && !AFFAIRS.includes(x.type) && (isMine(c, x) || nearMe(c, x))).sort((a, b) => a.due - b.due).slice(0, 3).map((x) => line(x, now))
    case 'late': return s.tx.filter((x) => holder(x) && isLateTx(x, now) && (isMine(c, x) || nearMe(c, x))).sort((a, b) => a.due - b.due).map((x) => line(x, now))
    case 'units': return table(s, c, v ? v.split(',').map(Number) : children(n), now)
    case 'follows': return table(s, c, (FOLLOWS[c.id] ?? []).map((x) => +x.slice(1)).filter((x) => NODES.some((y) => y.n === x)), now)
    case 'figures': return figures(s, c, now)
    case 'sent': return s.letters.filter((m) => m.from === partyOf(here) && !!m.no && m.need).sort((a, b) => b.rec.at - a.rec.at).slice(0, 5).map((m) => ({ x: m.conf ? l('خطاب سري', 'Confidential letter') : m.subject, sub: l(`${m.no} · ${org(m.to).name.ar}`, `${m.no} · ${org(m.to).name.en}`), due: m.due ?? undefined, late: !!m.due && m.due < now && isOpen(m), run: go('letters', { t: 'letterSee', id: m.id }) }))
    case 'orders': return s.orders.filter((o) => (c.kind === 'minister' ? o.from === UN.office : o.from === partyOf(here) || o.rows.some((r) => r.body === partyOf(here)))).slice(0, 8).map((o) => { const ok = o.rows.filter((r) => r.st === 'ok').length; return { x: o.text, sub: l(`${o.no} · تم التحقق لدى ${ok} من ${o.rows.length}`, `${o.no} · verified at ${ok} of ${o.rows.length}`), due: o.due, late: ok < o.rows.length && o.due < now, run: go('between', { t: 'net', tab: 'orders', sel: o.id } as Action) } })
    case 'reviews': return decisions(s).filter((o) => !ended(o.card)).sort((a, b) => a.card.review - b.card.review).map((o) => { const m = measureOf(s, o.card.ind); return { x: o.text, sub: m ? l(`${m.name.ar}: ${value(m, o.card.was)} ← ${value(m, m.now(s, now))}`, `${m.name.en}: ${value(m, o.card.was)} to ${value(m, m.now(s, now))}`) : l(o.no, o.no), due: o.card.review, late: dueReview(o.card, now), run: go('between', { t: 'net', tab: 'orders', sel: o.id } as Action) } })
    case 'reqs': return s.reqs.filter((r) => c.kind === 'minister' || [r.from, r.to].some((b) => placeOfBody(b) === here || (here === 'top' && b === 'minister'))).map((r) => ({ x: say(r.text), sub: l(`${r.no} · ${bodyOf(s, r.to).name.ar}`, `${r.no} · ${bodyOf(s, r.to).name.en}`), due: r.st === 'open' ? r.due : undefined, late: r.st === 'open' && r.due < now, run: go('between', { t: 'net', tab: 'reqs', sel: r.id } as Action) }))
    case 'posts': return [...s.vacant.map((id) => ({ x: titleOf(id), sub: l(`شاغرة · ${placeName(parse(id).place).ar}`, `Vacant · ${placeName(parse(id).place).en}`), late: true, run: go('tree', { t: 'tree', tab: 'tree', at: parse(id).place } as Action) })), ...s.holds.filter((h) => !h.to || h.to > now).map((h) => ({ x: titleOf(h.seat), sub: l(`${h.kind === 'acting' ? 'قائم بالعمل' : 'بديل مؤقت'} · ${h.who.ar}`, `${h.kind === 'acting' ? 'Acting' : 'Stand-in'} · ${h.who.en}`), due: h.to ?? undefined, run: go('tree', { t: 'tree', tab: 'tree', at: parse(h.seat).place } as Action) }))]
    case 'grants': return s.grants.filter((g) => c.kind === 'minister' || g.to === c.id).map((g) => ({ x: nameOfPerson(g.to), sub: l(`${placeName(g.scope).ar} · قرار ${g.no}`, `${placeName(g.scope).en} · decision ${g.no}`), due: g.end, late: g.end < now, run: go('tree', { t: 'tree', tab: 'tree', at: g.scope } as Action) }))
    case 'money': return s.acts.filter((a) => a.st === 'approved').map((a) => { const x = six(s, now).find((y) => y.kind === 'money')?.kids.find((y) => y.id === a.id); return { x: a.name, sub: x ? l(`صُرف ${count(x.n, 'pound').ar} من ${count(x.of, 'pound').ar}`, `Paid ${count(x.n, 'pound').en} of ${count(x.of, 'pound').en}`) : l('لا بند له', 'No line yet'), run: go('money') } })
    case 'meets': return meetsOf(s, c).flatMap((m) => m.items.filter((x) => !x.res).map((x) => ({ x: x.title, sub: l(`${m.name.ar} · ${date(m.on)}`, `${m.name.en} · ${date(m.on)}`), due: m.on, run: go('work') })))
    case 'claims': { const xs = claimsIn(s, WAITING); return xs.length ? [{ x: l('مطالبات تنتظر المراجعة', 'Claims to review'), sub: count(xs.length, 'request'), run: opens(c, 'cover') ? go('cover') : [] }] : [] }
    case 'sites': return sitesOf(s).filter((x) => x.gov === here.slice(4)).map((x) => ({ x: x.name, sub: govName(x.gov), run: go('sites', { t: 'site', id: x.id } as Action) }))
    case 'beds': return [...new Set(s.beds.map((b) => b.dept))].map((d) => { const xs = s.beds.filter((b) => b.dept === d), free = xs.filter((b) => b.st === 'free').length; return { x: DEPT_NAME(d), sub: l(`خالٍ ${free} من ${xs.length}`, `${free} of ${xs.length} free`), late: !free, run: go('work') } }).sort((a, b) => +b.late! - +a.late!)
    case 'devices': return s.faults.filter((f) => !f.back && (!here.startsWith('f:') || f.place === here.slice(2) || f.place === here)).map((f) => ({ x: DEVICE_NAME(f.kind), sub: l(`${f.n} متوقف منذ ${date(f.off)} · ${causeOf(f).ar}`, `${f.n} down since ${date(f.off)} · ${causeOf(f).en}`), due: f.due, late: !f.due || f.due < now, run: go('dash', { t: 'dash', door: 'dev', item: f.kind } as Action) }))
    case 'team': return teamOf(c.id).map((id) => { const k = capOf(s, id), xs = s.tx.filter((x) => holder(x) && isMine(k, x)); return { x: nameOfPerson(id), sub: l(`${titleOf(id).ar} · ${xs.length} أعمال مفتوحة`, `${titleOf(id).en} · ${xs.length} open`), late: xs.some((x) => isLateTx(x, now)), run: go('tree', { t: 'tree', tab: 'tree', at: parse(id).place } as Action) } })
    default: throw new Error(`unknown part ${k}`)
  }
}
const DEPT_NAME = (d: string): L => DEPTS[d as keyof typeof DEPTS]?.name ?? l(d, d)
const DEVICE_NAME = (k: string): L => (DEVICES as Record<string, { name: L }>)[k]?.name ?? l(k, k)

/** The parts of this leader's first page. Staff without a team have none: their desk already opens on their work. */
export function frontOf(s: State, c: Cap, now: number): Part[] {
  const post = parse(c.id).post.id, level = /^n\d+$/.test(c.place) ? nodeOf(+c.place.slice(1)).level : '', rows: FrontRow[] = c.kind === 'minister' ? MINISTER : FRONTS[`${post}@${c.place}`] ?? FRONTS[post === 'bodyhead' ? c.place : post] ?? FRONTS[`${post}.${level}`] ?? FRONTS[post === 'head' ? 'head.any' : '-'] ?? []
  const all: FrontRow[] = c.place.startsWith('b:') && c.lead && rows.length ? [...rows, ASK] : rows
  return all.filter((r) => r.from.join() !== 'units' || children(+c.place.slice(1)).length).map((r) => { const xs = r.from.flatMap((k) => source(s, c, k, now)); return { id: r.id, name: r.name, n: xs.length, late: xs.filter((x) => x.late).length, xs: [...xs].sort((a, b) => +!!b.late - +!!a.late).slice(0, 5), ...(r.tool ? { tool: r.tool } : {}) } })
}
/** Places a visit file can be prepared for, and what the platform already knows about each. */
export function visitFile(s: State, fac: string, now: number): Line[] {
  const f = facOf(s, fac)!, xs = s.tx.filter((x) => x.fac === fac), y = tally(xs, now), down = s.faults.filter((q) => !q.back && q.place === fac), says = xs.filter((x) => x.type === 'complaint' && holder(x)).length
  return [{ x: l('المعاملات', 'Requests'), sub: totals(y), late: y.late > 0, run: [] }, { x: l('أجهزة متوقفة', 'Devices down'), sub: l(String(down.reduce((a, q) => a + q.n, 0)), String(down.reduce((a, q) => a + q.n, 0))), late: down.length > 0, run: [] }, { x: l('شكاوى مفتوحة', 'Open complaints'), sub: says && says < 10 ? l('أقل من 10', 'Fewer than 10') : l(String(says), String(says)), run: [] }, { x: l('العاملون في الهيكل', 'Posts in the structure'), sub: l(String(peopleAt(`f:${fac}`).length), String(peopleAt(`f:${fac}`).length)), run: [] }, { x: l('{governorate.a}', '{Governorate}'), sub: govName(f.gov), run: [] }]
}
