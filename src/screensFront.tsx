import { useState } from 'react'
import { capNow, type Cap } from './accounts'
import { frontOf, visitFile, type Line, type Part } from './front'
import { Icon } from './Icon'
import { org, partyOf } from './letters'
import { NODES } from './org'
import { BODY_DEFS } from './profile/main/bodies'
import { DISTRICTS, isSample, SAMPLE_GOVS } from './places'
import { l, type L } from './rules'
import { Week } from './screensOurs'
import { Pick, StopCard } from './screensHospital'
import { Btn, day, N, NOW, T, useApp } from './ui'

// A leader's first page: each part of the day opens in place, and each line opens the record behind it.
const Row = ({ x }: { x: Line }) => { const { d } = useApp(); const inside = <><span><b><T x={x.x} /></b><br /><span className="small"><T x={x.sub} /></span></span>{x.due || x.late ? <span className="small">{x.late ? <T ar="متأخر" en="Late" /> : <N>{day(x.due!)}</N>}</span> : null}</>; return x.run.length ? <button type="button" className={`task ${x.late ? 'red' : ''}`} onClick={() => x.run.forEach((a) => d(a))}>{inside}</button> : <div className={`task ${x.late ? 'red' : ''}`}>{inside}</div> }
/** One sentence, one person in charge and a date. It leaves as a numbered letter and waits at once on their desk. */
function Quick({ fac, about, ask }: { fac?: string; about?: string; ask?: string }) {
  const { d } = useApp(), sectors = NODES.filter((x) => x.level === 'sector' || x.level === 'central').map((x) => `n${x.n}`), tos = (ask ? BODY_DEFS.map((b) => `b:${b.id}`).filter((x) => x !== ask) : [...sectors, ...SAMPLE_GOVS.map((g) => `gov:${g.id}`)]).map((x) => ({ id: partyOf(x), name: org(partyOf(x)).name })).filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i), [text, setText] = useState(''), [to, setTo] = useState(tos[0].id), [days, setDays] = useState('7')
  return <div className="stack"><label className="field"><T ar="المطلوب في جملة" en="What is needed, in one sentence" /><input value={text} onChange={(e) => setText(e.target.value)} /></label>
    <div className="grid wide"><Pick x={ask ? l('الجهة', 'Body') : l('المسئول', 'In charge')} v={to} set={setTo} opts={tos.map((x) => [x.id, x.name] as [string, L])} /><Pick x={l('الموعد', 'Due')} v={days} set={setDays} opts={([['1', l('غدًا', 'Tomorrow')], ['3', l('3 أيام', '3 days')], ['7', l('أسبوع', 'One week')], ['30', l('شهر', 'One month')]] as [string, L][])} /></div>
    <div><Btn kind="sm fill" x={ask ? l('أرسل الطلب', 'Send the request') : l('أرسل التوجيه', 'Send the directive')} disabled={!text.trim()} go={() => { d({ t: 'letterNew', to, subject: text.trim(), body: about ? `${about}: ${text.trim()}` : text.trim(), urgent: !ask, need: true, send: true, days: +days, fac }); setText('') }} /></div></div>
}
function Visit() {
  const { s } = useApp(), sites = s.facs.filter((f) => isSample(f.gov) && DISTRICTS.some((x) => x.id === f.district)), [at, setAt] = useState(sites.find((f) => f.id === 'mal')?.id ?? sites[0].id), [note, setNote] = useState(''), f = sites.find((x) => x.id === at)!
  return <div className="stack"><Pick x={l('المنشأة', 'Facility')} v={at} set={setAt} opts={sites.map((x) => [x.id, x.name] as [string, L])} />
    <b className="small"><T ar="قبل الزيارة" en="Before the visit" /></b>{visitFile(s, at, NOW).map((x) => <Row key={x.x.en} x={x} />)}
    <label className="field"><T ar="ملاحظات الزيارة" en="Notes from the visit" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
    <b className="small"><T ar="تكليف بعد الزيارة" en="Assign after the visit" /></b><Quick key={at} fac={at} about={note.trim() || f.name.ar} /></div>
}
const Box = ({ p, open, at, top }: { p: Part; open?: boolean; at: string; top: boolean }) => <details className="card" open={open}><summary><b><T x={p.name} /></b> <span className="count"><N>{p.n}</N></span>{p.late ? <span className="small danger"> · <T ar={`متأخر ${p.late}`} en={`${p.late} late`} /></span> : null}</summary>
  <div className="stack">{p.tool === 'order' ? <Quick /> : p.tool === 'visit' ? <Visit /> : p.tool === 'ask' ? <Quick ask={at} /> : null}{p.id === 'today' && top ? <Week /> : null}{p.xs.map((x, i) => <Row key={i} x={x} />)}{p.xs.length ? null : <p className="small muted"><T ar="لا شيء الآن" en="Nothing now" /></p>}</div></details>
export function Front({ c }: { c: Cap }) {
  const { s } = useApp(), ps = frontOf(s, c, NOW), top = c.kind === 'minister'
  if (!ps.length || !capNow(s)) return null
  return <><StopCard />{top ? <h2><Icon n="decision" size={22} /> <T ar="أعمال المكتب" en="The office’s work" /></h2> : null}<div className="cols three">{ps.map((p) => <Box key={p.id} p={p} open={!top && !p.tool} at={c.place} top={top} />)}</div></>
}
