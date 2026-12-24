import { useEffect, useRef, useState } from 'react'
import { capNow } from './accounts'
import { count as counted } from './count'
import { patientOf } from './engine'
import { cameraError, model, WASM } from './mp'
import { BONES, count, EXERCISES, figure, measure, startCount, type Exercise, type Pt, type Side } from './pose'
import { l, type L } from './rules'
import { Btn, day, Kpi, N, Pill, T, Trend, useApp, useT } from './ui'

const CHAIR_SEC = 30

/** Live body tracking on the device. Only joint points are used; no picture is stored or sent. */
function usePose(on: boolean, onPose: (pts: Pt[], aspect: number) => void) {
  const video = useRef<HTMLVideoElement>(null), cb = useRef(onPose), [err, setErr] = useState<L | null>(null), [ready, setReady] = useState(false)
  useEffect(() => { cb.current = onPose })
  useEffect(() => {
    if (!on) return
    let stop = false, raf = 0, stream: MediaStream | undefined, close: (() => void) | undefined
    ;(async () => {
      const bytes = await model('pose_landmarker_lite.task'), { PoseLandmarker } = await import('@mediapipe/tasks-vision')
      const lm = await PoseLandmarker.createFromOptions(WASM, { baseOptions: { modelAssetBuffer: bytes }, runningMode: 'VIDEO', numPoses: 1 })
      if (stop) { lm.close(); return }
      close = () => lm.close()
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      if (stop || !video.current) { got.getTracks().forEach((t) => t.stop()); return }
      stream = got
      const v = video.current
      v.srcObject = got
      await v.play()
      setReady(true)
      let last = -1
      const tick = () => {
        if (stop) return
        if (v.currentTime !== last && v.videoWidth) { last = v.currentTime; cb.current(lm.detectForVideo(v, performance.now()).landmarks[0] ?? [], v.videoWidth / v.videoHeight) }
        raf = requestAnimationFrame(tick)
      }
      tick()
    })().catch((e: Error) => { if (!stop) setErr(cameraError(e)) })
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); close?.(); setReady(false); setErr(null) }
  }, [on])
  return { video, err, ready }
}

function Skeleton({ pts, aspect, joint }: { pts: Pt[]; aspect: number; joint: number }) {
  const X = (p: Pt) => p.x * 100 * aspect, Y = (p: Pt) => p.y * 100, seen = (p?: Pt) => !!p && (p.visibility ?? 1) >= 0.5, neck = [pts[11], pts[12]].find(seen)
  return <svg viewBox={`0 0 ${100 * aspect} 100`} className="skel" aria-hidden="true">
    {!pts[0] && neck ? <circle cx={X(neck)} cy={Y(neck) - 11} r="6.5" fill="none" stroke="#7fd9bd" strokeWidth="1.6" /> : null}
    {BONES.map(([a, b]) => (seen(pts[a]) && seen(pts[b]) ? <line key={`${a}-${b}`} x1={X(pts[a])} y1={Y(pts[a])} x2={X(pts[b])} y2={Y(pts[b])} stroke="#7fd9bd" strokeWidth="1.8" strokeLinecap="round" /> : null))}
    {[...new Set(BONES.flat())].map((i) => (seen(pts[i]) ? <circle key={i} cx={X(pts[i])} cy={Y(pts[i])} r={i === joint ? 3.2 : 1.7} fill={i === joint ? '#f0bd4b' : '#fff'} /> : null))}
  </svg>
}

