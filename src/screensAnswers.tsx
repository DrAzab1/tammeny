import { useState } from 'react'
import { priceOf } from './care'
import { typeOf } from './catalog'
import { checks } from './cover'
import { holder, ROLES } from './flow'
import { ITEMS } from './hospital'
import { payerAt, priceOn } from './payer'
import { SYS } from './profile/main/payer'
import { l, type L } from './rules'
import { FindSite } from './screensSites'
import { FindPrac } from './screensPrac'
import { FindPack } from './screensTrack'
import { day, N, NOW, Pill, T, useApp, useT } from './ui'
import { count } from './count'

type Q = 'doctor' | 'place' | 'pack' | 'price' | 'where'
const ASKS: [Q, L][] = [['doctor', l('هل الطبيب مرخص؟', 'Is the doctor licensed?')], ['place', l('هل المكان مرخص ومعتمد؟', 'Is the place licensed and accredited?')], ['pack', l('هل العبوة سليمة؟', 'Is the pack sound?')], ['price', l('بكم الخدمة، ومن يدفع؟', 'What does it cost, and who pays?')], ['where', l('أين وصل طلبي، وعند من؟', 'Where is my request, and with whom?')]]
/** Five questions on the citizen's first page. Only final results are shown. */
export function Answers() {
  const [at, setAt] = useState<Q | null>(null)
  return <section className="stack"><h2><T ar="اسأل واعرف" en="Ask and know" /></h2><div className="row">{ASKS.map(([k, n]) => <button type="button" key={k} className="btn sm" aria-pressed={at === k} onClick={() => setAt(at === k ? null : k)}><T x={n} /></button>)}</div>
    {at === 'doctor' ? <FindPrac /> : at === 'place' ? <FindSite /> : at === 'pack' ? <FindPack /> : at === 'price' ? <Price /> : at === 'where' ? <Where /> : null}</section>
}
export function Price() {
  const { s } = useApp(), t = useT(), xs = Object.keys(ITEMS).filter((k) => priceOf(k) > 0 && ITEMS[k].kind !== 'med'), [item, setItem] = useState(xs[0]), sys = payerAt(s, s.me, NOW), rows = checks(s, s.me, item, NOW), full = priceOn(s, item, NOW) || priceOf(item), free = rows.length > 0 && rows.every((x) => x.ok)
  return <div className="card"><label className="field"><T ar="الخدمة" en="Service" /><select value={item} onChange={(e) => setItem(e.target.value)}>{xs.map((k) => <option key={k} value={k}>{t(ITEMS[k].name)}</option>)}</select></label>
    <div className="line"><T ar="السعر المعلن" en="Published price" /><b><T x={count(full, 'pound')} /></b></div><div className="line"><T ar="نظامك اليوم" en="Your system today" /><b><T x={SYS[sys]} /></b></div>{rows.map((x) => <div key={x.id} className="line small"><T x={x.name} /><span><Pill tone={x.ok ? 'green' : 'yellow'} x={x.say} /></span></div>)}
    <p><b><T x={sys === 'cash' ? l('تدفع أنت السعر المعلن', 'You pay the published price') : free ? l('يدفع نظامك، وعليك المساهمة إن وُجدت', 'Your system pays. You pay the co-payment, if any') : l('راجع ما سبق قبل أن تبدأ الخدمة', 'Settle the points above before the service starts')} /></b></p></div>
}
export function Where() {
  const { s } = useApp(), xs = s.tx.filter((x) => x.pid === s.me && holder(x))
  return <div className="card">{xs.length ? xs.map((x) => <div key={x.id} className="line small"><span><b><T x={typeOf(x.type).name} /></b><br /><N>{x.no}</N></span><span><T ar="عند" en="With" /> <b><T x={ROLES[holder(x)!]} /></b><br /><T ar="حتى" en="until" /> <N>{day(x.due)}</N></span></div>) : <p className="small muted"><T ar="لا طلبات مفتوحة لك" en="You have no open requests" /></p>}</div>
}
