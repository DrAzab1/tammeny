import { capNow, type Cap } from './accounts'
import type { Stop } from './controls'
import { type ActInput, type StartInput, type Tx } from './flow'
import { ITEMS } from './hospital'
import { DAY, did, halt, no, swap, tell } from './kit'
import { goodName, stockOf, type Batch, type Move } from './money'
import { nameOfPerson } from './people'
import { siteOfTx } from './facility'
import { mayWork, pracOf } from './practice'
import { NEED_GAP, SHOW_FROM } from './profile/main/track'
import { l, type L } from './rules'
import type { State } from './state'
export { seedTrack } from './profile/sample/track'

// One number for each pack, above the batch number. The stock ledger stays the only count: a pack is a unit of a batch,
// and its movement is the ledger's own movement. A device keeps one number from its purchase to its end.
export interface Box { id: string; lot: string; item: string; batch: string; st: 'in' | 'way' | 'given' | 'out'; pid?: string }
export interface Product { item: string; no: string; price: number; from?: number }
export interface Ship { id: string; item: string; lot: string; expiry: number; price: number; qty: number; from: string; to: string; ts: number; cold: boolean; boxes: string[]; got?: { ts: number; qty: number; temp?: number; note?: string } }
export interface Flag { id: string; ts: number; pack: string; place: string; k: 'two' | 'twice' | 'off' | 'held' | 'old' | 'none' }
export interface Dev { no: string; name: L; place: string; kind?: string; n?: number; asset?: string; rows: { ts: number; k: 'buy' | 'got' | 'fault' | 'fix' | 'move' | 'scrap'; at: string; note?: L; tx?: string }[] }
export interface TrackState { boxes: Box[]; products: Product[]; ships: Ship[]; flags: Flag[]; lots: { lot: string; ts: number; tx: string }[]; told: string[]; devs: Dev[] }
export type TrackAction = { t: 'packGive'; pack: string; pid: string } | { t: 'shipNew'; batch: string; qty: number; to: string } | { t: 'shipGot'; id: string; qty: number; temp?: number; note?: string } | { t: 'lotTell'; lot: string } | { t: 'devMove'; no: string; to: string; why: string }

export const DEPOT = 'depot', FLAG: Record<Flag['k'], L> = { two: l('ظهرت في مكان آخر', 'Seen in another place'), twice: l('صُرفت من قبل', 'Dispensed before'), off: l('خارج مسارها', 'Off its path'), held: l('تشغيلة موقوفة', 'Stopped batch'), old: l('منتهية الصلاحية', 'Expired'), none: l('رقم غير معروف', 'Unknown number') }
export const DEV_ROW: Record<Dev['rows'][number]['k'], L> = { buy: l('شراء', 'Purchase'), got: l('استلام وتشغيل', 'Received and running'), fault: l('عطل', 'Fault'), fix: l('إصلاح', 'Repair'), move: l('نقل', 'Moved'), scrap: l('تكهين', 'Written off') }
/** Whether packs of this product must carry a number today. */
export const tracked = (s: Pick<State, 'products'>, item: string, now: number) => { const p = s.products.find((x) => x.item === item); return !!p?.from && p.from <= now }
export const registered = (s: Pick<State, 'products'>, item: string) => ITEMS[item]?.kind !== 'med' || s.products.some((x) => x.item === item)
export const lotStopped = (s: State, lot: string) => s.lots.some((x) => x.lot === lot)
const batchOf = (s: State, b: Box): Batch | undefined => s.ledger.find((x) => x.id === b.batch)
const cold = (item: string) => item === 'insulin'

