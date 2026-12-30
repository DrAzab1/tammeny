import { lazy, Suspense, useState } from 'react'

import { capNow, capOf } from './accounts'
import { opens } from './access'
import { typeOf } from './catalog'
import { canArrive, dayList, daysFrom, apptsOf, kept, markedToday, midnight, nextAppt, slotsOf, turnOf, type Appt } from './citizen'
import { facClaims, PAID, TURNED } from './claims'
import { BMI } from './profile/main/clinical'
import { count } from './count'
import { DEPTS, activeMeds, isOpenOrder, ITEMS } from './hospital'
import { dueList } from './care'
import { clinOf } from './emr'
import { startFields } from './fields'
import { relatives } from './family'
import { fit } from './fit'
import { Icon } from './Icon'
import { near } from './near'
import { nodeOf } from './org'
import { nameOfPerson } from './people'
import { facOf } from './places'
import { personOf } from './person'
import { chartOf } from './platform'
import { CitizenAsk } from './screensAsk'
import { Badge, LiveCards } from './screensNext'
import { NearestEr } from './screensUrgent'
import { CitizenAhead, Move, MyDay } from './screensAhead'
import { SayIt } from './screensSay'
import { doorName, joinedOf, layout, partsOf, type Tile } from './layout'
import type { Joined } from './profile/main/doorsMap'
import { MODES, type Mode } from './profile/main/modes'
import { modeOf } from './modes'
import { NotFound } from './screensGrid'
import { ARTICLES, ART_NOTE, DOORS5, INITIATIVES, ONE_NUMBER, REVIEW_MONTHS, SERVICES5, SWITCH, type Article, type DoorId, type Service5 } from './profile/main/doors'
import { say } from './profile/sample/say'
import { homePharm, pharmsWith } from './rx'
import { l, type L } from './rules'
import { codeOf } from './proof'
import { ComplaintPick } from './screensCard'
import { LiveCode } from './screensProof'
import { Price } from './screensAnswers'
import { StopCard } from './screensHospital'
import { NearPick } from './screensNear'
import { FindPack } from './screensTrack'
import type { Screen, State } from './state'
import { Btn, clock, day, N, NOW, Pill, RealHelp, T, useApp, useT } from './ui'
import { Fields } from './screensFields'
import { aroundOf, tryData, workOf, written } from './work'

const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
export const service = (no: number) => SERVICES5.find((x) => x.no === no)!
const ageOf = (s: State) => s.patients.find((p) => p.id === s.me)?.age ?? 30
const when = (ts: number) => <><N>{day(ts)}</N> · <N>{clock(ts)}</N></>
const Num = ({ x, v, set }: { x: L; v: string; set: (v: string) => void }) => <label className="field"><T x={x} /><input inputMode="decimal" value={v} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))} /></label>

/** Starts any request. A citizen gets the service page, and staff a short form. */
export const Ask = ({ type }: { type: string }) => { const { s } = useApp(); return capNow(s)?.pid ? <CitizenAsk type={type} /> : <StaffAsk type={type} /> }
function StaffAsk({ type }: { type: string }) {
  const { s, d } = useApp(), y = typeOf(type), w = workOf(type), own = capNow(s)?.place, [title, setTitle] = useState(''), [odd, setOdd] = useState(''), [fac, setFac] = useState(own?.startsWith('f:') ? own.slice(2) : 'mal'), [about, setAbout] = useState(''), [data, setData] = useState<Record<string, string>>({}), fs = startFields(s, type), mine = s.tx.filter((x) => x.type === type && x.owner === s.acct)
  return <>{mine.map((x) => <div key={x.id} className="card"><div className="row between"><b><T x={say(x.title)} /></b><Pill tone={x.status === 'done' ? 'green' : x.status === 'refused' ? 'red' : 'blue'} x={x.status === 'done' ? l('انتهى', 'Finished') : x.status === 'refused' ? l('رُفض', 'Refused') : l('قيد التنفيذ', 'In progress')} /></div>
      {w ? <ol className="steps-line small">{w.at.map((a, i) => <li key={i} className={x.status === 'done' || i < x.at ? 'ok' : i === x.at ? 'now' : ''}><T x={a.name} /></li>)}</ol> : null}
      {written(x).map((r, i) => <div key={i} className="line small"><T x={r.name} /><b><T x={r.opt ?? say(r.value)} /></b></div>)}<p className="small muted"><N>{x.no}</N> · {x.status === 'done' ? <T ar="محفوظ في السجل" en="Kept in the record" /> : <><T ar="الرد حتى" en="Answer by" /> <N>{day(x.due)}</N></>}</p></div>)}
    <section className="card"><h3><T ar="طلب جديد" en="New request" /></h3><label className="field"><T ar="المطلوب باختصار" en="What is needed" /><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <Fields fs={fs} data={data} set={setData} around={aroundOf(s, undefined, NOW)} why={odd} setWhy={setOdd} />
      {w?.first.length ? <div><Btn kind="sm" ar="املأ بمثال" en="Fill with an example" go={() => setData({ ...data, ...tryData(w.first, NOW) })} /></div> : null}
      {type === 'complaint' ? <ComplaintPick fac={fac} about={about} set={(f, a) => { setFac(f); setAbout(a) }} /> : null}
      <Btn kind="fill" ar="أرسل الطلب" en="Send the request" go={() => { d({ t: 'txStart', type, p: { title: title.trim() || y.name.ar, fac: fac || undefined, unit: own && !own.startsWith('f:') ? own : undefined, ...(odd.trim() ? { unusual: odd.trim() } : {}), ...(about ? { about } : {}), ...(Object.keys(data).length ? { data } : {}) } }); setTitle('') }} /></section></>
}

