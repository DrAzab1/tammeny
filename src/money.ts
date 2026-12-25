import { PRIV } from './profile/sample/sites'
import { say } from './profile/sample/say'
import { areaSum } from './areas'
import { count } from './count'
import { holder, ROLES, type ActInput, type Tx } from './flow'
import { ITEMS } from './hospital'
import { did, halt, no, tell } from './kit'
import type { Stop } from './controls'
import { dep, nodeOf } from './org'
import { facOf } from './places'
import type { Act, Line, PlanState } from './plan'
import { l, type L } from './rules'
import type { State } from './state'
import { U } from './profile/main/units'
export { seedBuys, seedMoney } from './profile/sample/money'

// One thread for public money: goal, activity, budget line, commitment, purchase, receipt, stock or device, service, indicator.
// Every link is an id on the record itself, so the chain can be walked from any end. Quantities and prices are invented.
export const DAY = 86_400_000
/** An item in the yearly purchase plan. */
export interface Buy { id: string; line: string; name: L; kind: 'stock' | 'asset'; item?: string; qty: number; price: number }
export interface Goods { kind: 'stock' | 'asset'; item?: string; name: L; qty: number }
/** A quantity of one item in one place. `who` is the visitor who carries it; without it, it is in the store. */
export interface Batch { id: string; item: string; no: string; expiry: number; place: string; qty: number; price: number; tx?: string; who?: L; ordered?: boolean; /** Stopped by the drug authority. It stays in the count and is never given. */ held?: boolean }
export interface Move { id: string; ts: number; kind: 'in' | 'give' | 'use' | 'out' | 'issue' | 'ship' | 'got'; batch: string; item: string; place: string; qty: number; act?: string; tx?: string; why?: string; pid?: string; pack?: string }
export interface Asset { id: string; name: L; qty: number; place: string; keeper: L; state: 'ok' | 'repair' | 'out'; tx: string; ts: number; /** The national device number, kept for life. */ reg?: string; line?: string; check?: number }
export interface Shift { id: string; ts: number; from: string; to: string; amount: number; why: string }
export type NodeK = 'act' | 'line' | 'tx' | 'item' | 'asset'
export interface MoneyState { buys: Buy[]; ledger: Batch[]; moves: Move[]; assets: Asset[]; shifts: Shift[]; mo: { k: NodeK; id: string } | null }
export type MoneyAction = { t: 'mo'; k: NodeK; id: string } | { t: 'lineMove'; from: string; to: string; amount: number; why: string } | { t: 'stockUse'; id: string; qty: number; why: string } | { t: 'stripSend'; id: string } | { t: 'assetSet'; id: string; state: Asset['state'] }
/** What a request for money is checked against. */
export type Fund = Pick<PlanState, 'lines' | 'acts' | 'deals'> & Pick<MoneyState, 'buys'>

