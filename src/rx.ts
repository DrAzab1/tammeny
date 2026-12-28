import { bodyOf } from './fit'
import type { Stop } from './controls'
import { DEPTS, ITEMS, isOpenOrder, note, orderStep, warnings, type Order } from './hospital'
import { isStop } from './controls'
import { did, halt, nameOf, tell } from './kit'
import { facOf } from './places'
import { chartOf } from './platform'
import { l, type L } from './rules'
import { ALT, SAME, stockOf } from './money'
import { rvBlock, rvOf } from './review'
import type { State } from './state'

// A prescription is the doctor's medicine order itself, seen from the pharmacy and from the patient. Stock is illustrative.
export interface RxInfo { pharm?: string; home?: boolean; short?: boolean; same?: boolean; gave?: string }
export interface RxState { rx: Record<string, RxInfo> }
export type RxAction = { t: 'rxGive'; pid: string; id: string } | { t: 'rxAlt'; pid: string; id: string } | { t: 'rxTo'; pid: string; id: string; pharm: string } | { t: 'rxHome'; pid: string; id: string; on: boolean }
export const altOf = (item: string): L | undefined => (SAME.includes(item) ? l(`${ITEMS[item].name.ar} · المادة الفعالة نفسها من منتج آخر`, `${ITEMS[item].name.en} · same active ingredient, another maker`) : undefined)
export interface Rx { pid: string; o: Order; info: RxInfo; pharm: string }
export const rxKey = (pid: string, id: string) => `${pid}:${id}`
export const homePharm = (s: State, pid: string) => s.patients.find((p) => p.id === pid)?.fac ?? 'mal'
export const rxOf = (s: State, pid: string): Rx[] => chartOf(s, pid).orders.filter((o) => ITEMS[o.item].kind === 'med' && ITEMS[o.item].to === 'pharm').map((o) => { const info = s.rx[rxKey(pid, o.id)] ?? {}; return { pid, o, info, pharm: info.pharm ?? homePharm(s, pid) } })
export const allRx = (s: State): Rx[] => s.patients.flatMap((p) => (s.charts[p.id] ? rxOf(s, p.id) : [])).sort((a, b) => b.o.ts - a.o.ts)
/** Read from the stock ledger: what is in the store and still in date. */
export const inStock = (s: State, pharm: string, item: string) => stockOf(s, pharm, item)
/** Pharmacies that have it, nearest first: same district, then same governorate. */
export function pharmsWith(s: State, from: string, item: string) {
  const h = facOf(s, from), far = (f: State['facs'][number]) => (f.id === from ? 0 : f.district === h?.district ? 1 : f.gov === h?.gov ? 2 : 3)
  return s.facs.filter((f) => f.type !== 'office' && inStock(s, f.id, item) > 0).sort((a, b) => far(a) - far(b))
}
/** Safety checks run again at the counter, on the record as it is now. */
export const rxWarnings = (s: State, x: Rx, now: number) => { const c = chartOf(s, x.pid); return warnings(x.o.item, c, bodyOf(s.patients.find((p) => p.id === x.pid), now), now) }