function Session({ e, side, pid, done }: { e: Exercise; side: Side; pid: string; done: () => void }) {
  const { d } = useApp(), t = useT(), [real, setReal] = useState(false), [c, setC] = useState(startCount), [view, setView] = useState<{ pts: Pt[]; aspect: number; deg: number | null }>({ pts: [], aspect: 1, deg: null })
  const [left, setLeft] = useState(CHAIR_SEC), [over, setOver] = useState(false), [pain, setPain] = useState<number | null>(null), chair = e.id === 'chair', closing = e.target < e.rest, { deg, aspect } = view
  const feed = (pts: Pt[], a: number) => { const v = measure(pts, e[side], a); setView({ pts, aspect: a, deg: v }); if (v !== null) setC((x) => count(x, v, e)) }
  const pose = usePose(real && !over, feed), [simOnly, setSimOnly] = useState(true), sim = !real || !!pose.err, started = sim || pose.ready, live = useRef(feed)
  useEffect(() => { live.current = feed })
  useEffect(() => {
    if (!sim || over) return
    const t0 = Date.now(), far = e.target + (closing ? -8 : 8), near = e.rest + (closing ? 10 : -15)
    const i = setInterval(() => { const k = (1 - Math.cos(((Date.now() - t0) / 1600) * Math.PI)) / 2; live.current(figure(e.id, near + (far - near) * k, side), 1) }, 60)
    return () => clearInterval(i)
  }, [sim, over, e, side, closing])
  useEffect(() => {
    if (!chair || over || !started) return
    const end = Date.now() + CHAIR_SEC * 1000, i = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(s); if (!s) setOver(true) }, 250)
    return () => clearInterval(i)
  }, [chair, over, started, real])
  const restart = () => { setReal(!real); setC(startCount()); setView({ pts: [], aspect: 1, deg: null }); setLeft(CHAIR_SEC) }
  // Remember the source before the camera closes, so a simulated session is never saved as a real one.
  const finish = () => { setSimOnly(sim); setOver(true) }

  if (over) return <div className="card"><h2 className="h1"><T ar="انتهت الجلسة" en="Session finished" /></h2>
    <div className="grid"><Kpi x={l('التكرارات الكاملة', 'Full repetitions')} v={c.reps} /><Kpi x={l('أقصى مدى', 'Best range')} v={c.best === null ? '·' : `${Math.round(c.best)}°`} /></div>
    <h2><T ar="درجة الألم من 0 إلى 10؟" en="Pain from 0 to 10?" /></h2>
    <div className="row">{Array.from({ length: 11 }, (_, i) => <Btn key={i} kind={i >= 7 ? 'sm red' : 'sm'} ar={String(i)} en={String(i)} pressed={pain === i} go={() => setPain(i)} />)}</div>
    {pain !== null && pain >= 7 ? <p className="pill red"><T ar="ألم شديد: أوقف التمرين. سيصل تنبيه إلى الطبيب" en="Strong pain: stop the exercise. The doctor will be alerted" /></p> : null}
    {c.best === null ? <p className="pill yellow"><T ar="لم يظهر المفصل، فلا يوجد قياس للحفظ" en="The joint was not seen, so there is nothing to save" /></p> : null}
    <Btn kind="fill" ar="احفظ الجلسة" en="Save session" disabled={pain === null || c.best === null} go={() => { d({ t: 'physioSave', pid, ex: e.id, side, reps: c.reps, best: Math.round(c.best!), pain: pain!, real: !simOnly }); done() }} />
    <Btn kind="sm" ar="دون حفظ" en="Discard" go={done} /></div>
  return <div className="cols two">
    <div className="cam" style={{ padding: 12 }}>
      <div className="stage" style={{ aspectRatio: String(aspect) }}>{!sim ? <video ref={pose.video} playsInline muted /> : null}<Skeleton pts={view.pts} aspect={aspect} joint={e[side][1]} /></div>
      <p className="small">{sim ? <T ar="شكل متحرك للمحاكاة" en="Animated figure, simulated" /> : !pose.ready ? <T ar="جارٍ فتح الكاميرا..." en="Camera starting..." /> : deg === null ? <T ar="ابتعد قليلًا حتى يظهر المفصل كاملًا" en="Step back until the whole joint is visible" /> : <T ar="كاميرا حقيقية · لا تُحفظ الصورة" en="Real camera · no picture is stored" />}</p>
      {pose.err ? <p className="small"><T x={pose.err} /></p> : null}
      <p className="small muted"><T ar="الكاميرا تعمل على جهازك فقط، ولا تُحفظ الصور." en="The camera works on your device only. No image is saved." /></p>
      <Btn kind="sm" ar={real ? 'عد إلى المحاكاة' : 'شغّل الكاميرا الحقيقية'} en={real ? 'Back to simulation' : 'Use the real camera'} go={restart} />
    </div>
    <div className="stack"><div className="card"><h2 className="h1"><T x={e.name} /></h2><p><T x={e.how} /></p>
      <div className="grid"><Kpi x={l('الزاوية الآن', 'Angle now')} v={deg === null ? '·' : `${Math.round(deg)}°`} /><Kpi x={l('التكرارات الكاملة', 'Full repetitions')} v={c.reps} tone="green" /><Kpi x={l('أقصى مدى', 'Best range')} v={c.best === null ? '·' : `${Math.round(c.best)}°`} />{chair ? <Kpi x={l('الوقت', 'Time')} v={left} /> : null}</div>
      <p className="small muted">{t(l(`الهدف ${e.target}°. التكرار الناقص لا يُحتسب`, `Target ${e.target}°. Half movements do not count`))}</p></div>
      <Btn kind="fill full" ar="إنهاء" en="Finish" go={finish} /></div>
  </div>
}

