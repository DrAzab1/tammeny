import { useEffect, useState } from 'react'
import { capNow } from './accounts'
import { Register } from './screensStudy'
import { brief, csv, published, type Block, type Fig, type Table } from './brief'
import { firstTest } from './profile/sample/probes'
import { l } from './rules'
import type { State } from './state'
import { Btn, day, N, NOW, Pill, Rows, T, useApp } from './ui'

/** The Minister issues decisions. Whoever only reads the brief sees no button for it. */
const issues = (s: State) => { const c = capNow(s); return !c || c.kind === 'minister' }
function Figure({ f, on, go }: { f: Fig; on: boolean; go: () => void }) {
  return <button type="button" className={`card pick fig ${f.red ? 'edge-red' : ''}`} aria-expanded={on} onClick={go}><span className="small"><T x={f.name} /></span>
    {f.v === null ? <span className="muted"><T ar="لا توجد بيانات بعد" en="No data yet" /></span> : f.parts ? <span className="parts">{f.parts.map((p) => <span key={p.name.en} className="line small"><T x={p.name} /><b><T x={p.v} /></b></span>)}</span> : <span className="num"><T x={f.v} /></span>}</button>
}
function Records({ f }: { f: Fig }) {
  const { s, d } = useApp()
  return <div className="card soft no-print" data-focus><div className="row between"><h3><T x={f.name} /></h3>{f.m && f.red && issues(s) ? <Btn kind="sm fill" ar="اتخذ قرارًا" en="Make a decision" go={() => { d({ t: 'net', tab: 'orders', sel: `new:${f.m}` }); d({ t: 'nav', to: 'between' }) }} /> : null}</div>
    {f.rows.length ? f.rows.map((r, i) => <div key={i} className="line small wrap-row"><span>{r.bad ? <Pill tone="red" x={l('يحتاج إلى متابعة', 'Needs attention')} /> : null} <b><T x={r.x} /></b>{r.sub ? <><br /><span className="muted"><T x={r.sub} /></span></> : null}</span>{r.run ? <Btn kind="sm" ar="افتح السجل" en="Open the record" go={() => r.run!.forEach(d)} /> : null}</div>) : <p className="small muted"><T ar="لا توجد سجلات" en="No records" /></p>}</div>
}
function Part({ b, open, set }: { b: Block; open: string | null; set: (id: string | null) => void }) {
  const f = b.figs.find((x) => `${b.id}:${x.id}` === open)
  return <section className="stack"><h2><T x={b.name} /></h2><div className="figs">{b.figs.map((x) => { const id = `${b.id}:${x.id}`; return <Figure key={id} f={x} on={open === id} go={() => set(open === id ? null : id)} /> })}</div>
    {b.ask ? <p className="ask"><b>{b.ask.mine ? <T ar="المطلوب:" en="Needed:" /> : <T ar="للمتابعة:" en="To follow up:" />}</b> <T x={b.ask.what} /> · <T x={b.ask.who} /> · <span className={b.ask.by < NOW ? 'red-ink' : ''}><T ar="حتى" en="by" /> <N>{day(b.ask.by)}</N></span></p> : <p className="ask"><T ar="لا يوجد ما يحتاج إلى قرار" en="Nothing needs a decision" /></p>}
    {f ? <Records f={f} /> : null}</section>
}
export function Brief() {
  const { s, d } = useApp(), xs = brief(s, NOW), [open, set] = useState<string | null>(s.story?.id === 'state' ? 'service:short' : null)
  return <div className="card brief a4"><div className="row between"><div><h2 className="h1"><T ar="الموجز التنفيذي" en="Executive brief" /></h2><p className="small muted"><N>{day(NOW)}</N> · <T ar="نموذج مقترح · بيانات توضيحية" en="Proposed prototype · illustrative data" /></p></div><span className="no-print row"><Btn kind="sm fill" ar="لوحة القيادة" en="Leadership dashboard" go={() => d({ t: 'nav', to: 'dash' })} /><Btn kind="sm" ar="اطبع في صفحة واحدة" en="Print on one page" go={() => window.print()} /></span></div>
    {xs.map((b) => <Part key={b.id} b={b} open={open} set={set} />)}</div>
}

export function save(x: Table, lang: 'ar' | 'en') {
  const url = URL.createObjectURL(new Blob([csv(x, lang)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a')
  a.href = url; a.download = `tammeny-demo-${x.id}.csv`; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Published() {
  const { s, d } = useApp(), xs = published(s, NOW), [at, setAt] = useState(s.story?.id === 'state' ? 'decisions' : xs[0].id), x = xs.find((y) => y.id === at)!, untested = Object.keys(s.tests).length < x.rows.length
  // The first time the controls are opened, each one is tried on a copy and its result is recorded.
  useEffect(() => { if (at !== 'controls' || !untested) return; let on = true; void firstTest(() => on).then((got) => { if (on) d({ t: 'ctlRun', got }) }); return () => { on = false } }, [at, untested, d])
  const told = s.story?.id === 'reminder'
  return <><h2 className="h1"><T ar="ما ننشره للناس" en="What we publish" /></h2><p className="small muted"><T ar="أرقام مجمعة دون أسماء. بيانات توضيحية." en="Totals with no names. Illustrative data." /></p>
    {told ? <Register /> : null}<div className="row">{xs.map((y) => <Btn key={y.id} kind="sm" x={y.name} pressed={y.id === at} go={() => setAt(y.id)} />)}</div>
    <div className="card" data-focus><div className="row between"><h2><T x={x.name} /></h2><Btn kind="sm" ar="نزّل الجدول" en="Download the table" go={() => save(x, s.lang === 'en' ? 'en' : 'ar')} /></div><p className="small"><T ar="بتاريخ" en="As of" /> <N>{day(NOW)}</N></p>
      <Rows heads={x.heads} rows={x.rows} /></div>{s.rs.list.length && !told ? <Register /> : null}</>
}
