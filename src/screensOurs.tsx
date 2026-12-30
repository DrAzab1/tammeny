import { useState } from 'react'
import type { Cap } from './accounts'
import { followUps, myFigures } from './ours'
import { MEASURES } from './profile/main/measures'
import { newQuery } from './report'
import { Finding, LIBRARY } from './screensReports'
import { Open } from './screensEmr'
import { Btn, N, T, useApp } from './ui'

/** The Minister's figures of the week, inside the position of the day. */
export const Week = () => <details><summary><b><T ar="تقرير الأسبوع" en="This week’s report" /></b></summary><div className="stack">{LIBRARY.find((x) => x.id === 'minister')!.ms.map((m) => <Finding key={m} q={newQuery(m)} />)}</div></details>
/** The measures a department owns in the one dictionary. */
export function OurNumbers({ n }: { n: number }) {
  const { d } = useApp(), xs = MEASURES.filter((m) => m.owner === n)
  return <div className="card">{xs.length ? xs.map((m) => <Finding key={m.id} q={newQuery(m.id)} />) : <p className="muted"><T ar="لا تملك هذه الإدارة مؤشرًا في القاموس بعد." en="This department owns no measure in the dictionary yet." /></p>}<div><Btn kind="sm" ar="كل المؤشرات" en="All measures" go={() => d({ t: 'nav', to: 'reports' })} /></div></div>
}
/** Shares are shown for ten patients or more. A smaller group is a list of names that need follow-up, with the reason beside each. */
export function MyNumbers({ c }: { c: Cap }) {
  const { s } = useApp(), all = myFigures(s, c), xs = all.filter((y) => y.of >= 10), few = xs.length ? [] : followUps(all), [at, setAt] = useState(''), x = xs.find((y) => y.id === at)
  return xs.length ? <section className="card"><h2><T ar="مرضاي بالأرقام" en="My patients in figures" /></h2>{xs.map((y) => <button type="button" key={y.id} className="task" aria-expanded={at === y.id} onClick={() => setAt(at === y.id ? '' : y.id)}><b><T x={y.name} /></b><span><N>{y.xs.length}/{y.of}</N></span></button>)}
    {x ? x.xs.length ? x.xs.map((pid) => <div key={pid} className="line"><Open pid={pid} /></div>) : <p className="small muted"><T ar="لا أحد" en="Nobody" /></p> : null}</section>
    : few.length ? <section className="card"><h2><T ar="مرضى يحتاجون متابعة" en="Patients who need follow-up" /></h2>{few.map((y) => <div key={y.pid} className="line"><Open pid={y.pid} /><span className="small">{y.why.map((w, i) => <span key={w.en}>{i ? ' · ' : ''}<T x={w} /></span>)}</span></div>)}</section> : null
}
