import { useState } from 'react'
import { capNow } from './accounts'
import { typeOf } from './catalog'
import { siteOf, siteOfTx } from './facility'
import { holder } from './flow'
import { disputeFile, errAt, errVisits, namedOf, onPanel, reportBy, type AmbTrip } from './liability'
import { districtName, facOf } from './places'
import { mayWork, pracName } from './practice'
import { CARS, CAUSES, LIAB_RULES, PANELS, RESULTS } from './profile/main/liability'
import { say } from './profile/sample/say'
import { l, type L } from './rules'
import { StopCard, Tabs } from './screensHospital'
import type { Tx } from './flow'
import { Btn, clock, day, N, NOW, Pill, T, useApp, useT } from './ui'

const named = (xs: [string, L][], k?: string): L => xs.find(([x]) => x === k)?.[1] ?? l('—', '—')
export function Liability() {
  const { s } = useApp(), c = capNow(s), [tab, setTab] = useState<'cases' | 'disputes' | 'lessons' | 'rules'>('cases'), inside = onPanel(c), all = s.tx.filter((x) => x.type === 'mederr')
  if (c?.pid) return <Mine pid={c.pid} />
  const xs: ['cases' | 'disputes' | 'lessons' | 'rules', L][] = [...(inside ? [['cases', l('الشكاوى', 'Complaints')] as ['cases', L]] : [['disputes', l('المنازعات', 'Disputes')] as ['disputes', L]]), ['lessons', l('دروس دون أسماء', 'Lessons, no names')], ['rules', l('المدد', 'Periods')]], at = xs.some(([k]) => k === tab) ? tab : xs[0][0]
  return <div className="stack"><StopCard /><Tabs at={at} go={setTab} xs={xs} />
    {at === 'cases' ? all.map((x) => <Case key={x.id} x={x} />) : at === 'disputes' ? <Disputes /> : at === 'lessons' ? <div className="card">{s.lessons.slice().reverse().map((y) => <div key={y.id} className="line small"><T x={named(CAUSES, y.cause)} /><N>{day(y.ts)}</N></div>)}</div>
      : <div className="card">{LIAB_RULES.map((r) => <div key={r.name.en} className="line small"><T x={r.name} /><span className="muted"><T x={r.src} /></span></div>)}</div>}</div>
}
function Case({ x }: { x: Tx }) {
  const { s, d } = useApp(), c = capNow(s), e = s.errs[x.id], at = errAt(s, x), who = namedOf(s, c, x.id)
  return <div className="card"><h3><T x={say(x.title)} /></h3><p className="small muted"><N>{x.no}</N> · <T x={facOf(s, x.fac)?.name ?? l('منشأة', 'A facility')} /></p><p><Pill tone={at.until ? 'yellow' : 'green'} x={at.where} /> {at.until ? <span className="small"><T ar="حتى" en="until" /> <N>{day(at.until)}</N></span> : null}</p>
    {x.status === 'open' && x.at < 2 ? <p className="small"><T ar="موعد التقرير" en="Report due" /> <N>{day(reportBy(x))}</N></p> : null}
    {who ? <p className="small"><T ar="الممارس:" en="Practitioner:" /> <b><T x={who} /></b></p> : null}{e?.panel ? <p className="small"><T x={PANELS.find((p) => p.id === e.panel)?.name ?? l('', '')} /></p> : null}{e?.result && x.at > 1 ? <p className="small"><T x={named(RESULTS, e.result)} /></p> : null}
    {holder(x) ? <Btn kind="sm" ar="افتح الطلب" en="Open the request" go={() => { d({ t: 'hub', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /> : null}</div>
}
function Mine({ pid }: { pid: string }) {
  const { s, d } = useApp(), t = useT(), vs = errVisits(s, pid), [visit, setVisit] = useState(vs[0]?.id ?? ''), [who, setWho] = useState(''), [text, setText] = useState(''), [why, setWhy] = useState(''), v = vs.find((y) => y.id === visit), xs = s.tx.filter((x) => x.type === 'mederr' && x.pid === pid)
  return <div className="stack"><StopCard />{xs.map((x) => { const at = errAt(s, x), e = s.errs[x.id]; return <div key={x.id} className="card"><h3><T x={say(x.title)} /></h3><p className="small muted"><T ar="شكواك الآن" en="Your complaint now" /></p><p><b><T x={at.where} /></b></p>{at.until ? <p className="small"><T ar="تنتهي المدة في" en="The period ends on" /> <N>{day(at.until)}</N></p> : null}{e?.result && x.status === 'done' ? <p><Pill tone="blue" x={named(RESULTS, e.result)} /></p> : null}
      {x.status === 'done' && !e?.appeal && !e?.waived ? <><label className="field"><T ar="سبب التظلم" en="Reason for the appeal" /><input value={why} onChange={(k) => setWhy(k.target.value)} /></label><Btn kind="sm" ar="تظلّم من التقرير" en="Appeal the report" go={() => d({ t: 'errAppeal', id: x.id, why })} /></> : null}</div> })}
    <div className="card" data-focus><h3><T ar="شكوى خطأ طبي" en="Medical error complaint" /></h3><p className="small muted"><T ar="سرية، ولا يراها من تشتكي منه قبل اللجنة." en="Confidential, and heard by a committee only." /></p>{vs.length ? <><label className="field"><T ar="الزيارة" en="Visit" /><select value={visit} onChange={(e) => setVisit(e.target.value)}>{vs.map((y) => <option key={y.id} value={y.id}>{t(facOf(s, y.fac)?.name ?? l(y.fac, y.fac))} · {day(y.ts)}</option>)}</select></label>
      <label className="field"><T ar="الممارس (اختياري)" en="Practitioner (optional)" /><select value={who} onChange={(e) => setWho(e.target.value)}><option value="">—</option>{s.pracs.filter((p) => v && p.works.includes(v.fac) && mayWork(p, NOW)).map((p) => <option key={p.id} value={p.id}>{t(pracName(p))}</option>)}</select></label>
      <label className="field"><T ar="ماذا حدث؟" en="What happened?" /><textarea value={text} onChange={(e) => setText(e.target.value)} /></label><Btn kind="fill" ar="أرسل الشكوى" en="Send the complaint" go={() => d({ t: 'errNew', visit, named: who || undefined, text })} /></> : <p className="small"><T ar="لا زيارات في ملفك." en="No visits in your record." /></p>}</div></div>
}
/** Both sides open the same papers and see the same periods. */
function Disputes() {
  const { s } = useApp(), c = capNow(s), here = c && /^[fp]:/.test(c.place) ? c.place.slice(2) : null, xs = s.tx.filter((x) => ['insdispute', 'accappeal'].includes(x.type) && (!here || (siteOfTx(x) ?? x.fac) === here) && (here || (x.type === 'insdispute') === (c?.place === 'b:uhia')))
  return xs.length ? <>{xs.map((x) => { const site = siteOfTx(x) ?? x.fac ?? ''; return <div key={x.id} className="card"><h3><T x={say(x.title)} /></h3><p className="small muted"><T x={typeOf(x.type).name} /> · <T x={siteOf(s, site)?.name ?? l('', '')} /> · <N>{x.no}</N></p><p>{holder(x) ? <><Pill tone="yellow" x={l('القرار قبل', 'Decision before')} /> <N>{day(x.due)}</N></> : <Pill tone="green" x={l('صدر القرار', 'Decided')} />}</p>{disputeFile(s, x, NOW).map((y) => <div key={y.name.en} className="line small"><T x={y.name} /><T x={y.v} /></div>)}</div> })}</> : <p className="small muted"><T ar="لا منازعات." en="No disputes." /></p>
}
export function Ambulance() {
  const { s, d } = useApp(), c = capNow(s), here = c?.place.startsWith('f:') ? c.place.slice(2) : null, open = s.trips.filter((t) => !t.took && (!here || t.to === here)), done = s.trips.filter((t) => t.took && (!here || t.to === here)), mins = done.map((t) => Math.round((t.took!.ts - t.called) / 60_000)), busy = s.trips.filter((t) => !t.took).map((t) => t.car), wait = s.tx.filter((x) => x.type === 'ambcall' && holder(x) && (!here || x.fac === here))
  const row = (t: AmbTrip) => <div key={t.tx} className="card"><h3><T x={CARS.find((y) => y.id === t.car)!.name} /> · <T x={districtName(t.dist)} /></h3><p className="small"><T ar="البلاغ" en="Call" /> <N>{clock(t.called)}</N>{t.gave ? <> · <T ar="سلّم المسعف" en="Crew handed over" /> <N>{clock(t.gave.ts)}</N></> : null}{t.took ? <> · <T ar="استلم المستشفى" en="Hospital received" /> <N>{clock(t.took.ts)}</N></> : null}</p><Pill tone={t.took ? 'green' : t.gave ? 'yellow' : 'blue'} x={t.took ? l('تسليم بتوقيعين', 'Handed over, two signatures') : t.gave ? l('ينتظر توقيع المستشفى', 'Awaits the hospital’s signature') : l('في الطريق', 'On the way')} /></div>
  return <div className="stack"><StopCard />{here ? null : <><div className="card"><h3><T ar="السيارات" en="Cars" /></h3>{CARS.map((x) => <div key={x.id} className="line small"><span><T x={x.name} /> · <T x={districtName(x.dist)} /></span><Pill tone={busy.includes(x.id) ? 'yellow' : 'green'} x={busy.includes(x.id) ? l('في رحلة', 'On a trip') : l('متاحة', 'Free')} /></div>)}</div>{mins.length ? <p><T ar="متوسط من البلاغ إلى التسليم:" en="Average from call to handover:" /> <b><N>{Math.round(mins.reduce((a, b) => a + b, 0) / mins.length)}</N></b> <T ar="دقيقة" en="minutes" /></p> : null}</>}
    <h3><T ar="البلاغات المفتوحة" en="Open calls" /></h3>{wait.map((x) => <div key={x.id} className="line"><span><b><T x={say(x.title)} /></b> · <N>{x.no}</N></span><Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /></div>)}{open.map(row)}{done.slice(-5).reverse().map(row)}<p className="small muted"><T ar="لا سؤال عن التأمين، ولا انتظار لموافقة." en="No question about insurance, and no waiting for approval." /></p></div>
}
