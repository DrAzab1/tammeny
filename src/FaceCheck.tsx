import { useEffect, useRef, useState } from 'react'
import { RULES } from './config'
import { l, type L, type Method } from './rules'
import { Btn, T, useApp, useT } from './ui'

type Phase = 'look' | 'turn' | 'failed' | 'other' | 'photo' | 'ok'
const SAY: Record<Phase, L> = {
  look: l('ارمش مرتين الآن', 'Blink twice now'), turn: l('مفيش رمش. لف راسك يمين وشمال', 'No blink seen. Turn your head left and right'),
  failed: l('لم نتأكد من وجود الشخص', 'We could not confirm a live person'), other: l('الوش مش مطابق', 'The face does not match'),
  photo: l('دي صورة، مش شخص قدام الكاميرا', 'This looks like a photo, not a live person'), ok: l('تم التحقق', 'Verified'),
}

/** Real blink and head-turn detection, on the device. Frames never leave the phone and are not stored. */
function useLiveness(on: boolean, onLive: () => void) {
  const video = useRef<HTMLVideoElement>(null)
  const [err, setErr] = useState<L | null>(null), [blinks, setBlinks] = useState(0), [ready, setReady] = useState(false)
  const cb = useRef(onLive)
  useEffect(() => { cb.current = onLive })
  useEffect(() => {
    if (!on) return
    let stop = false, raf = 0, stream: MediaStream | undefined, close: (() => void) | undefined
    ;(async () => {
      const model = await fetch('mp/face_landmarker.task')
      if (!model.ok || (model.headers.get('content-type') ?? '').includes('html')) throw new Error('model')
      const { FaceLandmarker } = await import('@mediapipe/tasks-vision')
      const lm = await FaceLandmarker.createFromOptions({ wasmLoaderPath: 'mp/vision_wasm_internal.js', wasmBinaryPath: 'mp/vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetBuffer: new Uint8Array(await model.arrayBuffer()) }, runningMode: 'VIDEO', outputFaceBlendshapes: true, numFaces: 1 })
      close = () => lm.close()
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      if (stop || !video.current) return
      video.current.srcObject = stream
      await video.current.play()
      setReady(true)
      let shut = false, n = 0, left = false, right = false, last = -1
      const tick = () => {
        const v = video.current
        if (stop || !v) return
        if (v.currentTime !== last && v.videoWidth) {
          last = v.currentTime
          const r = lm.detectForVideo(v, performance.now()), shapes = r.faceBlendshapes[0]?.categories, pts = r.faceLandmarks[0]
          if (shapes && pts) {
            const score = (k: string) => shapes.find((c) => c.categoryName === k)?.score ?? 0, eye = Math.min(score('eyeBlinkLeft'), score('eyeBlinkRight'))
            if (eye > 0.5) shut = true
            else if (eye < 0.25 && shut) { shut = false; n++; setBlinks(n) }
            // Nose position between the two face edges: 0.5 is straight ahead.
            const turn = (pts[1].x - pts[234].x) / (pts[454].x - pts[234].x)
            left ||= turn < 0.3; right ||= turn > 0.7
            if (n >= 2 || (left && right)) { cb.current(); return }
          }
        }
        raf = requestAnimationFrame(tick)
      }
      tick()
    })().catch((e: Error) => {
      if (stop) return
      setErr(e.message === 'model' ? l('ملف الكاميرا الذكية لسه مش متركب. كمّل بالمحاكاة', 'The face model is not installed yet. Continue with simulation')
        : e.name === 'NotAllowedError' ? l('الكاميرا مرفوضة. اسمح بيها، أو كمّل بالمحاكاة', 'Camera blocked. Allow it, or continue with simulation') : l('الكاميرا ما اشتغلتش. كمّل بالمحاكاة', 'The camera did not start. Continue with simulation'))
    })
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); close?.() }
  }, [on])
  return { video, err, blinks, ready }
}

const CODE = '4826' // shown on screen: stands in for the family's SMS

