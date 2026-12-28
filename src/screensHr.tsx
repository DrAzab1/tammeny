import { ActingCard } from './picks'
import { pracOfEmp } from './practice'
import { say } from './profile/sample/say'
import { useState } from 'react'
import { ASKS, CHECKERS, daysLeft, empOf, expiring, HR_DEPT, inPost, JOBS, KEY, KINDS, nextFor, PASS, postLine, postOf, QUAL_ST, trainingNeeds, verified, type Employee, type HrView, type Qual } from './hr'
import { count } from './count'
import { nodeOf } from './org'
import { facOf } from './places'
import { manages } from './profile/main/roles'
import { l, type L } from './rules'
import { Pick, StopCard, Tabs } from './screensHospital'
import { Btn, day, Kpi, N, NOW, Pill, T, useApp, useT } from './ui'
import { Bars } from './Bars'

const Line = ({ x, v }: { x: L; v: L }) => <div className="line small"><T x={x} /><b><T x={v} /></b></div>
const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
const ASK_ST: Record<'open' | 'done' | 'refused', [string, L]> = { open: ['blue', l('قيد المراجعة', 'Under review')], done: ['green', l('تم الاعتماد', 'Approved')], refused: ['red', l('رُفض بسبب', 'Refused, with reason')] }
const QualRow = ({ q }: { q: Qual }) => <div className="line small"><span><b><T x={say(q.title)} /></b> · <T x={say(q.issuer)} /><br /><span className="muted"><N>{q.no}</N>{q.st === 'submitted' || q.st === 'checking' ? <> · <T ar="النتيجة قبل" en="Result by" /> <N>{day(q.due)}</N></> : q.until ? <> · <T ar="ينتهي" en="Expires" /> <N>{day(q.until)}</N></> : null}{q.note ? <> · <T x={say(q.note)} /></> : null}</span></span><Pill tone={QUAL_ST[q.st][0]} x={QUAL_ST[q.st][1]} /></div>

function FileOf({ e }: { e: Employee }) {
  const { s } = useApp(), now = postOf(e), top = nodeOf(now.node).parent
  return <div className="card"><h2><T x={e.name} /></h2><Line x={l('المهنة', 'Profession')} v={JOBS[e.job]} /><Line x={l('الدرجة', 'Grade')} v={l(String(e.grade), String(e.grade))} /><Line x={l('تاريخ التعيين', 'Hired')} v={l(`\u2066${day(e.hired)}\u2069`, day(e.hired))} />{top ? <Line x={l('يتبع', 'Reports to')} v={nodeOf(top).name} /> : null}
    <h3><T ar="تاريخ العمل" en="Posting history" /></h3>{[...e.posts].reverse().map((p) => <div key={p.from} className="line small"><span><T x={postLine(s, p)} /></span><span className="muted"><T ar="من" en="From" /> <N>{day(p.from)}</N>{p.to ? <> <T ar="إلى" en="to" /> <N>{day(p.to)}</N></> : null}</span></div>)}</div>
}

