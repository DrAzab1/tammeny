import { useState } from 'react'
import { DEMO_LOGIN, RULES } from './config'
import { count } from './count'
import { patientOf } from './engine'
import { FaceCheck } from './FaceCheck'
import { chartOf } from './platform'
import { bpPoints, conditionsOf, medsOf, QUEUE_RULE, sortAlerts } from './record'
import { capNow } from './accounts'
import { readable, relatives } from './family'
import { COVERAGE } from './hospital'
import { StopCard } from './screensHospital'
import { bpLevel, CAUSE, causesOf, finalLevel, gluLevel, l, needsRepeat, oxLevel, PREG_SYMPTOMS, symptomName, SYMPTOMS, type L } from './rules'
import { WHO, type Reading } from './state'
import { Btn, clock, Kpi, LEVEL, LogList, N, Pill, T, Trend, useApp, useCountdown, useT, Limits } from './ui'

export function Login() {
  const { s, d } = useApp(), [user, setUser] = useState(DEMO_LOGIN.user), [pw, setPw] = useState(''), a = s.auth
  if (a.locked) return (
    <div className="card red center">
      <h2 className="h1"><T ar="أُغلق التطبيق" en="App locked" /></h2>
      <p><T ar={a.locked === 'face' ? 'كلمة السر صحيحة، لكن الوجه لشخص آخر. وصل تنبيه إلى المشرف.' : 'كلمة السر خاطئة 3 مرات. وصل تنبيه إلى المشرف.'} en={a.locked === 'face' ? 'The password was right but the face was not. The supervisor was alerted.' : 'Wrong password three times. The supervisor was alerted.'} /></p>
      <Btn kind="red" ar="فك القفل (دور المشرف)" en="Unlock (as supervisor)" go={() => d({ t: 'unlock' })} />
    </div>
  )
  if (a.step === 'face') return <div className="stack"><h2 className="h1"><T ar="الخطوة 2 من 2: وجهك" en="Step 2 of 2: your face" /></h2><FaceCheck name={l('سعاد محمود', 'Soad Mahmoud')} onOk={() => d({ t: 'loginFace', ok: true })} onFail={() => d({ t: 'loginFace', ok: false })} /></div>
  return (
    <form className="card" style={{ maxWidth: 460, width: '100%', margin: '0 auto' }} onSubmit={(e) => { e.preventDefault(); d({ t: 'loginPw', ok: user.trim().toUpperCase() === DEMO_LOGIN.user && pw === DEMO_LOGIN.password }); setPw('') }}>
      <h2 className="h1"><T ar="الخطوة 1 من 2: كلمة السر" en="Step 1 of 2: password" /></h2>
      <label className="field"><T ar="رمز الرائدة" en="Visitor code" /><input dir="ltr" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" /></label>
      <label className="field"><T ar="كلمة السر" en="Password" /><input dir="ltr" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" /></label>
      {a.pwTries ? <p role="alert" className="pill red"><T ar={`كلمة السر غير صحيحة. باقي ${RULES.maxTries - a.pwTries}`} en={`Wrong password. ${RULES.maxTries - a.pwTries} left`} /></p> : null}
      <button className="btn fill full"><T ar="دخول" en="Sign in" /></button>
      <p className="small muted"><T ar="للتجربة فقط، كلمة السر:" en="Demo only, password:" /> <N>{DEMO_LOGIN.password}</N></p>
      <Btn kind="sm" ar={a.resetAsked ? 'وصل الطلب إلى المشرف' : 'نسيت كلمة السر'} en={a.resetAsked ? 'Supervisor was asked' : 'Forgot password'} disabled={a.resetAsked} go={() => d({ t: 'askReset' })} />
    </form>
  )
}

