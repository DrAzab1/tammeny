import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type JSX } from 'react'
import { APP, RULES } from './config'
import { reduce } from './engine'
import { Physio } from './Physio'
import { l, type L } from './rules'
import { Doctor, Family, Login, Measure, Sms, Verify, Visits } from './screensCare'
import { Audit, Claims, Finale, Home, Letters, Ministry, Questions, Roles, Service, Unit } from './screensGov'
import { type Action, type Lang, type Screen, type Sim, type State } from './state'
import { load, save } from './storage'
import { resolve, STORIES } from './stories'
import { BACK, Btn, Ctx, Pulse, T } from './ui'

const TITLE: Partial<Record<Screen, L>> = {
  login: l('دخول الرائدة', 'Visitor sign-in'), visits: l('الرائدة سعاد', 'Visitor Soad'), verify: l('التحقق', 'Verification'), reading: l('القياس والنتيجة', 'Reading and result'), doctor: l('مركز المتابعة عن بعد', 'Telemonitoring hub'),
  family: l('تطبيق الأسرة', 'Family app'), sms: l('رسائل ومكالمات', 'SMS and voice'), unit: l('وحدة طب الأسرة بالأشمونين', 'Al-Ashmunein health unit'), claims: l('هيئة التأمين الصحي الشامل · المطالبات', 'Universal Health Insurance · Claims'), physio: l('العلاج الطبيعي', 'Physiotherapy'), audit: l('المراجعة الداخلية', 'Internal Audit'), questions: l('أسئلة المسؤولين', "Officials' questions"), ministry: l('لوحة المتابعة الوطنية', 'National dashboard'), letters: l('المخاطبات', 'Correspondence'),
}
const VIEW: Record<Screen, () => JSX.Element | null> = {
  home: () => null, roles: Roles, login: Login, visits: Visits, verify: Verify, reading: Measure, doctor: Doctor, family: Family, sms: Sms, unit: Unit, claims: Claims, ministry: Ministry, finale: Finale, letters: Letters, audit: Audit, questions: Questions, physio: Physio,
  'svc-rx': Service, 'svc-claims': Service, 'svc-supply': Service, 'svc-hospital': Service, 'svc-map': Service,
}
const OFFICIAL: Screen[] = ['ministry', 'claims', 'unit', 'doctor', 'letters', 'audit', 'questions']
const TUNA = { lat: 27.77, lon: 30.74 } // approximate village centre