function Slots({ appt }: { appt?: Appt }) {
  const { s, d } = useApp(), kinds = ['clinic', 'unitvisit', 'dental'], [type, setType] = useState(appt?.type ?? 'clinic'), [fac, setFac] = useState(appt?.fac ?? near(s, s.me, typeOf('clinic'), NOW)[0]?.fac.id ?? 'mal'), days = daysFrom(NOW), [on, setOn] = useState(days[0]), xs = slotsOf(s, fac, type, on, NOW), full = xs.every((x) => !x.free)
  return <section className="card"><h3>{appt ? <T ar="اختر وقتًا آخر" en="Choose another time" /> : <T ar="اختر اليوم والساعة" en="Choose the day and hour" />}</h3>
    {appt ? null : <><div className="row">{kinds.map((k) => <Btn key={k} kind="sm" x={typeOf(k).name} pressed={type === k} go={() => { setType(k); setFac(near(s, s.me, typeOf(k), NOW)[0]?.fac.id ?? 'mal') }} />)}</div><NearPick key={type} type={typeOf(type)} v={fac} set={setFac} /></>}
    <div className="row">{days.map((x) => <button type="button" key={x} className="btn sm" aria-pressed={on === x} onClick={() => setOn(x)}><N>{day(x)}</N></button>)}</div>
    {full ? <><p><b><T ar="هذا اليوم مكتمل." en="This day is full." /></b></p>{appt ? null : <div><Btn kind="sm fill" ar="ضعني في قائمة الانتظار" en="Put me on the waiting list" go={() => d({ t: 'apWait', type, fac, at: on })} /></div>}</>
      : <div className="row">{xs.map((x) => <button type="button" key={x.at} className="btn sm" disabled={!x.free} onClick={() => d(appt ? { t: 'apMove', id: appt.id, at: x.at } : { t: 'apBook', type, fac, at: x.at })}><N>{clock(x.at)}</N></button>)}</div>}</section>
}
/** Being near suggests it. Only the code on the reception screen records it. */
function Arrive({ a }: { a: Appt }) {
  const { s, d } = useApp(), [code, setCode] = useState(''), place = facOf(s, a.fac)!.name
  return <div className="stack"><b><T ar={`أنت قريب من ${place.ar}. سجّل وصولك`} en={`You are near ${place.en}. Record your arrival`} /></b>
    <div><Btn kind="sm fill" film="arrive" ar="امسح رمز الاستقبال (محاكاة)" en="Scan the reception code (simulated)" go={() => d({ t: 'apHere', id: a.id, code: codeOf(`f:${a.fac}`, Date.now()) })} /></div>
    <label className="field"><T ar="أو اكتب الرمز الظاهر على الشاشة" en="Or type the code on the screen" /><input className="ltr" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label>{code.length === 6 ? <div><Btn kind="sm" ar="سجّل الوصول" en="Record arrival" go={() => d({ t: 'apHere', id: a.id, code })} /></div> : null}<StopCard /></div>
}
/** The person's own appointments, their number in the queue, and what to prepare. */
export function MyAppts() {
  const { s, d } = useApp(), xs = apptsOf(s, s.me), [move, setMove] = useState(''), [text, setText] = useState('')
  return <>{xs.length ? xs.map((a) => { const q = turnOf(s, a); return <section key={a.id} className={`card ${a.st === 'here' ? 'green' : ''}`}><div className="row between"><h3><T x={typeOf(a.type).name} /></h3><Pill tone={a.st === 'on' ? 'green' : a.st === 'wait' ? 'yellow' : 'blue'} x={{ on: l('مؤكد', 'Confirmed'), wait: l('قائمة انتظار', 'Waiting list'), here: l('وصلت', 'Arrived'), done: l('انتهت', 'Finished'), off: l('أُلغي', 'Cancelled'), held: l('مؤجل', 'On hold'), gone: l('لم تحضر', 'Missed') }[a.st]} /></div>
      <p>{a.st === 'wait' ? <N>{day(a.at)}</N> : when(a.at)} · <T x={facOf(s, a.fac)!.name} /> · <N>{a.no}</N></p>
      {q ? <p><b><T ar={`رقمك ${q.n}. أمامك ${q.ahead}.`} en={`Your number is ${q.n}. ${q.ahead} ahead of you.`} /></b> <T ar={`الانتظار المتوقع ${count(q.min, 'minute').ar}`} en={`Expected wait ${count(q.min, 'minute').en}`} /></p> : null}
      {a.st === 'here' && !a.seen ? <LiveCode of={`pt:${a.pid}`} ar="رمزك للطبيب" en="Your code for the doctor" /> : null}
      {a.st === 'done' && a.next ? <p><T ar="النتيجة:" en="Result:" /> {a.dx} · <T ar="الخطوة التالية:" en="Next step:" /> {a.next}</p> : null}{a.st === 'done' && a.next ? a.sure ? <p className="small"><T ar="أكدت حضورك" en="You confirmed this visit" /></p> : <div><Btn kind="sm fill" ar="نعم، حضرت هذه الزيارة" en="Yes, I was at this visit" go={() => d({ t: 'apSure', id: a.id })} /></div> : null}
      {a.st === 'on' ? <><details><summary><b><T ar="التجهيز قبل الزيارة" en="Before the visit" /></b></summary><p className="small"><T ar="أحضر بطاقتك ونتائجك السابقة وأسماء أدويتك." en="Bring your ID, earlier results and your medicine names." /></p><p className="small">{activeMeds(chartOf(s, s.me)).map((m) => <span key={m.id}><T x={m.name} /> · </span>)}</p>
        <label className="field"><T ar="شكواك باختصار" en="Your complaint, briefly" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div><Btn kind="sm" ar="أرسلها للطبيب" en="Send it to the doctor" go={() => { d({ t: 'apPrep', id: a.id, text }); setText('') }} /></div>{a.prep ? <p className="small"><T ar="وصل:" en="Sent:" /> {a.prep}</p> : null}</details>
        <div className="row">{canArrive(a, NOW) ? <Arrive a={a} /> : <span className="small muted"><T ar="يفتح تسجيل الوصول قبل الموعد بساعتين" en="Arrival opens two hours before" /></span>}<Btn kind="sm" ar="غيّر الوقت" en="Change the time" go={() => setMove(move === a.id ? '' : a.id)} /><Btn kind="sm red" ar="ألغِ" en="Cancel" go={() => d({ t: 'apOff', id: a.id })} /></div>{move === a.id ? <Slots appt={a} /> : null}</> : null}{a.st === 'held' ? <><p className="small"><T ar="أُجّل لأنك في المستشفى. اختر وقتًا بعد الخروج." en="On hold while you are in hospital. Choose a new time later." /></p><div className="row"><Btn kind="sm" ar="اختر وقتًا" en="Choose a time" go={() => setMove(move === a.id ? '' : a.id)} /><Btn kind="sm red" ar="ألغِ" en="Cancel" go={() => d({ t: 'apOff', id: a.id })} /></div>{move === a.id ? <Slots appt={a} /> : null}</> : null}</section> }) : <div className="card">{none}<div><Btn kind="sm fill" ar="احجز موعدًا" en="Book an appointment" go={() => d({ t: 'door5', no: 27 })} /></div></div>}</>
}
const Meds = ({ row }: { row: (id: string, name: L, dose: L) => React.ReactNode }) => { const { s } = useApp(), xs = activeMeds(chartOf(s, s.me)); return <section className="card" data-film="meds">{xs.length ? xs.map((m) => <div key={m.id} className="stack item">{row(m.id, m.name, m.dose)}</div>) : none}</section> }
function Doses() {
  const { s, d } = useApp(), k = kept(s, s.me, NOW)
  return <><Meds row={(id, name, dose) => { const got = markedToday(s, s.me, id, NOW); return <div className="line"><span><b><T x={name} /></b><br /><span className="small"><T x={dose} /></span></span>{got ? <Pill tone={got.took ? 'green' : 'yellow'} x={got.took ? l('أخذتها', 'Taken') : l('نسيتها', 'Missed')} /> : <span className="row"><Btn kind="sm fill" ar="أخذت" en="Taken" go={() => d({ t: 'doseMark', med: id, took: true })} /><Btn kind="sm" ar="نسيت" en="Missed" go={() => d({ t: 'doseMark', med: id, took: false })} /></span>}</div> }} />
    {k.all ? <p className="small"><T ar={`آخر 7 أيام: أخذت ${k.took} من ${k.all}. يراها طبيبك.`} en={`Last 7 days: ${k.took} of ${k.all} taken. Your doctor sees this.`} /></p> : null}<p className="small muted"><T ar="لا تضاعف الجرعة إذا نسيت. اسأل الصيدلي." en="Do not double a missed dose. Ask the pharmacist." /></p></>
}
function Plan() {
  const { s } = useApp(), c = chartOf(s, s.me), k = clinOf(s, s.me), a = nextAppt(s, s.me, NOW), last = c.orders.filter((o) => o.result && ITEMS[o.item].kind === 'lab').at(-1)
  return <section className="card"><h3><T ar="خطة علاجي" en="My care plan" /></h3>{c.problems.length ? c.problems.map((p) => <div key={p.en} className="line"><b><T x={p} /></b><T ar="متابعة منتظمة" en="Regular follow-up" /></div>) : none}
    <div className="line"><T ar="آخر نتيجة" en="Last result" />{last ? <span><T x={ITEMS[last.item].name} />: <T x={last.result!} /></span> : <span>—</span>}</div>
    <div className="line"><T ar="أدويتي" en="My medicines" /><span>{activeMeds(c).map((m, i) => <span key={m.id}>{i ? '، ' : ''}<T x={m.name} /></span>)}{activeMeds(c).length ? null : '—'}</span></div>
    <div className="line"><T ar="الموعد التالي" en="Next visit" />{a ? <span>{when(a.at)}</span> : <T ar="لم يُحجز" en="Not booked" />}</div>
    <div className="line"><T ar="المسئول" en="Responsible" />{k.dr ? <T x={nameOfPerson(k.dr)} /> : <T ar="طبيب الأسرة" en="The family doctor" />}</div></section>
}
function Results() {
  const { s, d } = useApp(), c = chartOf(s, s.me), xs = c.orders.filter((o) => o.result && ['lab', 'img'].includes(ITEMS[o.item].kind)).sort((a, b) => b.ts - a.ts)
  return <section className="card" data-film="results">{xs.length ? xs.map((o) => { const old = xs.find((y) => y.item === o.item && y.ts < o.ts), hold = !!o.critical && !o.ack; return <div key={o.id} className="stack item"><b><T x={ITEMS[o.item].name} /></b>{hold ? <p><T ar="النتيجة وصلت، وسيشرحها لك طبيبك أولًا." en="The result is in. Your doctor explains it first." /></p> : <><p><T x={o.result!} /></p><p className="small"><T ar="الطبيعي:" en="Normal:" /> <T x={ITEMS[o.item].ok} />{old ? <> · <T ar="السابقة:" en="Earlier:" /> <T x={old.result!} /></> : null}</p></>}</div> }) : none}<div><Btn kind="sm" ar="اطلب شرحًا" en="Ask for an explanation" go={() => d({ t: 'txStart', type: 'explain', p: { title: 'شرح النتيجة', pid: s.me } })} /></div></section>
}
function HospitalDay() {
  const { s } = useApp(), c = chartOf(s, s.me), k = clinOf(s, s.me), bed = s.beds.find((b) => b.pid === s.me), inside = !!c.at && DEPTS[c.at].site === 'hosp', stops = c.meds.filter((m) => m.stopped)
  if (!inside) return <><section className="card"><p><T ar="لست في المستشفى الآن." en="You are not in hospital now." /></p></section><section className="card"><h3><T ar="بعد الخروج" en="After discharge" /></h3><p><T ar="أدويتك الآن:" en="Your medicines now:" /> {activeMeds(c).map((m) => <span key={m.id}><T x={m.name} /> · </span>)}</p><p><T ar="أدوية توقفت:" en="Stopped:" /> {stops.length ? stops.map((m) => <span key={m.id}><T x={m.name} /> · </span>) : '—'}</p>{s.ups.filter((u) => u.pid === s.me).map((u) => <p key={u.id}><T x={u.what} /> · <N>{day(u.due)}</N></p>)}<p><b><T ar="ألم شديد أو ضيق نفس أو نزيف: طوارئ." en="Severe pain, short breath or bleeding: emergency." /></b></p></section></>
  return <section className="card"><h3><T ar="يومي في المستشفى" en="My day in hospital" /></h3><div className="line"><T ar="سبب وجودي" en="Why I am here" /><b><T x={k.why} /></b></div><div className="line"><T ar="الطبيب" en="Doctor" />{k.dr ? <T x={nameOfPerson(k.dr)} /> : <span>—</span>}</div><div className="line"><T ar="فحوص اليوم" en="Tests today" /><span>{c.orders.filter(isOpenOrder).map((o) => <span key={o.id}><T x={ITEMS[o.item].name} /> · </span>)}</span></div><div className="line"><T ar="الخروج المتوقع" en="Expected discharge" />{bed?.out ? <N>{day(bed.out)}</N> : <T ar="يحدده طبيبك" en="Your doctor will say" />}</div></section>
}
function Bmi() {
  const { s, d } = useApp(), k = clinOf(s, s.me), [w, setW] = useState(k.weight ? String(k.weight) : ''), [h, setH] = useState(k.height ? String(k.height) : ''), v = +w && +h > 50 ? +w / (+h / 100) ** 2 : 0, out = v && (v < BMI.low || v >= BMI.high)
  if (ageOf(s) < 18) return <section className="card"><p><T ar="هذا الحساب للبالغين. نمو الطفل يتابعه طبيبه." en="This is for adults. A doctor follows a child’s growth." /></p></section>
  return <section className="card"><div className="grid wide"><Num x={l('الوزن بالكيلوجرام', 'Weight in kg')} v={w} set={setW} /><Num x={l('الطول بالسنتيمتر', 'Height in cm')} v={h} set={setH} /></div>
    {v ? <><p className="big-n"><N>{v.toFixed(1)}</N></p><div className="meter" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.max(4, ((v - 12) / 30) * 100))}%` }} /></div><p>{out ? <T ar="خارج المدى المعتاد. احجز موعدًا مع طبيب الأسرة." en="Outside the usual range. Book the family doctor." /> : <T ar="داخل المدى المعتاد." en="Within the usual range." />}</p>{out ? <div><Btn kind="sm fill" ar="احجز موعدًا" en="Book a visit" go={() => d({ t: 'door5', no: 27 })} /></div> : null}</> : null}<p className="small muted"><T x={ART_NOTE} /></p></section>
}
function Initiatives() {
  const { s, d } = useApp(), me = personOf(s, s.me, NOW), fits = INITIATIVES.filter((x) => fit(me, x).v === 'ok'), mine = s.tx.filter((x) => x.type === 'm6' && x.pid === s.me)
  return <><section className="card"><h3><T ar="تناسبك" en="Suits you" /></h3>{fits.map((x) => <div key={x.name.en} className="line"><span><b><T x={x.name} /></b><br /><span className="small"><T ar="بعد النتيجة:" en="Then:" /> <T x={x.next} /></span></span><Btn kind="sm fill" ar="سجّلني" en="Sign me up" go={() => d({ t: 'txStart', type: 'm6', p: { title: x.name.ar, pid: s.me, fac: near(s, s.me, typeOf('unitvisit'), NOW)[0]?.fac.id ?? 'tun', data: tryData(workOf('m6')!.first, NOW) } })} /></div>)}<p className="small muted"><T ar="نموذج مقترح. المواعيد والنتائج مختلقة." en="Proposed model. Dates and results are invented." /></p></section>
    {mine.length ? <section className="card"><h3><T ar="فحوصي" en="My checks" /></h3>{mine.map((x) => <div key={x.id} className="line small"><T x={say(x.title)} /><Pill tone={x.status === 'done' ? 'green' : 'blue'} x={x.status === 'done' ? l('انتهى', 'Finished') : l('قيد التنفيذ', 'In progress')} /></div>)}</section> : null}</>
}
function Where() {
  const { d } = useApp(), [at, setAt] = useState<number | null>(null), Q: [L, L, number][] = [[l('ألم صدر، ضيق نفس، نزيف أو إغماء', 'Chest pain, short breath, bleeding or fainting'), l('اذهب إلى الطوارئ الآن', 'Go to the emergency department now'), 73], [l('تعب بدأ اليوم أو حرارة', 'Unwell since today, or a fever'), l('الوحدة الصحية الأقرب', 'The nearest health unit'), 27], [l('أسنان', 'Teeth'), l('عيادة الأسنان', 'The dental clinic'), 27], [l('سؤال عن دواء', 'A question about medicine'), l('الصيدلي', 'The pharmacist'), 39], [l('مرض أتابعه', 'An illness I follow'), l('عيادة التخصص بموعد', 'The specialty clinic, by appointment'), 27]]
  return <section className="card"><h3><T ar="ما الذي تشعر به؟" en="What do you feel?" /></h3>{Q.map(([q], i) => <button type="button" key={q.en} className="btn" aria-pressed={at === i} onClick={() => setAt(i)}><T x={q} /></button>)}
    {at !== null ? <div className={`card ${at ? 'green' : 'red'}`} role="status"><b><T x={Q[at][1]} /></b>{at ? null : <RealHelp />}<div><Btn kind="fill" ar="كمّل" en="Continue" go={() => d({ t: 'door5', no: Q[at][2] })} /></div></div> : null}<p className="small muted"><T ar="توجيه فقط، وليس تشخيصًا." en="Direction only, not a diagnosis." /></p></section>
}
function Talk() {
  const { s } = useApp(), Q = [l('حزن أو قلق أغلب الأيام', 'Sad or worried most days'), l('نوم أو أكل تغيّر', 'Sleep or eating has changed'), l('أفكر في إيذاء نفسي', 'I think of hurting myself')], [on, setOn] = useState<number[]>([]), danger = on.includes(2)
  return <><section className="card"><h3><T ar="ما الذي يحدث معك؟" en="What is happening?" /></h3>{Q.map((q, i) => <label key={q.en} className="check"><input type="checkbox" checked={on.includes(i)} onChange={() => setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i])} /><T x={q} /></label>)}<p className="small muted"><T ar="أسئلة توضيحية تحتاج إلى اعتماد لجنة طبية." en="Sample questions that need approval by a medical committee." /></p></section>
    {danger ? <section className="card red" role="alert"><h3><T ar="لست وحدك. تحدث إلى شخص الآن." en="You are not alone. Talk to someone now." /></h3><RealHelp /></section> : null}{danger ? <NearestEr /> : <Ask key={s.me} type="m9" />}</>
}
function Alerts() {
  const { s } = useApp(), xs = s.tx.filter((x) => x.type.startsWith('w75_') && x.status === 'done')
  return <section className="card">{xs.length ? xs.map((x) => <div key={x.id} className="stack item"><b><T x={say(x.title)} /></b><p className="small"><T ar="نص اعتمدته الإدارة المختصة" en="Text approved by the responsible department" /> · <N>{day(x.trail.at(-1)!.ts)}</N></p></div>) : <p><T ar="لا تنبيهات في منطقتك اليوم." en="No alerts in your area today." /></p>}</section>
}
function Lines3() { return <Meds row={(id, name, dose) => <><b><T x={name} /></b><p className="small"><T ar="لماذا:" en="Why:" /> <T x={ITEMS[id]?.group ?? name} /></p><p className="small"><T ar="كيف:" en="How:" /> <T x={dose} /></p><p className="small"><T ar="اتصل بطبيبك: طفح أو ضيق نفس أو عرض جديد." en="Call your doctor: rash, short breath or anything new." /></p></>} /> }
function FindMed() {
  const { s } = useApp(), t = useT(), meds = Object.keys(ITEMS).filter((k) => ITEMS[k].kind === 'med' && ITEMS[k].to === 'pharm'), [m, setM] = useState(activeMeds(chartOf(s, s.me)).find((x) => meds.includes(x.id))?.id ?? meds[0]), xs = pharmsWith(s, homePharm(s, s.me), m)
  return <section className="card"><label className="field"><T ar="الدواء" en="Medicine" /><select value={m} onChange={(e) => setM(e.target.value)}>{meds.map((k) => <option key={k} value={k}>{t(ITEMS[k].name)}</option>)}</select></label>{xs.length ? xs.slice(0, 3).map((x) => { const id = typeof x === 'string' ? x : (x as { id: string }).id; return <div key={id} className="line"><T x={facOf(s, id)!.name} /><Pill tone="green" x={l('متوفر', 'In stock')} /></div> }) : <p><T ar="لا رصيد في مكان قريب. أبلغ عن النقص." en="No stock nearby. Report the shortage." /></p>}<p className="small muted"><T ar="أماكن وأرصدة توضيحية" en="Sample places and stock" /></p></section>
}
function Claims() {
  const { s } = useApp(), xs = facClaims(s).filter((c) => c.pid === s.me)
  return <section className="card">{xs.length ? xs.map((c) => <div key={c.id} className="line small"><span><b><T x={ITEMS[c.item]?.name ?? l(c.item, c.item)} /></b></span><Pill tone={PAID.includes(c.status) ? 'green' : TURNED.includes(c.status) ? 'red' : 'blue'} x={PAID.includes(c.status) ? l('دُفع عنك', 'Paid for you') : TURNED.includes(c.status) ? l('لم يُقبل', 'Not accepted') : l('قيد المراجعة', 'Under review')} /></div>) : none}</section>
}
/** One Ministry number, simulated: the switch inside sends each person to the right desk. */
function OneLine() {
  const { d } = useApp()
  return <section className="card"><h3><T x={ONE_NUMBER} /></h3><p><T ar="اختر ما تحتاج إليه، والتحويل من الداخل." en="Choose what you need. The transfer happens inside." /></p><div className="grid wide">{SWITCH.map((x, i) => <button type="button" key={x.name.en} className="card pick" onClick={() => d({ t: 'door5', ...(x.to.startsWith('ask:') ? { ask: x.to.slice(4) } : { no: +x.to }) })}><b><N>{i + 1}</N> · <T x={x.name} /></b><span className="small muted"><T ar="يحوّلك إلى" en="Connects you to" /> <T x={typeof x.desk === 'number' ? nodeOf(x.desk).name : x.desk} /></span></button>)}</div><p className="small muted"><T ar="فكرة مقترحة ومحاكاة. لا يتصل النموذج بأي رقم." en="A proposed idea and a simulation. No number is dialled." /></p><RealHelp /></section>
}
function Articles({ group }: { group: string }) {
  const { s } = useApp(), t = useT(), [q, setQ] = useState(''), me = personOf(s, s.me, NOW), live = ARTICLES.filter((x) => x.seen <= REVIEW_MONTHS), hit = (x: Article) => !q || `${x.name.ar} ${x.name.en}`.toLowerCase().includes(q.toLowerCase()), xs = live.filter((x) => (group ? x.group === group : true) && fit(me, x).v === 'ok' && fit(me, { art: x.id }).v === 'ok' && hit(x))
  return <>{group === 'aid' ? <div className="card red"><RealHelp /></div> : null}{group ? null : <label className="field"><T ar="ابحث في الموضوعات" en="Search topics" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: نوم', 'e.g. sleep'))} /></label>}
    {xs.map((x) => <section key={x.id} className="card"><h3><T x={x.name} /></h3><ol>{x.lines.map((y) => <li key={y.en}><T x={y} /></li>)}</ol><p className="small muted"><T x={nodeOf(x.owner).name} /> · <T ar={`روجع منذ ${count(x.seen, 'month', true).ar}`} en={`Reviewed ${count(x.seen, 'month').en} ago`} /></p></section>)}{xs.length ? null : <div className="card">{none}</div>}<p className="small muted"><T x={ART_NOTE} /></p></>
}
const LateMine = lazy(() => import('./screensMyData').then((m) => ({ default: m.MyData }))), MyStudies = () => <Suspense fallback={null}><LateMine /></Suspense>
const TOOL: Record<string, () => React.ReactNode> = { bmi: () => <Bmi />, init: () => <Initiatives />, talk: () => <Talk />, alert: () => <Alerts />, where: () => <Where />, slot: () => <><MyAppts /><Slots /></>, turn: () => <MyAppts />, plan: () => <Plan />, study: () => <MyStudies />, dose: () => <Doses />, lines: () => <Lines3 />, results: () => <Results />, day: () => <HospitalDay />, pack: () => <FindPack />, find: () => <FindMed />, price: () => <Price />, claims: () => <Claims />, line: () => <OneLine /> }
export const TOOLS5 = Object.keys(TOOL)

/** One thing on top: the closest thing this person needs today. */
function Today() {
  const { s, d } = useApp(), a = nextAppt(s, s.me, NOW), c = chartOf(s, s.me), due = dueList(c, s.patients.find((p) => p.id === s.me)!, NOW).find((x) => x.state !== 'ok'), dose = activeMeds(c).find((m) => !markedToday(s, s.me, m.id, NOW))
  const go = (no: number, x: L, sub: React.ReactNode) => <button type="button" className="card pick green today" onClick={() => d({ t: 'door5', no })}><span className="small"><T ar="الأقرب لك" en="Next for you" /></span><b><T x={x} /></b><span className="small">{sub}</span></button>
  return a && midnight(a.at) - midnight(NOW) < 3 * 86_400_000 ? go(28, typeOf(a.type).name, when(a.at)) : dose ? go(35, l(`جرعة اليوم: ${dose.name.ar}`, `Today’s dose: ${dose.name.en}`), <T x={dose.dose} />) : due ? go(34, ITEMS[due.item].name, <T x={due.rule.why} />) : a ? go(28, typeOf(a.type).name, when(a.at)) : null
}
/** The citizen's first page: one thing on top, then the same five doors for everyone. */
export function Doors5() {
  const { s, d } = useApp(), t = useT(), [way, setWay] = useState<Mode | 'all'>('all'), x = s.door5, srv = x.no ? service(x.no) : null, kin = (['child', 'spouse', 'parent'] as const).flatMap((k) => relatives(s, s.user, k)), c = chartOf(s, s.me), k = clinOf(s, s.me), can = capOf(s, `pt:${s.user}`)
  const open = (y: Service5) => { if (y.way === 'go' && opens(can, y.to as Screen)) d({ t: 'nav', to: y.to as Screen }); else if (y.way === 'me') { d({ t: 'whom', whom: s.whom && s.whom !== 'street' ? s.whom : 'self' }); d({ t: 'me', tab: y.to as 'home' }); d({ t: 'nav', to: 'me' }) } else if (y.to === 'sos') { d({ t: 'whom', whom: 'street' }); d({ t: 'me', tab: 'services' }); d({ t: 'nav', to: 'me' }) } else d({ t: 'door5', no: y.no }) }
  if (srv && (srv.way === 'go' || srv.way === 'me' || srv.to === 'sos')) return <section className="card"><div className="row between"><h2><T x={srv.name} /></h2><Badge w={modeOf(srv)} /></div><div className="row"><Btn kind="fill" ar="افتح الخدمة" en="Open the service" go={() => open(srv)} /><Btn kind="sm" ar="رجوع" en="Back" go={() => d({ t: 'door5' })} /></div></section>
  const j = joinedOf(x.no)
  if (srv || x.ask) return <><div className="row between"><h2><T x={j ? j.name : srv ? srv.name : typeOf(x.ask!).name} /></h2><Btn kind="sm" ar="رجوع" en="Back" go={() => d({ t: 'door5', door: x.door })} /></div><StopCard />
    {j && !['visit', 'mind'].includes(j.id) ? <Parts j={j} no={x.no!} /> : null}
    {x.ask ? <Ask key={x.ask} type={x.ask} /> : j?.id === 'mind' ? <Talk key={s.me} /> : srv!.way === 'ask' ? <Ask key={srv!.to + s.me} type={srv!.to} /> : srv!.way === 'art' ? <Articles group={srv!.to} /> : TOOL[srv!.to]()}</>
  const Card = (y: Tile) => <button type="button" key={y.key} className="card pick menu tile" onClick={() => open(service(y.no))}><b><T x={y.name} /></b><Badge w={y.ways} /></button>
  const doors = x.door ? layout(s, x.door, NOW, way) : null
  return <><StopCard />{kin.length ? <div className="row"><T ar="ملف:" en="Record:" />{[{ pid: s.user }, ...kin].map((y) => <Btn key={y.pid} kind="sm" x={s.patients.find((p) => p.id === y.pid)!.name} pressed={y.pid === s.me} go={() => { const rel = kin.find((z) => z.pid === y.pid); d(rel ? { t: 'whom', whom: (['child', 'spouse', 'parent'] as const).find((w) => relatives(s, s.user, w).some((z) => z.pid === y.pid))!, pid: y.pid } : { t: 'whom', whom: 'self' }) }} />)}</div> : null}
    {x.door ? null : <LiveCards />}
    {x.door ? null : <SayIt key={s.me} />}
    <div className="row ways" role="group" aria-label={t(l('كيف تصلك الخدمة', 'How you get the service'))}>{WAYS.map((w) => <button type="button" key={w} className="btn sm" aria-pressed={way === w} onClick={() => setWay(w)}><T x={w === 'all' ? l('الكل', 'All') : w === 'phone' ? l('من هاتفك', 'Your phone') : MODES[w].name} /></button>)}</div>
    <div className="grid wide">{DOORS5.map((y) => <button type="button" key={y.id} className="card pick menu" aria-pressed={x.door === y.id} onClick={() => d({ t: 'door5', door: x.door === y.id ? undefined : y.id })}><Icon n={y.i} size={28} /><b><T x={y.name} /></b></button>)}</div>
    {doors ? <section className="stack" data-focus><h2><T x={doorName(x.door!)} /></h2>{doors.top.length ? <div className="grid wide">{doors.top.map(Card)}</div> : <div className="card"><p><T ar="لا خدمات بهذه الطريقة هنا. اختر «الكل»." en="None given this way here. Choose All." /></p></div>}{doors.folds.map((f) => <details key={f.name.en} className="card fold"><summary><b><T x={f.name} /></b> <span className="count"><N>{f.xs.length}</N></span></summary><div className="grid wide">{f.xs.map(Card)}</div></details>)}</section> : null}
    {x.door ? null : <><MyDay rest={<Today />} />{s.patients.find((p) => p.id === s.me)?.pregnant && k.prog.week ? <div className="card yellow"><b><T ar={`الأسبوع ${k.prog.week.n} من الحمل`} en={`Week ${k.prog.week.n} of pregnancy`} /></b></div> : null}{c.problems.length ? <Plan /> : null}<CitizenAhead key={s.me} /><Move key={`m${s.me}`} /><div className="row"><Btn kind="sm" x={service(75).name} go={() => d({ t: 'door5', no: 75 })} /><NotFound /></div></>}</>
}
const WAYS = ['all', 'phone', 'remote', 'place', 'home'] as const
/** The parts of a joined entry. After a death they are steps in order. */
function Parts({ j, no }: { j: Joined; no: number }) {
  const { s, d } = useApp(), xs = partsOf(s, j, NOW), chip = (n: number, i: number) => <button type="button" key={n} className="btn sm" aria-pressed={n === no} onClick={() => d({ t: 'door5', no: n })}>{j.steps ? <><N>{i + 1}</N> · </> : null}<T x={service(n).name} /></button>
  if (xs.length < 2) return null
  return j.id === 'stay' && no === xs[0] ? <details className="card"><summary><b><T ar="خدمات أثناء إقامتي" en="Services during my stay" /></b> <span className="count"><N>{xs.length - 1}</N></span></summary><div className="row">{xs.map(chip)}</div></details> : <div className="row" role="group">{(j.id === 'stay' ? [xs[0], ...xs.filter((n) => n === no)] : xs).map(chip)}</div>
}
const wait = (got?: number) => (got ? `${Math.max(0, Math.round((Date.now() - got) / 60_000))} د` : '')
/** Reception records arrival by two facts or by the entrance machine. The doctor opens the visit by scanning the patient. */
function ApptWork({ a }: { a: Appt }) {
  const { s, d } = useApp(), c = capNow(s), desk = c?.kind === 'desk', [on, setOn] = useState(false), [full, setFull] = useState(''), [born, setBorn] = useState(''), [no, setNo] = useState(''), [dx, setDx] = useState(''), [next, setNext] = useState('')
  if (a.st === 'on' && desk && midnight(a.at) === midnight(NOW)) return <div className="stack"><div className="row"><Btn kind="sm" ar="سجّل وصوله" en="Record arrival" pressed={on} go={() => setOn(!on)} />{Date.now() > a.at + 1_800_000 ? <Btn kind="sm" ar="لم يأتِ" en="Did not come" go={() => d({ t: 'apGone', id: a.id })} /> : null}</div>
    {on ? <><label className="field"><T ar="الاسم الكامل" en="Full name" /><input value={full} onChange={(e) => setFull(e.target.value)} /></label><label className="field"><T ar="تاريخ الميلاد" en="Birth date" /><input type="date" value={born} onChange={(e) => setBorn(e.target.value)} /></label><div><Btn kind="sm fill" ar="تأكيد بالبيانين" en="Confirm with both" go={() => d({ t: 'apHere', id: a.id, full, born })} /></div>
      <label className="field"><T ar="أو جهاز المدخل: رقم الحجز" en="Or the entrance machine: booking number" /><input className="ltr" value={no} onChange={(e) => setNo(e.target.value)} /></label><div><Btn kind="sm" ar="اطبع رقم الدور" en="Print the queue number" go={() => d({ t: 'apHere', id: a.id, no })} /></div><StopCard /></> : null}</div>
  if (a.st !== 'here') return null
  if (desk) return <Btn kind="sm" ar="تأخر: آخر الدور" en="Late: end of queue" go={() => d({ t: 'apLate', id: a.id })} />
  if (!a.seen) return <Btn kind="sm fill" film={`visit.${a.pid}`} ar="امسح رمز المريض (محاكاة)" en="Scan the patient (simulated)" go={() => d({ t: 'apOpen', id: a.id, code: codeOf(`pt:${a.pid}`, Date.now()) })} />
  return <div className="stack"><label className="field"><T ar="التشخيص أو النتيجة" en="Diagnosis or result" /><input data-film="visit.dx" value={dx} onChange={(e) => setDx(e.target.value)} /></label><label className="field"><T ar="الخطوة التالية" en="Next step" /><input data-film="visit.next" value={next} onChange={(e) => setNext(e.target.value)} /></label><div><Btn kind="sm fill" film={`visit.${a.pid}`} ar="أنهِ الزيارة" en="Finish the visit" go={() => d({ t: 'apDone', id: a.id, dx, next })} /></div><StopCard /></div>
}
/** Reception and the doctor see the same appointments, on the day. */
export function DayAppts({ fac }: { fac: string }) {
  const { s } = useApp(), [on, setOn] = useState(midnight(NOW)), xs = dayList(s, fac, on)
  return <section className="card"><h3><T ar="مواعيد اليوم" en="Appointments" /></h3>{capNow(s)?.kind === 'desk' ? <LiveCode of={`f:${fac}`} ar="رمز الوصول على شاشة الاستقبال" en="Arrival code on the reception screen" /> : null}<div className="row">{[midnight(NOW), ...daysFrom(NOW).slice(0, 3)].map((x) => <button type="button" key={x} className="btn sm" aria-pressed={on === x} onClick={() => setOn(x)}><N>{day(x)}</N></button>)}</div>{xs.length ? xs.map((a) => <div key={a.id} className="line small" data-film={`appt.${a.pid}`}><span><b><T x={s.patients.find((p) => p.id === a.pid)!.name} /></b> · <N>{clock(a.at)}</N>{a.prep ? <><br />{a.prep}</> : null}</span><Pill tone={a.st === 'on' ? 'blue' : a.st === 'wait' || a.st === 'gone' ? 'yellow' : 'green'} x={{ on: l('لم يصل', 'Not here yet'), wait: l('انتظار', 'Waiting list'), here: l(`في المكان ${wait(a.got)}`, `Here ${wait(a.got)}`), gone: l('غاب', 'Missed'), held: l('مؤجل', 'On hold'), off: l('أُلغي', 'Cancelled'), done: l('انتهت', 'Finished') }[a.st]} /><ApptWork a={a} /></div>) : none}</section>
}
export type { DoorId }
