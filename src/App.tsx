import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type JSX } from 'react'
import { APP, AUTHOR, RULES } from './config'
import { reduce } from './engine'
import { Physio } from './Physio'
import { FullLog, PatientFile } from './screensFile'
import { l, type L } from './rules'
import { Doctor, Family, Login, Measure, Sms, Verify, Visits } from './screensCare'
import { CoverScreen, ReferScreen, RxScreen, SamplesScreen } from './screensCare2'
import { Hospital } from './screensHospital'
import { Hr } from './screensHr'
import { Me } from './screensMe'
import { Between } from './screensNet'
import { Plan } from './screensPlan'
import { Built, Suggest } from './screensBuilt'
import { Roles } from './screensRoles'
import { About, Controls, Hub, Staff, Views } from './screensHub'
import { Audit, Claims, Finale, Home, Letters, Ministry, Questions, Service, Unit } from './screensGov'
import { type Action, type Lang, type Screen, type Sim, type State } from './state'
import { load, save } from './storage'
import { resolve, STORIES } from './stories'
import { Flows } from './screensFlows'
import { Kpis } from './screensKpi'
import { BeforeAfter, CheckDoc, Pilot } from './screensExtra'
import { fromUrl } from './link'
import { HealthMap } from './screensMap'
import { Master } from './screensMaster'
import { Security } from './screensSecurity'
import { Connect, Overview, Tourism } from './screensTour'
import { BACK, Btn, Ctx, N, Pulse, T } from './ui'

const TITLE: Partial<Record<Screen, L>> = {
  login: l('دخول الرائدة', 'Visitor sign-in'), visits: l('الرائدة سعاد', 'Visitor Soad'), verify: l('التحقق', 'Verification'), reading: l('القياس والنتيجة', 'Reading and result'), doctor: l('مركز المتابعة عن بعد', 'Telemonitoring hub'),
  family: l('تطبيق الأسرة', 'Family app'), sms: l('رسائل ومكالمات', 'SMS and voice'), unit: l('وحدة طب الأسرة بالأشمونين', 'Al-Ashmunein health unit'), claims: l('هيئة التأمين الصحي الشامل · المطالبات (نموذج مقترح)', 'Universal Health Insurance · Claims (proposed model)'), physio: l('العلاج الطبيعي', 'Physiotherapy'), file: l('ملف المريض', 'Patient file'), log: l('سجل القرارات', 'Decision log'), audit: l('المراجعة الداخلية', 'Internal Audit'), questions: l('أسئلة المسئولين', "Officials' questions"), ministry: l('لوحة المتابعة الوطنية', 'National dashboard'), letters: l('المخاطبات', 'Correspondence'),
  hospital: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), me: l('ملفي وخدماتي', 'My record and services'), hub: l('معاملات الوزارة', 'Ministry work'), controls: l('الضوابط الرقابية', 'Internal controls'), about: l('عن المنصة وصاحبها', 'About and author'), staff: l('القوى العاملة والتكليف', 'Workforce and placement'), views: l('المنصة من كل ناحية', 'Every viewpoint'), overview: l('لوحة عامة توضيحية', 'Illustrative overview'), connect: l('من يتصل بمن؟', 'Who connects with whom?'), tourism: l('السياحة العلاجية', 'Medical tourism'), flows: l('سير العمل لكل إدارة', 'Each department’s workflow'), healthmap: l('الخريطة الصحية', 'Health map'), kpis: l('مؤشرات الأداء التلقائية', 'Automatic performance indicators'), checkdoc: l('التحقق من وثيقة', 'Check a document'), before: l('قبل وبعد', 'Before and after'), pilot: l('تجربة 90 يومًا', 'A 90-day pilot'), master: l('البيانات الأساسية', 'Master data'), security: l('أمن البيانات', 'Data security'),
}
Object.assign(TITLE, { cover: l('التغطية والمطالبات', 'Cover and claims'), rx: l('الروشتات', 'Prescriptions'), refer: l('الإحالات', 'Referrals'), samples: l('العينات', 'Samples'), hr: l('الموارد البشرية', 'Human resources'), between: l('الجهات والعلاقات', 'Bodies and relations'), plan: l('الخطة والتمويل', 'Plan and funding'), built: l('كيف بُنيت المنصة', 'How the platform is built'), roles: APP.platform } satisfies Partial<Record<Screen, L>>)
const VIEW: Record<Screen, () => JSX.Element | null> = {
  home: () => null, roles: Roles, login: Login, visits: Visits, verify: Verify, reading: Measure, doctor: Doctor, family: Family, sms: Sms, unit: Unit, claims: Claims, ministry: Ministry, finale: Finale, letters: Letters, audit: Audit, questions: Questions, physio: Physio, file: PatientFile, log: FullLog, hospital: Hospital, me: Me, hub: Hub, controls: Controls, about: About, staff: Staff, views: Views, overview: Overview, connect: Connect, tourism: Tourism, flows: Flows, healthmap: HealthMap, kpis: Kpis, checkdoc: CheckDoc, before: BeforeAfter, pilot: Pilot, master: Master, security: Security, cover: CoverScreen, rx: RxScreen, refer: ReferScreen, samples: SamplesScreen, hr: Hr, between: Between, plan: Plan, built: Built,
  'svc-rx': RxScreen, 'svc-claims': Service, 'svc-supply': Service, 'svc-hospital': Hospital, 'svc-map': HealthMap,
}
const OFFICIAL: Screen[] = ['ministry', 'claims', 'unit', 'doctor', 'letters', 'audit', 'questions', 'log', 'hospital', 'hub', 'controls', 'staff', 'views', 'overview', 'connect', 'flows', 'healthmap', 'kpis', 'checkdoc', 'before', 'pilot', 'master', 'security', 'cover', 'rx', 'refer', 'samples', 'hr', 'between', 'plan', 'built']
const TUNA = { lat: 27.77, lon: 30.74 } // approximate village centre