// ---- The line ----
const whole = (millions: number) => Math.round(millions * 1_000_000)
/** The approvals are all given and nothing has been paid yet. A type with no approval commits at its decision. */
export function isCommitted(x: Tx): boolean {
  if (x.status === 'refused' || x.paid !== undefined || !x.amount) return false
  const v = x.steps.some((y) => y.verb === 'approve') ? 'approve' : 'decide'
  return x.steps.some((y, i) => y.verb === v && i < x.at) && !x.steps.slice(x.at).some((y) => y.verb === v)
}
export interface Amounts { approved: number; got: number; /** Signed for, and not received from the funder yet. */ due: number; committed: number; paid: number; left: number; waiting: number }
/** Approved = not yet received + committed + paid + left, all read from the line and the requests on it. */
export function amounts(f: Pick<Fund, 'deals'>, y: Line, all: Tx[]): Amounts {
  const xs = all.filter((x) => x.line === y.id && x.status !== 'refused'), add = (zs: Tx[], g: (x: Tx) => number) => zs.reduce((n, x) => n + g(x), 0)
  const approved = whole(y.amount), got = y.deal ? Math.min(approved, whole(f.deals.find((d) => d.id === y.deal)?.got ?? 0)) : approved
  const committed = add(xs.filter(isCommitted), (x) => x.amount!), paid = whole(y.spent) + add(xs, (x) => x.paid ?? 0)
  return { approved, got, due: approved - got, committed, paid, left: got - committed - paid, waiting: add(xs.filter((x) => x.paid === undefined && !isCommitted(x)), (x) => x.amount ?? 0) }
}
/** The words for money that is signed for and has not arrived. */
export const DUE_L = l('لم يُستلم بعد', 'Not yet received')
export const amountsOf = (s: Fund & { tx: Tx[] }, id: string): Amounts => amounts(s, s.lines.find((y) => y.id === id)!, s.tx)
export const total = (s: Fund & { tx: Tx[] }, k: keyof Amounts): number => s.lines.reduce((n, y) => n + amounts(s, y, s.tx)[k], 0)
export const openLines = (f: Fund): Line[] => f.lines.filter((y) => f.acts.find((a) => a.id === y.act)?.st === 'approved')
/** Requests a citizen starts do not ask the citizen for a budget line: the plan already names it. */
const LINE_FOR: Record<string, string> = { refund: 'ln18' }
export const buyLeft = (b: Buy, all: Tx[]) => b.qty - all.filter((x) => x.buy === b.id && x.status !== 'refused').reduce((n, x) => n + (x.goods?.qty ?? 0), 0)

export interface Wanted { amount?: number; line?: string; buy?: string; qty?: number; why?: string; kind?: 'stock' | 'asset'; item?: string }
/** Where the money comes from and what it buys, or the reason the request stops here. */
export function funded(f: Fund, type: string, p: Wanted, title: string, all: Tx[]): { line: string; buy?: string; why?: string; goods?: Goods } | Stop {
  const id = p.line ?? LINE_FOR[type], y = f.lines.find((x) => x.id === id), a = f.acts.find((x) => x.id === y?.act), why = p.why?.trim()
  if (!y) return no('budget', 'اختر نشاطًا معتمدًا وبندًا من بنوده', 'Choose an approved activity and one of its lines')
  if (a?.st !== 'approved') return no('inplan', 'النشاط غير معتمد في الخطة', 'The activity is not approved in the plan')
  const left = amounts(f, y, all).left
  if (p.amount! > left) return no('budget', `المتاح في البند ${count(Math.max(0, left), 'pound').ar} فقط`, `Only ${count(Math.max(0, left), 'pound').en} is left on the line`)
  if (type !== 'purchase') return { line: y.id }
  const b = f.buys.find((x) => x.id === p.buy), qty = p.qty ?? 0
  if (b && b.line !== y.id) return no('inplan', 'الصنف مدرج على بند آخر', 'The item is planned on another line')
  if (!Number.isInteger(qty) || qty < 1) return no('inplan', 'اكتب الكمية', 'Enter the quantity')
  if (b && qty > buyLeft(b, all)) return no('inplan', `المتبقي من الصنف في الخطة ${buyLeft(b, all).toLocaleString('en')}`, `${buyLeft(b, all).toLocaleString('en')} of this item remain in the plan`)
  if (b) return { line: y.id, buy: b.id, goods: { kind: b.kind, item: b.item, name: b.name, qty } }
  if (!why) return no('inplan', 'الصنف خارج خطة الشراء. اكتب السبب.', 'The item is outside the purchase plan. Write the reason.')
  return { line: y.id, why, goods: p.kind === 'stock' && p.item ? { kind: 'stock', item: p.item, name: goodName(p.item), qty } : { kind: 'asset', name: say(title), qty } }
}

