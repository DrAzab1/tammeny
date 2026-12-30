import { useState } from 'react'
import type { Cap } from './accounts'
import { figuresOf } from './figures'
import { titleOf } from './people'
import { answer, hasWhy, show, type Query } from './report'
import { doers } from './reports'
import { l } from './rules'
import { StopCard } from './screensHospital'
import { openReport, Parts } from './screensReports'
import { Btn, day, N, T, useApp } from './ui'

/** One figure that needs a decision: why it is so, and who is asked to act on it. */
function Fig({ q }: { q: Query }) {
  const { s, d } = useApp(), a = answer(s, q), [open, setOpen] = useState<'' | 'why' | 'task'>(''), [what, setWhat] = useState(''), xs = doers(q.at, q.m), [to, setTo] = useState(xs[0]), given = s.rep.tasks.find((x) => x.m === q.m && x.at === q.at && x.st !== 'closed')
  return <div className="figure stack"><div className="row between"><b><T x={a.m.name} /></b><span><b className="danger"><T x={show(a.m, a.f.v)} /></b> <span className="small muted"><T ar="المستهدف" en="Target" /> <T x={show(a.m, a.m.target)} /></span></span></div>
    <div className="row"><Btn kind="sm" ar="لماذا؟" en="Why?" film={`why.${q.m}`} pressed={open === 'why'} go={() => { setOpen(open === 'why' ? '' : 'why'); d({ t: 'rpAsk', q }) }} />{given ? <span className="small"><T ar="كُلّف:" en="Given to:" /> <b><T x={titleOf(given.to)} /></b> · <T ar="يُقاس" en="measured" /> <N>{day(given.due)}</N></span> : <Btn kind="sm fill" ar="كلّف" en="Assign" film={`task.${q.m}`} pressed={open === 'task'} go={() => setOpen(open === 'task' ? '' : 'task')} />}</div>
    {open === 'why' ? <div className="stack" data-focus><Parts a={answer(s, { ...q, by: hasWhy(q.m) ? 'why' : 'place' })} /><div><Btn kind="sm" ar="افتحه في التقارير" en="Open it in reports" go={() => openReport(d, q)} /></div></div> : null}
    {open === 'task' && !given ? <div className="stack" data-focus>{xs.length > 1 ? <div className="row"><T ar="إلى:" en="To:" />{xs.map((x) => <Btn key={x} kind="sm" x={titleOf(x)} pressed={to === x} go={() => setTo(x)} />)}</div> : <p className="small"><T ar="إلى:" en="To:" /> <b><T x={titleOf(xs[0])} /></b></p>}
      <label className="field"><T ar="المطلوب" en="What is needed" /><input data-film="given" value={what} onChange={(e) => setWhat(e.target.value)} /></label><div><Btn kind="fill" film="given.go" ar="أرسل التكليف" en="Send the task" disabled={!what.trim()} go={() => { d({ t: 'rpTask', q, to, what }); setOpen('') }} /></div></div> : null}</div>
}
/** The three figures of this leader that are furthest from where they should be. The rest are in the reports. */
export function Decide({ c }: { c: Cap }) {
  const { s, d } = useApp(), qs = figuresOf(s, c)
  return !qs.length ? null : <section className="card" data-decide><h2><T x={qs.length === 1 ? l('رقم يحتاج إلى قرار', 'A figure that needs a decision') : l('أرقام تحتاج إلى قرار', 'Figures that need a decision')} /></h2>{qs.map((q) => <Fig key={q.m} q={q} />)}<div><Btn kind="sm" ar="التقارير" en="Reports" go={() => d({ t: 'nav', to: 'reports' })} /></div><StopCard /></section>
}