/** What anyone may learn from the number on the box. */
export function checkPack(s: State, no0: string, now: number): { ok: boolean; x: L; item?: L } {
  const b = s.boxes.find((x) => x.id === no0.trim().toUpperCase()), at = b && batchOf(s, b)
  if (!b || !at) return { ok: false, x: l('رقم غير مسجل. راجع الصيدلي.', 'This number is not registered. Ask the pharmacist.') }
  const item = goodName(b.item)
  if (lotStopped(s, b.lot)) return { ok: false, item, x: l('التشغيلة موقوفة. لا تستخدمها وراجع منشأتك.', 'This batch is stopped. Do not use it, and contact your facility.') }
  if (at.expiry <= now) return { ok: false, item, x: l('منتهية الصلاحية', 'Expired') }
  if (b.st === 'out') return { ok: false, item, x: l('خرجت من التداول', 'Out of circulation') }
  return { ok: true, item, x: b.st === 'given' ? l('سليمة، وصُرفت مرة واحدة', 'Sound, and dispensed once') : l('سليمة، ولم تُصرف بعد', 'Sound, and not dispensed yet') }
}
/** Packs of one batch wherever they are. Totals for the drug authority, with no patient in them. */
export function lotAt(s: State, lot: string) {
  const ids = s.ledger.filter((b) => b.no === lot), gave = s.moves.filter((m) => m.kind === 'give' && ids.some((b) => b.id === m.batch))
  return { places: [...new Set(ids.map((b) => b.place))].map((p) => ({ place: p, left: ids.filter((b) => b.place === p).reduce((n, b) => n + b.qty, 0), gave: gave.filter((m) => m.place === p).reduce((n, m) => n + m.qty, 0) })), left: ids.reduce((n, b) => n + b.qty, 0), gave: gave.reduce((n, m) => n + m.qty, 0) }
}
/** The patients who took it, for the pharmacist of the facility that gave it and for nobody else. */
export function takers(s: State, c: Cap | null, lot: string): string[] {
  if (c?.kind !== 'pharm' || !c.place.startsWith('f:')) return []
  const at = c.place.slice(2), ids = s.ledger.filter((b) => b.no === lot && b.place === at).map((b) => b.id)
  return [...new Set(s.moves.filter((m) => m.kind === 'give' && m.pid && ids.includes(m.batch)).map((m) => m.pid!))]
}
/** Missing everywhere, or only badly spread? Read from the balances before anything is bought. */
export function shortOf(s: State, item: string, now: number): { kind: 'real' | 'spread'; from?: string; have: number } {
  const xs = [...new Set(s.ledger.filter((b) => b.item === item && !b.who).map((b) => b.place))].map((p) => [p, stockOf(s, p, item, now)] as const).sort((a, b) => b[1] - a[1])
  return xs[0]?.[1] > SHOW_FROM ? { kind: 'spread', from: xs[0][0], have: xs[0][1] } : { kind: 'real', have: xs[0]?.[1] ?? 0 }
}
export const usedOf = (s: State, item: string, now: number) => s.moves.filter((m) => m.item === item && (m.kind === 'give' || m.kind === 'use') && m.ts > now - 365 * DAY).reduce((n, m) => n + m.qty, 0)
export const devOf = (s: State, id: string) => s.devs.find((x) => x.no === id)
export const devEnded = (x: Dev) => x.rows.some((r) => r.k === 'scrap')
export const hereOf = (c: Cap | null): string | null => (!c ? null : c.place === 'b:proc' ? DEPOT : /^[fp]:/.test(c.place) ? c.place.slice(2) : null)