function NewQual() {
  const { s, d } = useApp(), [p, setP] = useState({ kind: 'diploma' as Qual['kind'], title: '', issuer: '', no: '' }), set = (x: Partial<typeof p>) => setP({ ...p, ...x }), [open, setOpen] = useState(false)
  if (!open) return <Btn ar="أضف مؤهلًا" en="Add a qualification" go={() => setOpen(true)} />
  const send = () => { d({ t: 'qualNew', ...p }); if (p.title.trim() && p.issuer.trim() && p.no.trim() && !s.quals.some((q) => q.no === p.no.trim().toUpperCase())) { setOpen(false); setP({ ...p, title: '', issuer: '', no: '' }) } }
  return <div className="stack"><Pick x={l('النوع', 'Kind')} v={p.kind} set={(kind) => set({ kind: kind as Qual['kind'] })} opts={Object.entries(KINDS)} /><label className="field"><T ar="اسم المؤهل" en="Title" /><input value={p.title} onChange={(e) => set({ title: e.target.value })} /></label><label className="field"><T ar="الجهة المانحة" en="Issuing body" /><input value={p.issuer} onChange={(e) => set({ issuer: e.target.value })} /></label><label className="field"><T ar="رقم الشهادة" en="Document number" /><input className="ltr" value={p.no} onChange={(e) => set({ no: e.target.value })} /></label><Btn kind="fill" ar="أرسل للتحقق" en="Send for verification" go={send} /></div>
}
function Mine() {
  const { s, d } = useApp(), e = empOf(s, s.hr.me), quals = s.quals.filter((q) => q.emp === e.id), asks = s.asks.filter((a) => a.emp === e.id), base = quals.filter((q) => q.kind !== 'licence' && q.st !== 'rejected'), [qual, setQual] = useState(''), at = base.some((q) => q.id === qual) ? qual : base[0]?.id, warn = expiring(s, NOW).find((q) => q.emp === e.id)
  return <><ActingCard />
    {warn ? <div className="card yellow"><b><T ar={`${warn.title}: ينتهي خلال ${count(daysLeft(warn, NOW), 'day', true).ar}. جدّده الآن.`} en={`${say(warn.title).en}: expires in ${count(daysLeft(warn, NOW), 'day').en}. Renew it now.`} /></b></div> : null}
    {pracOfEmp(s, e.id) ? <div className="card"><div className="line small"><span><b><T ar="رقم الممارس" en="Practitioner number" /></b> <N>{pracOfEmp(s, e.id)!.id}</N></span><Btn kind="sm" ar="ترخيصي" en="My licence" go={() => { d({ t: 'prac', id: null }); d({ t: 'nav', to: 'pracs' }) }} /></div></div> : null}
    <div className="cols two"><div className="stack"><FileOf e={e} /></div><div className="stack">
      <div className="card" data-focus><h2><T ar="مؤهلاتي" en="My qualifications" /></h2>{quals.length ? quals.map((q) => <QualRow key={q.id + q.st} q={q} />) : none}<NewQual /></div>
      <div className="card"><h2><T ar="طلباتي" en="My requests" /></h2>{asks.map((a) => <div key={a.id} className="line small"><span><b><T x={ASKS[a.kind]} /></b><br /><span className="muted">{a.code ? <><T ar="رمز التحقق" en="Verification code" /> <N>{a.code}</N></> : a.st === 'open' ? <><T ar="الرد قبل" en="Answer by" /> <N>{day(a.due)}</N></> : a.note}</span></span><Pill tone={ASK_ST[a.st][0]} x={a.kind === 'cert' ? l('صدرت', 'Issued') : ASK_ST[a.st][1]} /></div>)}
        <Btn kind="fill" ar="أصدر شهادة عمل" en="Issue my employment certificate" go={() => d({ t: 'hrAsk', kind: 'cert' })} />
        {base.length ? <><Pick x={l('بناءً على مؤهل', 'Based on')} v={at ?? ''} set={setQual} opts={base.map((q) => [q.id, say(q.title)])} /><div className="row"><Btn kind="sm" ar="اطلب علاوة" en="Ask for an allowance" go={() => d({ t: 'hrAsk', kind: 'allow', qual: at })} /><Btn kind="sm" ar="اطلب ترقية" en="Ask for promotion" go={() => d({ t: 'hrAsk', kind: 'promo', qual: at })} /></div></> : null}</div></div></div></>
}

