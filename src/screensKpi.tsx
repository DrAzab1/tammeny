import { useState } from 'react'
import type { Chart } from './hospital'
import { Results } from './ResultsCard'
import { count } from './count'
import { completeness, EVENTS, KPIS, measure, sampleDay, stampsUnder, UNITS, type Ev, type Stamp } from './kpi'
import { affiliationAt } from './places'
import { l } from './rules'
import { Btn, N, NOW, Pill, T, useApp } from './ui'

const AT = NOW - 86_400_000, ALL = sampleDay(AT)
const hm = (ts: number) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Stamps from this session's own hospital work: a visit opens on arrival and closes at discharge. */
function liveStamps(charts: Record<string, Chart>): Stamp[] {
  const out: Stamp[] = []
  for (const [pid, c] of Object.entries(charts)) {
    let k = 0
    for (const e of c.entries) {
      if (e.kind === 'visit' && e.text.ar.startsWith('وصول')) { k++; out.push({ visit: `${pid}-${k}`, ev: 'arrive', ts: e.ts, unit: 'live' }) }
      else if (k && e.text.ar.startsWith('انتهت الزيارة')) out.push({ visit: `${pid}-${k}`, ev: 'exit', ts: e.ts, unit: 'live' })
    }
  }
  return out
}

export function Kpis() {
  const { s, d } = useApp(), [unit, setUnit] = useState<string>(''), [body, setBody] = useState(''), DAY = body ? stampsUnder(ALL, s.facs, body) : ALL, [open, setOpen] = useState('door2doc')
  const live = liveStamps(s.charts), liveStay = measure(live, KPIS.find((k) => k.id === 'stay')!), done = completeness(unit ? DAY.filter((x) => x.unit === unit) : DAY)
  const k = KPIS.find((x) => x.id === open)!, sample = DAY.filter((x) => (body ? x.visit === DAY[0]?.visit : x.visit === 'v2' || x.visit === 'v5')).filter((x) => x.ev === k.from || x.ev === k.to)
  return <>
    <div className="card note small"><T ar="تُحسب المؤشرات تلقائيًا من أوقات الخدمة." en="Indicators are calculated from service times." /></div>
    <div className="card"><div className="row"><Btn kind="sm" ar="كل المنشآت" en="All facilities" pressed={!unit && !body} go={() => { setUnit(''); setBody('') }} />{Object.entries(UNITS).map(([u, n]) => <Btn key={u} kind="sm" x={n} pressed={unit === u} go={() => { setUnit(u); setBody('') }} />)}</div>
      <p className="small"><T ar="حسب جهة التبعية في يوم القياس:" en="By affiliation on the day measured:" /></p><div className="row">{s.bodies.filter((b) => s.facs.some((f) => f.id in UNITS && affiliationAt(f, AT).body === b.id)).map((b) => <Btn key={b.id} kind="sm" x={b.name} pressed={body === b.id} go={() => { setBody(b.id); setUnit('') }} />)}</div>
      <p className="small"><T ar="اكتمال البيانات: " en="Data completeness: " /><b className="ltr">{done}%</b> <span className="muted"><T ar="من الزيارات مكتملة" en="of visits are complete" /></span></p>
    </div>
    <Results />
    <h2><T ar="زمن الخدمة" en="Service times" /></h2>
    <div className="cols two">{KPIS.map((x) => {
      const r = measure(DAY, x, unit || undefined), ok = r.median <= x.target
      return <button key={x.id} type="button" className={`card kpi-card ${open === x.id ? 'on' : ''}`} onClick={() => setOpen(x.id)} aria-pressed={open === x.id}>
        <b><T x={x.name} /></b>
        <span className="kpi-big"><T x={count(r.median, 'minute')} /></span>
        <span className="small"><T ar="الوسيط" en="Median" /> · <T ar="90% من المرضى خلال" en="90% within" /> <T x={count(r.p90, 'minute', true)} /></span>
        <span className="small"><Pill tone={ok ? 'green' : 'red'} x={ok ? l(`ضمن المستهدف (${count(x.target, 'minute').ar})`, `Within the ${x.target}-min target`) : l(`أعلى من المستهدف (${count(x.target, 'minute').ar})`, `Above the ${x.target}-min target`)} /> · <N>{r.within}%</N> <T ar="ضمن المستهدف" en="on target" /></span>
        <span className="small muted"><T ar="محسوب من" en="From" /> <T x={count(r.n, 'visit', true)} />{r.missing ? <> · <N>{r.missing}</N> <T ar="ناقصة الختم" en="missing a stamp" /></> : null}{!unit && r.worst ? <> · <T ar="الأبطأ:" en="slowest:" /> <T x={UNITS[r.worst]} /></> : null}</span>
      </button>
    })}</div>
    <div className="card"><h3><T ar="التفاصيل: " en="Details: " /><T x={k.name} /></h3>
      <p><T x={l(`من «${EVENTS[k.from][0].ar}» إلى «${EVENTS[k.to][0].ar}»`, `From “${EVENTS[k.from][0].en}” to “${EVENTS[k.to][0].en}”`)} /></p>
      <div className="line"><span><b><T x={EVENTS[k.from][0]} /></b><br /><span className="small muted"><T ar="يسجله: " en="Recorded by: " /><T x={EVENTS[k.from][1]} /></span></span><span>→</span></div>
      <div className="line"><span><b><T x={EVENTS[k.to][0]} /></b><br /><span className="small muted"><T ar="يسجله: " en="Recorded by: " /><T x={EVENTS[k.to][1]} /></span></span><span>■</span></div>
      <table><thead><tr><th><T ar="الزيارة" en="Visit" /></th><th><T ar="الختم" en="Stamp" /></th><th><T ar="الوقت" en="Time" /></th></tr></thead>
        <tbody>{sample.map((x, i) => <tr key={i}><td className="ltr">{x.visit}</td><td><T x={EVENTS[x.ev as Ev][0]} /></td><td className="ltr">{hm(x.ts)}</td></tr>)}</tbody></table>
      <p className="small muted"><T ar="عينة من السجل" en="A sample of the log" /></p>
    </div>
    <div className="card"><h3><T ar="من عملك أنت في هذه الجلسة" en="From your own work in this session" /></h3>
      {liveStay.n ? <p><T ar="مدة الزيارة كاملة: " en="Total visit time: " /><b><T x={count(liveStay.median, 'minute')} /></b> <span className="small muted">(<T x={count(liveStay.n, 'visit')} />)</span></p>
        : <p className="small"><T ar="لم تُغلق زيارة بعد. افتح زيارة في المستشفى وأنهِها." en="No visit has closed yet. Open and finish one in the hospital." /> <Btn kind="sm" ar="إلى المستشفى" en="To the hospital" go={() => d({ t: 'nav', to: 'hospital' })} /></p>}
    </div>
  </>
}