function Presenter({ s, d, close }: { s: State; d: (a: Action) => void; close: () => void }) {
  const [gps, setGps] = useState<L | null>(null)
  const opt = <K extends keyof Sim>(k: K, title: L, xs: [Sim[K], L][]) => <div className="stack"><b><T x={title} /></b><div className="row">{xs.map(([v, n]) => <Btn key={String(v)} kind="sm" x={n} pressed={s.sim[k] === v} go={() => d({ t: 'sim', patch: { [k]: v } as Partial<Sim> })} />)}</div></div>
  const realGps = () => {
    setGps(l('جارٍ تحديد الموقع...', 'Locating...'))
    if (!navigator.geolocation) { setGps(l('الجهاز لا يدعمGPS', 'GPS is not available here')); return }
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const rad = Math.PI / 180, h = Math.sin(((c.latitude - TUNA.lat) * rad) / 2) ** 2 + Math.cos(c.latitude * rad) * Math.cos(TUNA.lat * rad) * Math.sin(((c.longitude - TUNA.lon) * rad) / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h))
      d({ t: 'sim', patch: { gps: km <= RULES.geofenceKm ? 'in' : 'out' } })
      setGps(l(`أنت على بعد ${Math.round(km)} كم من تونا الجبل`, `You are ${Math.round(km)} km from Tuna El-Gebel`))
    }, () => setGps(l('الموقع غير متاح أو مرفوض', 'Location unavailable or refused')), { timeout: 10_000 })
  }
  return <div className="drawer" onClick={(e) => { if (e.target === e.currentTarget) close() }}><div role="dialog" aria-modal="true" aria-label="Presenter">
    <div className="row between"><h1><T ar="المحاكاة والإعدادات" en="Simulation and settings" /></h1><Btn kind="sm" ar="إغلاق" en="Close" go={close} /></div>
    <p className="small muted"><T ar="غيّر ما سيحدث في الزيارة القادمة، وشاهد كيف يتصرف النظام." en="Change what happens in the next visit and see how the system reacts." /></p>
    {opt('face', l('الوجه أمام الكاميرا', 'Face at the camera'), [['match', l('مطابق', 'Match')], ['other', l('شخص آخر', 'Someone else')], ['photo', l('صورة', 'A photo')], ['covered', l('نقاب أو إضاءة ضعيفة', 'Veil or dark')]])}
    {opt('camera', l('كشف الرمش', 'Blink check'), [[false, l('محاكاة', 'Simulated')], [true, l('كاميرا حقيقية', 'Real camera')]])}
    {opt('gps', l('المكان', 'Place'), [['in', l('داخل القرية', 'In village')], ['out', l('خارجها 6 كم', '6 km away')], ['off', l('الـGPS مغلق', 'GPS off')]])}
    <div className="row"><Btn kind="sm" ar="استخدم مكاني الحقيقي" en="Use my real location" go={realGps} />{gps ? <T x={gps} /> : null}</div>
    {opt('device', l('جهاز الضغط', 'BP device'), [['ok', l('سليم', 'OK')], ['expired', l('معايرة منتهية', 'Calibration expired')], ['disconnected', l('فصل', 'Disconnected')]])}
    {opt('reading', l('القراءة القادمة', 'Next reading'), [['green', l('خضراء', 'Green')], ['yellow', l('صفراء', 'Yellow')], ['red', l('حمراء', 'Red')]])}
    {opt('repeat', l('إن كانت حمراء، الإعادة', 'If red, the repeat'), [['still', l('ما زالت حمراء', 'Still red')], ['down', l('نزلت', 'Came down')]])}
    {opt('online', l('النت', 'Network'), [[true, l('متصل', 'Online')], [false, l('مقطوع', 'Offline')]])}
    <div className="stack"><b><T ar="أحداث" en="Events" /></b><div className="row"><Btn kind="sm" ar="الجلسة انتهت" en="End session" go={() => { d({ t: 'sessionEnd' }); close() }} /><Btn kind="sm" ar="دفعة قراءات مشبوهة" en="Suspicious batch" go={() => { d({ t: 'fraudBatch' }); d({ t: 'nav', to: 'claims' }); close() }} /><Btn kind="sm red" ar="ابدأ من الأول" en="Start over" go={() => { d({ t: 'reset' }); close() }} /></div></div>
    {s.supervisor.length ? <div className="card yellow"><b><T ar="تنبيهات المشرف" en="Supervisor alerts" /></b>{s.supervisor.map((x, i) => <T key={i} x={x} />)}</div> : null}
  </div></div>
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