function Presenter({ s, d, close, play }: { s: State; d: (a: Action) => void; close: () => void; play: (id: string) => void }) {
  const [gps, setGps] = useState<L | null>(null)
  const opt = <K extends keyof Sim>(k: K, title: L, xs: [Sim[K], L][]) => <div className="stack"><b><T x={title} /></b><div className="row">{xs.map(([v, n]) => <Btn key={String(v)} kind="sm" x={n} pressed={s.sim[k] === v} go={() => d({ t: 'sim', patch: { [k]: v } as Partial<Sim> })} />)}</div></div>
  const realGps = () => {
    setGps(l('بحدد المكان...', 'Locating...'))
    if (!navigator.geolocation) { setGps(l('الجهاز مش بيدعم الـGPS', 'GPS is not available here')); return }
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const rad = Math.PI / 180, h = Math.sin(((c.latitude - TUNA.lat) * rad) / 2) ** 2 + Math.cos(c.latitude * rad) * Math.cos(TUNA.lat * rad) * Math.sin(((c.longitude - TUNA.lon) * rad) / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h))
      d({ t: 'sim', patch: { gps: km <= RULES.geofenceKm ? 'in' : 'out' } })
      setGps(l(`إنت على بعد ${Math.round(km)} كم من تونا الجبل`, `You are ${Math.round(km)} km from Tuna El-Gebel`))
    }, () => setGps(l('المكان مش متاح أو مرفوض', 'Location unavailable or refused')), { timeout: 10_000 })
  }
  return <div className="drawer" onClick={(e) => { if (e.target === e.currentTarget) close() }}><div role="dialog" aria-modal="true" aria-label="Presenter">
    <div className="row between"><h1><T ar="لوحة العارض" en="Presenter panel" /></h1><Btn kind="sm" ar="إغلاق" en="Close" go={close} /></div>
    {opt('face', l('الوش قدام الكاميرا', 'Face at the camera'), [['match', l('مطابق', 'Match')], ['other', l('شخص تاني', 'Someone else')], ['photo', l('صورة', 'A photo')], ['covered', l('نقاب أو ضلمة', 'Veil or dark')]])}
    {opt('camera', l('كشف الرمش', 'Blink check'), [[false, l('محاكاة', 'Simulated')], [true, l('كاميرا حقيقية', 'Real camera')]])}
    {opt('gps', l('المكان', 'Place'), [['in', l('داخل القرية', 'In village')], ['out', l('بره 6 كم', '6 km away')], ['off', l('الـGPS مقفول', 'GPS off')]])}
    <div className="row"><Btn kind="sm" ar="استخدم مكاني الحقيقي" en="Use my real location" go={realGps} />{gps ? <T x={gps} /> : null}</div>
    {opt('device', l('جهاز الضغط', 'BP device'), [['ok', l('سليم', 'OK')], ['expired', l('معايرة منتهية', 'Calibration expired')], ['disconnected', l('فصل', 'Disconnected')]])}
    {opt('reading', l('القراءة الجاية', 'Next reading'), [['green', l('خضراء', 'Green')], ['yellow', l('صفراء', 'Yellow')], ['red', l('حمراء', 'Red')]])}
    {opt('repeat', l('لو حمراء، الإعادة', 'If red, the repeat'), [['still', l('لسه حمراء', 'Still red')], ['down', l('نزلت', 'Came down')]])}
    {opt('online', l('النت', 'Network'), [[true, l('متصل', 'Online')], [false, l('مقطوع', 'Offline')]])}
    <div className="stack"><b><T ar="أحداث" en="Events" /></b><div className="row"><Btn kind="sm" ar="الجلسة انتهت" en="End session" go={() => { d({ t: 'sessionEnd' }); close() }} /><Btn kind="sm" ar="دفعة قراءات مشبوهة" en="Suspicious batch" go={() => { d({ t: 'fraudBatch' }); d({ t: 'nav', to: 'claims' }); close() }} /><Btn kind="sm red" ar="ابدأ من الأول" en="Start over" go={() => { d({ t: 'reset' }); close() }} /></div></div>
    <div className="stack"><b><T ar="عرض القصة" en="Story mode" /></b><div className="row">{STORIES.map((x) => <Btn key={x.id} kind="sm" x={x.title} go={() => { play(x.id); close() }} />)}</div></div>
    {s.supervisor.length ? <div className="card yellow"><b><T ar="تنبيهات المشرف" en="Supervisor alerts" /></b>{s.supervisor.map((x, i) => <T key={i} x={x} />)}</div> : null}
  </div></div>
}