// ---- The store ----
export const STRIP = 'strip', ALT = '+', SEND = 100
export const goodName = (k: string): L => (k === STRIP ? l('شرائط قياس السكر', 'Glucose test strips') : k.endsWith(ALT) ? l(`${ITEMS[k.slice(0, -1)].name.ar} (منتج بديل)`, `${ITEMS[k.slice(0, -1)].name.en} (alternative product)`) : (ITEMS[k]?.name ?? l(k, k)))
const usable = (b: Batch, place: string, item: string, now: number) => b.place === place && b.item === item && !b.who && !b.held && b.qty > 0 && b.expiry > now
export const stockOf = (s: Pick<State, 'ledger'>, place: string, item: string, now = Date.now()): number => s.ledger.filter((b) => usable(b, place, item, now)).reduce((n, b) => n + b.qty, 0)
/** What the visitors carry with them. */
export const carried = (s: Pick<State, 'ledger'>): Batch[] => s.ledger.filter((b) => b.item === STRIP && b.who)
const actOf = (s: State, tx?: string) => { const x = tx ? s.tx.find((y) => y.id === tx) : undefined; return x && s.lines.find((y) => y.id === x.line)?.act }
/** Indicators that are counted from the records follow every movement. */
const counted = (s: State, moves: Move[]): Act[] => s.acts.map((a) => { const at = moves.filter((m) => m.kind === 'give' && m.act === a.id).length; return a.auto && a.ind.at !== at ? { ...a, ind: { ...a.ind, at } } : a })
/** Takes from the batch that expires first, and records which purchase it came from. */
function take(s: State, place: string, item: string, qty: number, kind: Move['kind'], now: number, pid?: string): State {
  let need = qty, moves = s.moves
  const from = new Map<string, number>()
  for (const b of s.ledger.filter((x) => usable(x, place, item, now)).sort((a, b) => a.expiry - b.expiry)) {
    const n = Math.min(b.qty, need)
    if (n < 1) break
    from.set(b.id, n); need -= n; moves = [...moves, { id: `mv${moves.length}`, ts: now, kind, batch: b.id, item, place, qty: n, act: actOf(s, b.tx), tx: b.tx, ...(pid ? { pid } : {}) }]
  }
  return from.size ? { ...s, ledger: s.ledger.map((b) => (from.has(b.id) ? { ...b, qty: b.qty - from.get(b.id)! } : b)), moves, acts: counted(s, moves) } : s
}
/** Every medicine that has just been dispensed leaves the store, whichever screen it was dispensed from. */
export function stockTick(prev: State, next: State, a: { t: string }, now: number): State {
  if (prev.charts === next.charts || a.t === 'reset') return next
  let s = next
  for (const [pid, c] of Object.entries(next.charts)) {
    if (prev.charts[pid] === c) continue
    for (const o of c.orders) {
      const it = ITEMS[o.item]
      if (o.status !== 'done' || it?.kind !== 'med' || it.to !== 'pharm' || !prev.charts[pid]?.orders.some((y) => y.id === o.id && y.status !== 'done')) continue
      const r = next.rx[`${pid}:${o.id}`], place = r?.gave ?? r?.pharm ?? next.patients.find((p) => p.id === pid)?.fac ?? 'mal'
      s = take(s, place, r?.same ? o.item + ALT : o.item, 1, 'give', now, pid)
    }
  }
  return s
}
export const KEEPER = l('أمين المخزن', 'Storekeeper'), CUSTODY = l('مسئول العهدة بالمنشأة', 'Custodian at the facility'), PHARMACIST = l('الصيدلي', 'Pharmacist')
/** What a receipt adds: a batch in the store, or a device with a place and a custodian. */
export function received(s: State, x: Tx, p: ActInput, now: number): State | Stop {
  const g = x.goods, qty = p.qty ?? g?.qty ?? 0, place = x.fac ?? 'mal'
  if (!g) return s
  if (!Number.isInteger(qty) || qty < 1 || qty > g.qty) return no('evidence', `الكمية المستلمة من 1 إلى ${g.qty.toLocaleString('en')}`, `The quantity received is from 1 to ${g.qty.toLocaleString('en')}`)
  if (g.kind === 'asset') return { ...s, assets: [...s.assets, { id: `as-${x.id}`, name: g.name, qty, place, keeper: CUSTODY, state: 'ok', tx: x.id, ts: now }], moves: [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: 'in', batch: `as-${x.id}`, item: '', place, qty, tx: x.id }] }
  const lot = p.batch?.trim()
  if (!lot || !p.expiry) return no('evidence', 'اكتب رقم التشغيلة وتاريخ الصلاحية', 'Enter the batch number and the expiry date')
  if (p.expiry <= now) return no('evidence', 'الصنف منتهي الصلاحية، فلا يُستلم', 'The item has expired and is not received')
  const id = `bt-${x.id}`
  return { ...s, ledger: [...s.ledger, { id, item: g.item!, no: lot, expiry: p.expiry, place, qty, price: Math.round((100 * x.amount!) / g.qty) / 100, tx: x.id }], moves: [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: 'in', batch: id, item: g.item!, place, qty, tx: x.id }] }
}