/** A faint diagonal line on every screen, so any screenshot still says what this is and whose it is. */
const MARK = 'نموذج تجريبي • فكرة وإعداد د/ أحمد محمود العزب • Tammeny prototype'
const WATERMARK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="300"><g transform="rotate(-28 230 150)" text-anchor="middle" direction="rtl" font-family="Tahoma, Segoe UI, Arial, sans-serif" font-size="15" font-weight="700"><text x="230" y="150" fill="#5d6b67">${MARK}</text><text x="231" y="167" fill="#ffffff">${MARK}</text></g></svg>`)}")`

export default function App() {
  const [s, raw] = useReducer((st: State, a: Action | Action[] | 'leaveStory') => (a === 'leaveStory' ? { ...load(), lang: st.lang, big: st.big } : (Array.isArray(a) ? a : [a]).reduce((x, y) => reduce(x, resolve(y, x)), st)), null, () => { const s = load(), { lang } = fromUrl(location.search); return lang ? { ...s, lang } : s })
  const d = useCallback((a: Action) => raw(a), []), [panel, setPanel] = useState(false), hold = useRef<ReturnType<typeof setTimeout>>(undefined), ctx = useMemo(() => ({ s, d }), [s, d])

  // Each step replays from a clean start, so "back" always shows the true earlier state.
  const goStep = useCallback((id: string, step: number) => {
    const st = STORIES.find((x) => x.id === id)!
    raw([{ t: 'reset' }, { t: 'story', id, step }, ...st.steps.slice(0, step + 1).flatMap((x) => x.run)])
  }, [])
  // A shared link can open the tour directly, for example ?lang=ar&story=tour
  useEffect(() => { const { story } = fromUrl(location.search); if (story) goStep(story, 0) }, [goStep])
  const play = (id: string) => goStep(id, 0), story = s.story ? STORIES.find((x) => x.id === s.story!.id)! : null, step = s.story?.step ?? 0

  const [auto, setAuto] = useState(false)
  // Presenter mode: the tour moves on by itself, giving each step time to be read aloud.
  useEffect(() => { if (!auto || !story) { if (!story) setAuto(false); return } const last = step === story.steps.length - 1, i = setTimeout(() => (last ? setAuto(false) : goStep(story.id, step + 1)), 9000); return () => clearTimeout(i) }, [auto, story, step, goStep])
  const inStory = useRef(false)
  useEffect(() => { inStory.current = !!s.story; save(s) }, [s])
  useEffect(() => { document.documentElement.style.fontSize = s.big ? '118%' : '' }, [s.big])
  useEffect(() => { document.documentElement.dir = s.lang === 'en' ? 'ltr' : 'rtl'; document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar' }, [s.lang])
  useEffect(() => { window.scrollTo(0, 0); if (history.state?.screen !== s.screen) history[history.state ? 'pushState' : 'replaceState']({ screen: s.screen }, '') }, [s.screen])
  // On a phone the part a story step talks about can sit below the fold.
  useEffect(() => { if (s.story) document.querySelector('[data-focus]')?.scrollIntoView({ block: 'start' }) }, [s.story, s.screen])
  useEffect(() => { const f = (e: PopStateEvent) => { if (!e.state?.screen) return; if (inStory.current) raw('leaveStory'); raw({ t: 'nav', to: inStory.current ? 'home' : e.state.screen }) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!s.toast) return; const i = setTimeout(() => raw({ t: 'toast', toast: null }), 5000); return () => clearTimeout(i) }, [s.toast])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanel(false) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  const held = useRef(false), home = () => (story ? raw('leaveStory') : d({ t: 'nav', to: 'home' }))
  const View = VIEW[s.screen], way = BACK[s.screen], back = s.screen === 'file' ? s.fileFrom : s.job && way && s.screen !== 'roles' && s.screen !== 'me' && (way === 'home' || way === 'roles') ? (s.job === 'patient' ? 'me' : 'roles') : way, dark = OFFICIAL.includes(s.screen)
  return <Ctx.Provider value={ctx}><div className={`app ${story ? 'has-story' : ''}`}>
    <header className={`bar ${dark ? 'dark' : ''}`}>
      <button type="button" className="logo" aria-label={s.lang === 'en' ? 'Home' : 'الرئيسية'} onPointerDown={() => { held.current = false; hold.current = setTimeout(() => { held.current = true; setPanel(true) }, 600) }} onPointerUp={() => clearTimeout(hold.current)} onPointerLeave={() => clearTimeout(hold.current)} onContextMenu={(e) => e.preventDefault()} onClick={() => { if (!held.current) home() }}><Pulse /></button>
      {back && !story ? <button type="button" className="back" aria-label={s.lang === 'en' ? 'Back' : 'رجوع'} onClick={() => d({ t: 'nav', to: back })}><span className="flip">←</span></button> : null}
      <h2 className="grow"><T x={TITLE[s.screen] ?? (s.screen === 'roles' ? APP.service : APP.platform)} /></h2>
      {!story && (s.job === 'patient' || s.screen === 'me') && s.whom !== 'street' ? <button type="button" className="sos" onClick={() => { d({ t: 'whom', whom: 'street' }); d({ t: 'nav', to: 'me' }) }}>🚨 <T ar="طوارئ" en="Emergency" /></button> : null}
      <button type="button" className="size" aria-pressed={s.big} aria-label={s.lang === 'en' ? 'Large text' : 'خط كبير'} onClick={() => d({ t: 'big', on: !s.big })}>{s.lang === 'en' ? <>A<small>A</small></> : <>أ<small>أ</small></>}</button>
      <div className="langs" role="group" aria-label="Language">{([['ar', 'ع'], ['en', 'EN'], ['both', 'ع+EN']] as [Lang, string][]).map(([k, n]) => <button type="button" key={k} aria-pressed={s.lang === k} onClick={() => d({ t: 'lang', lang: k })}>{n}</button>)}</div>
      <p className="by"><span>{AUTHOR.name.ar}</span><span>© {AUTHOR.year}</span><span lang="en">{AUTHOR.name.en}</span></p>
    </header>
    {dark ? <div className="proto"><T x={l('نموذج مقترح، وليس نظامًا رسميًا · بيانات توضيحية', 'Proposed prototype, not an official system · illustrative data')} /></div> : null}
    <main className="wrap" key={s.screen}>{s.screen === 'home' ? <Home play={play} /> : <View />}{s.screen === 'home' ? null : <Suggest key={s.screen} />}
      <button type="button" className="author" onClick={() => (story ? undefined : d({ t: 'nav', to: 'about' }))}><span>فكرة وإعداد: <b>{AUTHOR.name.ar}</b> © <N>{AUTHOR.year}</N></span><span lang="en" className="ltr">Concept and design: <b>{AUTHOR.name.en}</b> © {AUTHOR.year}</span><span lang="en" className="ltr tiny">Copyright (c) {AUTHOR.year} Ahmed Mahmoud ElAzab. All rights reserved.</span></button></main>
    <div className="watermark" aria-hidden="true" style={{ backgroundImage: WATERMARK }} />
    {s.toast && !story ? <button type="button" className={`toast ${s.toast.tone}`} role="status" onClick={() => d({ t: 'toast', toast: null })}><T x={s.toast.text} /></button> : null}
    {story ? <div className="story"><div><div className="row between small"><b><T x={story.title} /></b><span className="ltr">{step + 1} / {story.steps.length}</span></div><p><T x={story.steps[step].cap} /></p>
      <div className="row"><Btn kind="sm fill" ar={step === story.steps.length - 1 ? 'النهاية' : 'التالي'} en={step === story.steps.length - 1 ? 'Finish' : 'Next'} go={() => (step === story.steps.length - 1 ? raw('leaveStory') : goStep(story.id, step + 1))} /><Btn kind="sm" ar="السابق" en="Back" disabled={!step} go={() => goStep(story.id, step - 1)} /><Btn kind="sm" x={auto ? l('إيقاف التشغيل التلقائي', 'Stop auto-play') : l('▶ تشغيل تلقائي للعرض', '▶ Auto-play for presenting')} pressed={auto} go={() => setAuto(!auto)} /><Btn kind="sm" ar="خروج" en="Exit" go={() => raw('leaveStory')} /></div></div></div> : null}
    {story ? null : <nav className="tabs" aria-label={s.lang === 'en' ? 'Main' : 'التنقل'}>
      <button type="button" aria-current={s.screen === 'home' ? 'page' : undefined} onClick={home}><Icon d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /><T ar="الرئيسية" en="Home" /></button>
      <button type="button" aria-current={s.screen === 'roles' ? 'page' : undefined} onClick={() => d({ t: 'job', id: null })}><Icon d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.500c2 .8 3.200 2.700 3.500 5.500" /><T ar="غيّر الدور" en="Switch role" /></button>
      <button type="button" aria-expanded={panel} onClick={() => setPanel(true)}><Icon d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" /><T ar="المحاكاة" en="Simulation" /></button>
    </nav>}
    {panel ? <Presenter s={s} d={d} close={() => setPanel(false)} /> : null}
  </div></Ctx.Provider>
}