/** What a document or a balance must show before a step is taken. */
export function trackStop(s: State, x: Tx, _c: Cap | null, p: ActInput, now: number): Stop | null {
  const st = x.steps[x.at], d = { ...x.data, ...p.data }
  if (x.status !== 'open' || !st) return null
  if (x.type === 'recall' && x.at === 0 && !s.ledger.some((b) => b.no === d.lot)) return no('evidence', 'اكتب رقم تشغيلة موجودة في السجل', 'Write a batch number that is in the ledger')
  if (x.type === 'shortage' && st.verb === 'act' && x.data?.item && shortOf(s, String(x.data.item), now).kind === 'real' && !p.note?.trim()) return no('reason', 'النقص حقيقي: اكتب خطة التوريد', 'A real shortage: write the supply plan')
  if (x.type === 'expback' && x.data?.qty !== undefined && Number(p.data?.qty) !== Number(x.data.qty)) return no('pack', `الكمية لا تطابق المسلَّم: ${x.data.qty}`, `The quantity does not match what was handed over: ${x.data.qty}`)
  if (x.type === 'grantkind' && x.at === 1) {
    if (!String(p.data?.regno ?? '').trim()) return no('evidence', 'اكتب رقم تسجيل الصنف', 'Write the registration number')
    if (!p.data?.until || Date.parse(String(p.data.until)) <= now) return no('evidence', 'الصلاحية منتهية أو غير مكتوبة', 'The expiry date has passed or is missing')
  }
  if (x.type === 'need' && x.at === 0 && x.data?.item && !p.note?.trim()) {
    const used = usedOf(s, String(x.data.item), now), want = Number(x.data.qty ?? 0)
    if (Math.abs(want - used) > used * NEED_GAP) return no('reason', `الاستهلاك الفعلي ${used}. اشرح الفرق.`, `Actual use is ${used}. Explain the difference.`)
  }
  if (x.type === 'necessity' && st.verb === 'attach' && (!p.file || !p.note?.trim() || !d.until)) return no('necessity', 'أرفق موافقة مجلس الوزراء، والسبب، ومدة الضرورة', 'Attach the Cabinet approval, the reason and the period')
  if (x.type === 'purchase' && x.data?.via === 'out' && ['buy', 'pay'].includes(st.role)) {
    const doc = s.tx.find((y) => y.type === 'necessity' && y.status === 'done' && y.id === d.doc)
    if (!doc || !(Date.parse(String(doc.data?.until)) > now)) return no('necessity', 'لا أمر شراء خارج الشراء الموحد قبل سند الضرورة', 'No order outside unified procurement before the necessity document')
  }
  if (x.type === 'pharmlic' && st.verb === 'decide' && siteOfTx(x)) { const w = pracOf(s, String(d.who ?? '')); if (!w || w.job !== 'pharm' || !mayWork(w, now)) return no('licvalid', 'يلزم صيدلي مسئول بترخيص سارٍ', 'A responsible pharmacist with a valid licence is needed') }
  return null
}
export function trackStart(s: State, type: string, p: StartInput, now: number): Stop | null {
  if (type === 'expback' && s.acct) { const b = s.ledger.find((x) => x.id === p.data?.batch); if (!b || b.expiry > now || b.qty < 1) return no('evidence', 'اختر تشغيلة منتهية الصلاحية', 'Choose an expired batch') }
  if (type === 'scrap' && p.on?.startsWith('dev:')) { const x = devOf(s, p.on.slice(4)); if (!x || devEnded(x)) return no('dup', 'الجهاز مكهّن من قبل', 'This device is already written off') }
  return null
}
/** No unregistered medicine is ordered, unless the doctor writes why. */
export const orderStop = (s: State, a: { t: string; item?: string; why?: string }): Stop | null => (a.t === 'order' && a.item && ITEMS[a.item] && !registered(s, a.item) && !a.why?.trim() ? no('pack', 'مستحضر غير مسجل: اكتب سبب الاستثناء', 'Not a registered product: write the reason for the exception') : null)

