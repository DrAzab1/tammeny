import { useState } from 'react'
import { placeOfBody } from './accounts'
import { agreement, heldBy2, isFull, recorded, SHARED, tally, type Agreement } from './agree'
import { count } from './count'
import { bodyOf, FLOWS, REL_TYPES, relations, type Rel, type Req } from './relations'
import { l, type L } from './rules'
import { Btn, day, clock, Kpi, N, NOW, Pill, T, To, useApp } from './ui'

const Line = ({ k, children }: { k: L; children: React.ReactNode }) => <div className="line small"><b><T x={k} /></b><span>{children}</span></div>
const List = ({ xs }: { xs: L[] }) => <>{xs.map((x, i) => <span key={x.en}>{i ? ' · ' : ''}<T x={x} /></span>)}</>
const NEEDS = l('يحتاج إلى سند', 'Needs a legal basis'), OPEN = l('قيد الاستكمال', 'Being completed')

function Exchange({ r, x }: { r: Rel; x: Agreement }) {
  const { s, d } = useApp(), as = [r.a, r.b].find((b) => placeOfBody(b)), xs = s.swaps.filter((y) => y.rel === r.id)
  if (!x.fields.length) return null
  return <div className="stack"><h3><T ar="البيانات المتبادلة" en="Data exchanged" /></h3>{as ? <div className="row no-print"><Btn kind="sm" ar="أرسل البيانات المتفق عليها" en="Send the agreed data" go={() => d({ t: 'dataSend', rel: r.id, as })} /><Btn kind="sm red" ar="جرّب: أرسل حقلًا زائدًا" en="Try: send an extra field" go={() => d({ t: 'dataSend', rel: r.id, as, extra: 'x' })} /></div> : null}
    {xs.length ? [...xs].slice(0, 4).map((y) => <div key={y.id} className="line small"><span><T x={bodyOf(s, y.from).name} /><To /><T x={bodyOf(s, y.to).name} /><br /><span className="muted"><List xs={y.fields} /> · <T ar="مسجل لدى الطرفين" en="Logged on both sides" /></span></span><N>{day(y.ts)} {clock(y.ts)}</N></div>) : <p className="small muted"><T ar="لم تُرسل بيانات بعد" en="No data sent yet" /></p>}</div>
}
export function RelationCard({ id }: { id: string }) {
  const { s, d } = useApp(), r = relations(s).find((y) => y.id === id)
  if (!r) return null
  const x = agreement(s, r, NOW), a = bodyOf(s, r.a).name, b = bodyOf(s, r.b).name
  return <div className="card brief svc-card" data-focus><div className="row no-print"><Btn kind="sm" ar="كل البطاقات" en="All cards" go={() => d({ t: 'net', tab: 'cards', rel: null })} /><Btn kind="sm" ar="اطبع" en="Print" go={() => window.print()} /></div>
    <div className="row between"><h2><T ar="بطاقة العلاقة" en="Relation card" /></h2>{isFull(x) ? <Pill tone="green" x={l('مكتملة', 'Complete')} /> : <Pill tone="yellow" x={OPEN} />}</div>
    <p><b><T x={a} /></b><To /><b><T x={b} /></b></p>
    <Line k={l('النوع', 'Type')}><T x={REL_TYPES[r.type].name} /></Line>
    <Line k={l('الغرض', 'Purpose')}>{x.purpose ? <T x={x.purpose} /> : <Pill tone="yellow" x={OPEN} />}</Line>
    <Line k={l('ما ينتقل', 'What moves')}><List xs={r.flows.map((f) => FLOWS[f])} /></Line>
    {x.fields.length ? <Line k={l('البيانات المسموح بها', 'Data allowed')}><List xs={x.fields} /></Line> : null}
    <Line k={l('مسئول الطرف الأول', 'Responsible, first side')}><T x={x.owners[0]} /></Line>
    <Line k={l('مسئول الطرف الثاني', 'Responsible, second side')}><T x={x.owners[1]} /></Line>
    <Line k={l('مدة الرد', 'Time to answer')}><T x={count(x.days, 'day')} /></Line>
    <Line k={l('السند القانوني', 'Legal basis')}>{x.basis ? x.basis : <Pill tone="yellow" x={NEEDS} />}</Line>
    <Line k={l('عند الخلاف', 'In a disagreement')}>{x.arbiter ? <T ar={`${bodyOf(s, x.arbiter).name.ar}، خلال ${count(x.settle, 'day', true).ar}`} en={`${bodyOf(s, x.arbiter).name.en}, within ${count(x.settle, 'day').en}`} /> : <Pill tone="yellow" x={OPEN} />}</Line>
    <Line k={l('إذا توقفت العلاقة', 'If the link stops')}><T x={x.stop} /></Line>
    <Line k={l('المراجعة القادمة', 'Next review')}><N>{day(x.review)}</N></Line>
    <Exchange r={r} x={x} /></div>
}
export function Cards() {
  const { s, d } = useApp(), n = tally(s, NOW), [q, setQ] = useState(''), xs = recorded(s, NOW), hit = (r: Rel) => !q.trim() || [r.a, r.b].some((b) => { const y = bodyOf(s, b).name; return y.ar.includes(q.trim()) || y.en.toLowerCase().includes(q.trim().toLowerCase()) })
  if (s.net.rel && relations(s).some((r) => r.id === s.net.rel)) return <RelationCard id={s.net.rel} />
  return <><div className="grid"><Kpi x={l('علاقات مسجلة', 'Recorded relations')} v={n.all} /><Kpi x={l('بطاقتها مكتملة', 'With a complete card')} v={n.full} /><Kpi x={l('لها مسئول في الطرفين', 'With an owner on both sides')} v={n.owners} /><Kpi x={l('لها سند قانوني', 'With a legal basis')} v={n.basis} tone={n.basis < n.all ? 'yellow' : 'green'} /></div>
    <div className="card"><label className="field"><T ar="ابحث عن جهة" en="Find a body" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>{xs.filter(hit).map((r) => { const x = agreement(s, r, NOW); return <div key={r.id} className="line small"><span><b><T x={bodyOf(s, r.a).name} /></b><To /><b><T x={bodyOf(s, r.b).name} /></b>{x.purpose ? <><br /><span className="muted"><T x={x.purpose} /></span></> : null}</span><Btn kind="sm keep" ar="البطاقة" en="Card" go={() => d({ t: 'net', tab: 'cards', rel: r.id })} /></div> })}</div></>
}
export function SharedServices() {
  const { s } = useApp(), [at, setAt] = useState(SHARED[0].id), x = SHARED.find((y) => y.id === at)!, name = (b: string) => bodyOf(s, b).name
  return <><div className="row">{SHARED.map((y) => <Btn key={y.id} kind="sm" x={y.name} pressed={y.id === at} go={() => setAt(y.id)} />)}</div>
    <div className="cols two"><div className="card svc-card"><h2><T x={x.name} /></h2><Line k={l('الجهة القائدة', 'Lead body')}><b><T x={name(x.lead)} /></b></Line>{Object.entries(x.parts).map(([b, y]) => <Line key={b} k={name(b)}><T x={y} /></Line>)}</div>
      <div className="card" data-focus><div className="row between"><h2><T ar="من البداية إلى النهاية" en="From start to finish" /></h2><Pill x={l('مثال توضيحي', 'Worked example')} /></div><ol className="walk">{x.line.map((y, i) => <li key={i}><b><T x={y.what} /></b><span className="small"><T x={name(y.body)} /> · <span className="muted">{y.at ? <T ar={`بعد ${count(y.at, x.unit, true).ar}`} en={`After ${count(y.at, x.unit).en}`} /> : <T ar="البداية" en="Start" />}</span></span></li>)}</ol></div></div></>
}
/** What the arbiter reads before deciding: how long each side held the request. */
export function BothSides({ q }: { q: Req }) {
  const { s } = useApp()
  if (!q.arb) return null
  const [from, to] = heldBy2(q, NOW), line = (id: string, n: number) => <div className="line small"><T x={bodyOf(s, id).name} /><T ar={`بقي لديه ${n ? count(n, 'day').ar : 'أقل من يوم'}`} en={`Held it for ${n ? count(n, 'day').en : 'less than a day'}`} /></div>
  return <div><p className="small"><Pill tone="yellow" x={l('عند الجهة الفاصلة', 'With the arbiter')} /></p><b className="small"><T ar="سجل الطرفين" en="Both sides’ record" /></b>{line(q.from, from)}{line(q.to, to)}</div>
}
