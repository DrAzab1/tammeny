import { useCallback, useEffect, useRef, useState } from 'react'
import { CAM, files, openCamera, STUCK, why, type CamState } from './camera'
import { l } from './rules'
import { Btn, T } from './ui'

/** What reads each picture. It says whether somebody is in view. */
export interface Reader { read: (v: HTMLVideoElement, at: number) => boolean; close: () => void }
type Make = (f: Awaited<ReturnType<typeof files>>) => Promise<Reader>
const DARK = 38
/** Opens on a press, closes on success, on leaving and when the page is hidden, and frees the analysis each time. */
export function useCamera(model: string, make: Make) {
  const video = useRef<HTMLVideoElement>(null), end = useRef<() => void>(() => {}), [state, setState] = useState<CamState>('off'), [pct, setPct] = useState(0), [since, setSince] = useState(0)
  const close = useCallback((to: CamState = 'off') => { end.current(); end.current = () => {}; setState(to) }, [])
  const open = () => {
    end.current()
    let stop = false, raf = 0, stream: MediaStream | undefined, reader: Reader | undefined, free = () => {}
    end.current = () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); reader?.close(); free() }
    // The press itself asks for the camera. Everything else waits.
    const asked = openCamera()
    setState('ask'); setPct(0); setSince(0)
    ;(async () => {
      const got = await asked
      if (stop) { got.getTracks().forEach((t) => t.stop()); return }
      stream = got; setState('load')
      // Unplugged, or taken by another app: say so instead of a frozen picture.
      got.getVideoTracks()[0]?.addEventListener('ended', () => { if (!stop) close('busy') })
      // The picture appears with the next drawing of the page.
      for (let i = 0; i < 40 && !video.current; i++) await new Promise((r) => setTimeout(r, 25))
      if (stop || !video.current) return
      const v = video.current
      v.srcObject = got
      await v.play()
      const f = await files(model, (n) => { if (!stop) setPct(n) })
      if (stop) { f.free(); return }
      free = f.free
      const r = await make(f)
      if (stop) { r.close(); return }
      reader = r; setState('ready')
      const box = document.createElement('canvas'), pen = box.getContext('2d', { willReadFrequently: true })
      box.width = 16; box.height = 12
      let last = -1, seen = performance.now(), lit = 0, dim = false, first = seen
      const tick = () => {
        if (stop) return
        const now = performance.now()
        if (v.currentTime !== last && v.videoWidth) {
          last = v.currentTime
          if (reader!.read(v, now)) seen = now
          if (stop) return
          if (pen && now - lit > 700) { lit = now; pen.drawImage(v, 0, 0, 16, 12); const px = pen.getImageData(0, 0, 16, 12).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum += px[i] * 0.3 + px[i + 1] * 0.6 + px[i + 2] * 0.1; dim = sum / 192 < DARK }
          setState(dim ? 'dark' : now - seen > 1500 ? 'nobody' : 'ready')
          setSince(Math.floor((now - first) / 1000))
        }
        raf = requestAnimationFrame(tick)
      }
      first = performance.now(); tick()
    })().catch((e: Error) => { if (!stop) close(why(e)) })
  }
  useEffect(() => { const f = () => { if (document.hidden) close() }; document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); end.current() } }, [close])
  return { video, state, pct, since, open, close, on: state !== 'off' && !STUCK.includes(state) }
}
export type Camera = ReturnType<typeof useCamera>
/** The state in words, with what to press. */
export function CamSay({ cam, without }: { cam: Camera; without: () => void }) {
  if (cam.state === 'off') return null
  const stuck = STUCK.includes(cam.state)
  return <div className="stack center" role="status" data-cam={cam.state}><p><b><T x={CAM[cam.state]} /></b></p>
    {cam.state === 'load' ? <><progress max={100} value={cam.pct} /><p className="small"><T x={l(`${cam.pct}%`, `${cam.pct}%`)} /></p></> : null}
    <div className="row" style={{ justifyContent: 'center' }}>{stuck && cam.state !== 'old' && cam.state !== 'none' ? <Btn kind="fill" ar="حاول مرة أخرى" en="Try again" go={cam.open} /> : null}{stuck ? <Btn ar="جرّب دون كاميرا" en="Try without a camera" go={without} /> : <Btn kind="sm" ar="أغلق الكاميرا" en="Close the camera" go={() => cam.close()} />}</div></div>
}
