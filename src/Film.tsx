import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import './filmPlayer.css'
import { Icon } from './Icon'
import { BETWEEN, KEY_MS, leadOf, WHO, type FilmStory, type FilmStep, type Who } from './profile/sample/films'
import { l } from './rules'
import type { Action } from './state'
import { Btn, T } from './ui'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const quoted = (t: string) => (t.endsWith('.') ? `[data-film^="${t}"]` : `[data-film="${t}"]`)
const find = (t: string) => [...document.querySelectorAll<HTMLElement>(quoted(t))].find((x) => x.offsetParent !== null || x.getClientRects().length) ?? null
/** Writing into a field the way a person does, so the page itself reacts. */
function put(el: HTMLElement | null, v: string) { if (!(el instanceof HTMLInputElement)) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }

/** A drawn person: a face, and one thing that says who it is. */
function Person({ w }: { w: Who }) {
  const coat = w === 'mona' || w === 'pharm', body = coat ? '#ffffff' : w === 'moh' ? '#8fb7ae' : w === 'head' ? '#2e5b63' : '#7a6a45'
  return <g stroke="#0f3d45" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><path d="M-38 62c0-34 16-46 38-46s38 12 38 46z" fill={body} />{w === 'mona' ? <path d="M-25-8c0-34 50-34 50 0 0 16 4 26 8 34h-66c4-8 8-18 8-34z" fill="#2e7d7a" /> : null}<circle r="19" cy="-6" fill="#f0cda6" />
    {w === 'moh' ? <><path d="M-20-12c2-20 38-20 40 0z" fill="#fff" /><path d="M-8 3c4-4 12-4 16 0" fill="none" stroke="#fff" strokeWidth="5" /></> : w === 'mona' ? null : <path d="M-19-10c0-20 38-20 38 0-10-6-28-6-38 0z" fill="#3b3029" />}
    <path d="M-7-6v1M7-6v1M-5 5c3 3 7 3 10 0" fill="none" />
    {coat ? <path d="M0 18v44M-12 18l12 14 12-14" fill="none" /> : w === 'head' ? <path d="M-6 18l6 8 6-8M0 26l-5 24 5 6 5-6z" fill="#c9a35f" /> : null}
    {w === 'mona' ? <path d="M-14 24c0 16 10 14 10 24M-4 52a4 4 0 1 0 .1 0" fill="none" stroke="#b5473a" /> : w === 'pharm' ? <path d="M18 34h12M24 28v12" stroke="#0b6b5b" strokeWidth="5" /> : w === 'audit' ? <><circle cx="26" cy="36" r="9" fill="#fff" /><path d="M32 43l8 9" strokeWidth="5" /></> : null}</g>
}
/** Between two people the page never jumps: something is seen going from one to the other. */
function Stage({ x, en }: { x: FilmStep; en: boolean }) {
  const f = x.film, a = en ? 90 : 310, b = 400 - a, name = (w: Who, at: number) => <><g transform={`translate(${at} 150) scale(1.25)`}><Person w={w} /></g><text x={at} y="262" textAnchor="middle" fontSize="21" fontWeight="800" fill="#0f3d45">{en ? WHO[w].en : WHO[w].ar}</text></>
  let art: ReactNode
  if (f.move === 'walk') {
    const d = en ? 'M88 190C150 90 220 250 312 160' : 'M312 190C250 90 180 250 88 160', home = en ? 70 : 330, unit = 400 - home
    art = <><rect x="14" y="60" width="372" height="190" rx="18" fill="#fff" stroke="#9fc4ba" strokeWidth="3" /><path d="M14 130h372M130 60v190M270 60v190" stroke="#dcebe6" strokeWidth="10" /><path d={d} fill="none" stroke="#c9a35f" strokeWidth="8" strokeDasharray="2 15" strokeLinecap="round" /><g transform={`translate(${home - 22} 176) scale(1.9)`} fill="#e9f3f0" stroke="#0f3d45" strokeWidth="1.6"><path d="M2 12L12 3l10 9v10H2z" /><path d="M9 22v-7h6v7" /></g><g transform={`translate(${unit - 24} 118) scale(2)`} fill="#0b6b5b" stroke="#0b6b5b" strokeWidth="1"><rect x="2" y="3" width="20" height="19" rx="2" /><path d="M12 7v9M7.500 11.500h9" stroke="#fff" strokeWidth="3" /></g><g className="film-walker"><g transform="scale(.5)"><Person w={f.who} /></g><animateMotion dur="2.6s" begin="indefinite" fill="freeze" path={d} /></g></>
  } else art = <>{name(f.who, a)}{name(f.to!, b)}{f.move === 'call' ? <><g transform={`translate(${b + (en ? -62 : 62)} 158)`}><circle className="ring" r="34" fill="none" stroke="#c9a35f" strokeWidth="5" /><g className="shake"><rect x="-15" y="-26" width="30" height="52" rx="6" fill="#0f3d45" /><rect x="-11" y="-19" width="22" height="34" rx="2" fill="#cdeee3" /><path d="M-4-6c1 7 4 10 10 11l2-4-4-3-2 1c-1-1-2-2-2-3l1-2-2-4z" fill="#0b6b5b" /></g></g><path d={en ? 'M150 150h70' : 'M250 150h-70'} stroke="#0b6b5b" strokeWidth="5" strokeDasharray="1 12" strokeLinecap="round" /></>
    : <><path d="M150 176h100" stroke="#9fc4ba" strokeWidth="4" strokeDasharray="1 11" strokeLinecap="round" /><g className="go" style={{ '--x0': `${en ? -62 : 62}px`, '--x1': `${en ? 44 : -44}px` } as React.CSSProperties}><circle cx="200" cy="150" r="30" fill="#e8c274" stroke="#0f3d45" strokeWidth="3" /><g transform="translate(182 132)"><Icon n={f.thing!} size={36} /></g></g><g className="got"><circle cx={b + (en ? 40 : -40)} cy="76" r="17" fill="#0b6b5b" /><path d={`M${b + (en ? 32 : -48)} 76l6 7 11-13`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g></>}</>
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => { const m = ref.current?.querySelector('animateMotion') as (SVGAnimationElement & { beginElement?: () => void }) | null; if (m) { if (still()) m.setAttribute('dur', '0.01s'); m.beginElement?.() } }, [])
  return <div className="film-stage"><svg ref={ref} viewBox="0 0 400 300" role="img" aria-label={en ? x.cap.en : x.cap.ar}>{art}</svg></div>
}
const Hand = () => <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true"><path d="M20 5c4 0 6 3 6 6v15l4-1c4-1 6 1 7 3 4-1 7 0 8 3 4-1 7 2 7 6v7c0 8-6 13-14 13h-6c-6 0-9-3-12-7L8 35c-2-3-1-6 2-7 2-1 4 0 5 2l-1-19c0-3 2-6 6-6z" fill="#fff" stroke="#0f3d45" strokeWidth="3" strokeLinejoin="round" /></svg>

