import { useState } from 'react'
import { capNow, fileNo } from './accounts'
import { count } from './count'
import { dealAt, siteOf, sitesOf } from './facility'
import { typeOf } from './catalog'
import { nameOf } from './kit'
import { bodyName, facOf, govName, SAMPLE_GOVS } from './places'
import { left, owed, payerAt, payNow, payRowsOf, priceOn, stateDecOf, toPlace, unplaced, visitsOf, type Fate, type StateDec } from './payer'
import { PAYER_RULES, STAYS, SYS, type Sys } from './profile/main/payer'
import { PRICED } from './fields'
import { l, type L } from './rules'
import { StopCard, Tabs } from './screensHospital'
import { Btn, day, N, NOW, Pill, T, useApp, useT } from './ui'

const DAY = 86_400_000, egp = (n: number): L => count(n, 'pound'), FATE: Record<keyof Fate, L> = { assets: l('الأصول', 'Assets'), staff: l('العاملون', 'Staff'), members: l('المنتفعون', 'Members') }
const iso = (ts: number) => new Date(ts).toISOString().slice(0, 10)
type Tab = 'people' | 'owed' | 'entry' | 'deals' | 'reports' | 'prices' | 'rules'
export function Payer() {
  const { s } = useApp(), c = capNow(s), at = c?.place.startsWith('b:') ? c.place.slice(2) : '', [tab, setTab] = useState<Tab>('people')
  if (c?.pid) return <Mine pid={c.pid} />
  if (c?.place.startsWith('f:')) return <Decisions place={c.place.slice(2)} />
  const ins = at === 'uhia' || at === 'hio', xs: [Tab, L][] = [...(ins ? [['people', l('المنتفعون', 'Members')] as [Tab, L]] : []), ['owed', l('المستحقات', 'What is owed')], ...(at === 'uhia' ? [['deals', l('العقود', 'Contracts')] as [Tab, L]] : []), ...(ins || at === 'eha' ? [['entry', l('دخول النظام', 'Joining the system')] as [Tab, L], ['reports', l('التقارير المعتمدة', 'Approved reports')] as [Tab, L]] : []), ...(at === 'cco' ? [['prices', l('الأسعار', 'Prices')] as [Tab, L]] : []), ['rules', l('القواعد', 'Rules')]], now = xs.some(([k]) => k === tab) ? tab : xs[0][0]
  return <div className="stack"><StopCard /><Tabs<Tab> at={now} go={setTab} xs={xs} />
    {now === 'people' ? <People /> : now === 'owed' ? <Owed at={at} /> : now === 'deals' ? <Deals /> : now === 'entry' ? <EntryPage edit={at === 'eha'} /> : now === 'reports' ? <Reports /> : now === 'prices' ? <Prices /> : <div className="card">{PAYER_RULES.map((r) => <div key={r.name.en} className="line small"><T x={r.name} /><span className="muted"><T x={r.src} /></span></div>)}</div>}</div>
}
function Mine({ pid }: { pid: string }) {
  const { s } = useApp(), sys = payerAt(s, pid, NOW), g = stateDecOf(s, pid, NOW), trip = visitsOf(s, pid), { live, past } = payNow(s, pid, NOW)
  return <div className="stack"><div className="card green" data-focus><p className="small muted"><T ar="من يدفع عنك اليوم" en="Who pays for you today" /></p><h2><T x={SYS[sys]} /></h2></div>
    {g ? <DecCard g={g} /> : null}
    {trip.length ? <div className="card"><h3><T ar="رحلة علاجك" en="Your treatment journey" /></h3>{trip.map((v) => <div key={v.no} className="line small"><span><b><T x={bodyName(s, v.at)} /></b> · <N>{v.no}</N>{v.plan ? <><br /><T ar="خطة العودة عند طبيب الأسرة" en="Return plan is with your family doctor" /></> : null}</span><span><T x={SYS[v.payer]} /><br /><N>{day(v.ts)}</N></span></div>)}</div> : null}
    {live ? <div className="card"><h3><T ar="نظامك الآن" en="Your system now" /></h3><div className="line small"><b><T x={SYS[live.sys]} /></b><span><T ar="منذ" en="since" /> <N>{day(live.from)}</N>{live.to ? <><br /><T ar="حتى" en="until" /> <N>{day(live.to)}</N></> : null}</span></div></div> : null}
    {past.length ? <div className="card"><h3><T ar="من قبل" en="Before" /></h3>{past.map((r) => <div key={r.id} className="line small"><T x={SYS[r.sys]} /><span><N>{day(r.from)}</N>{r.to ? <> – <N>{day(r.to)}</N></> : null}</span></div>)}</div> : null}
    <p className="small muted"><T ar="الإسعاف والتطعيم وتنظيم الأسرة مجانًا في كل الأنظمة." en="Ambulance, vaccination and family planning are free in every system." /></p></div>
}
function DecCard({ g, act }: { g: StateDec; act?: boolean }) {
  const { s, d } = useApp(), [n, setN] = useState(''), [what, setWhat] = useState('')
  return <div className="card"><h3><T ar="قرار علاج على نفقة الدولة" en="State-funded decision" /></h3>{act ? <p><T x={nameOf(s, g.pid)} /></p> : null}<p><b><T x={egp(left(g))} /></b> <T ar="متبقية من" en="left of" /> <T x={egp(g.amount)} /></p><p className="small muted"><N>{g.no}</N> · <T x={facOf(s, g.place)?.name ?? l(g.place, g.place)} /> · <T ar="حتى" en="until" /> <N>{day(g.to)}</N></p>{g.used.map((u, i) => <div key={i} className="line small"><span>{u.what}</span><T x={egp(u.n)} /></div>)}
    {act ? <><label className="field"><T ar="الخدمة" en="Service" /><input value={what} onChange={(e) => setWhat(e.target.value)} /></label><label className="field"><T ar="المبلغ" en="Amount" /><input type="number" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></label><Btn kind="fill" ar="سجّل الصرف" en="Record the spending" go={() => d({ t: 'grantUse', id: g.id, n: +n, what })} /></> : null}</div>
}
function Decisions({ place }: { place: string }) {
  const { s } = useApp(), xs = s.stateDecs.filter((g) => g.place === place)
  return <div className="stack"><StopCard />{xs.length ? xs.map((g) => <DecCard key={g.id} g={g} act />) : <p className="small muted"><T ar="لا قرارات لهذه المنشأة." en="No decisions for this facility." /></p>}</div>
}
/** The insurer knows a person by a fixed number, and sees no name here. */
function People() {
  const { s, d } = useApp(), t = useT(), c = capNow(s), own: Sys = c?.place === 'b:hio' ? 'hio' : 'uhi', [q, setQ] = useState(''), [sys, setSys] = useState<Sys>('uhi'), [from, setFrom] = useState(iso(NOW)), [why, setWhy] = useState('')
  const xs = s.patients.filter((p) => payerAt(s, p.id, NOW) === own), one = s.patients.find((p) => fileNo(p.id) === q.trim().toLowerCase())
  return <><div className="grid">{(Object.keys(SYS) as Sys[]).map((k) => <div key={k} className="card kpi"><b className="big"><N>{s.patients.filter((p) => payerAt(s, p.id, NOW) === k).length}</N></b><T x={SYS[k]} /></div>)}</div>
    <div className="card"><label className="field"><T ar="رقم المنتفع" en="Member number" /><input dir="ltr" value={q} placeholder={xs[0] ? fileNo(xs[0].id) : ''} onChange={(e) => setQ(e.target.value)} /></label>{one ? <>{payRowsOf(s, one.id).map((r) => <div key={r.id} className="line small"><T x={SYS[r.sys]} /><span><N>{day(r.from)}</N>{r.to ? <> – <N>{day(r.to)}</N></> : null}</span></div>)}
      <label className="field"><T ar="انقله إلى" en="Move to" /><select value={sys} onChange={(e) => setSys(e.target.value as Sys)}>{(Object.keys(SYS) as Sys[]).map((k) => <option key={k} value={k}>{t(SYS[k])}</option>)}</select></label><label className="field"><T ar="من تاريخ" en="From" /><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label>
      <div className="row"><Btn kind="fill" ar="انقل" en="Move" go={() => d({ t: 'payMove', pid: one.id, sys, from: Date.parse(from), why })} /><Btn kind="sm" ar="افتح نظامًا إضافيًا" en="Open a second system" go={() => d({ t: 'payAdd', pid: one.id, sys, from: Date.parse(from) })} /></div></> : xs[0] ? <Btn kind="sm" ar="جرّب رقمًا توضيحيًا" en="Try a sample number" go={() => setQ(fileNo(xs[0].id))} /> : null}</div></>
}
function Owed({ at }: { at: string }) {
  const { s } = useApp(), sys: Sys | null = at === 'uhia' ? 'uhi' : at === 'hio' ? 'hio' : null, xs = sys ? owed(s, { payer: sys }) : owed(s, { at }), vs = s.tripVisits.filter((v) => (sys ? v.payer === sys : v.at === at))
  return <div className="card"><h3>{sys ? <T ar="ما على الجهة لغيرها" en="What this body owes to others" /> : <T ar="ما للجهة عند الدافعين" en="What payers owe to this body" />}</h3>{xs.length ? xs.map((x) => <div key={x.at + x.payer} className="line"><span><T x={sys ? bodyName(s, x.at) : SYS[x.payer]} /> · <T x={count(x.n, 'visit')} /></span><b><T x={egp(x.sum)} /></b></div>) : <p className="small muted"><T ar="لا زيارات محالة بعد." en="No referred visits yet." /></p>}
    {vs.length ? <details><summary className="small"><T ar="الزيارات" en="Visits" /></summary>{vs.map((v) => <div key={v.no} className="line small"><span><N>{fileNo(v.pid)}</N> · <N>{v.sentNo}</N> → <N>{v.no}</N></span><T x={egp(v.cost)} /></div>)}</details> : null}</div>
}
function Deals() {
  const { s } = useApp(), xs = sitesOf(s).filter((x) => dealAt(s, x.id, NOW).st !== 'none')
  return <div className="card">{xs.map((x) => { const y = dealAt(s, x.id, NOW), alt = s.alts[x.id]; return <div key={x.id} className="line small"><span><b><T x={x.name} /></b>{alt ? <><br /><T ar="البديل:" en="Alternative:" /> <T x={siteOf(s, alt)?.name ?? l(alt, alt)} /></> : null}</span><Pill tone={y.st === 'valid' ? 'green' : 'red'} x={y.st === 'valid' ? l('متعاقدة', 'Contracted') : l('انتهى، والعلاج الجاري مستمر', 'Ended, current treatment goes on')} /></div> })}</div>
}
function EntryPage({ edit }: { edit: boolean }) {
  const { s, d } = useApp(), t = useT(), [gov, setGov] = useState(SAMPLE_GOVS[0].id), tx = s.tx.find((x) => x.type === 'govjoin' && (x.data?.gov ?? SAMPLE_GOVS[0].id) === gov), miss = unplaced(s, gov, NOW), xs = toPlace(s, gov, NOW)
  return <><label className="field"><T x={l('{governorate}', '{Governorate}')} /><select value={gov} onChange={(e) => setGov(e.target.value)}>{SAMPLE_GOVS.map((g) => <option key={g.id} value={g.id}>{t(govName(g.id))}</option>)}</select></label>
    <div className="card"><h3><T ar="خطوات الدخول" en="Entry steps" /></h3><ol className="small">{typeOf('govjoin').steps.map((_, i) => <li key={i}><T x={STEP[i]} /> {tx && (tx.status === 'done' || i < tx.at) ? <Pill tone="green" x={l('تمت', 'Done')} /> : tx && i === tx.at ? <Pill tone="yellow" x={l('الآن', 'Now')} /> : null}</li>)}</ol></div>
    <div className="card"><h3><T ar="مصير الأصول والعاملين والمنتفعين" en="Destiny of assets, staff and members" /></h3>{miss.length ? <Pill tone="red" x={l(`${miss.length} بلا مصير مكتوب`, `${miss.length} with no written destiny`)} /> : <Pill tone="green" x={l('كلها مكتوبة', 'All written')} />}{xs.map((f) => <div key={f.id} className="line small"><span><T x={f.name} /></span><span className="row">{(Object.keys(FATE) as (keyof Fate)[]).map((k) => { const v = s.fates[f.id]?.[k]; return v ? <Pill key={k} tone={v === 'move' ? 'green' : 'gray'} x={l(`${FATE[k].ar}: ${v === 'move' ? 'تنتقل' : 'تبقى'}`, `${FATE[k].en}: ${v === 'move' ? 'move' : 'stay'}`)} /> : edit ? <Btn key={k} kind="sm" x={FATE[k]} go={() => d({ t: 'fateSet', place: f.id, k, v: STAYS.includes(f.type) ? 'stay' : 'move' })} /> : <Pill key={k} tone="yellow" x={FATE[k]} /> })}</span></div>)}</div></>
}
const STEP: L[] = [l('حصر المنشآت', 'Count the facilities'), l('ما ينقص الاعتماد', 'What accreditation still needs'), l('التأهيل وقرار الضم', 'Prepare, and the joining decision'), l('نقل الأصول والعاملين', 'Move assets and staff'), l('نقل المنتفعين', 'Move the members'), l('أول يوم تشغيل', 'First day of work'), l('تقرير 100 يوم', 'The 100-day report')]
function Reports() {
  const { s, d } = useApp(), xs = s.frozen.slice().reverse()
  return xs.length ? <>{xs.map((r) => <div key={r.id} className="card"><h3><T x={typeOf(r.type).name} /></h3><p className="small muted"><N>{r.no}</N> · <N>{day(r.ts)}</N></p>{r.rows.map((x) => <div key={x.name.en} className="line"><T x={x.name} /><span className="row"><b><N>{x.v.toLocaleString('en')}</N></b><Btn kind="sm" ar="المصدر" en="Source" go={() => d({ t: 'nav', to: x.to })} /></span></div>)}</div>)}</> : <p className="small muted"><T ar="لا تقارير معتمدة بعد." en="No approved reports yet." /></p>
}
function Prices() {
  const { s } = useApp(), [on, setOn] = useState(iso(NOW)), ts = Date.parse(on) + DAY / 2
  return <div className="card"><label className="field"><T ar="سعر يوم الخدمة" en="Price on the day of service" /><input type="date" value={on} onChange={(e) => setOn(e.target.value)} /></label>{PRICED.map(([k, n]) => <div key={k} className="line"><T x={n} /><b><T x={egp(priceOn(s, k, ts))} /></b></div>)}<h3><T ar="كل الأسعار بتاريخ سريانها" en="All prices with their dates" /></h3>{s.priceRows.slice().sort((a, b) => b.from - a.from).map((p, i) => <div key={i} className="line small"><span><T x={PRICED.find(([k]) => k === p.item)?.[1] ?? l(p.item, p.item)} /> · <N>{day(p.from)}</N></span><T x={egp(p.price)} /></div>)}</div>
}
