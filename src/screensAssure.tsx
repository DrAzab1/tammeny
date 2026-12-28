import { useState } from 'react'
import { AUDIT, auditor, findsBy, FOLLOWS_RISK, itemState, lateFinds, levelOf, planOf, scoreOf, type AudTab, type Row } from './assure'
import { controlOf } from './controls'
import { count } from './count'
import { dep } from './org'
import { nameOfPerson } from './people'
import { bodyOf, FIND_ST, N as node, type Review } from './relations'
import { l, type L } from './rules'
import { say } from './profile/sample/say'
import { Tabs } from './screensHospital'
import { Btn, clock, day, Kpi, N, NOW, Pill, T, To, useApp } from './ui'

const QUARTERS: L[] = [l('الربع الأول', 'First quarter'), l('الربع الثاني', 'Second quarter'), l('الربع الثالث', 'Third quarter'), l('الربع الرابع', 'Fourth quarter')]
const STATE: Record<'planned' | 'running' | 'done', [string, L]> = { planned: ['blue', l('مخططة', 'Planned')], running: ['yellow', l('جارية', 'Under way')], done: ['green', l('مكتملة', 'Complete')] }
const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>

export function AuditTabs() {
  const { s, d } = useApp()
  return <Tabs<AudTab> at={s.aud} go={(tab) => d({ t: 'aud', tab })} xs={[['cases', l('البلاغات والعينات', 'Reports and samples')], ['plan', l('خطة المراجعة', 'Audit plan')], ['late', l('التوصيات', 'Recommendations'), lateFinds(findsBy(s, node(AUDIT)), NOW).length]]} />
}
export function AuditPlan() {
  const { s, d } = useApp()
  return <><p className="muted"><T ar="خطة سنوية مرتبة حسب درجة الخطر." en="A yearly plan, ordered by risk." /></p>
    <div className="grid wide">{planOf(s).map((x) => { const r = s.risks.find((y) => y.id === x.risk)!, [tone, level] = levelOf(r), st = itemState(s, x), v = s.reviews.find((y) => y.id === x.rev)
      return <div key={x.id} className="card"><div className="row between"><h2><T x={x.title} /></h2><Pill tone={STATE[st][0]} x={STATE[st][1]} /></div><p className="small"><T x={dep(x.dept)} /> · <T x={QUARTERS[x.q - 1]} /></p>
        <p className="small"><T ar="الخطر:" en="Risk:" /> <T x={r.name} /> <Pill tone={tone} x={level} /></p>
        {v ? <><p className="small muted"><N>{v.no}</N> · <T x={nameOfPerson(x.by!)} /></p><Btn kind="sm" ar="افتح المراجعة" en="Open the review" go={() => { d({ t: 'net', tab: 'reviews', sel: v.id }); d({ t: 'nav', to: 'between' }) }} /></>
          : <div className="row">{([1, 2] as const).map((k) => <Btn key={k} kind="sm" x={l(`ابدأ: ${nameOfPerson(auditor(k)).ar}`, `Start: ${nameOfPerson(auditor(k)).en}`)} go={() => d({ t: 'audStart', id: x.id, who: k })} />)}</div>}</div> })}</div></>
}
const FindLine = ({ x }: { x: Row }) => { const { s } = useApp(), { v, f } = x; return <div className="line small"><span><b><T x={say(f.text)} /></b><br /><N>{v.no}</N> · <T x={bodyOf(s, v.dept).name} />{f.plan ? <> · <T x={say(f.plan.owner)} /> · <N>{day(f.plan.due)}</N></> : null}{f.against ? <><br /><T ar="سبب الرفض:" en="Reason for rejecting:" /> <T x={say(f.against.why)} /></> : null}</span><Pill tone={FIND_ST[f.st][0]} x={FIND_ST[f.st][1]} /></div> }
export function Recommendations() {
  const { s, d } = useApp(), all = findsBy(s, node(AUDIT)), late = lateFinds(all, NOW), against = all.filter((x) => x.f.st === 'rejected'), open = all.filter((x) => x.f.st !== 'closed')
  const send = () => { d({ t: 'letterNew', to: 'minister', subject: s.lang === 'en' ? 'Internal audit report' : 'تقرير المراجعة الداخلية', body: s.lang === 'en' ? `Open findings: ${open.length}. Past their date: ${late.length}. Rejected: ${against.length}.` : `ملاحظات مفتوحة: ${open.length}. فات موعدها: ${late.length}. مرفوضة: ${against.length}.`, urgent: false }); d({ t: 'nav', to: 'letters' }) }
  return <><div className="grid"><Kpi x={l('ملاحظات مفتوحة', 'Open findings')} v={open.length} /><Kpi x={l('فات موعدها', 'Past their date')} v={late.length} tone={late.length ? 'red' : 'green'} /><Kpi x={l('رفضتها الإدارة', 'Rejected')} v={against.length} /></div>
    <div className="cols two"><div className="card"><h2><T ar="توصيات فات موعدها" en="Recommendations past their date" /></h2>{late.length ? late.map((x) => <FindLine key={x.f.id} x={x} />) : none}</div><div className="card"><h2><T ar="ملاحظات مرفوضة وأسبابها" en="Rejected findings and reasons" /></h2>{against.length ? against.map((x) => <FindLine key={x.f.id} x={x} />) : none}</div></div>
    <div><Btn kind="fill" ar="اكتب التقرير إلى {leader}" en="Write the report to {leader}" go={send} /></div></>
}
export function RiskRegister() {
  const { s, d } = useApp()
  return <><p className="small muted"><T ar="يتابعه:" en="Followed by:" /> <T x={dep(FOLLOWS_RISK)} /> · <T ar="الدرجة = الاحتمال × الأثر" en="Score = likelihood × effect" /></p>
    <div className="grid wide">{[...s.risks].sort((a, b) => scoreOf(b) - scoreOf(a)).map((r) => { const [tone, level] = levelOf(r), t = s.tests[r.control]
      return <div key={r.id} className="card svc-card"><div className="row between"><h3><T x={r.name} /></h3><Pill tone={tone} x={level} /></div>
        <div className="line small"><b><T ar="المسئول" en="Owner" /></b><T x={dep(r.owner)} /></div><div className="line small"><b><T ar="الاحتمال × الأثر" en="Likelihood × effect" /></b><N>{r.like} × {r.effect} = {scoreOf(r)}</N></div><div className="line small"><b><T ar="الضابط" en="Control" /></b><T x={controlOf(r.control).name} /></div>
        <div className="line small"><b><T ar="آخر اختبار" en="Last test" /></b>{t ? <span><Pill tone={t.ok ? 'green' : 'red'} x={t.ok ? l('نجح', 'Passed') : l('فشل', 'Failed')} /> <N>{day(t.ts)}</N></span> : <T ar="لا توجد بيانات بعد" en="No data yet" />}</div><div className="line small"><b><T ar="الخطوة التالية" en="Next step" /></b><T x={r.next} /></div>
        <Btn kind="sm quiet" ar="محاكاة: فشل الاختبار" en="Simulate: the test fails" go={() => d({ t: 'ctlTest', id: r.control, ok: false })} /></div> })}</div></>
}
/** The file an outside body reads during one review: papers and findings, with no button that changes anything. */
export function PassBox({ v }: { v: Review }) {
  const { s, d } = useApp(), [days, setDays] = useState('14'), [open, setOpen] = useState(false), p = s.passes.find((x) => x.rev === v.id), live = !!p && p.until > NOW
  if (!v.by.startsWith('x-')) return null
  return <div className="stack"><h3><T ar="ملف للقراءة فقط" en="Read-only file" /></h3>
    {p ? <p className="small"><Pill tone={live ? 'green' : 'red'} x={live ? l('متاح', 'Available') : l('انتهت مدته', 'Expired')} /> <T ar="حتى" en="Until" /> <N>{day(p.until)}</N> · <T ar={`فُتح ${count(p.seen.length, 'time').ar}`} en={`Opened ${count(p.seen.length, 'time').en}`} /></p> : null}
    {live ? <div className="row"><Btn kind="sm" x={l(`افتح باسم ${bodyOf(s, v.by).name.ar}`, `Open as ${bodyOf(s, v.by).name.en}`)} go={() => { d({ t: 'passOpen', id: p.id }); setOpen(true) }} /><Btn kind="sm red" ar="أنهِ المدة" en="End it now" go={() => d({ t: 'passEnd', id: p.id })} /></div>
      : <div className="row"><label className="days"><input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} /> <T ar="المدة بالأيام" en="days" /></label><Btn kind="sm" ar="أتح الملف" en="Give the file" go={() => d({ t: 'passGive', rev: v.id, days: +days })} /></div>}
    {open && live ? <div className="card note"><p className="small"><N>{v.no}</N> · <T x={bodyOf(s, v.by).name} /><To /><T x={bodyOf(s, v.dept).name} /></p>{v.docs.map((x) => <div key={x.id} className="line small"><T x={say(x.name)} />{x.given ? <T x={say(x.given)} /> : <T ar="لم يُسلّم" en="Not given" />}</div>)}{v.finds.map((f) => <div key={f.id} className="line small"><T x={say(f.text)} /><T x={FIND_ST[f.st][1]} /></div>)}
      <b className="small"><T ar="سجل الفتح" en="Opening log" /></b>{p.seen.map((x) => <p key={x} className="small"><N>{day(x)} {clock(x)}</N></p>)}</div> : null}</div>
}
