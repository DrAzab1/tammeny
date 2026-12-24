import { useEffect, useRef, useState } from 'react'
import { alertsOf, unopened } from './alerts'
import { capNow } from './accounts'
import { Icon } from './Icon'
import { Btn, T, useApp } from './ui'

/** The real time, moving by itself. */
export function useNow(every = 20 * 1000) {
  const [now, set] = useState(Date.now)
  useEffect(() => { const i = setInterval(() => set(Date.now()), every); return () => clearInterval(i) }, [every])
  return now
}
let ctx: AudioContext | null = null
/** Two short notes, made here. Off until someone turns the sound on. */
export function chime() {
  try {
    ctx ??= new AudioContext()
    for (const [at, f] of [[0, 660], [0.22, 880]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.22) }
  } catch { /* no sound on this device */ }
}
/** Stays until it is opened. One line: the most urgent, and how many more. */
export function AlertBar() {
  const { s, d } = useApp(), now = useNow(), xs = capNow(s) ? unopened(s, now) : [], x = xs[0], known = useRef<string[]>([])
  useEffect(() => { d({ t: 'tick' }) }, [now, d])
  const ids = xs.map((y) => y.id).join()
  useEffect(() => { const list = ids ? ids.split(',') : [], fresh = list.some((y) => !known.current.includes(y)); known.current = list; if (fresh && s.sound && !s.story) chime() }, [ids, s.sound, s.story])
  return <div role="alert" className="alertbar no-print">{x ? <div className={x.tone}><Icon n={x.tone === 'red' ? 'stop' : 'pharm'} size={20} /><span className="grow"><b><T x={x.x} /></b>{xs.length > 1 ? <> <span className="count">+{xs.length - 1}</span></> : null}</span><Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'alertOpen', id: x.id }); x.run.forEach(d) }} /></div> : null}</div>
}
/** On the desk button, until the work itself is done. */
export function AlertCount() { const { s } = useApp(), now = useNow(), n = alertsOf(s, now).length; return n ? <span className="count late tab-n">{n}<span className="sr"> <T ar="تنبيهات" en="alerts" /></span></span> : null }