export function rx(s: State, a: { t: string }, now: number): State | null {
  const x = a as RxAction
  if (!['rxGive', 'rxAlt', 'rxTo', 'rxHome'].includes(x.t)) return null
  const pid = x.pid, r = rxOf(s, pid).find((y) => y.o.id === x.id || (x.id === '@' && isOpenOrder(y.o))), who = DEPTS.pharm.name
  if (!r || !isOpenOrder(r.o)) return s
  const n = ITEMS[r.o.item].name, person = nameOf(s, pid), k = rxKey(pid, r.o.id), stopped = (z: Stop) => halt(s, now, who, z), info = (p: Partial<RxInfo>) => ({ ...s.rx, [k]: { ...s.rx[k], ...p } })
  switch (x.t) {
    case 'rxTo': {
      const f = facOf(s, x.pharm)
      if (!f || inStock(s, f.id, r.o.item) < 1) return tell(s, 'yellow', 'الدواء غير متوفر هناك. اختر صيدلية أخرى.', 'That pharmacy does not have it. Choose another.')
      return did(s, now, who, `تحويل روشتة ${n.ar} إلى صيدلية ${f.name.ar}`, `${n.en} prescription moved to the pharmacy at ${f.name.en}`, { rx: info({ pharm: f.id, short: undefined }) })
    }
    case 'rxHome': return did(s, now, person, x.on ? `طلب توصيل ${n.ar} إلى المنزل` : `استلام ${n.ar} من الصيدلية`, x.on ? `${n.en}: home delivery requested` : `${n.en}: will be collected`, { rx: info({ home: x.on }) })
    case 'rxAlt': {
      const alt = altOf(r.o.item)
      if (!alt) return tell(s, 'yellow', 'لا يوجد بديل معتمد. حوّل الروشتة إلى صيدلية أخرى.', 'There is no approved alternative. Move the prescription to another pharmacy.')
      const said = l(`بديل معتمد: ${alt.ar}`, `Approved alternative: ${alt.en}`)
      return did(s, now, who, said.ar, said.en, { rx: info({ same: true, short: undefined }), charts: { ...s.charts, [pid]: note(chartOf(s, pid), 'pharm', said, now) } })
    }
    default: {
      const w = rxWarnings(s, r, now), hard = w.find((y) => y.hard), soft = w.find((y) => !y.hard), rev = rvBlock(s, pid, r.o, now)
      if (hard) return stopped({ control: hard.control, msg: hard.msg })
      if (rev) return stopped(rev)
      if (r.o.status === 'new' && rvOf(s, pid, r.o, now)) return stopped({ control: 'clinpharm', msg: l('جهّز الدواء أولًا', 'Prepare the medicine first') })
      if (soft && !r.o.why?.trim()) return stopped({ control: soft.control, msg: l(`${soft.msg.ar}. أعد الروشتة إلى الطبيب ليكتب السبب.`, `${soft.msg.en}. Send it back to the doctor for a written reason.`) })
      if (stockOf(s, r.pharm, r.o.item, now) < 1 && !r.info.same && s.ledger.some((b) => b.place === r.pharm && b.item === r.o.item && b.held && b.qty > 0)) return stopped({ control: 'pack', msg: l('تشغيلة موقوفة. اختر البديل أو صيدلية أخرى.', 'This batch is stopped. Choose the alternative or another pharmacy.') })
      if (stockOf(s, r.pharm, r.info.same ? r.o.item + ALT : r.o.item, now) < 1) return tell({ ...s, stop: null, rx: info({ short: true }) }, 'yellow', `${n.ar} غير متوفر هنا. اختر البديل أو صيدلية أخرى.`, `${n.en} is out of stock here. Choose the alternative or another pharmacy.`)
      const one = r.o.status === 'new' ? orderStep(chartOf(s, pid), r.o.id, 'accept', 'pharm', s.person, '', now) : chartOf(s, pid)
      if (isStop(one)) return stopped(one)
      const two = orderStep(one, r.o.id, 'result', 'pharm', s.person, '', now)
      if (isStop(two)) return stopped(two)
      const st = did(s, now, who, `صرف ${n.ar} · ${person.ar}`, `${n.en} dispensed · ${person.en}`, { charts: { ...s.charts, [pid]: two }, rx: info({ gave: r.pharm, short: undefined }), touched: [...new Set([...s.touched, 'rx'])] })
      return { ...st, msgs: [...st.msgs, { id: `rx-${k}`, pid, kind: 'sms', ts: now, text: r.info.home ? l(`${n.ar} في الطريق إلى منزلك.`, `${n.en} is on its way to your home.`) : l(`صُرف ${n.ar}. طريقة الاستخدام: ${ITEMS[r.o.item].dose?.ar ?? ''}`, `${n.en} was dispensed. How to take it: ${ITEMS[r.o.item].dose?.en ?? ''}`) }] }
    }
  }
}
export const whereTo = (s: State, x: Rx): L => { const f = facOf(s, x.pharm)!.name; return x.info.home ? l('يصل إلى منزلك', 'Delivered to your home') : l(`صيدلية ${f.ar}`, `Pharmacy at ${f.en}`) }
export const seedRx = (): RxState => ({ rx: { 'f1:rxs1': { gave: 'psu' }, 'f2:rxs2': { gave: 'psu' }, 'p5:hrx3': { gave: 'del' } } })
