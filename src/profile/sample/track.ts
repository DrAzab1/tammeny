import type { Box, Dev, Product, Ship, TrackState } from '../../track'
import { ITEMS } from '../../hospital'
import type { MoneyState } from '../../money'
import { l } from '../../rules'

// Invented products, packs and devices. The batch L-777 is the one a story or a visitor can stop.
const DAY = 86_400_000
export function seedTrack(now: number, m: MoneyState): TrackState {
  const TRACKED = ['amox', 'insulin'], meds = Object.keys(ITEMS).filter((k) => ITEMS[k].kind === 'med')
  const products: Product[] = meds.map((item, i) => ({ item, no: `REG-${2000 + i}`, price: 30 + ((i * 7) % 60), from: now + (TRACKED.includes(item) ? -120 : 200 + ((i * 45) % 900)) * DAY }))
  const boxes: Box[] = [], count: Record<string, number> = {}
  const add = (lot: string, item: string, batch: string, n: number, x: Partial<Box> = {}) => { for (let i = 0; i < n; i++) { count[lot] = (count[lot] ?? 0) + 1; boxes.push({ id: `P-${lot}-${String(count[lot]).padStart(3, '0')}`, lot, item, batch, st: 'in', ...x }) } }
  for (const g of m.moves.filter((y) => y.kind === 'give')) { const b = m.ledger.find((y) => y.id === g.batch)!; if (TRACKED.includes(b.item)) { add(b.no, b.item, b.id, g.qty, { st: 'given', ...(g.pid ? { pid: g.pid } : {}) }); g.pack = boxes[boxes.length - 1].id } }
  for (const b of m.ledger) if (TRACKED.includes(b.item)) add(b.no, b.item, b.id, b.qty)
  const ships: Ship[] = [
    { id: 'sh-1', item: 'insulin', lot: 'L-820', expiry: now + 420 * DAY, price: 95, qty: 60, from: 'maker', to: 'depot', ts: now - 2 * DAY, cold: true, boxes: [] },
    { id: 'sh-2', item: 'amox', lot: 'L-790', expiry: now + 380 * DAY, price: 30, qty: 20, from: 'depot', to: 'tun', ts: now - DAY, cold: false, boxes: [] },
  ]
  for (const y of ships) { const from = boxes.length; add(y.lot, y.item, `bt-${y.id}`, y.qty, { st: 'way' }); y.boxes = boxes.slice(from).map((b) => b.id) }
  const dev = (no: string, ar: string, en: string, place: string, kind: string, n: number, bought: number, more: Dev['rows'] = []): Dev => ({ no, name: l(ar, en), place, kind, n, rows: [{ ts: now - bought * DAY, k: 'buy', at: more.find((r) => r.k === 'move') ? 'ax1' : place }, { ts: now - (bought - 30) * DAY, k: 'got', at: more.find((r) => r.k === 'move') ? 'ax1' : place }, ...more] })
  const devs = [
    dev('DN-60011', 'جهاز أشعة مقطعية', 'CT scanner', 'mal', 'ct', 1, 1400, [{ ts: now - 300 * DAY, k: 'fault', at: 'mal' }, { ts: now - 292 * DAY, k: 'fix', at: 'mal' }]),
    dev('DN-60012', 'جهاز غسيل كلوي', 'Dialysis machine', 'mal', 'dial', 1, 1100),
    dev('DN-60013', 'جهاز تنفس صناعي', 'Ventilator', 'min', 'vent', 1, 900, [{ ts: now - 200 * DAY, k: 'move', at: 'min', note: l('نقل من جهة أخرى لسد عجز', 'Moved from another body to cover a gap') }]),
    dev('DN-60014', 'حضّانة', 'Incubator', 'pss', 'incu', 1, 700),
  ]
  return { boxes, products, ships, flags: [], lots: [], told: [], devs }
}
