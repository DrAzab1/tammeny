import { useState, type ReactNode } from 'react'
import { aboutChild, ASSUME, bundle, fair, falseShare, hear, paper, placeNow, plansOf, readyOf, results, shareOf, todayOf, tryIt, WARN_NAME, warnsOf, type Advice, type WarnKind } from './ahead'
import type { Cap } from './accounts'
import { relatives } from './family'
import { typeOf } from './catalog'
import { count } from './count'
import { SAMPLE_GOVS } from './places'
import { l, type L } from './rules'
import { Open } from './screensEmr'
import { MyNumbers } from './screensOurs'
import { StopCard } from './screensHospital'
import { Btn, clock, day, N, NOW, Pill, T, useApp, useT } from './ui'

/** Every automatic line shows its reason, its source and who reviewed it, and anyone can call it wrong. */
function Adv({ a, children, tone = '' }: { a: Advice; children?: ReactNode; tone?: string }) {
  const { d } = useApp()
  return <div className={`task ${tone}`}><span className="grow"><b><T x={a.x} /></b><details className="small"><summary><T ar="لماذا؟" en="Why?" /></summary><p><T ar="السبب:" en="Reason:" /> <T x={a.why} /></p><p><T ar="المصدر:" en="Source:" /> <T x={a.src} /></p><p><T ar="المراجعة: قاعدة مقترحة، لم تعتمدها لجنة بعد" en="Review: a proposed rule, not yet approved" /></p><Btn kind="sm" ar="هذا خطأ" en="This is wrong" go={() => d({ t: 'fwWrong', id: a.id })} /></details></span>{children}</div>
}
/** One line: what matters most today, and why. */
export function MyDay({ rest }: { rest: ReactNode }) {
  const { s, d } = useApp(), x = todayOf(s, s.me, NOW)
  if (!x) return rest
  return <section className="card green"><h2><T ar="يومي الصحي" en="My health today" /></h2><Adv a={x}><Btn kind="sm fill" ar="افتح" en="Open" go={() => d({ t: 'door5', no: x.no, ask: x.ask })} /></Adv></section>
}
export function SayIt() {
  const { s, d } = useApp(), [text, setText] = useState(''), [asked, setAsked] = useState(''), r = asked ? hear(asked) : null, kids = aboutChild(asked) && s.me === s.user ? relatives(s, s.user, 'child') : [], er = () => { d({ t: 'whom', whom: 'street' }); d({ t: 'me', tab: 'services' }); d({ t: 'nav', to: 'me' }) }
  const go = () => { setAsked(text.trim()); if (hear(text)?.red) er() }
  return <section className="card"><h2><T ar="قل ما تحتاجه" en="Say what you need" /></h2>
    <label className="field"><T ar="اكتب بكلامك. لا يخرج النص من جهازك." en="Write it your way. It stays on your device." /><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) go() }} /></label><div><Btn kind="sm fill" ar="ابحث" en="Find" disabled={!text.trim()} go={go} /></div>
    {asked && !r ? <div role="status"><p><T ar="لم نفهم الطلب. اختر من الأبواب، أو أرسله إلى شخص." en="Not understood. Choose a door, or ask a person." /></p><Btn kind="sm" ar="لم أجد ما أحتاجه" en="I did not find what I need" go={() => d({ t: 'door5', ask: 'm157' })} /></div> : null}
    {r && !r.red ? <div className="stack" role="status"><b><T x={r.said.name} /></b>{kids.length ? <div className="row"><T ar="لمن؟" en="For whom?" />{kids.map((k) => <Btn key={k.pid} kind="sm" x={s.patients.find((p) => p.id === k.pid)!.name} go={() => d({ t: 'whom', whom: 'child', pid: k.pid })} />)}</div> : null}
      {r.said.ask.length ? <><p className="small"><T ar="هل يوجد شيء من هذا؟" en="Is any of these happening?" /></p>{r.said.ask.map((q) => <button type="button" key={q.en} className="task red" onClick={er}><T x={q} /></button>)}</> : null}
      <div><Btn kind="fill" x={l(`لا يوجد. افتح: ${typeOf(r.said.svc).name.ar}`, `None. Open: ${typeOf(r.said.svc).name.en}`)} go={() => d({ t: 'door5', ask: r.said.svc })} /></div></div> : null}</section>
}
function Plans() {
  const { s, d } = useApp(), xs = plansOf(s, s.me, NOW), [off, setOff] = useState<string[]>([])
  return <>{xs.map((p) => <section key={p.id} className="card"><h2><T x={p.x} /></h2>{p.said ? p.said.length ? p.said.map((t) => <div key={t} className="line"><T x={typeOf(t).name} /><Btn kind="sm" ar="ابدأ" en="Start" go={() => d({ t: 'door5', ask: t })} /></div>) : <p className="small muted"><T ar="لم تختر شيئًا" en="You chose nothing" /></p>
    : <>{p.take.map((t) => <label key={t} className="tick"><input type="checkbox" checked={!off.includes(p.id + t)} onChange={() => setOff(off.includes(p.id + t) ? off.filter((x) => x !== p.id + t) : [...off, p.id + t])} /><T x={typeOf(t).name} /></label>)}<div><Btn kind="sm fill" ar="أوافق على الخطة" en="I agree to the plan" go={() => d({ t: 'fwPlan', id: p.id, take: p.take.filter((t) => !off.includes(p.id + t)) })} /></div></>}
    <Adv a={{ ...p, x: l('لا يبدأ شيء دون موافقتك', 'Nothing starts without your consent') }} /></section>)}</>
}
function Home7() {
  const { s, d } = useApp(), on = !!s.home[s.me], xs = s.sent.filter((x) => x.pid === s.me).slice(-3).reverse(), [sys, setSys] = useState('128'), [dia, setDia] = useState('82')
  return <details className="card"><summary><b><T ar="قياسات المنزل" en="Home readings" /></b> <Pill tone={on ? 'green' : 'gray'} x={on ? l('تصل إلى طبيبك', 'Sent to your doctor') : l('متوقفة', 'Off')} /></summary>
    <p className="small"><T ar="يصل القياس من جهازك وحده، وتوقفه متى أردت." en="Your device sends each reading. Stop it at any time." /></p><div><Btn kind="sm fill" x={on ? l('أوقف الإرسال', 'Stop sending') : l('أوافق على الإرسال', 'I agree to send')} go={() => d({ t: 'fwHome', on: !on })} /></div>
    {on ? <div className="row"><label className="field"><T ar="الانقباضي" en="Systolic" /><input inputMode="numeric" value={sys} onChange={(e) => setSys(e.target.value)} /></label><label className="field"><T ar="الانبساطي" en="Diastolic" /><input inputMode="numeric" value={dia} onChange={(e) => setDia(e.target.value)} /></label><Btn kind="sm" ar="محاكاة: قياس من الجهاز" en="Simulate a device reading" go={() => d({ t: 'fwRead', sys: +sys, dia: +dia })} /></div> : null}
    {xs.map((x) => <div key={x.ts} className="line small"><N>{x.sys}/{x.dia}</N><N>{day(x.ts)}</N></div>)}</details>
}
function Move() {
  const { s, d } = useApp(), [ok, setOk] = useState(false), mine = s.shared.filter((x) => x.pid === s.me).at(-1), live = mine && shareOf(s, mine.code, NOW)
  return <details className="card"><summary><b><T ar="خذ ملفك معك" en="Take your record with you" /></b></summary><p className="small"><T ar="ملف بصيغة HL7 FHIR يقرؤه أي نظام صحي." en="An HL7 FHIR file any health system can read." /></p>
    <label className="tick"><input type="checkbox" checked={ok} onChange={() => setOk(!ok)} /><T ar="أوافق على نقل الحساسية والتشخيص والأدوية" en="I agree to share allergies, diagnoses and medicines" /></label><div><Btn kind="sm fill" ar="أنشئ رابطًا لمدة 24 ساعة" en="Make a 24-hour link" go={() => d({ t: 'fwShare', agree: ok })} /></div>
    {live ? <><div className="line"><b className="code ltr">{live.code}</b><span className="small"><T ar="ينتهي" en="Ends" /> <N>{day(live.until)} {clock(live.until)}</N></span></div><div><Btn kind="sm" ar="أوقف الرابط الآن" en="End the link now" go={() => d({ t: 'fwShareEnd', code: live.code })} /></div><details><summary className="small"><T ar="محتوى الملف" en="What the file holds" /></summary><pre className="ltr small json">{JSON.stringify(bundle(s, s.me, live.ts), null, 1)}</pre></details></> : mine ? <p className="small"><T ar="انتهى الرابط السابق" en="The last link has ended" /></p> : null}</details>
}
export function CitizenAhead() { return <><Plans /><Home7 /><Move /></> }

