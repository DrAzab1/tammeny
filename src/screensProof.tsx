import { useEffect, useState } from 'react'
import { capNow } from './accounts'
import { facOf } from './places'
import { codeOf, GRADES, shares, TURN } from './proof'
import { l } from './rules'
import { Btn, N, Pill, T, useApp } from './ui'

/** A number that changes every 30 seconds, as reception or a phone shows it. */
export function LiveCode({ of, ar, en }: { of: string; ar: string; en: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  return <div className="card center"><span className="small"><T ar={ar} en={en} /></span><b className="kpi-big ltr" aria-live="off">{codeOf(of, now).replace(/(...)/, '$1 ')}</b><span className="small muted"><T ar={`يتغير بعد ${Math.ceil((TURN - (now % TURN)) / 1000)} ث`} en={`Changes in ${Math.ceil((TURN - (now % TURN)) / 1000)} s`} /></span></div>
}
/** The share of work with the evidence it needs, place by place. */
export function ProofBoard() {
  const { s, d } = useApp(), c = capNow(s), xs = shares(s, c && !c.pid && c.place.startsWith('f:') ? c.place : undefined)
  return <section className="card"><h2><T ar="إثبات العمل" en="Evidence of work" /></h2><p className="small muted"><T ar="نسبة ما سُجل بالدليل المطلوب. الأقل أولًا." en="Work recorded with the evidence it needs. Lowest first." /></p>
    {xs.map((x) => <div key={x.place} className="line"><span><b><T x={facOf(s, x.place.slice(2))?.name ?? l('منشأة', 'Facility')} /></b><br /><span className="small muted"><T ar={`${x.why} من ${x.n} سُجل بدليل أقل وبسبب`} en={`${x.why} of ${x.n} have weaker evidence and a reason`} /></span></span><Pill tone={x.met >= 90 ? 'green' : x.met >= 75 ? 'yellow' : 'red'} x={l(`${x.met}%`, `${x.met}%`)} /></div>)}
    {s.alarms.length ? <p className="small"><b><T ar="إنذارات الأمن:" en="Security alarms:" /></b> <N>{s.alarms.length}</N></p> : null}
    <details><summary><T ar="درجات الدليل" en="Evidence grades" /></summary>{GRADES.map((g, i) => <p key={g.en} className="small"><N>{i}</N> · <T x={g} /></p>)}</details>
    <div><Btn kind="sm" x={s.scanner ? l('محاكاة: الماسح متوقف', 'Simulate: scanner down') : l('محاكاة: الماسح يعمل', 'Simulate: scanner working')} go={() => d({ t: 'scanner', on: !s.scanner })} /></div></section>
}
