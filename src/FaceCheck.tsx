import { useEffect, useRef, useState } from 'react'
import { alive, asks, see, startLive, type Live } from './camera'
import { RULES } from './config'
import { l, type L, type Method } from './rules'
import { Btn, T, useApp, useT } from './ui'
import { CamSay, useCamera, type Reader } from './useCamera'

type Phase = 'look' | 'turn' | 'failed' | 'other' | 'photo' | 'ok'
const SAY: Record<Phase, L> = {
  look: l('ارمش مرتين الآن', 'Blink twice now'), turn: l('لم نرصد رمشة. أدر رأسك يمينًا ويسارًا', 'No blink seen. Turn your head left and right'),
  failed: l('لم نتأكد من وجود الشخص', 'We could not confirm a live person'), other: l('الوجه غير مطابق · محاكاة', 'The face does not match · simulated'),
  photo: l('هذه صورة، وليست شخصًا أمام الكاميرا', 'This looks like a photo, not a live person'), ok: l('تطابق الاسم · محاكاة', 'The name matches · simulated'),
}
const LIVE = l('شخص حقيقي أمام الكاميرا', 'A real person is at the camera')
const NOTE: [L, L, L] = [l('نتأكد أن أمام الكاميرا شخصًا حقيقيًا.', 'We check that a real person is at the camera.'), l('مطابقة الوجه بصاحب الملف محاكاة في هذا النموذج.', 'Matching the face to the record is simulated in this demo.'), l('لا تُحفظ صورة ولا تُرسل.', 'No picture is kept or sent.')]
const CameraNote = () => <p className="small">{NOTE.map((x, i) => <span key={x.en}>{i ? ' ' : ''}<T x={x} /></span>)}</p>

const CODE = '4826' // shown on screen: stands in for the family's SMS