function CheckQual({ q }: { q: Qual }) {
  const { s, d } = useApp(), [text, setText] = useState(''), e = empOf(s, q.emp)
  return <div className="card"><div className="row between"><h3><T x={say(q.title)} /></h3><Pill tone={QUAL_ST[q.st][0]} x={QUAL_ST[q.st][1]} /></div><p className="small"><T x={e.name} /> · <T x={say(q.issuer)} /> · <N>{q.no}</N></p><p className="small muted"><T x={nodeOf(postOf(e).node).name} /> · <T ar="قبل" en="By" /> <N>{day(q.due)}</N></p>
    {q.st === 'submitted' ? <Btn kind="fill" ar="ابدأ التحقق" en="Start verification" go={() => d({ t: 'qualOp', id: q.id, op: 'start' })} /> : <><label className="field"><T ar="رقم تأكيد الجهة المانحة، أو سبب الرفض" en="Issuer’s confirmation number, or reason to reject" /><input value={text} onChange={(x) => setText(x.target.value)} /></label><div className="row"><Btn kind="sm fill" ar="أكّد المؤهل" en="Verify" go={() => d({ t: 'qualOp', id: q.id, op: 'ok', text })} /><Btn kind="sm red" ar="ارفض" en="Reject" go={() => d({ t: 'qualOp', id: q.id, op: 'reject', text })} /></div></>}</div>
}
function Verify() {
  const { s, d } = useApp(), wait = s.quals.filter((q) => q.st === 'submitted' || q.st === 'checking').sort((a, b) => a.due - b.due), asks = s.asks.filter((a) => a.st === 'open')
  return <><div className="card"><Pick x={l('أنت تعمل في', 'You work in')} v={String(s.hr.dept)} set={(v) => d({ t: 'hr', dept: +v })} opts={[...CHECKERS, HR_DEPT].map((n) => [String(n), nodeOf(n).name])} /></div>
    <h2><T ar="مؤهلات تنتظر التحقق" en="Qualifications to verify" /></h2>{wait.length ? <div className="grid wide" data-focus>{wait.map((q) => <CheckQual key={q.id + q.st} q={q} />)}</div> : <div className="card center">{none}</div>}
    <h2><T ar="علاوات وترقيات" en="Allowances and promotions" /></h2>{asks.length ? <div className="grid wide">{asks.map((a) => <AskCard key={a.id} id={a.id} />)}</div> : <div className="card center">{none}</div>}</>
}
function AskCard({ id }: { id: string }) {
  const { s, d } = useApp(), [note, setNote] = useState(''), a = s.asks.find((x) => x.id === id)!, q = s.quals.find((x) => x.id === a.qual)
  return <div className="card"><h3><T x={ASKS[a.kind]} /> · <T x={empOf(s, a.emp).name} /></h3>{q ? <QualRow q={q} /> : null}<label className="field"><T ar="السبب عند الرفض" en="Reason, if refusing" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="row"><Btn kind="sm fill" ar="اعتمد" en="Approve" go={() => d({ t: 'hrRule', id, ok: true })} /><Btn kind="sm red" ar="ارفض" en="Refuse" go={() => d({ t: 'hrRule', id, ok: false, note })} /></div></div>
}

