import { ALT, CUSTODY, MEDS, PRICE } from '../../money'
import { ITEMS } from '../../hospital'
import { DAY, LOW, PLACES, SAME, STRIP, goodName, type Batch, type Buy, type MoneyState } from '../../money'
import { l, type L } from '../../rules'

// Invented purchases and stock.
export const seedBuys = (): Buy[] => {
  const b = (id: string, line: string, ar: string, en: string, qty: number, price: number, item?: string): Buy => ({ id, line, name: l(ar, en), kind: item ? 'stock' : 'asset', item, qty, price }), m = (id: string, item: string, qty: number) => b(id, 'ln15', ITEMS[item].name.ar, ITEMS[item].name.en, qty, PRICE[item], item)
  return [m('b1', 'metformin', 20_000), m('b2', 'losartan', 15_000), m('b3', 'amlodipine', 15_000), m('b4', 'insulin', 20_000), b('b5', 'ln1', goodName(STRIP).ar, goodName(STRIP).en, 200_000, 4, STRIP),
    b('b6', 'ln17', 'جهاز قياس ضغط', 'Blood pressure monitor', 200, 1_700), b('b7', 'ln17', 'جهاز رسم قلب', 'ECG machine', 6, 120_000), b('b8', 'ln4', 'جهاز تحليل السكر التراكمي', 'HbA1c analyser', 45, 90_000), b('b9', 'ln8', 'ثلاجة تطعيمات', 'Vaccine fridge', 120, 25_000)]
}
export function seedMoney(now: number): MoneyState {
  const ledger: Batch[] = [], put = (place: string, item: string, qty: number, days: number, no: string, p: Partial<Batch> = {}) => { if (qty) ledger.push({ id: `${place}-${item}${ledger.length}`, item, no, expiry: now + days * DAY, place, qty, price: PRICE[item] ?? 30, ...p }) }
  PLACES.forEach((q, i) => {
    MEDS().forEach((k, j) => put(q, k, LOW[`${q}:${k}`] ?? 12, 90 + ((i * 37 + j * 53) % 400), `L-${200 + i}${10 + j}`))
    SAME.forEach((k, j) => put(q, k + ALT, 12, 150 + ((i * 29 + j * 61) % 300), `A-${200 + i}${j}`))
    put(q, STRIP, q === 'ash' ? 40 : 600, 200 + i * 9, `S-${300 + i}`, { price: 4 })
  })
  put('mal', 'heparin', 6, -5, 'L-190')
  // One batch in a hospital, a unit, a private pharmacy and the unified store.
  for (const b of ledger) if (b.item === 'amox' && ['mal', 'tun', 'psu'].includes(b.place)) b.no = 'L-777'
  const held = (who: L, place: string, qty: number) => put(place, STRIP, qty, 240, 'S-290', { who, price: 4 })
  held(l('الرائدة سعاد محمود', 'Visitor Soad Mahmoud'), 'tun', 120); held(l('الرائدة أمل', 'Visitor Amal R.'), 'ash', 35); held(l('الرائدة نادية', 'Visitor Nadia S.'), 'tun', 18)
  // Added last: the records above keep the numbers the stories use.
  put('pv6', 'amox', 8, 300, 'L-777'); put('depot', 'amox', 120, 340, 'L-790'); put('depot', 'insulin', 90, 300, 'L-801'); put('depot', 'metformin', 400, 500, 'L-802')
  const gave = ([['mal', 'p3'], ['mal', 'p5'], ['tun', 'p1'], ['tun', 'p2'], ['tun', 'g1'], ['psu', 'f1'], ['psu', 'f2']] as const).map(([place, pid], i) => ({ id: `mv${i + 1}`, ts: now - (12 - i) * DAY, kind: 'give' as const, batch: ledger.find((b) => b.item === 'amox' && b.place === place)!.id, item: 'amox', place, qty: 1, pid }))
  return { buys: seedBuys(), ledger, moves: [{ id: 'mv0', ts: now - 20 * DAY, kind: 'in', batch: 'as-s0', item: '', place: 'mal', qty: 50, tx: 's0' }, ...gave], assets: [{ id: 'as-s0', name: l('جهاز قياس ضغط', 'Blood pressure monitor'), qty: 50, place: 'mal', keeper: CUSTODY, state: 'ok', tx: 's0', ts: now - 20 * DAY }], shifts: [], mo: null }
}