// ---- What a service costs ----
export interface Cost { used: number; n: number; each: number }
/** Money used by the activity over the services recorded. Null when either one is missing. */
export function costOf(s: State, act: string): Cost | null {
  const a = s.acts.find((y) => y.id === act), gives = s.moves.filter((m) => m.kind === 'give' && m.act === act)
  const n = a?.auto ? gives.length : act === 'ac1' ? areaSum(s, 'seen') : 0
  const used = a?.auto ? gives.reduce((k, m) => k + m.qty * (s.ledger.find((b) => b.id === m.batch)?.price ?? 0), 0) : s.lines.filter((y) => y.act === act).reduce((k, y) => k + amounts(s, y, s.tx).paid, 0)
  return n && used ? { used, n, each: Math.round(used / n) } : null
}

// ---- Where did the money go? ----
export interface Row { k?: NodeK; id?: string; name: L; sub?: L }
export interface Link { id: 'goal' | 'act' | 'line' | 'commit' | 'buy' | 'receipt' | 'stock' | 'service' | 'ind'; name: L; rows: Row[]; miss?: L; note?: L }
/** Places that hold stock and are not on the list of public facilities. */
export const spot = (id: string): L => (id === 'depot' ? l('المخزن الموحد', 'Unified store') : id === 'maker' ? l('المنتج', 'The maker') : (PRIV.find((p) => p.id === id)?.name ?? l(id, id)))
const uniq = <X>(xs: X[]) => [...new Set(xs)]
const egp = (n: number): L => count(n, 'pound'), placeName = (s: State, id: string): L => facOf(s, id)?.name ?? spot(id)
/** Walks from any record to both ends. A link with nothing recorded says whose work is missing. */
export function chain(s: State, k: NodeK, id: string): Link[] {
  const some = <X extends { tx?: string }>(xs: X[], t: Tx[]) => xs.filter((x) => t.some((y) => y.id === x.tx))
  const asset = s.assets.find((x) => x.id === id), mineB = k === 'item' ? s.ledger.filter((b) => b.item === id) : []
  const planned = k === 'item' ? s.buys.filter((b) => b.item === id).map((b) => b.line) : []
  const txs = s.tx.filter((x) => (k === 'tx' ? x.id === id : k === 'line' ? x.line === id : k === 'act' ? s.lines.some((y) => y.act === id && y.id === x.line) : k === 'asset' ? x.id === asset?.tx : x.goods?.item === id) && x.status !== 'refused')
  const lines = s.lines.filter((y) => (k === 'line' ? y.id === id : k === 'act' ? y.act === id : txs.some((x) => x.line === y.id) || planned.includes(y.id)))
  const acts = s.acts.filter((a) => lines.some((y) => y.act === a.id) || (k === 'act' && a.id === id)), goals = uniq(acts.map((a) => s.subs.find((u) => u.id === a.sub)?.goal)).flatMap((g) => s.goals.filter((x) => x.id === g))
  const batches = k === 'item' ? mineB : some(s.ledger, txs), devices = k === 'asset' && asset ? [asset] : some(s.assets, txs), old = batches.filter((b) => !b.tx && b.qty > 0), before = lines.filter((y) => y.spent > 0)
  const agreed = txs.filter((x) => isCommitted(x) || x.paid !== undefined), bought = txs.filter((x) => { const i = x.steps.findIndex((y) => y.role === 'buy'); return x.status === 'done' || (i >= 0 && x.at > i) }), ins = s.moves.filter((m) => m.kind === 'in' && txs.some((x) => x.id === m.tx))
  const got = txs.filter((x) => { const i = x.steps.findIndex((y) => y.verb === 'receive'); return i >= 0 && (x.status === 'done' || x.at > i) }), stay = (xs: Tx[]) => { const x = xs.find((y) => holder(y)); return x ? ROLES[holder(x)!] : null }
  const outs = s.moves.filter((m) => (m.kind === 'give' || m.kind === 'use') && batches.some((b) => b.id === m.batch)), goods = !txs.length || txs.some((x) => x.goods) || batches.length > 0
  const places = uniq(outs.map((m) => m.place)), txRow = (x: Tx, sub: L): Row => ({ k: 'tx', id: x.id, name: x.goods?.name ?? say(x.title), sub })
  const out: Link[] = [
    { id: 'goal', name: l('الهدف', 'Goal'), rows: goals.map((g) => ({ name: g.name })), miss: goals.length ? undefined : dep(U.plan) },
    { id: 'act', name: l('النشاط', 'Activity'), rows: acts.map((a) => ({ k: 'act', id: a.id, name: a.name, sub: nodeOf(a.owner).name })), miss: acts.length ? undefined : dep(U.plan) },
    { id: 'line', name: l('بند الموازنة', 'Budget line'), rows: lines.map((y) => { const m = amounts(s, y, s.tx); return { k: 'line', id: y.id, name: y.chapter, sub: l(`معتمد ${egp(m.approved).ar}، والمتاح ${egp(m.left).ar}`, `Approved ${egp(m.approved).en}, left ${egp(m.left).en}`) } }), miss: lines.length ? undefined : dep(U.budget) },
    { id: 'commit', name: l('الارتباط', 'Commitment'), rows: agreed.map((x) => txRow(x, x.paid !== undefined ? l(`دُفع ${egp(x.paid).ar}`, `Paid ${egp(x.paid).en}`) : l(`مرتبط به ${egp(x.amount!).ar}`, `Committed ${egp(x.amount!).en}`))), miss: agreed.length ? undefined : (stay(txs) ?? dep(U.budget)) },
    { id: 'buy', name: l('الشراء', 'Purchase'), rows: bought.map((x) => txRow(x, l(`${x.no}${x.vendor ? ` · ${x.vendor}` : ''}`, `${x.no}${x.vendor ? ` · ${say(x.vendor).en}` : ''}`))), miss: old.length || before.length ? dep(U.contracts) : bought.length ? undefined : (stay(txs) ?? dep(U.contracts)), note: before.length ? l(`صُرف ${egp(before.reduce((n, y) => n + whole(y.spent), 0)).ar} دون ربط بشراء`, `${egp(before.reduce((n, y) => n + whole(y.spent), 0)).en} spent with no linked purchase`) : old.length ? l('رصيد سابق دون شراء مسجل', 'Earlier stock with no recorded purchase') : undefined },
    { id: 'receipt', name: l('الاستلام', 'Receipt'), rows: goods ? ins.map((m) => { const x = s.tx.find((y) => y.id === m.tx)!; return txRow(x, l(`${m.qty.toLocaleString('en')} في ${placeName(s, m.place).ar}`, `${m.qty.toLocaleString('en')} at ${placeName(s, m.place).en}`)) }) : got.map((x) => txRow(x, l('استلام موثّق', 'Receipt recorded'))), miss: (goods ? ins : got).length ? undefined : KEEPER },
  ]
  if (goods) out.push(
    { id: 'stock', name: l('المخزون أو الجهاز', 'Stock or device'), rows: [...uniq(batches.map((b) => `${b.item}|${b.place}`)).map((q): Row => { const [item, place] = q.split('|'), n = batches.filter((b) => b.item === item && b.place === place).reduce((z, b) => z + b.qty, 0); return { k: 'item', id: item, name: goodName(item), sub: l(`${n.toLocaleString('en')} في ${placeName(s, place).ar}`, `${n.toLocaleString('en')} at ${placeName(s, place).en}`) } }), ...devices.map((x): Row => ({ k: 'asset', id: x.id, name: x.name, sub: l(`${x.qty.toLocaleString('en')} في ${placeName(s, x.place).ar}`, `${x.qty.toLocaleString('en')} at ${placeName(s, x.place).en}`) }))], miss: batches.length || devices.length ? undefined : KEEPER },
    { id: 'service', name: l('الخدمة المقدمة', 'Service given'), rows: [...places.map((q): Row => { const n = outs.filter((m) => m.place === q).length; return { name: l(`صُرف ${count(n, 'time').ar}`, `Dispensed ${count(n, 'time').en}`), sub: placeName(s, q) } }), ...devices.filter((x) => x.state === 'ok').map((x): Row => ({ name: l('يعمل في مكانه', 'Working in place'), sub: placeName(s, x.place) }))], miss: outs.length || devices.some((x) => x.state === 'ok') ? undefined : devices.length ? CUSTODY : PHARMACIST },
  )
  out.push({ id: 'ind', name: l('المؤشر', 'Indicator'), rows: acts.map((a) => ({ k: 'act', id: a.id, name: a.ind.name, sub: l(`الآن ${a.ind.at.toLocaleString('en')} من ${a.ind.target.toLocaleString('en')}`, `Now ${a.ind.at.toLocaleString('en')} of ${a.ind.target.toLocaleString('en')}`) })), miss: acts.length ? undefined : dep(U.follow) })
  return out
}