function SeatRow({ course, emp }: { course: string; emp: string }) {
  const { s, d } = useApp(), x = s.seats.find((y) => y.course === course && y.emp === emp)!, [pre, setPre] = useState(''), [post, setPost] = useState(''), num = (v: string) => v.replace(/\D/g, '')
  return <div className="line small"><span><b><T x={empOf(s, emp).name} /></b><br />{x.post !== undefined ? <span className="muted"><T ar="قبل" en="Before" /> <N>{x.pre}</N> · <T ar="بعد" en="After" /> <N>{x.post}</N></span> : null}</span>
    {x.post !== undefined ? <Pill tone={x.post >= PASS ? 'green' : 'yellow'} x={x.post >= PASS ? l('اجتاز', 'Passed') : l('يحتاج إلى إعادة', 'Needs repeating')} /> : x.here ? <span className="row score"><input aria-label={s.lang === 'en' ? 'Score before training' : 'درجة الاختبار القبلي'} inputMode="numeric" placeholder="0-100" value={pre} onChange={(e) => setPre(num(e.target.value))} /><input aria-label={s.lang === 'en' ? 'Score after training' : 'درجة الاختبار البعدي'} inputMode="numeric" placeholder="0-100" value={post} onChange={(e) => setPost(num(e.target.value))} /><Btn kind="sm" ar="احفظ" en="Save" disabled={!pre || !post} go={() => d({ t: 'seatScore', course, emp, pre: +pre, post: +post })} /></span> : <Btn kind="sm" ar="حضر" en="Attended" go={() => d({ t: 'seatHere', course, emp })} />}</div>
}
function Train() {
  const { s, d } = useApp(), [at, setAt] = useState('c2'), [who, setWho] = useState('W-10'), c = s.courses.find((x) => x.id === at)!, seats = s.seats.filter((x) => x.course === at)
  return <div className="cols two"><div className="stack"><h2><T ar="البرامج" en="Courses" /></h2>{[...s.courses].sort((a, b) => a.day - b.day).map((x) => { const n = s.seats.filter((y) => y.course === x.id).length; return <button type="button" key={x.id} className="card pick" aria-pressed={at === x.id} onClick={() => setAt(x.id)}><span className="row between"><b><T x={x.name} /></b>{day(x.day) === day(NOW) ? <Pill tone="green" x={l('اليوم', 'Today')} /> : x.day < NOW ? <Pill tone="gray" x={l('انتهى', 'Ended')} /> : <Pill tone="blue" x={l('قادم', 'Upcoming')} />}</span><span className="small muted"><N>{day(x.day)}</N> · <N>{n} / {x.seats}</N></span></button> })}</div>
    <div className="stack"><div className="card"><h3><T x={c.name} /></h3>{seats.length ? seats.map((x) => <SeatRow key={x.emp} course={at} emp={x.emp} />) : none}{c.day > NOW || day(c.day) === day(NOW) ? <><Pick x={l('رشّح موظفًا', 'Nominate')} v={who} set={setWho} opts={s.staff.map((x) => [x.id, x.name])} /><Btn kind="sm fill" ar="رشّح" en="Nominate" go={() => d({ t: 'seatNew', course: at, emp: who })} /></> : null}</div>
      <div className="card"><h3><T ar="احتياج التدريب حسب الإدارة" en="Training needs by department" /></h3>{trainingNeeds(s).map((x) => <div key={x.node + x.course} className="line small"><span><b><T x={nodeOf(x.node).name} /></b><br /><span className="muted"><T x={s.courses.find((y) => y.id === x.course)!.name} /> · <N>{x.pre} → {x.post}</N></span></span>{x.need ? <Pill tone="yellow" x={l(`${x.need} من ${x.n} للإعادة`, `${x.need} of ${x.n} to repeat`)} /> : <Pill tone="green" x={l('اكتمل', 'Complete')} />}</div>)}</div></div></div>
}

