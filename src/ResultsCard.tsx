import { Bars } from './Bars'
import { dispensedShare, firstTime, pct, seenShare, topRefusals, type Share } from './results'
import { l, type L } from './rules'
import type { Screen } from './state'
import { Kpi, N, T, useApp } from './ui'
import { FEW } from './decide'

/** What the service achieved, counted now from the records behind it. */
export function Results() {
  const { s, d } = useApp(), top = topRefusals(s), one = (x: L, v: Share, to: Screen) => v.n < FEW ? <Kpi x={x} v={<span className="small muted"><T ar="أقل من 10 سجلات" en="Fewer than 10 records" /></span>} go={() => d({ t: 'nav', to })} /> : <Kpi x={x} v={<><N>{pct(v)}%</N> <small className="muted"><N>{v.ok} / {v.n}</N></small></>} go={() => d({ t: 'nav', to })} />
  return <><h2><T ar="نتائج الخدمة" en="Results of the service" /></h2>
    <div className="grid">{one(l('مطالبات دُفعت من أول إرسال', 'Claims paid first time'), firstTime(s), 'cover')}{one(l('محالون وصلوا إلى موعدهم', 'Referred patients seen'), seenShare(s), 'refer')}{one(l('روشتات صُرفت فعلًا', 'Prescriptions dispensed'), dispensedShare(s), 'rx')}</div>
    <div className="card"><h3><T ar="أكثر أسباب إعادة المطالبات" en="Top reasons claims come back" /></h3>{top.length ? <Bars unit={l('مطالبة', 'claims')} rows={top} /> : <p className="small muted"><T ar="لا توجد مطالبات معادة" en="No returned claims" /></p>}</div></>
}