const WHY: L[] = [l('ليس في المنزل', 'Not at home'), l('رفض الزيارة', 'Refused the visit'), l('في المستشفى', 'In hospital')]
export function Visits() {
  const { s, d } = useApp(), t = useT(), [q, setQ] = useState(''), [later, setLater] = useState<string | null>(null), [form, setForm] = useState(false), [name, setName] = useState(''), [age, setAge] = useState(''), [sex, setSex] = useState<'f' | 'm' | ''>('')
  const list = s.todo.map((id) => patientOf(s, id)).sort((a, b) => +!!s.postponed[a.id] - +!!s.postponed[b.id])
  const shown = q ? s.patients.filter((p) => !p.id.startsWith('f') && (p.nid.includes(q.trim()) || p.name.ar.includes(q.trim()) || p.name.en.toLowerCase().includes(q.trim().toLowerCase()))) : list
  const first = list.find((p) => !s.postponed[p.id])
  const save = (consent: boolean) => { d({ t: 'addPatient', name: name.trim(), age: +age, sex: sex || 'unknown', nid: q.replace(/\D/g, '').slice(-4).padStart(4, '0'), consent }); setForm(false); setName(''); setAge(''); setSex(''); setQ('') }
  const open = s.active?.source === 'visitor' && s.active.rid ? patientOf(s, s.active.pid) : null
  return <>
    {open ? <div className="card red"><h2><T ar={`قراءة ${open.name.ar} ما زالت مفتوحة`} en={`The reading for ${open.name.en} is still open`} /></h2><Btn kind="red fill" ar="كمّلها" en="Finish it" go={() => d({ t: 'nav', to: 'reading' })} /></div> : null}
    <div className="row between"><h2 className="h1"><T ar="زيارات اليوم" en="Today's visits" /></h2>
      <span className={`pill ${s.sim.online ? 'green' : 'yellow'}`}>{s.sim.online ? t(l('متصل', 'Online')) : t(l(`غير متصل · ${s.queue.length} في الانتظار`, `Offline · ${s.queue.length} waiting`))}</span></div>
    <div className="cols main">
      <div className="stack">
        <div className="row"><label className="field grow"><span className="small"><T ar="ابحث بالاسم أو آخر 4 أرقام من القومي" en="Search by name or last 4 ID digits" /></span><input value={q} onChange={(e) => { setQ(e.target.value); setForm(false) }} /></label>
          <Btn kind="sm" ar="امسح البطاقة" en="Scan card" go={() => d({ t: 'openVisit', pid: (first ?? s.patients[0]).id })} /></div>
        {shown.map((p, i) => {
          const why = s.postponed[p.id]
          return <div key={p.id} className={`card ${p.tone === 'red' && !why ? 'edge-red' : ''}`}>
            <div className="row"><span className={`badge-n ${p.tone === 'red' ? 'red' : ''}`}>{i + 1}</span><div className="grow"><h2><T x={p.name} /></h2><p className="small muted">{p.age} · {t(p.place)} · {t(conditionsOf(chartOf(s, p.id)))}</p></div><Pill tone={p.tone === 'info' ? '' : p.tone} x={p.tag} /></div>
            {why ? <p className="small"><T ar={`مؤجلة: ${why.ar}`} en={`Postponed: ${why.en}`} /></p> : null}
            <div className="row"><Btn kind="sm fill" ar="ابدأ الزيارة" en="Start visit" go={() => d({ t: 'openVisit', pid: p.id })} />{!why && s.todo.includes(p.id) ? <Btn kind="sm" ar="تأجيل" en="Postpone" pressed={later === p.id} go={() => setLater(later === p.id ? null : p.id)} /> : null}<Btn kind="sm" ar="الملف" en="File" go={() => d({ t: 'openFile', pid: p.id, who: WHO.soad })} /></div>
            {later === p.id ? <div className="row">{WHY.map((w) => <Btn key={w.en} kind="sm" x={w} go={() => { d({ t: 'postpone', pid: p.id, why: w }); setLater(null) }} />)}</div> : null}
          </div>
        })}
        {q && !shown.length && !form ? <div className="card center"><p><T ar="غير مسجّل لدينا" en="Not registered" /></p><Btn kind="fill" ar="مريض جديد" en="New patient" go={() => setForm(true)} /></div> : null}
        {form ? <div className="card"><h2><T ar="مريض جديد: الموافقة أولًا" en="New patient: consent first" /></h2>
          <p className="small"><T ar="نسجّل القياسات ليتابعك الطبيب، ويمكنك سحب موافقتك في أي وقت. استخدم اسمًا وهميًا في التجربة." en="We record readings so a doctor can follow you. Consent can be withdrawn any time. Use a made-up name in this demo." /></p>
          <label className="field"><T ar="الاسم" en="Name" /><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><T ar="السن" en="Age" /><input inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
          <div className="row"><T ar="النوع" en="Sex" />{([['f', l('أنثى', 'Female')], ['m', l('ذكر', 'Male')]] as const).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={sex === k} go={() => setSex(k)} />)}</div>
          <div className="row"><Btn kind="fill" ar="موافق، سجّل" en="Agrees, register" disabled={!name.trim() || age === '' || +age > 120 || !sex} go={() => save(true)} /><Btn kind="red" ar="رفض" en="Refuses" go={() => save(false)} /></div></div> : null}
        {!list.length && !q ? <div className="card green center"><h2><T ar="انتهت كل زيارات اليوم" en="All of today's visits are done" /></h2></div> : null}
      </div>
      <div className="stack">
        <div className="card"><h3><T ar="خريطة الزيارات · رسم توضيحي" en="Visit map · schematic" /></h3>
          <svg viewBox="0 0 260 260" role="img" aria-label={t(l('ترتيب الزيارات بمحاذاة النيل', 'Visit order along the Nile'))} style={{ background: '#edf2f0', borderRadius: 12 }}>
            <path d="M190 0c14 50-34 80-26 120s62 70 36 140" fill="none" stroke="#9cc6e0" strokeWidth="20" />
            <polyline points={list.slice(0, 5).map((_, i) => `${[105, 80, 72, 88, 120][i]},${[50, 95, 140, 185, 225][i]}`).join(' ')} fill="none" stroke="#0c6e5e" strokeWidth="3" strokeDasharray="6 5" />
            {list.slice(0, 5).map((p, i) => <g key={p.id}><circle cx={[105, 80, 72, 88, 120][i]} cy={[50, 95, 140, 185, 225][i]} r="14" fill={p.tone === 'red' ? '#c5302b' : '#14231f'} /><text x={[105, 80, 72, 88, 120][i]} y={[55, 100, 145, 190, 230][i]} textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">{i + 1}</text></g>)}
          </svg></div>
        <div className="card"><div className="line"><T ar="انتهت اليوم" en="Done today" /><b>{s.done.length}</b></div><div className="line"><T ar="باقي" en="Left" /><b>{s.todo.length}</b></div></div>
      </div>
    </div>
  </>
}

export function Verify() {
  const { s, d } = useApp(), t = useT()
  if (!s.active) return null
  const p = patientOf(s, s.active.pid), out = s.sim.gps !== 'in'
  return <>
    <h2 className="h1"><T ar="التحقق من هوية المريض" en="Verify the patient" /></h2>
    <div className="cols two">
      <FaceCheck key={p.id} name={p.name} fallback onOk={(m) => d({ t: 'verified', method: m })} />
      <div className="stack">
        <div className="card"><h2><T x={p.name} /></h2><p className="muted">{p.age} · {t(p.place)} · {t(conditionsOf(chartOf(s, p.id)))}</p><p className="small"><N>ID ••••••{p.nid}</N></p></div>
        <div className={`card ${out ? 'yellow' : ''}`}><h3><T ar="أختام القراءة" en="Reading stamps" /></h3>
          <div className="line"><T ar="الوقت" en="Time" /><b><N>{clock(Date.now())}</N></b></div>
          <div className="line"><T ar="المكان" en="Place" /><b>{t(s.sim.gps === 'in' ? l('داخل القرية ✓', 'In village ✓') : s.sim.gps === 'out' ? l('6 كم خارجها ✗', '6 km away ✗') : l('الـGPS مغلق ✗', 'GPS off ✗'))}</b></div>
          <div className="line"><T ar="الجهاز" en="Device" /><b>{t(s.sim.device === 'ok' ? l('سليم ✓', 'OK ✓') : s.sim.device === 'expired' ? l('معايرة منتهية ✗', 'Calibration expired ✗') : l('غير متصل ✗', 'Disconnected ✗'))}</b></div>
          {out ? <p><T ar={s.sim.gps === 'out' ? `أنت خارج النطاق المسموح (${RULES.geofenceKm} كم). سيستمر القياس للعلاج، لكن المطالبة ستتوقف.` : 'شغّل الـGPS. بدونه يكون القياس للعلاج فقط، وتتوقف المطالبة.'} en={s.sim.gps === 'out' ? `You are outside the allowed ${RULES.geofenceKm} km. Care continues, but the claim will be held.` : 'Turn GPS on. Without it care continues, but the claim will be held.'} /></p> : null}
          {s.sim.gps === 'off' ? <Btn kind="sm" ar="شغّل الـGPS" en="Turn GPS on" go={() => d({ t: 'sim', patch: { gps: 'in' } })} /> : null}
        </div>
      </div>
    </div>
  </>
}

function Vitals({ r }: { r: Reading }) {
  const t = useT(), v = r.repeat ?? r.first, bp = bpLevel(v.sys, v.dia, r.preg), g = gluLevel(v.glu), o = oxLevel(v.ox)
  return <>
    <div className={`card ${bp}`}><div className="row between"><h3><T ar="ضغط الدم" en="Blood pressure" /></h3><Pill tone={bp} x={LEVEL[bp]} /></div><div className="num big">{v.sys}/{v.dia}</div><p className="small">mmHg · {t(l('من الجهاز، والإدخال اليدوي غير مسموح', 'From the device, never typed'))}</p>{r.repeat ? <p className="small"><T ar="القراءة الأولى" en="First reading" /> <N>{r.first.sys}/{r.first.dia}</N></p> : null}</div>
    <div className="grid"><div className={`card ${g}`}><h3><T ar="السكر" en="Glucose" /></h3><div className="num">{v.glu}</div><p className="small">mg/dL · {t(LEVEL[g])}</p></div><div className={`card ${o}`}><h3><T ar="الأكسجين" en="Oxygen" /></h3><div className="num">{v.ox}%</div><p className="small">SpO₂ · {t(LEVEL[o])}</p></div></div>
  </>
}

/** Every limit on these screens is a demo limit until a clinician approves it. */
function Repeat({ r }: { r: Reading }) {
  const { d } = useApp(), c = useCountdown(r.ts + RULES.repeatAfterSec * 1000)
  if (r.repeat) return <div className={`card ${finalLevel(r)}`}><h3><T ar={finalLevel(r) === 'red' ? 'الإعادة ما زالت حمراء: يتصل الطبيب خلال 30 دقيقة' : 'انخفضت بعد الإعادة: يراجعها الطبيب خلال 48 ساعة'} en={finalLevel(r) === 'red' ? 'Still red after repeat: doctor calls within 30 minutes' : 'Lower after repeat: doctor reviews within 48 hours'} /></h3></div>
  return <div className="card"><div className="row between"><h3><T ar="1 · إعادة القياس بعد 5 دقائق" en="1 · Repeat after 5 minutes" /></h3><span className="num">{c.text}</span></div><p className="small muted"><T ar="جالس ومستريح، وذراعه في مستوى القلب" en="Seated and calm, arm at heart level" /></p><Btn kind="sm" ar={c.left ? 'تسريع الوقت للعرض، وأعد القياس' : 'أعد القياس'} en={c.left ? 'Skip the wait (demo) and repeat' : 'Repeat the reading'} go={() => d({ t: 'repeat' })} /></div>
}

export function Measure() {
  const { s, d } = useApp(), a = s.active, r = s.readings.find((x) => x.id === a?.rid), c = useCountdown(a && !r ? a.until : 0, () => d({ t: 'windowExpired' }))
  if (!a) return null
  const p = patientOf(s, a.pid)
  if (!r) return <div className="card center">
    <h2 className="h1"><T ar="جاهز للقياس" en="Ready to measure" /></h2><p><T x={p.name} /></p>
    {a.method === 'none' ? <span className="pill yellow"><T ar="غير موثّق: للعلاج فقط" en="Unverified: care only" /></span> : <span className="pill green">✓ <T ar="تم التحقق" en="Verified" /></span>}
    <p><T ar="القياس خلال" en="Measure within" /></p><div className="num big">{c.text}</div>
    {s.sim.device === 'disconnected' ? <><p className="pill red"><T ar="جهاز الضغط غير متصل" en="BP device disconnected" /></p><Btn ar="إعادة توصيل الجهاز" en="Reconnect device" go={() => d({ t: 'sim', patch: { device: 'ok' } })} /></> : null}
    <Btn kind="fill full" ar="استلام القراءة من الجهاز (محاكاة)" en="Receive reading from device (simulated)" go={() => d({ t: 'measure' })} />
  </div>
  const why = causesOf(r.first, r.preg), red = why.length > 0, danger = r.symptoms.length > 0, lvl = finalLevel(r), again = needsRepeat(r.first, r.preg), online = s.sim.online, asked = [...SYMPTOMS, ...(r.preg ? PREG_SYMPTOMS : [])], n = red ? 2 : 1
  return <>
    <div className="row between"><h2 className="h1"><T x={p.name} /></h2><span className={`pill ${r.stamps.face === 'none' ? 'yellow' : 'green'}`}><T ar={r.stamps.face === 'none' ? 'غير موثّقة' : 'موثّقة'} en={r.stamps.face === 'none' ? 'Unverified' : 'Verified'} /></span></div>
    <div className="cols two">
      <div className="stack"><Vitals r={r} /><div className="card"><h3><T ar="آخر القراءات (الانقباضي)" en="Last readings (systolic)" /></h3><Trend values={bpPoints(p.history, [r])} /></div></div>
      <div className="stack">
        {!s.sim.online ? <div className="card yellow"><T ar="لا يوجد إنترنت. حُفظت القراءة، ولم تصل إلى الطبيب بعد." en="No network. The reading is saved; the doctor has not received it." /></div> : null}
        {why.map((x) => <div key={x} className="card red"><h2><T x={CAUSE[x].name} /></h2><p><T x={CAUSE[x].step} /></p></div>)}
        {again ? <Repeat r={r} /> : null}
          <div className="card"><h3><T ar={`${n} · اسأل عن الأعراض`} en={`${n} · Ask about symptoms`} /></h3><div className="grid">{asked.map((x) => <Btn key={x.id} kind="red sm" x={x.t} pressed={r.symptoms.includes(x.id)} go={() => d({ t: 'symptom', id: x.id })} />)}</div><Btn kind="sm full" ar="لا توجد أعراض" en="No symptoms" pressed={!!r.noSymptoms} go={() => d({ t: 'noSymptoms' })} /></div>
          {danger ? <div className="card red" data-focus><h2><T ar="عرض خطر: إسعاف فورًا" en="Danger symptom: ambulance now" /></h2></div> : null}
        {red || danger ? <>
          {online || r.ambulance ? <Btn kind={`red full ${danger ? 'fill' : ''}`} ar={r.ambulance ? 'أُرسل طلب الإسعاف والموقع (محاكاة)' : 'طلب إسعاف (محاكاة)'} en={r.ambulance ? 'Ambulance requested, location sent (simulated)' : 'Request ambulance (simulated)'} disabled={r.ambulance} go={() => d({ t: 'ambulance' })} />
            : <div className="card red"><h2><T ar="لا يوجد إنترنت. اتصل بالإسعاف {ambulance} من أي هاتف" en="No network. Call the ambulance on {ambulance} from any phone" /></h2><p><T ar="لم يُرسل التطبيق شيئًا." en="The app has sent nothing." /></p><Btn kind={`red full ${danger ? 'fill' : ''}`} ar={r.phoned ? 'سُجّل أنك اتصلت (محاكاة)' : 'اتصلت بـ{ambulance} (محاكاة)'} en={r.phoned ? 'Your call is recorded (simulated)' : 'I called {ambulance} (simulated)'} disabled={r.phoned} go={() => d({ t: 'phoned' })} /></div>}
          <Btn kind="full" ar={r.called ? 'أُبلغ الطبيب المناوب' : 'اتصل بالطبيب المناوب (محاكاة)'} en={r.called ? 'On-call doctor notified' : 'Call the on-call doctor (simulated)'} disabled={r.called} go={() => d({ t: 'callDoctor' })} />
        </> : <div className={`card ${lvl}`}><h2><T ar={lvl === 'green' ? 'القراءة ممتازة. الزيارة القادمة في موعدها' : r.preg ? 'حامل: سيراجعها الطبيب اليوم' : 'سيراجعها الطبيب خلال 48 ساعة'} en={lvl === 'green' ? 'On target. Next visit as planned' : r.preg ? 'Pregnant: a doctor reviews it today' : 'A doctor reviews it within 48 hours'} /></h2></div>}
        <div className="card"><h3><T ar="هل تناول الدواء اليوم؟" en="Took the medicine today?" /></h3><div className="row">{([['yes', l('نعم', 'Yes')], ['missed', l('نسي', 'Missed it')], ['out', l('نفد الدواء', 'It ran out')]] as const).map(([v, x]) => <Btn key={v} kind="sm" x={x} pressed={r.meds === v} go={() => d({ t: 'meds', v })} />)}</div>{r.meds === 'out' ? <p className="small"><T ar="ستجهّزه الصيدلية فور الحفظ" en="The pharmacy will pack it once you save" /></p> : null}</div>
        <Limits />
        <Btn kind="fill full" ar="حفظ وإنهاء" en="Save and finish" go={() => d({ t: 'finish' })} />
      </div>
    </div>
  </>
}

export function Family() {
  const { s, d } = useApp(), t = useT(), who = capNow(s)?.pid, mine = who ? readable(s, who) : ['f1', 'f2'], [chosen, setPid] = useState(who ? s.me : 'f1'), pid = mine.includes(chosen) ? chosen : mine[0], [watch, setWatch] = useState(true), p = patientOf(s, pid)
  const on = s.active?.source === 'family', last = s.readings.filter((r) => r.pid === pid && r.done).at(-1), v = last ? (last.repeat ?? last.first) : null, lvl = last ? finalLevel(last) : bpLevel(p.history.at(-1) ?? 120, 80, p.pregnant)
  if (on && !s.active!.method) return <><h2 className="h1"><T x={patientOf(s, s.active!.pid).name} /></h2><FaceCheck name={patientOf(s, s.active!.pid).name} fallback onOk={(m) => d({ t: 'verified', method: m })} /></>
  if (on) return <Measure />
  return <div className="stack" style={{ maxWidth: 520, width: '100%', margin: '0 auto' }}>
    <h2 className="h1"><T ar="من سيقيس؟" en="Who is measuring?" /></h2>
    <div className="grid">{mine.map((x) => <Btn key={x} x={patientOf(s, x).name} pressed={pid === x} go={() => setPid(x)} />)}</div>
    <div className={`card ${lvl}`}><h3><T ar="آخر ضغط" en="Last blood pressure" /></h3><div className="num big">{v ? `${v.sys}/${v.dia}` : p.history.at(-1) ?? '·'}</div>{v ? null : <p className="small"><T x={p.history.length ? l('الضغط الانقباضي في آخر زيارة', 'Systolic pressure at the last visit') : l('لا توجد قراءة سابقة', 'No earlier reading')} /></p>}<h2><T ar={lvl === 'green' ? 'ممتاز، استمر على علاجك' : lvl === 'yellow' ? 'سيراجعها الطبيب خلال 48 ساعة' : 'ابقَ مستريحًا، سيتصل بك الطبيب'} en={lvl === 'green' ? 'On target. Keep taking your medicine' : lvl === 'yellow' ? 'A doctor will review it within 48 hours' : 'Stay seated, the doctor will call'} /></h2></div>
    {watch && pid === 'f1' ? <div className="card yellow"><h3><T ar="سجّلت الساعة نبضًا غير منتظم عند 2:14 صباحًا" en="Watch: irregular pulse at 2:14 am" /></h3><p className="small"><T ar="الساعة للتنبيه فقط. أكّد بقياس من جهاز الضغط." en="The watch only alerts. Confirm with the BP monitor." /></p><Btn kind="sm" ar="قِس للتأكيد" en="Measure to confirm" go={() => { setWatch(false); d({ t: 'familyStart', pid }) }} /></div> : null}
    <Btn kind="fill full" ar="قِس الآن" en="Measure now" go={() => d({ t: 'familyStart', pid })} />
    <Btn kind="full" ar="ملفي ومن فتحه" en="My file and who opened it" go={() => { d({ t: 'whom', whom: relatives(s, s.user).find((x) => x.pid === pid)?.rel ?? 'self', pid }); d({ t: 'me', tab: 'record' }); d({ t: 'nav', to: 'me' }) }} />
    <Btn kind="full" ar="اتصل بالوحدة الصحية (محاكاة)" en="Call the health unit (simulated)" go={() => d({ t: 'toast', toast: { tone: 'info', text: l('الوحدة الصحية على الخط (محاكاة)', 'The health unit is on the line (simulated)') } })} />
    <Btn kind="sm full" ar="محاكاة: 7 أيام دون قياس" en="Simulate: 7 days with no reading" go={() => d({ t: 'sevenDays', pid })} />
    {s.msgs.filter((m) => m.pid === pid).slice(-2).map((m) => <div key={m.id} className={`bubble ${m.kind}`}><T x={m.text} /></div>)}
    <p className="small muted center">{t(l('قسط الجهاز 7 من 24', 'Device instalment 7 of 24'))}</p>
  </div>
}

export function Sms() {
  const { s, d } = useApp(), who = capNow(s)?.pid, mine = who && !s.story ? readable(s, who) : [...new Set([...s.msgs.map((m) => m.pid).reverse(), 'p1'])], [pick, setPick] = useState<string | null>(null), pid = pick && mine.includes(pick) ? pick : who && !s.story && mine.includes(s.me) ? s.me : mine[0], [open, setOpen] = useState<string | null>(null)
  const rows = s.msgs.filter((m) => m.pid === pid)
  return <div className="stack" style={{ maxWidth: 560, width: '100%', margin: '0 auto' }}>
    <h2 className="h1"><T ar="رسائل ومكالمات دون إنترنت" en="SMS and voice, no internet" /></h2>
    {mine.length > 1 ? <label className="field"><T ar="رسائل" en="Messages of" /><select value={pid} onChange={(e) => setPick(e.target.value)}>{s.patients.filter((p) => mine.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{s.lang === 'en' ? p.name.en : p.name.ar}</option>)}</select></label> : <p><b><T x={patientOf(s, pid).name} /></b></p>}
    {rows.length ? rows.map((m) => <div key={m.id} className={`bubble ${m.kind}`}><T x={m.text} />{m.kind === 'voice' ? <div><Btn kind="sm" ar={open === m.id ? 'إخفاء النص' : 'اعرض نص المكالمة'} en={open === m.id ? 'Hide text' : 'Show call text'} go={() => setOpen(open === m.id ? null : m.id)} />{open === m.id ? <p className="small"><T ar="معك طمّني. لا تنسَ دواءك. إن شعرت بتعب فاضغط 2." en="This is Tammeny. Remember your medicine. If unwell, press 2." /></p> : null}</div> : null}<div className="small" style={{ opacity: .7 }}><N>{clock(m.ts)}</N></div></div>)
      : <div className="card center muted"><T ar="لا توجد رسائل بعد. سيُرسل أول قياس رسالة هنا." en="No messages yet. The first reading will send one here." /></div>}
    <div className="grid"><Btn kind="sm" ar="مكالمة صوتية بالنتيجة" en="Voice call with the result" go={() => d({ t: 'voice', pid })} /><Btn kind="sm" ar="تذكير بالدواء" en="Medicine reminder" go={() => d({ t: 'reminder', pid })} /><Btn kind="sm fill" ar="ردّ المريض بـ1" en="Patient replies 1" go={() => d({ t: 'reply', pid })} /><Btn kind="sm red" ar={`لم يرد (${s.missedCalls}/2)`} en={`No reply (${s.missedCalls}/2)`} go={() => d({ t: 'noReply', pid })} /></div>
  </div>
}

const DOSES: L[] = [l('لوسارتان 100 مجم', 'Losartan 100 mg'), l('أملوديبين 10 مجم', 'Amlodipine 10 mg'), l('ميتفورمين 1000 مجم', 'Metformin 1000 mg')]
export function Doctor() {
  const { s, d } = useApp(), t = useT(), [sel, setSel] = useState<string | null>(null), [why, setWhy] = useState(''), [mode, setMode] = useState<null | 'dose' | 'refer' | 'amb' | 'video'>(null)
  const q = sortAlerts(s.alerts, s.patients), open = q.filter((x) => !x.closed)
  const al = (s.story ? s.alerts.find((x) => x.id.startsWith('al-')) : q.find((x) => x.id === sel)) ?? q[0], p = patientOf(s, al.pid), r = s.readings.find((x) => x.id === al.rid)
  const act = (f: () => void) => () => { f(); setMode(null) }, dose = (x: L) => () => { d({ t: 'docDose', aid: al.id, drug: x, why }); setWhy('') }
  return <>
    <div className="grid"><Kpi x={l('تنبيهات حمراء', 'Red alerts')} v={open.filter((x) => x.level === 'red').length} tone="red" /><Kpi x={l('صفراء، خلال 48 ساعة', 'Yellow, within 48 h')} v={open.filter((x) => x.level === 'yellow').length} /><Kpi x={l('قراءات هذه التجربة', 'Readings in this demo')} v={s.readings.filter((x) => !s.queue.includes(x.id)).length} /><Kpi x={l('أدوية ناقصة تحتاج إلى بديل', 'Missing medicines')} v={s.packs.filter((x) => x.status === 'short').length} /></div>
    <div className="cols side">
      <div className="stack"><h2><T ar="الأخطر أولًا" en="Worst first" /></h2><p className="small muted"><T x={QUEUE_RULE} /></p>{q.map((x) => { const n = patientOf(s, x.pid); return <button type="button" key={x.id} className={`card pick ${x.closed ? '' : 'edge-' + x.level}`} aria-pressed={x.id === al.id} onClick={() => { setSel(x.id); setMode(null) }}><div className="row between"><b><T x={n.name} /></b><Pill tone={x.closed ? 'green' : x.level} x={x.closed ? l('أُغلق', 'Closed') : x.ambulance ? l('إسعاف', 'Ambulance') : LEVEL[x.level]} /></div><span className="small">{t(x.info)}</span>{!x.closed ? <span className="small muted"><T {...(({ ar, en }) => ({ ar: `ينتظر منذ ${ar}`, en: `Waiting ${en}` }))(count(Math.max(1, Math.round((Date.now() - x.ts) / 60000)), 'minute', true))} /></span> : null}</button> })}</div>
      <div className="stack" data-focus>
        <div className="card">
          <div className="row between"><h2 className="h1"><T x={p.name} /></h2><Pill tone={al.level} x={LEVEL[al.level]} /></div>
          <p>{t(al.info)}</p><p className="small muted">{p.age} · {t(p.place)} · {t(conditionsOf(chartOf(s, p.id)))}</p>
          {al.ambulance ? <div className="card red"><b><T ar="أُرسل طلب الإسعاف، والملف متاح للمستشفى (محاكاة)" en="Ambulance requested; the hospital can open the file (simulated)" /></b></div> : null}
          {al.escalated ? <span className="pill yellow"><T ar="تحوّل إلى الطبيب البديل" en="Moved to the second doctor" /></span> : null}
          <Trend values={bpPoints(p.history, r ? [r] : [])} />
          <div className="line"><T ar="العلاج الحالي" en="Current medicine" /><b>{t(medsOf(chartOf(s, p.id)))}</b></div>
          <div className="line"><T ar="الأعراض" en="Symptoms" /><b>{r?.symptoms.length ? r.symptoms.map((x) => t(symptomName(x))).join('، ') : t(!r && al.symptoms ? al.info : !r || r.noSymptoms ? l('لم يُبلّغ عن أعراض خطر', 'No danger symptoms reported') : l('لم يُسأل بعد', 'Not asked yet'))}</b></div>
          {r ? <div className="line"><T ar="التوثيق" en="Verification" /><b>{t(r.stamps.face === 'none' ? l('غير موثّقة، تأكد من الهوية', 'Unverified, confirm identity') : l('موثّقة', 'Verified'))}</b></div> : null}
          <Btn kind="sm" ar="افتح الملف الكامل" en="Open the full file" go={() => d({ t: 'openFile', pid: p.id, who: WHO.mona })} />
          {al.actions.length ? <div className="stack small">{al.actions.map((x, i) => <div key={i}>✓ {t(x)}</div>)}</div> : null}
        </div>
        {!al.closed ? <div className="card">
          <div className="grid"><Btn kind="fill" ar="مكالمة فيديو" en="Video call" go={() => setMode('video')} /><Btn ar="مكالمة هاتفية" en="Phone call" go={act(() => d({ t: 'docContact', aid: al.id, how: 'phone' }))} /><Btn ar="تعديل العلاج" en="Change medicine" go={() => setMode('dose')} /><Btn ar="إحالة للوحدة" en="Refer to unit" go={() => setMode('refer')} /><Btn kind="red" ar="إرسال إسعاف" en="Send ambulance" disabled={al.ambulance} go={() => setMode('amb')} /></div>
          {mode === 'video' ? <div className="row"><Btn kind="sm" ar="المكالمة تمت" en="Call completed" go={act(() => d({ t: 'docContact', aid: al.id, how: 'video' }))} /><Btn kind="sm red" ar="تعذّر الفيديو" en="Video failed" go={act(() => d({ t: 'docContact', aid: al.id, how: 'videoFailed' }))} /></div> : null}
          {mode === 'dose' ? <div className="stack"><p className="small"><T ar="اختر (أمثلة توضيحية، وليست توصية علاجية)" en="Choose (illustrative examples, not medical advice)" /></p><div className="row">{DOSES.map((x) => <Btn key={x.en} kind="sm" x={x} go={dose(x)} />)}</div><label className="field"><T ar="السبب إن ظهر تنبيه" en="Reason, if a warning appears" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><p className="small muted"><T x={COVERAGE()} /></p><StopCard /></div> : null}
          {mode === 'refer' ? <div className="row">{['13:00', '13:30', '14:00'].map((x) => <Btn key={x} kind="sm" ar={x} en={x} go={act(() => d({ t: 'docRefer', aid: al.id, slot: x }))} />)}</div> : null}
          {mode === 'amb' ? <div className="row"><T ar="تأكيد إرسال الإسعاف؟" en="Confirm the ambulance?" /><Btn kind="sm red fill" ar="نعم، أرسل" en="Yes, send" go={act(() => d({ t: 'docAmbulance', aid: al.id }))} /></div> : null}
          <div className="row"><Btn kind="sm" ar="إغلاق التنبيه" en="Close alert" go={() => d({ t: 'docClose', aid: al.id })} />{!al.escalated ? <Btn kind="sm" ar="محاكاة: 10 دقائق دون رد" en="Simulate: 10 min, no answer" go={() => d({ t: 'docLate', aid: al.id })} /> : null}</div>
        </div> : null}
        {s.packs.filter((x) => x.status === 'short').map((x) => <div key={x.id} className="card yellow"><h3><T ar={`${x.drug.ar} ناقص`} en={`${x.drug.en} is out of stock`} /></h3><Btn kind="sm" ar="اعتماد بديل" en="Approve an alternative" go={() => d({ t: 'alternative', id: x.id })} /></div>)}
        <LogList />
      </div>
    </div>
  </>
}