// ---- Actions ----
export function money(s: State, a: { t: string }, now: number): State | null {
  const x = a as MoneyAction
  switch (x.t) {
    case 'mo': return { ...s, mo: { k: x.k, id: x.id }, stop: null }
    case 'lineMove': {
      const from = s.lines.find((y) => y.id === x.from), to = s.lines.find((y) => y.id === x.to), why = x.why.trim(), who = dep(U.budget), stop = (r: Stop) => halt(s, now, who, r)
      if (!from || !to || from.id === to.id) return stop(no('budget', 'اختر بندين مختلفين', 'Choose two different lines'))
      if (!why) return stop(no('reason', 'اكتب سبب النقل', 'Write the reason for the move'))
      if (from.deal || to.deal) return stop(no('purpose', 'مال الاتفاقية لا يُنقل إلى بند آخر', 'Agreement money does not move to another line'))
      if (from.chapter.en !== to.chapter.en) return stop(no('budget', 'النقل بين الأبواب لا يتم من هنا', 'Money does not move between chapters here'))
      const left = amounts(s, from, s.tx).left
      if (!Number.isFinite(x.amount) || x.amount <= 0 || x.amount > left) return stop(no('budget', `المتاح للنقل ${count(Math.max(0, left), 'pound').ar}`, `${count(Math.max(0, left), 'pound').en} can be moved`))
      const m = x.amount / 1_000_000, sum = (n: number) => Math.round(n * 1_000_000) / 1_000_000, name = (y: Line) => s.acts.find((z) => z.id === y.act)!.name
      return did(s, now, who, `نقل ${egp(x.amount).ar} من بند "${name(from).ar}" إلى بند "${name(to).ar}": ${why}`, `${egp(x.amount).en} moved from "${name(from).en}" to "${name(to).en}": ${why}`, { lines: s.lines.map((y) => (y.id === from.id ? { ...y, amount: sum(y.amount - m) } : y.id === to.id ? { ...y, amount: sum(y.amount + m) } : y)), shifts: [...s.shifts, { id: `sh${s.seq}`, ts: now, from: from.id, to: to.id, amount: x.amount, why }] })
    }
    case 'stockUse': {
      const b = s.ledger.find((y) => y.id === x.id), why = x.why.trim(), old = !!b && b.expiry <= now
      if (!b) return s
      if (!why) return halt(s, now, KEEPER, no('reason', 'اكتب سبب الصرف من المخزن', 'Write why it leaves the store'))
      if (!Number.isInteger(x.qty) || x.qty < 1 || x.qty > b.qty) return halt(s, now, KEEPER, no('evidence', `الرصيد ${b.qty.toLocaleString('en')} فقط`, `Only ${b.qty.toLocaleString('en')} in stock`))
      const moves = [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: old ? 'out' as const : 'use' as const, batch: b.id, item: b.item, place: b.place, qty: x.qty, act: actOf(s, b.tx), tx: b.tx, why }]
      return did(s, now, KEEPER, `${old ? 'إعدام' : 'صرف'} ${x.qty} من ${goodName(b.item).ar}: ${why}`, `${x.qty} of ${goodName(b.item).en} ${old ? 'destroyed' : 'used'}: ${why}`, { ledger: s.ledger.map((y) => (y.id === b.id ? { ...y, qty: y.qty - x.qty } : y)), moves })
    }
    case 'stripSend': {
      const v = s.ledger.find((y) => y.id === x.id)
      if (!v?.who || !v.ordered) return s
      if (stockOf(s, v.place, STRIP, now) < SEND) return tell(s, 'yellow', 'رصيد المخزن لا يكفي. ابدأ طلب شراء.', 'The store does not have enough. Start a purchase.')
      const n = take(s, v.place, STRIP, SEND, 'issue', now)
      return did(n, now, KEEPER, `تسليم ${SEND} شريط إلى ${v.who.ar}`, `${SEND} strips handed to ${v.who.en}`, { ledger: n.ledger.map((y) => (y.id === v.id ? { ...y, qty: y.qty + SEND, ordered: false } : y)) })
    }
    case 'assetSet': {
      const z = s.assets.find((y) => y.id === x.id), T = { ok: l('يعمل', 'working'), repair: l('في الصيانة', 'in repair'), out: l('خارج الخدمة', 'out of service') }
      return z ? did(s, now, CUSTODY, `${z.name.ar}: ${T[x.state].ar}`, `${z.name.en}: ${T[x.state].en}`, { assets: s.assets.map((y) => (y.id === z.id ? { ...y, state: x.state } : y)) }) : s
    }
    default: return null
  }
}

// ---- Sample data ----
export const PLACES = ['mal', 'min', 'dei', 'tun', 'ash', 'del', 'pss', 'psu', 'a', 'b', 'c', 'ax1', 'ax2'], MEDS = () => Object.entries(ITEMS).filter(([, x]) => x.kind === 'med' && x.to === 'pharm').map(([k]) => k)
export const LOW: Record<string, number> = { 'psu:metformin': 0, 'tun:metformin': 0, 'tun:losartan': 3, 'ash:losartan': 0 }, PRICE: Record<string, number> = { metformin: 40, losartan: 55, amlodipine: 35, insulin: 95 }
/** Medicines with an approved product from another maker. An example list: a drug committee sets the real one. */
export const SAME = ['losartan', 'metformin', 'amox', 'aspirin', 'para']