const newBoxes = (s: State, b: Batch): Box[] => { const from = s.boxes.filter((x) => x.lot === b.no).length; return Array.from({ length: Math.min(b.qty, 400) }, (_, i) => ({ id: `P-${b.no}-${String(from + i + 1).padStart(3, '0')}`, lot: b.no, item: b.item, batch: b.id, st: 'in' as const })) }
const ship = (s: State, b: Batch, qty: number, to: string, now: number): State => {
  const boxes = s.boxes.filter((x) => x.batch === b.id && x.st === 'in').slice(0, qty).map((x) => x.id), id = `sh-${s.ships.length + 1}`
  return { ...s, ledger: s.ledger.map((y) => (y.id === b.id ? { ...y, qty: y.qty - qty } : y)), boxes: s.boxes.map((y) => (boxes.includes(y.id) ? { ...y, st: 'way' as const } : y)), moves: [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: 'ship', batch: b.id, item: b.item, place: b.place, qty }], ships: [...s.ships, { id, item: b.item, lot: b.no, expiry: b.expiry, price: b.price, qty, from: b.place, to, ts: now, cold: cold(b.item), boxes }] }
}
/** Packs and device numbers follow the ledger, whichever screen moved it. */
export function trackTick(prev: State, next: State, now: number): State {
  let s = next
  if (next.ledger !== prev.ledger) for (const b of next.ledger) if (!prev.ledger.some((y) => y.id === b.id) && !b.who && tracked(s, b.item, now) && !s.boxes.some((x) => x.batch === b.id)) s = { ...s, boxes: [...s.boxes, ...newBoxes(s, b)] }
  if (next.moves !== prev.moves) for (const m of next.moves.slice(prev.moves.length)) {
    if (!['give', 'use', 'out'].includes(m.kind) || m.pack) continue
    const xs = s.boxes.filter((x) => x.batch === m.batch && x.st === 'in').slice(0, m.qty).map((x) => x.id), pid = m.pid
    if (xs.length) s = { ...s, boxes: s.boxes.map((x) => (xs.includes(x.id) ? { ...x, st: m.kind === 'give' ? 'given' as const : 'out' as const, ...(pid ? { pid } : {}) } : x)), moves: s.moves.map((y) => (y.id === m.id ? { ...y, pack: xs[0] } : y)) }
  }
  if (next.assets !== prev.assets) for (const a of next.assets) if (!prev.assets.some((y) => y.id === a.id)) {
    const tx = s.tx.find((y) => y.id === a.tx), from = s.devs.length
    s = { ...s, devs: [...s.devs, ...Array.from({ length: Math.min(a.qty, 200) }, (_, i): Dev => ({ no: `DN-${String(70001 + from + i)}`, name: a.name, place: a.place, asset: a.id, rows: [{ ts: tx?.ts ?? now, k: 'buy', at: a.place, tx: a.tx }, { ts: now, k: 'got', at: a.place, tx: a.tx }] }))] }
  }
  if (next.faults !== prev.faults) for (const f of next.faults) {
    const old = prev.faults.find((y) => y.id === f.id), x = s.devs.find((y) => y.kind === f.kind && y.n === f.n && y.place === f.place)
    if (x && f.back && !old?.back) s = { ...s, devs: s.devs.map((y) => (y === x ? { ...y, rows: [...y.rows, { ts: now, k: 'fix', at: f.place }] } : y)) }
  }
  if (next.tx === prev.tx) return s
  for (const x of next.tx) {
    const old = prev.tx.find((y) => y.id === x.id), lot = String(x.data?.lot ?? '')
    if (!old || old === x) continue
    // The stop works from the decision itself, in every place that holds the batch.
    if (x.type === 'recall' && old.at === 0 && x.at === 1 && lot) s = { ...s, lots: [...s.lots, { lot, ts: now, tx: x.id }], ledger: s.ledger.map((b) => (b.no === lot ? { ...b, held: true } : b)) }
    if (x.type === 'shortage' && old.steps[old.at].verb === 'act' && x.at > old.at && x.data?.item && x.fac) { const w = shortOf(s, String(x.data.item), now), b = s.ledger.find((y) => y.place === w.from && y.item === x.data!.item && !y.who && !y.held && y.expiry > now && y.qty > 1); if (w.kind === 'spread' && b && b.place !== x.fac) s = ship(s, b, Math.min(b.qty - 1, Math.ceil(b.qty / 2)), x.fac, now) }
    const dev = x.on?.startsWith('dev:') ? x.on.slice(4) : null
    if (dev && old.at === 0 && x.at === 1 && ['devfix', 'repair'].includes(x.type)) s = { ...s, devs: s.devs.map((y) => (y.no === dev ? { ...y, rows: [...y.rows, { ts: now, k: 'fault', at: y.place, tx: x.id }] } : y)) }
    if (x.status !== 'done' || old.status === 'done') continue
    if (dev) s = { ...s, devs: s.devs.map((y) => (y.no === dev ? { ...y, rows: [...y.rows, { ts: now, k: x.type === 'scrap' ? 'scrap' : 'fix', at: y.place, tx: x.id }] } : y)) }
    if (x.type === 'expback') { const b = s.ledger.find((y) => y.id === x.data?.batch); if (b) s = { ...s, ledger: s.ledger.map((y) => (y.id === b.id ? { ...y, qty: 0 } : y)), moves: [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: 'out', batch: b.id, item: b.item, place: b.place, qty: b.qty, why: x.no }], boxes: s.boxes.map((y) => (y.batch === b.id && y.st === 'in' ? { ...y, st: 'out' as const } : y)) } }
    if (x.type === 'drugreg' && x.data?.item && !registered(s, String(x.data.item))) s = { ...s, products: [...s.products, { item: String(x.data.item), no: `REG-${3000 + s.products.length}`, price: Number(x.data.price ?? 0) }] }
    if (x.type === 'trackreg' && x.data?.item) s = { ...s, products: s.products.map((y) => (y.item === x.data!.item ? { ...y, from: x.data!.until ? Date.parse(String(x.data!.until)) : now } : y)) }
  }
  return s
}
export function track(s: State, a: { t: string }, now: number): State | null {
  const x = a as TrackAction, c = capNow(s), here = hereOf(c), who = c && !c.pid ? nameOfPerson(c.id) : l('الصيدلي', 'Pharmacist'), stop = (r: Stop) => halt(s, now, who, r), other = () => stop(no('access', 'هذه الخطوة في المكان الذي يحوز الصنف', 'This step belongs to the place that holds the item'))
  switch (x.t) {
    case 'packGive': {
      const b = s.boxes.find((y) => y.id === x.pack.trim().toUpperCase()), at = b && batchOf(s, b), pl = here ?? at?.place ?? 'mal', bad = (k: Flag['k']) => { const r = stop(no('pack', FLAG[k].ar, FLAG[k].en)); return { ...r, flags: [...r.flags, { id: `fl${r.flags.length + 1}`, ts: now, pack: x.pack.trim().toUpperCase(), place: pl, k }] } }
      if (!b || !at) return bad('none')
      if (lotStopped(s, b.lot) || at.held) return bad('held')
      if (b.st === 'given') return bad('twice')
      if (at.expiry <= now) return bad('old')
      if (at.place !== pl) return bad('two')
      if (b.st !== 'in') return bad('off')
      if (!s.patients.some((p) => p.id === x.pid)) return stop(no('checklist', 'اختر المريض', 'Choose the patient'))
      const m: Move = { id: `mv${s.moves.length}`, ts: now, kind: 'give', batch: at.id, item: b.item, place: pl, qty: 1, pid: x.pid, pack: b.id, tx: at.tx }
      return tell(did(s, now, who, `صرف عبوة ${b.id}`, `Pack ${b.id} dispensed`, { boxes: swap(s.boxes, b.id, { st: 'given', pid: x.pid }), moves: [...s.moves, m], ledger: s.ledger.map((y) => (y.id === at.id ? { ...y, qty: y.qty - 1 } : y)) }), 'green', 'صُرفت العبوة', 'The pack was dispensed')
    }
    case 'shipNew': {
      const b = s.ledger.find((y) => y.id === x.batch)
      if (!b || (here && b.place !== here)) return other()
      if (b.held || b.expiry <= now) return stop(no('pack', 'تشغيلة موقوفة أو منتهية', 'A stopped or expired batch'))
      if (!Number.isInteger(x.qty) || x.qty < 1 || x.qty > b.qty) return stop(no('evidence', `الرصيد ${b.qty} فقط`, `Only ${b.qty} in stock`))
      if (x.to === b.place) return stop(no('dup', 'اختر مكانًا آخر', 'Choose another place'))
      const r = ship(s, b, x.qty, x.to, now)
      return did(r, now, who, `شحن ${x.qty} من ${goodName(b.item).ar}`, `${x.qty} of ${goodName(b.item).en} shipped`, {})
    }
    case 'shipGot': {
      const y = s.ships.find((z) => z.id === x.id), note = x.note?.trim()
      if (!y || y.got) return s
      if (here && here !== y.to) return other()
      if (y.cold && x.temp === undefined) return stop(no('evidence', 'سجّل حرارة الشحنة عند الاستلام', 'Record the temperature on arrival'))
      if (!Number.isInteger(x.qty) || x.qty < 1 || x.qty > y.qty) return stop(no('evidence', `المشحون ${y.qty}`, `${y.qty} were shipped`))
      if (x.qty !== y.qty && !note) return stop(no('pack', `المستلم لا يطابق المشحون: ${y.qty}. اكتب السبب.`, `Received does not match shipped: ${y.qty}. Write the reason.`))
      const id = `bt-${y.id}`, hot = y.cold && (x.temp! < 2 || x.temp! > 8), held = lotStopped(s, y.lot) || hot, in_ = y.boxes.slice(0, x.qty), lost = y.boxes.slice(x.qty)
      const r = did(s, now, who, `استلام ${x.qty} من ${goodName(y.item).ar}${note ? ` · ${note}` : ''}`, `${x.qty} of ${goodName(y.item).en} received${note ? ` · ${note}` : ''}`, { ships: swap(s.ships, y.id, { got: { ts: now, qty: x.qty, ...(x.temp === undefined ? {} : { temp: x.temp }), ...(note ? { note } : {}) } }), ledger: [...s.ledger, { id, item: y.item, no: y.lot, expiry: y.expiry, place: y.to, qty: x.qty, price: y.price, ...(held ? { held: true } : {}) }], moves: [...s.moves, { id: `mv${s.moves.length}`, ts: now, kind: 'got', batch: id, item: y.item, place: y.to, qty: x.qty }], boxes: s.boxes.map((b) => (in_.includes(b.id) ? { ...b, batch: id, st: 'in' as const } : lost.includes(b.id) ? { ...b, st: 'out' as const } : b)) })
      return hot ? tell(r, 'red', 'الحرارة خارج المدى، فعُزلت الشحنة', 'Temperature out of range, so the shipment is isolated') : r
    }
    case 'lotTell': {
      const xs = takers(s, c, x.lot), k = `${here}:${x.lot}`
      if (!lotStopped(s, x.lot) || !here) return other()
      if (s.told.includes(k)) return stop(no('dup', 'أُبلغ مرضى المنشأة من قبل', 'The facility’s patients were already told'))
      const item = goodName(s.ledger.find((b) => b.no === x.lot)!.item)
      return did(s, now, who, `إبلاغ مرضى المنشأة بالتشغيلة ${x.lot}`, `Patients told about batch ${x.lot}`, { told: [...s.told, k], msgs: [...s.msgs, ...xs.map((pid) => ({ id: `lot-${x.lot}-${pid}`, pid, kind: 'sms' as const, ts: now, text: l(`أوقفنا تشغيلة ${x.lot} من ${item.ar}. راجع الصيدلية لاستبدال العبوة.`, `Batch ${x.lot} of ${item.en} is stopped. Visit the pharmacy to replace the pack.`) }))] })
    }
    case 'devMove': {
      const y = devOf(s, x.no), why = x.why.trim()
      if (!y || devEnded(y)) return s
      if (!why) return stop(no('reason', 'اكتب سبب النقل', 'Write why it moves'))
      return did(s, now, who, `نقل الجهاز ${y.no}`, `Device ${y.no} moved`, { devs: s.devs.map((z) => (z === y ? { ...z, place: x.to, rows: [...z.rows, { ts: now, k: 'move', at: x.to, note: l(why, why) }] } : z)) })
    }
    default: return null
  }
}