/** Plays one film over the real pages. `go` runs actions on the film's own copy of the data. */
export default function FilmPlayer({ x, en, start, go, end }: { x: FilmStory; en: boolean; start: (i: number) => void; go: (a: Action[]) => void; end: (how: 'close' | 'try' | 'other') => void }) {
  const [at, setAt] = useState({ i: 0, n: 0 }), [play, setPlay] = useState(true), [ready, setReady] = useState(false), [listen, setListen] = useState(false), voice = useVoice(en), paused = useRef(false), hand = useRef<HTMLDivElement>(null), hole = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), next = useRef<() => void>(() => {})
  const step = x.steps[at.i], f = step.film, slow = still(), last = x.steps.at(-1)!.film.scene
  useEffect(() => { paused.current = !play }, [play])
  const jump = useCallback((n: number) => { const i = Math.max(0, x.steps.findIndex((y) => y.film.scene === n)); start(i); setPlay(true); setAt((o) => ({ i, n: o.n + 1 })) }, [x, start])
  const say = step.cap, line = en ? say.en : say.ar
  useEffect(() => { if (!listen || !voice) return; const u = new SpeechSynthesisUtterance(line); u.voice = voice; u.lang = voice.lang; speechSynthesis.cancel(); speechSynthesis.speak(u); return () => speechSynthesis.cancel() }, [listen, voice, line])
  useEffect(() => {
    let live = true, el: HTMLElement | null = null, raf = 0
    /** Waits only while the film is running, so a pause loses nothing. */
    const sleep = (ms: number) => new Promise<void>((done) => { let left = ms, was = performance.now(); const t = setInterval(() => { const n = performance.now(); if (!paused.current) left -= n - was; was = n; if (!live || left <= 0) { clearInterval(t); if (live) done() } }, 40) })
    const until = (ms: number, ok: () => boolean) => new Promise<void>((done) => { let left = ms; const t = setInterval(() => { left -= 50; if (!live || ok() || left <= 0) { clearInterval(t); if (live) done() } }, 50) })
    const press = () => (slow ? new Promise<void>((done) => { setReady(true); next.current = () => { setReady(false); done() } }) : Promise.resolve())
    const place = () => {
      const h = hole.current; if (!h) return
      const r = el?.isConnected ? el.getBoundingClientRect() : null, ok = !!r && r.width > 0
      if (ok) { const top = Math.max(76, r.top - 6), low = Math.min(innerHeight - 160, r.bottom + 6); h.style.transform = `translate(${Math.max(4, r.left - 6)}px, ${top}px)`; h.style.width = `${Math.min(innerWidth - 8, r.width + 12)}px`; h.style.height = `${Math.max(20, low - top)}px` }
      h.classList.toggle('on', ok); raf = requestAnimationFrame(place)
    }
    const light = async () => {
      const t = f.target; if (!t) return
      await until(2000, () => { el = find(t); return !!el }); if (!live || !el) return
      const box = el.getBoundingClientRect(), tall = box.height > innerHeight - 260; scrollBy({ top: tall ? box.top - 84 : box.top + box.height / 2 - (innerHeight - 90) / 2, behavior: 'instant' })
      el.setAttribute('data-lit', ''); place()
    }
    const point = async () => {
      if (!el || !hand.current) return
      const r = el.getBoundingClientRect(), a = r.left + r.width / 2, b = Math.min(r.top + r.height / 2, innerHeight - 190), h = hand.current
      h.classList.add('on'); h.style.transform = `translate(${a - 20}px, ${b - 4}px)`
      await press(); if (!slow) await sleep(leadOf(f, en) - 300 - (f.move === 'type' ? f.text![en ? 'en' : 'ar'].length * KEY_MS : 0))
      h.classList.add('down'); if (ring.current) { ring.current.style.translate = `${a}px ${b}px`; ring.current.classList.remove('on'); void ring.current.offsetWidth; ring.current.classList.add('on') }
      await sleep(slow ? 0 : 160); h.classList.remove('down')
    }
    const run = async () => {
      setReady(false); const y = f.move
      // A scene opened from its middle first needs the words that were typed before it.
      if (f.typed && !find(f.target!)) { put(find('say'), en ? f.typed.en : f.typed.ar); await until(400, () => !!find('say.go') && !(find('say.go') as HTMLButtonElement).disabled); find('say.go')?.click() }
      if (BETWEEN.includes(y) || y === 'end') { hand.current?.classList.remove('on'); await sleep(slow ? 0 : 500); go(step.run); if (y === 'end') return; if (slow) await press(); else await sleep(f.hold - 500) }
      else if (y === 'show') { hand.current?.classList.remove('on'); go(step.run); await light(); if (el && f.target === 'log') { const tail = el.getBoundingClientRect().bottom - innerHeight + 180; await sleep(slow ? 0 : 700); if (tail > 0) scrollBy({ top: tail, behavior: slow ? 'instant' : 'smooth' }) } if (slow) await press(); else await sleep(f.hold + leadOf(f, en)) }
      else {
        if (y === 'type') go(step.run)
        await light(); await point()
        if (y === 'type') { const w = en ? f.text!.en : f.text!.ar; for (let k = slow ? w.length : 1; k <= w.length; k++) { put(el ?? find(f.target!), w.slice(0, k)); await sleep(slow ? 0 : KEY_MS) } }
        else if (y === 'click') el?.click()
        else go(step.run)
        if (y !== 'type') { el?.removeAttribute('data-lit'); el = null; hand.current?.classList.remove('on') }
        await sleep(slow ? 300 : f.hold)
      }
      if (live) setAt((o) => ({ i: Math.min(o.i + 1, x.steps.length - 1), n: o.n }))
    }
    void run()
    return () => { live = false; cancelAnimationFrame(raf); el?.removeAttribute('data-lit'); hole.current?.classList.remove('on') }
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') end('close') }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [end])
  const ctl = (n: 'before' | 'after' | 'again' | 'play' | 'pause' | 'no' | 'sound', a: string, b: string, on: () => void, off = false, main = false) => <button type="button" className={main ? 'main' : ''} aria-label={en ? b : a} title={en ? b : a} disabled={off} onClick={on}><svg width="26" height="26" viewBox="0 0 24 24" fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={{ before: en ? 'M18 5l-9 7 9 7zM6 5v14' : 'M6 5l9 7-9 7zM18 5v14', after: en ? 'M6 5l9 7-9 7zM18 5v14' : 'M18 5l-9 7 9 7zM6 5v14', again: 'M4 12a8 8 0 1 0 3-6.200M4 4v5h5', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', no: 'M6 6l12 12M18 6L6 18', sound: 'M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6' }[n]} /></svg></button>
  const two = BETWEEN.includes(f.move) && f.to
  return <div className={`film ${play ? '' : 'film-hold'} ${slow ? 'film-still' : ''}`} role="dialog" aria-modal="true" aria-label={en ? x.title.en : x.title.ar} data-scene={f.scene} data-step={at.i} data-move={f.move} data-ready={ready || undefined}>
    {f.move === 'end' ? <div className="film-end"><span className="tick-big"><Icon n="yes" size={56} /></span><h2><T ar="تم" en="Done" /></h2><Btn kind="fill" ar="جرّب بنفسك" en="Try it yourself" go={() => end('try')} /><Btn x={x.other === 'tour' ? l('شاهد: أنا مريض', 'Watch: I am a patient') : l('شاهد: أنا موظف', 'Watch: I am staff')} go={() => end('other')} /></div>
      : <button type="button" className="film-tap" tabIndex={-1} aria-hidden="true" onClick={() => setPlay(!play)} />}
    <div ref={hole} className="film-hole" /><div ref={ring} className="film-ring"><span /></div><div ref={hand} className="film-hand"><Hand /></div>
    {BETWEEN.includes(f.move) ? <Stage key={at.i} x={step} en={en} /> : null}
    <div className="film-top"><svg width="52" height="52" viewBox="-44 -44 88 108" aria-hidden="true"><rect x="-44" y="-44" width="88" height="108" rx="24" fill="#cdeee3" /><Person w={f.who} /></svg><div><b><T x={WHO[f.who]} />{two ? <> {en ? '→' : '←'} <T x={WHO[f.to!]} /></> : null}</b><span className="where"><T x={f.where} /></span></div></div>
    <div className="film-foot"><p className="film-line" aria-live="polite"><T x={say} /></p><div className="film-dots" aria-label={`${f.scene} / ${last}`} role="img">{Array.from({ length: last }, (_, i) => <i key={i} className={i + 1 === f.scene ? 'on' : i + 1 < f.scene ? 'past' : ''} />)}</div>
      <div className="film-ctl">{ctl('no', 'إغلاق', 'Close', () => end('close'))}{ctl('before', 'المشهد السابق', 'Previous scene', () => jump(f.scene - 1), f.scene === 1)}{slow && f.move !== 'end' ? <button type="button" className="main wide" disabled={!ready} onClick={() => next.current()}><T ar="التالي" en="Next" /></button> : ctl(play ? 'pause' : 'play', play ? 'إيقاف' : 'تشغيل', play ? 'Pause' : 'Play', () => setPlay(!play), f.move === 'end', true)}{ctl('after', 'المشهد التالي', 'Next scene', () => jump(f.scene + 1), f.scene === last)}{ctl('again', 'إعادة', 'Replay', () => jump(1))}{voice ? <button type="button" className="wide" aria-pressed={listen} onClick={() => setListen(!listen)}><T ar="استمع" en="Listen" /></button> : null}</div></div>
  </div>
}
/** The device's own voice in this language, when it has one. */
function useVoice(en: boolean) {
  const [v, setV] = useState<SpeechSynthesisVoice | null>(null)
  useEffect(() => { const sy = globalThis.speechSynthesis; if (!sy) return; const f = () => setV(sy.getVoices().find((x) => x.lang.toLowerCase().startsWith(en ? 'en' : 'ar')) ?? null); f(); sy.addEventListener?.('voiceschanged', f); return () => sy.removeEventListener?.('voiceschanged', f) }, [en])
  return v
}
/** On a large screen the film plays inside a phone, in a copy of the site of its own. */
export function FilmPhone({ id, en, end }: { id: string; en: boolean; end: (how: 'close' | 'try' | 'other') => void }) {
  const ref = useRef<HTMLIFrameElement>(null), box = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = (e: MessageEvent) => { if (e.source === ref.current?.contentWindow && ['close', 'try', 'other'].includes(e.data?.film)) end(e.data.film) }, k = (e: KeyboardEvent) => { if (e.key === 'Escape') end('close') }; addEventListener('message', f); addEventListener('keydown', k); box.current?.focus(); return () => { removeEventListener('message', f); removeEventListener('keydown', k) } }, [end])
  const q = new URLSearchParams(location.search); q.set('lang', en ? 'en' : 'ar'); q.set('story', id); q.set('frame', '1'); q.delete('page')
  return <div ref={box} tabIndex={-1} className="film-room" role="dialog" aria-modal="true" aria-label={en ? 'Film' : 'فيلم'}><div className="film-phone"><iframe key={id} ref={ref} title={en ? 'Film' : 'فيلم'} src={`${location.pathname}?${q}`} /></div></div>
}