export function FaceCheck({ name, onOk, onFail, fallback }: { name: L; onOk: (m: Method) => void; onFail?: () => void; fallback?: boolean }) {
  const { s, d } = useApp(), t = useT()
  const [phase, setPhase] = useState<Phase>('look'), [tries, setTries] = useState(0), [alt, setAlt] = useState<null | 'otp' | 'finger'>(null), [code, setCode] = useState(''), [codeErr, setCodeErr] = useState(false), [sent, setSent] = useState(1)
  // The camera is the main way. A story never opens it.
  const [way, setWay] = useState<'pick' | 'cam' | 'sim'>(s.story ? 'sim' : 'pick'), [seen, setSeen] = useState<Live>(startLive), [lived, setLived] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const covered = s.sim.face === 'covered', exhausted = tries >= RULES.maxTries, busy = phase === 'ok'

  const fail = (p: Phase) => { setPhase(p); setTries((n) => n + 1); onFail?.() }
  // A live person was seen; whose face it is comes from the simulated match.
  const live = () => {
    if (busy || (fallback && exhausted)) return
    if (s.sim.face === 'photo') fail('photo')
    else if (s.sim.face === 'other') fail('other')
    else { setPhase('ok'); timer.current = setTimeout(() => onOk('face'), way === 'cam' ? 1600 : 700) }
  }
  const noBlink = () => (phase === 'look' ? setPhase('turn') : fail('failed'))
  const now = useRef({ live, seen: startLive() })
  useEffect(() => { now.current.live = live })
  const cam = useCamera('face_landmarker.task', async (f): Promise<Reader> => {
    const { FaceLandmarker } = await import('@mediapipe/tasks-vision'), lm = await FaceLandmarker.createFromOptions(f.wasm, { baseOptions: { modelAssetBuffer: f.model }, runningMode: 'VIDEO', outputFaceBlendshapes: true, numFaces: 1 })
    return { close: () => lm.close(), read: (v, at) => {
      const r = lm.detectForVideo(v, at), shapes = r.faceBlendshapes[0]?.categories, pts = r.faceLandmarks[0]
      if (!shapes || !pts) return false
      const score = (k: string) => shapes.find((c) => c.categoryName === k)?.score ?? 0
      now.current.seen = see(now.current.seen, Math.min(score('eyeBlinkLeft'), score('eyeBlinkRight')), (pts[1].x - pts[234].x) / (pts[454].x - pts[234].x)); setSeen(now.current.seen)
      if (alive(now.current.seen)) { cam.close(); setLived(true); now.current.live() }
      return true
    } }
  })
  const start = () => { now.current.seen = startLive(); setSeen(startLive()); setLived(false); setPhase('look'); setWay('cam'); cam.open() }, without = () => { cam.close(); setPhase('look'); setWay('sim') }
  const wanted = useRef(start), asked = s.sim.camera && !s.story
  // The switch in the simulation panel still opens it without a press.
  useEffect(() => { if (asked) wanted.current() }, [asked])
  const showReal = way === 'cam' && cam.on && !busy, step = asks(cam.since), running = ['ready', 'nobody', 'dark'].includes(cam.state), help = way === 'sim' || (way === 'cam' && step === 'help')

  const pick = (x: 'otp' | 'finger') => { cam.close(); setAlt(x) }, bad = ['failed', 'other', 'photo'].includes(phase)
  return (
    <div className="cam" aria-live="polite">
      <div className={`oval ${bad ? 'bad' : phase === 'ok' ? '' : 'wait'}`}>
        {showReal ? <video ref={cam.video} playsInline muted /> : (
          <svg viewBox="0 0 100 120" width="170" aria-hidden="true"><circle cx="50" cy="48" r="24" fill="#4e6a62" /><path d="M8 122c2-34 22-42 42-42s40 8 42 42z" fill="#4e6a62" />
            {covered ? <rect x="22" y="50" width="56" height="30" rx="8" fill="#22332e" /> : null}<g className={phase === 'turn' || s.sim.face === 'photo' ? '' : 'eye'} fill="#0f1c19"><ellipse cx="41" cy="45" rx="3.6" ry="4.4" /><ellipse cx="59" cy="45" rx="3.6" ry="4.4" /></g></svg>
        )}
      </div>
      {busy && lived ? <h2><T x={LIVE} /></h2> : null}
      {covered && phase !== 'ok' ? <h2><T ar="الوجه غير ظاهر. استخدم بديلًا" en="The face is not visible. Use a fallback" /></h2> : way === 'sim' || bad || busy ? <h2><T x={SAY[phase]} /></h2> : null}
      {phase === 'other' ? <p><T ar={`هذا ليس ${name.ar}`} en={`This is not ${name.en}`} /></p> : null}
      {tries > 0 && phase !== 'ok' ? <p className="small"><T ar={`محاولة ${Math.min(tries, RULES.maxTries)} من ${RULES.maxTries}`} en={`Attempt ${Math.min(tries, RULES.maxTries)} of ${RULES.maxTries}`} /></p> : null}
      {way === 'pick' && !covered && !alt ? <><button type="button" className="btn fill" data-camera onClick={start}><T ar="افتح الكاميرا" en="Open the camera" /></button><button type="button" className="linkbtn" onClick={without}><T ar="جرّب دون كاميرا" en="Try without a camera" /></button></> : null}
      {way !== 'sim' && !busy && !alt ? <CameraNote /> : null}
      {way === 'cam' && !busy && !bad && !alt ? <><CamSay cam={cam} without={without} />{running ? <><h2><T x={step === 'blink' ? SAY.look : SAY.turn} /></h2><p data-blinks={seen.eyes.n}><T ar={`الرمشات: ${Math.min(2, seen.eyes.n)} من 2`} en={`Blinks: ${Math.min(2, seen.eyes.n)} of 2`} /></p></> : cam.state === 'off' ? <><button type="button" className="btn fill" onClick={start}><T ar="افتح الكاميرا" en="Open the camera" /></button><button type="button" className="linkbtn" onClick={without}><T ar="جرّب دون كاميرا" en="Try without a camera" /></button></> : null}
        {step === 'help' && !fallback ? <Btn ar="جرّب دون كاميرا" en="Try without a camera" go={without} /> : null}</> : null}
      {way === 'cam' && bad && !alt && !(fallback && exhausted) ? <Btn kind="fill" ar="حاول مرة أخرى" en="Try again" go={start} /> : null}
      {way === 'sim' && !busy && !alt && !covered && !(fallback && exhausted) ? (
        <div className="row" style={{ justifyContent: 'center' }}>
          {bad ? <Btn kind="fill" ar="حاول مرة أخرى" en="Try again" go={() => setPhase('look')} /> : <>
            <Btn kind="fill" ar={phase === 'turn' ? 'أدار رأسه' : 'رمش مرتين'} en={phase === 'turn' ? 'Head turned' : 'Blinked twice'} go={live} />
            <Btn ar={phase === 'turn' ? 'لم يُدر رأسه' : 'لم يرمش'} en={phase === 'turn' ? 'Did not turn' : 'Did not blink'} go={noBlink} /></>}
        </div>
      ) : null}
      {way === 'sim' && !s.story && !busy && !alt ? <button type="button" className="linkbtn" onClick={start}><T ar="افتح الكاميرا" en="Open the camera" /></button> : null}

      {fallback && !busy && !alt && (help || covered || exhausted || bad || (way === 'cam' && !cam.on)) ? <div className="stack" style={{ width: '100%' }}>
        {!covered && !exhausted ? <p className="small"><T ar="تعذّر التحقق بالوجه؟ (نقاب، إضاءة)" en="Face not usable? (veil, poor light)" /></p> : null}
        <div className="row" style={{ justifyContent: 'center' }}><Btn ar="بصمة الإصبع" en="Fingerprint" go={() => pick('finger')} /><Btn ar="رمز الأسرة" en="Family code" go={() => pick('otp')} /></div>
      </div> : null}

      {alt === 'finger' ? <div className="stack center"><p><T ar="ضع الإصبع على القارئ" en="Place the finger on the reader" /></p>
        <div className="row" style={{ justifyContent: 'center' }}><Btn kind="fill" ar="تطابقت البصمة" en="Fingerprint matched" go={() => onOk('fingerprint')} /><Btn ar="لم تتطابق، جرّب الرمز" en="No match, try the code" go={() => setAlt('otp')} /></div></div> : null}
      {alt === 'otp' ? <form className="stack" style={{ width: 'min(320px, 100%)' }} onSubmit={(e) => { e.preventDefault(); if (code.trim() === CODE) onOk('otp'); else setCodeErr(true) }}>
        <p className="small"><T ar={`رسالة ${sent} على هاتف الأسرة (محاكاة): الرمز ${CODE}`} en={`SMS ${sent} to the family phone (simulated): code ${CODE}`} /></p>
        <label className="field"><span><T ar="اكتب الرمز" en="Enter the code" /></span><input style={{ color: '#14231f' }} inputMode="numeric" autoComplete="off" maxLength={4} value={code} onChange={(e) => { setCode(e.target.value); setCodeErr(false) }} /></label>
        {codeErr ? <p role="alert"><T ar="الرمز غير صحيح" en="Wrong code" /></p> : null}
        <button className="btn fill"><T ar="تأكيد" en="Confirm" /></button>
        <Btn ar="أرسل الرمز مرة أخرى" en="Send again" go={() => { setSent(sent + 1); setCode(''); setCodeErr(false) }} />
        <Btn ar="لم يصل الرمز. أكمل دون توثيق" en="No code arrived. Continue unverified" go={() => { d({ t: 'toast', toast: { tone: 'yellow', text: l('القراءة للعلاج فقط، ولن يدفعها التأمين', 'For care only. Insurance will not pay for it') } }); onOk('none') }} />
      </form> : null}
      {phase === 'ok' ? <span className="pill green">✓ {t(name)}</span> : null}
    </div>
  )
}