/** What may go wrong soon. A person decides, and the share of false alarms is public. */
function Warns({ c }: { c: Cap }) {
  const { s, d } = useApp(), xs = warnsOf(s, c, NOW), f = falseShare(s)
  return <section className="card"><h2><T ar="إنذار مبكر" en="Early warning" /> <span className="count"><N>{xs.length}</N></span></h2>
    {xs.slice(0, 4).map((x) => <div key={x.id} className="stack"><Adv a={{ ...x, x: x.pid ? l(`${x.x.ar} · ${s.patients.find((p) => p.id === x.pid)!.name.ar}`, `${x.x.en} · ${s.patients.find((p) => p.id === x.pid)!.name.en}`) : x.x }} tone="yellow" /><div className="row"><Btn kind="sm fill" ar="سأتصرف" en="I will act" go={() => d({ t: 'fwWarn', id: x.id, ok: true })} /><Btn kind="sm" ar="إنذار خاطئ" en="False alarm" go={() => d({ t: 'fwWarn', id: x.id, ok: false })} /></div></div>)}
    {xs.length ? null : <p className="small muted"><T ar="لا إنذار الآن" en="No warnings now" /></p>}
    <details className="small"><summary><T ar={`الإنذارات الخاطئة: ${f.pct}%`} en={`False alarms: ${f.pct}%`} /></summary>{(Object.keys(WARN_NAME) as WarnKind[]).map((k) => { const y = falseShare(s, k); return <div key={k} className="line"><T x={WARN_NAME[k]} /><N>{y.bad}/{y.n}</N></div> })}</details></section>
}
/** The doctor reads what changed. The doctor still decides and signs. */
function Ready({ c }: { c: Cap }) {
  const { s } = useApp(), xs = s.appts.filter((a) => ['on', 'here'].includes(a.st) && a.at > NOW - 86_400_000 / 2 && a.at < NOW + 3 * 86_400_000 && c.place === `f:${a.fac}`).sort((a, b) => a.at - b.at).slice(0, 4)
  return <section className="card"><h2><T ar="ملخص قبل الزيارة" en="Before the visit" /></h2>{xs.map((a) => { const ls = readyOf(s, a.pid, NOW); return <details key={a.id}><summary><b><T x={s.patients.find((p) => p.id === a.pid)!.name} /></b> <span className="small muted"><N>{day(a.at)} {clock(a.at)}</N></span></summary>{ls.map((x) => <Adv key={x.id} a={x} tone={x.need ? 'yellow' : ''} />)}<Open pid={a.pid} /></details> })}{xs.length ? <p className="small muted"><T ar="يراجعه الطبيب قبل أي قرار" en="The doctor reviews it before any decision" /></p> : <p className="small muted"><T ar="لا مواعيد قريبة" en="No visits soon" /></p>}</section>
}
/** Hours without a network: the list, the allergies and the dispensing stay on the device, and nothing is lost. */
function Outage() {
  const { s, d } = useApp(), f = placeNow(s), xs = f ? paper(s, f.id) : [], nm = (pid: string) => s.patients.find((p) => p.id === pid)!.name
  return <section className={`card ${s.cut ? 'yellow' : ''}`}><h2><T ar="العمل عند الانقطاع" en="Work without a network" /></h2><div><Btn kind="sm" x={s.cut ? l('محاكاة: عادت الشبكة', 'Simulate: network is back') : l('محاكاة: انقطعت الشبكة', 'Simulate: network is down')} go={() => d({ t: 'fwCut', on: !s.cut })} /></div>
    {s.cut ? <><StopCard /><p className="small"><T ar={`على الجهاز ${s.cut.q.length} تنتظر التسجيل`} en={`${s.cut.q.length} saved here, waiting to be recorded`} /></p>{xs.map((x) => { const n = s.cut!.q.filter((y) => y.order === x.order && y.pid === x.pid).length; return <div key={x.pid + x.order} className="stack"><div className="task"><span className="grow"><b><T x={nm(x.pid)} /></b> · <T x={x.name} /><br /><span className={`small ${x.allergies.length ? 'danger' : 'muted'}`}><T ar="الحساسية:" en="Allergy:" /> {x.allergies.length ? x.allergies.map((a) => <T key={a.en} x={a} />) : <T ar="لا يوجد" en="None" />}</span></span>{n ? <Pill tone="green" x={l(`صُرف ${n}`, `Given ${n}`)} /> : null}</div><div className="row"><Btn kind="sm" ar="شباك 1" en="Window 1" go={() => d({ t: 'fwGive', pid: x.pid, order: x.order, at: 1 })} /><Btn kind="sm" ar="شباك 2" en="Window 2" go={() => d({ t: 'fwGive', pid: x.pid, order: x.order, at: 2 })} /></div></div> })}</> : null}
    {s.clash.map((x) => <div key={x.id} className="stack"><div className="task red"><span className="grow"><b><T x={nm(x.pid)} /></b><br /><span className="small"><T x={x.why} /></span></span></div><div className="row"><Btn kind="sm" ar="حدث الصرف فعلًا" en="It was given" go={() => d({ t: 'fwFix', id: x.id, keep: true })} /><Btn kind="sm" ar="لم يحدث" en="It was not" go={() => d({ t: 'fwFix', id: x.id, keep: false })} /></div></div>)}</section>
}
export function StaffAhead({ c }: { c: Cap }) {
  if (c.kind === 'minister') return <><Results8 /><TryIt /><Fair /></>
  return <>{c.kind === 'doctor' ? <Ready c={c} /> : null}{c.kind === 'pharm' ? <Outage /> : null}{c.lead || ['doctor', 'nurse', 'pharm', 'stock', 'desk'].includes(c.kind) ? <Warns c={c} /> : null}<MyNumbers c={c} /></>
}
function Results8() {
  const { s, d } = useApp(), xs = results(s), [at, setAt] = useState(''), x = xs.find((y) => y.id === at)
  return <section className="stack"><div className="row between"><h2><T ar="ماذا تغيّر للناس؟" en="What changed for people?" /></h2><Pill tone="yellow" x={l('بيانات مختلقة', 'Invented data')} /></div>
    <div className="grid wide">{xs.map((y) => <button type="button" key={y.id} className="card pick" aria-pressed={at === y.id} onClick={() => setAt(at === y.id ? '' : y.id)}><span className="small muted"><T x={y.ask} /></span><b><T x={y.name} /></b><span className="mid"><T x={y.v} /></span></button>)}</div>
    {x ? <div className="card" data-focus><h3><T x={x.name} /></h3><p className="small"><T x={x.how} /></p>{x.rows.map((r, i) => <div key={i} className="line"><T x={r.x} /><b><T x={r.v} /></b></div>)}</div> : null}
    <div><Btn kind="sm" x={l('صحة {country} الآن', '{country}’s health now')} go={() => d({ t: 'nav', to: 'now' })} /></div></section>
}
function TryIt() {
  const { s } = useApp(), t = useT(), [docs, setDocs] = useState(0), [more, setMore] = useState(0), r = tryIt(s, docs, more), row = (x: L, v: L) => <div className="line"><T x={x} /><b><T x={v} /></b></div>
  return <section className="card"><div className="row between"><h2><T ar="جرّب القرار قبل إصداره" en="Try a decision before issuing it" /></h2><Pill tone="yellow" x={l('تقدير', 'Estimate')} /></div>
    <label className="field"><span><T ar="أطباء إضافيون:" en="Extra doctors:" /> <b><N>{docs}</N></b></span><input type="range" min={0} max={40} step={2} value={docs} aria-label={t(l('أطباء إضافيون', 'Extra doctors'))} onChange={(e) => setDocs(+e.target.value)} /></label>
    <label className="field"><span><T ar="ساعات إضافية كل يوم:" en="Extra hours a day:" /> <b><N>{more}</N></b></span><input type="range" min={0} max={6} value={more} aria-label={t(l('ساعات إضافية كل يوم', 'Extra hours a day'))} onChange={(e) => setMore(+e.target.value)} /></label>
    {row(l('الانتظار الآن', 'Waiting now'), count(r.wait, 'minute'))}{row(l('الانتظار المتوقع', 'Expected waiting'), count(r.then, 'minute'))}{row(l('التكلفة كل شهر', 'Cost each month'), count(r.cost, 'pound'))}{row(l('ساعات عمل إضافية كل شهر', 'Extra work hours each month'), l(r.hours.toLocaleString('en'), r.hours.toLocaleString('en')))}
    <details className="small"><summary><T ar="الفروض" en="Assumptions" /></summary><p><T ar={`${ASSUME.doctors} أطباء و${ASSUME.hours} ساعات في كل منشأة الآن`} en={`${ASSUME.doctors} doctors and ${ASSUME.hours} hours in each facility now`} /></p><p><T ar="عدد المرضى ثابت، والانتظار يقل بزيادة الطاقة" en="Patients stay the same, and waiting falls as capacity grows" /></p><p><T ar={`الطبيب ${ASSUME.pay.toLocaleString('en')} {money.a} شهريًا، والساعة ${ASSUME.hour}`} en={`A doctor costs {cur} ${ASSUME.pay.toLocaleString('en')} monthly, an hour ${ASSUME.hour}`} /></p><p><T ar={`محسوب على ${r.places} منشآت في البيانات`} en={`Worked out on ${r.places} facilities in the data`} /></p></details></section>
}
function Fair() {
  const { s } = useApp()
  return <section className="card"><h2><T ar="هل الخدمة عادلة؟" en="Is the service fair?" /></h2><p className="small muted"><T ar="أيام الوصول إلى العلاج، ومن بدأه في موعده" en="Days to treatment, and who started in time" /></p>{fair(s, SAMPLE_GOVS).map((g) => <details key={g.name.en} open={g.name.en === 'Place'}><summary><b><T x={g.name} /></b></summary>{g.xs.map((x) => <div key={x.name.en} className="line small"><T x={x.name} /><span>{x.days === null ? <T ar="مجموعة صغيرة، لا تظهر" en="Small group, not shown" /> : <><b><T x={count(x.days, 'day')} /></b>{x.ok === null ? null : <> · <N>{x.ok}%</N></>}</>}</span></div>)}</details>)}</section>
}