export default function App() {
  const [s, raw] = useReducer((st: State, a: Action | Action[]) => (Array.isArray(a) ? a : [a]).reduce((x, y) => reduce(x, resolve(y, x)), st), null, load)
  const d = useCallback((a: Action) => raw(a), []), [panel, setPanel] = useState(false), hold = useRef<ReturnType<typeof setTimeout>>(undefined), ctx = useMemo(() => ({ s, d }), [s, d])

  // Each step replays from a clean start, so "back" always shows the true earlier state.
  const goStep = useCallback((id: string, step: number) => {
    const st = STORIES.find((x) => x.id === id)!
    raw([{ t: 'reset' }, { t: 'story', id, step }, ...st.steps.slice(0, step + 1).flatMap((x) => x.run)])
  }, [])
  const play = (id: string) => goStep(id, 0), story = s.story ? STORIES.find((x) => x.id === s.story!.id)! : null, step = s.story?.step ?? 0

  useEffect(() => save(s), [s])
  useEffect(() => { document.documentElement.dir = s.lang === 'en' ? 'ltr' : 'rtl'; document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar' }, [s.lang])
  useEffect(() => { window.scrollTo(0, 0); if (history.state?.screen !== s.screen) history[history.state ? 'pushState' : 'replaceState']({ screen: s.screen }, '') }, [s.screen])
  // On a phone the part a story step talks about can sit below the fold.
  useEffect(() => { if (s.story) document.querySelector('[data-focus]')?.scrollIntoView({ block: 'start' }) }, [s.story, s.screen])
  useEffect(() => { const f = (e: PopStateEvent) => { if (e.state?.screen) raw([{ t: 'story', id: null }, { t: 'nav', to: e.state.screen }]) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!s.toast) return; const i = setTimeout(() => raw({ t: 'toast', toast: null }), 5000); return () => clearTimeout(i) }, [s.toast])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanel(false) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  const View = VIEW[s.screen], back = BACK[s.screen], dark = OFFICIAL.includes(s.screen)
  return <Ctx.Provider value={ctx}><div className={`app ${story ? 'has-story' : ''}`}>
    <header className={`bar ${dark ? 'dark' : ''}`}>
      <button type="button" className="logo" aria-label="Logo" onPointerDown={() => { hold.current = setTimeout(() => setPanel(true), 600) }} onPointerUp={() => clearTimeout(hold.current)} onPointerLeave={() => clearTimeout(hold.current)} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) setPanel(true) }}><Pulse /></button>
      {back && !story ? <button type="button" className="back" aria-label={s.lang === 'en' ? 'Back' : 'رجوع'} onClick={() => d({ t: 'nav', to: back })}><span className="flip">←</span></button> : null}
      <h2 className="grow"><T x={TITLE[s.screen] ?? (s.screen === 'roles' ? APP.service : APP.platform)} /></h2>
      <div className="langs" role="group" aria-label="Language">{([['ar', 'ع'], ['en', 'EN'], ['both', 'ع+EN']] as [Lang, string][]).map(([k, n]) => <button type="button" key={k} aria-pressed={s.lang === k} onClick={() => d({ t: 'lang', lang: k })}>{n}</button>)}</div>
    </header>
    {dark ? <div className="proto"><T x={l('نموذج مقترح، وليس نظاماً رسمياً · بيانات توضيحية', 'Proposed prototype, not an official system · illustrative data')} /></div> : null}
    <main className="wrap" key={s.screen}>{s.screen === 'home' ? <Home play={play} /> : <View />}</main>
    {s.toast && !story ? <button type="button" className={`toast ${s.toast.tone}`} role="status" onClick={() => d({ t: 'toast', toast: null })}><T x={s.toast.text} /></button> : null}
    {story ? <div className="story"><div><div className="row between small"><b><T x={story.title} /></b><span className="ltr">{step + 1} / {story.steps.length}</span></div><p><T x={story.steps[step].cap} /></p>
      <div className="row"><Btn kind="sm fill" ar={step === story.steps.length - 1 ? 'النهاية' : 'التالي'} en={step === story.steps.length - 1 ? 'Finish' : 'Next'} go={() => (step === story.steps.length - 1 ? raw([{ t: 'story', id: null }, { t: 'nav', to: 'home' }]) : goStep(story.id, step + 1))} /><Btn kind="sm" ar="السابق" en="Back" disabled={!step} go={() => goStep(story.id, step - 1)} /><Btn kind="sm" ar="خروج" en="Exit" go={() => d({ t: 'story', id: null })} /></div></div></div> : null}
    {panel ? <Presenter s={s} d={d} close={() => setPanel(false)} play={play} /> : null}
  </div></Ctx.Provider>
}