export function FaceCheck({ name, onOk, onFail, fallback }: { name: L; onOk: (m: Method) => void; onFail?: () => void; fallback?: boolean }) {
  const { s, d } = useApp(), t = useT()
  const [phase, setPhase] = useState<Phase>('look'), [tries, setTries] = useState(0), [alt, setAlt] = useState<null | 'otp' | 'finger'>(null), [code, setCode] = useState(''), [codeErr, setCodeErr] = useState(false), [sent, setSent] = useState(1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const covered = s.sim.face === 'covered', exhausted = tries >= RULES.maxTries, busy = phase === 'ok'

  const fail = (p: Phase) => { setPhase(p); setTries((n) => n + 1); onFail?.() }
  // A live person was seen; whose face it is comes from the simulated match.
  const live = () => {
    if (busy || (fallback && exhausted)) return
    if (s.sim.face === 'photo') fail('photo')
    else if (s.sim.face === 'other') fail('other')
    else { setPhase('ok'); timer.current = setTimeout(() => onOk('face'), 700) }
  }
  const noBlink = () => (phase === 'look' ? setPhase('turn') : fail('failed'))
  const real = s.sim.camera && !s.story && !alt && !exhausted && !covered && (phase === 'look' || phase === 'turn')
  const cam = useLiveness(real, live), showReal = real && !cam.err

  const bad = ['failed', 'other', 'photo'].includes(phase)
  return (
    <div className="cam" aria-live="polite">
      <div className={`oval ${bad ? 'bad' : phase === 'ok' ? '' : 'wait'}`}>
        {showReal ? <video ref={cam.video} playsInline muted /> : (
          <svg viewBox="0 0 100 120" width="170" aria-hidden="true"><circle cx="50" cy="48" r="24" fill="#4e6a62" /><path d="M8 122c2-34 22-42 42-42s40 8 42 42z" fill="#4e6a62" />
            {covered ? <rect x="22" y="50" width="56" height="30" rx="8" fill="#22332e" /> : null}<g className={phase === 'turn' || s.sim.face === 'photo' ? '' : 'eye'} fill="#0f1c19"><ellipse cx="41" cy="45" rx="3.6" ry="4.4" /><ellipse cx="59" cy="45" rx="3.6" ry="4.4" /></g></svg>
        )}
      </div>
      {covered && phase !== 'ok' ? <h2><T ar="الوش مش ظاهر. استخدم بديل" en="The face is not visible. Use a fallback" /></h2> : <h2><T x={SAY[phase]} /></h2>}
      {phase === 'other' ? <p><T ar={`ده مش ${name.ar}`} en={`This is not ${name.en}`} /></p> : null}
      {tries > 0 && phase !== 'ok' ? <p className="small"><T ar={`محاولة ${Math.min(tries, RULES.maxTries)} من ${RULES.maxTries}`} en={`Attempt ${Math.min(tries, RULES.maxTries)} of ${RULES.maxTries}`} /></p> : null}
      {showReal ? <p className="small"><T ar={cam.ready ? `كاميرا حقيقية · رمشات: ${cam.blinks} من 2` : 'الكاميرا بتفتح...'} en={cam.ready ? `Real camera · blinks: ${cam.blinks} of 2` : 'Camera starting...'} /></p> : null}
      {cam.err && s.sim.camera ? <p className="small"><T x={cam.err} /></p> : null}

      {!busy && !alt && !covered && !(fallback && exhausted) ? (
        <div className="row" style={{ justifyContent: 'center' }}>
          {bad ? <Btn kind="fill" ar="حاول تاني" en="Try again" go={() => setPhase('look')} /> : <>
            {!showReal ? <Btn kind="fill" ar={phase === 'turn' ? 'لف راسه' : 'رمش مرتين'} en={phase === 'turn' ? 'Head turned' : 'Blinked twice'} go={live} /> : null}
            <Btn ar={phase === 'turn' ? 'ما لفش' : 'ما رمشش'} en={phase === 'turn' ? 'Did not turn' : 'Did not blink'} go={noBlink} /></>}
        </div>
      ) : null}

      {fallback && !busy && !alt ? <div className="stack" style={{ width: '100%' }}>
        {!covered && !exhausted ? <p className="small"><T ar="الوش مش نافع؟ (نقاب، إضاءة)" en="Face not usable? (veil, poor light)" /></p> : null}
        <div className="row" style={{ justifyContent: 'center' }}><Btn ar="بصمة الإصبع" en="Fingerprint" go={() => setAlt('finger')} /><Btn ar="كود الأسرة" en="Family code" go={() => setAlt('otp')} /></div>
      </div> : null}

      {alt === 'finger' ? <div className="stack center"><p><T ar="حط الإصبع على القارئ" en="Place the finger on the reader" /></p>
        <div className="row" style={{ justifyContent: 'center' }}><Btn kind="fill" ar="البصمة اتطابقت" en="Fingerprint matched" go={() => onOk('fingerprint')} /><Btn ar="ما اتطابقتش، جرّب الكود" en="No match, try the code" go={() => setAlt('otp')} /></div></div> : null}
      {alt === 'otp' ? <form className="stack" style={{ width: 'min(320px, 100%)' }} onSubmit={(e) => { e.preventDefault(); if (code.trim() === CODE) onOk('otp'); else setCodeErr(true) }}>
        <p className="small"><T ar={`رسالة ${sent} على موبايل الأسرة (محاكاة): الكود ${CODE}`} en={`SMS ${sent} to the family phone (simulated): code ${CODE}`} /></p>
        <label className="field"><span><T ar="اكتب الكود" en="Enter the code" /></span><input style={{ color: '#14231f' }} inputMode="numeric" autoComplete="off" maxLength={4} value={code} onChange={(e) => { setCode(e.target.value); setCodeErr(false) }} /></label>
        {codeErr ? <p role="alert"><T ar="الكود غير صحيح" en="Wrong code" /></p> : null}
        <button className="btn fill"><T ar="تأكيد" en="Confirm" /></button>
        <Btn ar="ابعت الكود تاني" en="Send again" go={() => { setSent(sent + 1); setCode(''); setCodeErr(false) }} />
        <Btn ar="الكود ما وصلش. كمّل من غير توثيق" en="No code arrived. Continue unverified" go={() => { d({ t: 'toast', toast: { tone: 'yellow', text: l('القراءة للعلاج فقط. التأمين مش هيدفعها', 'For care only. Insurance will not pay for it') } }); onOk('none') }} />
      </form> : null}
      {phase === 'ok' ? <span className="pill green">✓ {t(name)}</span> : null}
    </div>
  )
}