export function Physio() {
  const { s, d } = useApp(), t = useT(), [ex, setEx] = useState('knee'), [side, setSide] = useState<Side>('right'), [on, setOn] = useState(false), e = EXERCISES.find((x) => x.id === ex)!, acct = capNow(s), p = patientOf(s, acct?.pid ? s.me : 'p4'), ofPatient = s.sessions.filter((x) => x.pid === p.id)
  const rows = ofPatient.filter((x) => x.ex === ex && x.side === side), gain = rows.length > 1 ? (rows.at(-1)!.best - rows[0].best) * (e.target > e.rest ? 1 : -1) : 0
  if (on) return <Session key={ex + side} e={e} side={side} pid={p.id} done={() => setOn(false)} />
  if (!ofPatient.length) return <div className="card"><h2 className="h1"><T ar="متابعة التمارين وحركة المفاصل" en="Exercise and joint movement follow-up" /></h2><p><T x={p.name} /></p><p><T ar="لا يوجد برنامج علاج طبيعي لهذا الملف. يبدأ البرنامج بطلب من الطبيب." en="No physiotherapy programme on this file. A doctor’s order starts one." /></p></div>
  return <>
    <h2 className="h1"><T ar="متابعة التمارين وحركة المفاصل" en="Exercise and joint movement follow-up" /></h2>
    <div className="card yellow"><T ar="للمتابعة فقط، وليس للتشخيص. القياس بالكاميرا تقريبي، والمعالج هو من يحدد التمرين والهدف." en="For follow-up only, not a diagnosis. Camera angles are approximate; the physiotherapist sets the exercise and target." /></div>
    <div className="cols main">
      <div className="card"><h2><T x={p.name} /></h2><p className="small muted">{p.age} · {t(p.place)} · {t(l('مثال: تأهيل الركبة', 'Example: knee rehabilitation'))}</p>
        <div className="grid wide">{EXERCISES.map((x) => <Btn key={x.id} x={x.name} pressed={x.id === ex} go={() => setEx(x.id)} />)}</div>
        <div className="row"><Btn kind="sm" ar="اليمين" en="Right" pressed={side === 'right'} go={() => setSide('right')} /><Btn kind="sm" ar="اليسار" en="Left" pressed={side === 'left'} go={() => setSide('left')} /></div>
        <p><T x={e.how} /></p><Btn kind="fill full" ar="ابدأ التمرين" en="Start exercise" go={() => setOn(true)} /></div>
      <div className="stack"><div className="card"><div className="row between"><h2><T ar="أقصى مدى في كل جلسة" en="Best range per session" /></h2>{gain > 0 ? <Pill tone="green" x={l(`تحسّن ${gain}°`, `Improved ${gain}°`)} /> : null}</div>
        {rows.length ? <><Trend values={rows.slice(-6).map((x) => x.best)} target={e.target} danger={null} min={0} max={200} />{rows.slice(-4).reverse().map((x) => <div key={x.ts} className="line small"><span><N>{day(x.ts)}</N> · {t(l(`${counted(x.reps, 'rep').ar} · ألم ${x.pain}/10`, `${counted(x.reps, 'rep').en} · pain ${x.pain}/10`))}{x.real ? ` · ${t(l('كاميرا', 'camera'))}` : ''}</span><b><N>{x.best}°</N></b></div>)}</> : <p className="muted small"><T ar="لا توجد جلسات لهذا التمرين بعد" en="No sessions for this exercise yet" /></p>}</div>
        <Btn kind="sm" ar="ملف المريض" en="Patient file" go={() => acct?.pid ? (d({ t: 'me', tab: 'record' }), d({ t: 'nav', to: 'me' })) : d({ t: 'openFile', pid: p.id, who: l('العلاج الطبيعي', 'Physiotherapy') })} />
        {acct?.pid ? null : <Btn kind="sm" ar="اعرض تنبيهات الطبيب" en="See the doctor's alerts" go={() => d({ t: 'nav', to: 'doctor' })} />}</div>
    </div>
  </>
}