function Team() {
  const { s } = useApp(), [at, setAt] = useState('W-02'), e = empOf(s, at), done = s.seats.filter((x) => x.emp === at && (x.post ?? 0) >= PASS), aim = KEY.find((k) => k.id === e.aim)
  return <div className="cols two"><div className="stack"><h2><T ar="المواقع الرئيسية" en="Key posts" /></h2>{KEY.map((k) => { const xs = nextFor(s, k); return <div key={k.id} className="card"><div className="row between"><h3><T x={k.name} /></h3><N>{inPost(s, k)} / {k.want}</N></div>{xs.map(({ e: x, ready, trained }) => <div key={x.id} className="line small"><button type="button" className="btn sm" onClick={() => setAt(x.id)}><T x={x.name} /></button><Pill tone={ready ? 'green' : 'yellow'} x={ready ? l('جاهز', 'Ready') : trained ? l('ينقصه مؤهل موثق أو درجة', 'Needs a verified document or grade') : l('ينقصه تدريب', 'Needs training')} /></div>)}</div> })}</div>
    <div className="stack"><Pick x={l('الموظف', 'Employee')} v={at} set={setAt} opts={s.staff.map((x) => [x.id, x.name])} /><FileOf e={e} />
      <div className="card"><h3><T ar="المسار والتطوير" en="Path and growth" /></h3>{aim ? <Line x={l('الموقع التالي', 'Next post')} v={aim.name} /> : null}<Line x={l('مؤهلات موثقة', 'Verified qualifications')} v={l(String(verified(s, at).length), String(verified(s, at).length))} />{done.map((x) => <div key={x.course} className="line small"><T x={s.courses.find((c) => c.id === x.course)!.name} /><Pill tone="green" x={l('اجتازه', 'Passed')} /></div>)}{e.notes.map((n) => <div key={n.ts} className="line small"><T x={n.text} /><N>{day(n.ts)}</N></div>)}</div></div></div>
}
function Board() {
  const { s, d } = useApp(), t = useT(), exp = expiring(s, NOW), wait = s.quals.filter((q) => q.st === 'submitted' || q.st === 'checking').length, passed = s.seats.filter((x) => (x.post ?? 0) >= PASS).length, places = [...new Set(s.staff.map((e) => postOf(e).fac ?? ''))], gap = KEY.reduce((n, k) => n + Math.max(0, k.want - inPost(s, k)), 0)
  return <><div className="grid"><Kpi x={l('الموظفون', 'Staff')} v={s.staff.length} /><Kpi x={l('وظائف ناقصة', 'Posts short')} v={gap} tone="red" /><Kpi x={l('مؤهلات تنتظر التحقق', 'Waiting for verification')} v={wait} go={() => d({ t: 'hr', view: 'verify' })} /><Kpi x={l('تدريبات اجتازوها', 'Courses passed')} v={passed} go={() => d({ t: 'hr', view: 'train' })} /><Kpi x={l('تراخيص قاربت الانتهاء', 'Licences expiring')} v={exp.length} tone={exp.length ? 'yellow' : ''} /></div>
    <div className="cols two"><div className="card"><h3><T ar="حسب المكان" en="By place" /></h3><Bars unit={l('موظف', 'staff')} rows={places.map((f) => ({ x: f ? facOf(s, f)!.name : l('ديوان {ministry}', '{ministry.a} offices'), v: s.staff.filter((e) => (postOf(e).fac ?? '') === f).length })).sort((a, b) => b.v - a.v)} /></div>
      <div className="card"><h3><T ar="حسب المهنة" en="By profession" /></h3><Bars unit={l('موظف', 'staff')} rows={Object.values(JOBS).map((n, i) => ({ x: n, v: s.staff.filter((e) => e.job === Object.keys(JOBS)[i]).length }))} /></div>
      <div className="card"><h3><T ar="العجز عن الهيكل" en="Gap against the structure" /></h3>{KEY.map((k) => { const n = k.want - inPost(s, k); return <div key={k.id} className="line small"><T x={k.name} />{n > 0 ? <Pill tone="red" x={l(`ينقص ${n}`, `${n} short`)} /> : <Pill tone="green" x={l('مكتمل', 'Full')} />}</div> })}</div>
      <div className="card"><h3><T ar="تراخيص قاربت الانتهاء" en="Licences about to expire" /></h3>{exp.length ? exp.map((q) => <div key={q.id} className="line small"><span><b>{t(empOf(s, q.emp).name)}</b> · <T x={say(q.title)} /></span><Pill tone={daysLeft(q, NOW) < 30 ? 'red' : 'yellow'} x={count(daysLeft(q, NOW), 'day')} /></div>) : none}</div></div></>
}
export function Hr() {
  const { s, d } = useApp(), all: [HrView, L, number?][] = [['me', l('ملفي', 'My file')], ['verify', l('التحقق والاعتماد', 'Verify and approve'), s.quals.filter((q) => q.st === 'submitted').length], ['train', l('التدريب', 'Training')], ['team', l('المواهب', 'Talent')], ['board', l('لوحة المدير', 'Manager’s board')]]
  const xs = all.filter(([k]) => !s.job || k === 'me' || (manages(s) && k !== 'verify') || (k === 'verify' && s.job === 'admin') || (k === 'train' && s.job === 'admin')), at = xs.some(([k]) => k === s.hr.view) ? s.hr.view : 'me'
  return <>{xs.length > 1 ? <Tabs<HrView> at={at} go={(view) => d({ t: 'hr', view })} xs={xs} /> : null}<StopCard />{at === 'me' ? <Mine /> : at === 'verify' ? <Verify /> : at === 'train' ? <Train /> : at === 'team' ? <Team /> : <Board />}</>
}
