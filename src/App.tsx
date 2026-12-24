import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type JSX, type ReactNode } from 'react'
import { APP, AUTHOR, RULES } from './config'
import { reduce } from './engine'
import { Physio } from './Physio'
import { FullLog, PatientFile } from './screensFile'
import { l, type L } from './rules'
import { Doctor, Family, Login, Measure, Sms, Verify, Visits } from './screensCare'
import { CoverScreen, ReferScreen, RxScreen, SamplesScreen } from './screensCare2'
import { Emr, Openings } from './screensEmr'
import { Hr } from './screensHr'
import { Me } from './screensMe'
import { Between } from './screensNet'
import { Plan } from './screensPlan'
import { Built, Suggest } from './screensBuilt'
import { Closed, DOORS, NextBar, PassBar, Roles } from './screensRoles'
import { opens } from './access'
import { capNow, face } from './accounts'
import { Brief, Published } from './screensBrief'
import { About } from './screensAbout'
import { Home, Services, Stories } from './screensHome'
import { Acting, hasPeople, hasSim, TxSim, VISIT } from './picks'
import { inRole } from './profile/main/roles'
import { Icon } from './Icon'
import { Controls, Hub, Staff, Views } from './screensHub'
import { Audit, Claims, Finale, Ministry, Questions, Service, Unit } from './screensGov'
import { clearFiles } from './files'
import { Letters } from './screensMail'
import { type Action, type Lang, type Screen, type Sim, type State } from './state'
import { load, save } from './storage'
import { resolve, STORIES } from './profile/sample/stories'
import { Flows } from './screensFlows'
import { Kpis } from './screensKpi'
import { BeforeAfter, CheckDoc, Pilot } from './screensExtra'
import { fromUrl } from './link'
import { HealthMap } from './screensMap'
import { Master } from './screensMaster'
import { Tree } from './screensTree'
import { dep } from './org'
import { LawTag, Legal } from './screensLegal'
import { BY_SCREEN } from './legal'
import { PROFILE } from './profile/id'
import { openProfile, Rollout } from './screensRollout'
import { MoneyScreen, StockScreen } from './screensMoney'
import { Security } from './screensSecurity'
import { Connect, Overview, Tourism } from './screensTour'
import { BACK, backOf, Btn, Contact, Ctx, Pulse, T, useApp } from './ui'
import { U } from './profile/main/units'
import { VILLAGE } from './profile/main/places'

const TITLE: Partial<Record<Screen, L>> = {
  login: l('دخول الرائدة', 'Visitor sign-in'), visits: l('الزيارات المنزلية', 'Home visits'), verify: l('التحقق', 'Verification'), reading: l('القياس والنتيجة', 'Reading and result'), doctor: l('المتابعة عن بعد', 'Remote follow-up'),
  family: l('القياس بجهاز الأسرة', 'Family device readings'), sms: l('الرسائل والمكالمات', 'Messages and calls'), unit: l('تجهيز الأدوية والمستلزمات', 'Medicines and supplies'), claims: l('مطالبات الزيارات', 'Home visit claims'), physio: l('العلاج الطبيعي', 'Physiotherapy'), file: l('ملف المريض', 'Patient file'), log: l('السجل المختوم', 'Sealed log'), audit: dep(U.audit), questions: l('أسئلة المسئولين', "Officials' questions"), ministry: l('أولويات التدخل', 'Where to act'), letters: l('البريد', 'Mail'),
  openings: l('الفتح الطارئ للملفات', 'Emergency openings'), hospital: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), me: l('ملفي وخدماتي', 'My record and services'), hub: l('المعاملات', 'Requests'), controls: l('اختبر الضوابط', 'Test the controls'), about: l('عن المنصة', 'About the platform'), staff: l('القوى العاملة والتكليف', 'Workforce and placement'), views: l('أرقام كل طرف', 'Figures for each party'), overview: l('لوحة عامة', 'Overview'), connect: l('من يتصل بمن؟', 'Who connects with whom?'), tourism: l('السياحة العلاجية', 'Medical tourism'), flows: l('سير العمل لكل إدارة', 'Each department’s workflow'), healthmap: l('الخريطة الصحية', 'Health map'), kpis: l('مؤشرات الأداء', 'Performance indicators'), checkdoc: l('التحقق من وثيقة', 'Check a document'), before: l('قبل وبعد', 'Before and after'), pilot: l('تجربة 90 يومًا', 'A 90-day pilot'), master: l('البيانات الأساسية', 'Master data'), security: l('أمن البيانات', 'Data security'),
}
Object.assign(TITLE, { brief: l('الموجز التنفيذي', 'Executive brief'), published: l('ما ننشره للناس', 'What we publish'), rollout: l('خطة التطبيق', 'Implementation plan'), cover: l('التغطية والمطالبات', 'Cover and claims'), rx: l('الروشتات', 'Prescriptions'), refer: l('الإحالات', 'Referrals'), samples: l('العينات', 'Samples'), hr: dep(U.staff), between: l('الجهات والعلاقات', 'Bodies and relations'), plan: l('الخطة والتمويل', 'Plan and funding'), built: l('كيف بُنيت المنصة', 'How the platform is built'), services: l('كل الخدمات', 'All services'), stories: l('القصص', 'Stories'), tree: l('هيكل {ministry}', '{ministry.a} structure'), 'svc-claims': l('مطالبات التأمين', 'Insurance claims'), legal: l('الأساس القانوني', 'Legal basis'), 'svc-supply': l('الإمداد والتموين', 'Supply chain'), stock: l('رصيد المخازن والأجهزة', 'Stock and devices'), money: l('أين ذهب المال؟', 'Where did the money go?') } satisfies Partial<Record<Screen, L>>)
export const VIEW: Record<Screen, () => JSX.Element | null> = {
  home: () => null, brief: Brief, published: Published, rollout: Rollout, roles: Roles, login: Login, visits: Visits, verify: Verify, reading: Measure, doctor: Doctor, family: Family, sms: Sms, unit: Unit, claims: Claims, ministry: Ministry, finale: Finale, letters: Letters, audit: Audit, questions: Questions, physio: Physio, file: PatientFile, log: FullLog, hospital: Emr, openings: Openings, me: Me, hub: Hub, controls: Controls, about: About, staff: Staff, views: Views, overview: Overview, connect: Connect, tourism: Tourism, flows: Flows, healthmap: HealthMap, kpis: Kpis, checkdoc: CheckDoc, before: BeforeAfter, pilot: Pilot, master: Master, security: Security, cover: CoverScreen, rx: RxScreen, refer: ReferScreen, samples: SamplesScreen, hr: Hr, between: Between, plan: Plan, built: Built, services: Services, stories: Stories, tree: Tree, legal: Legal,
  'svc-rx': RxScreen, 'svc-claims': Service, 'svc-supply': StockScreen, stock: StockScreen, money: MoneyScreen, 'svc-hospital': Emr, 'svc-map': HealthMap,
}
const OFFICIAL: Screen[] = ['brief', 'published', 'rollout', 'ministry', 'claims', 'unit', 'doctor', 'letters', 'audit', 'questions', 'log', 'hospital', 'openings', 'hub', 'controls', 'staff', 'views', 'overview', 'connect', 'flows', 'healthmap', 'kpis', 'checkdoc', 'before', 'pilot', 'master', 'security', 'cover', 'rx', 'refer', 'samples', 'hr', 'between', 'plan', 'built', 'tree', 'legal', 'stock', 'money']

/** Language and text size, and a clean start. */
function Settings({ close }: { close: () => void }) {
  const { s, d } = useApp()
  return <Sheet title={l('القائمة', 'Menu')} close={close}>
    <div className="stack"><b><T ar="اللغة" en="Language" /></b><div className="row" role="group" aria-label="Language">{([['ar', 'العربية'], ['en', 'English'], ['both', 'العربية + English']] as [Lang, string][]).map(([k, n]) => <Btn key={k} kind="sm" x={l(n, n)} pressed={s.lang === k} go={() => d({ t: 'lang', lang: k })} />)}</div></div>
    <div className="stack"><b><T ar="حجم الخط" en="Text size" /></b><div className="row"><Btn kind="sm" ar="عادي" en="Normal" pressed={!s.big} go={() => d({ t: 'big', on: false })} /><Btn kind="sm" ar="كبير" en="Large" pressed={!!s.big} go={() => d({ t: 'big', on: true })} /></div></div>
    <div className="stack"><b><T ar="بيانات التجربة" en="Demo data" /></b><div><Btn kind="sm red" ar="امسحها وابدأ من جديد" en="Clear it and start over" go={() => { void clearFiles(); d({ t: 'reset' }); close() }} /></div></div>
  </Sheet>
}
function Sheet({ title, close, children }: { title: L; close: () => void; children: ReactNode }) {
  const { s } = useApp()
  return <div className="drawer" onClick={(e) => { if (e.target === e.currentTarget) close() }}><div role="dialog" aria-modal="true" aria-label={s.lang === 'en' ? title.en : title.ar}><div className="row between"><h1><T x={title} /></h1><Btn kind="sm" ar="إغلاق" en="Close" go={close} /></div>{children}</div></div>
}

function Presenter({ close }: { close: () => void }) {
  const { s, d } = useApp(), [gps, setGps] = useState<L | null>(null), visit = VISIT.includes(s.screen)
  const opt = <K extends keyof Sim>(k: K, title: L, xs: [Sim[K], L][]) => <div className="stack"><b><T x={title} /></b><div className="row">{xs.map(([v, n]) => <Btn key={String(v)} kind="sm" x={n} pressed={s.sim[k] === v} go={() => d({ t: 'sim', patch: { [k]: v } as Partial<Sim> })} />)}</div></div>
  const realGps = () => {
    setGps(l('جارٍ تحديد الموقع...', 'Locating...'))
    if (!navigator.geolocation) { setGps(l('الجهاز لا يدعمGPS', 'GPS is not available here')); return }
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const rad = Math.PI / 180, h = Math.sin(((c.latitude - VILLAGE.lat) * rad) / 2) ** 2 + Math.cos(c.latitude * rad) * Math.cos(VILLAGE.lat * rad) * Math.sin(((c.longitude - VILLAGE.lon) * rad) / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h))
      d({ t: 'sim', patch: { gps: km <= RULES.geofenceKm ? 'in' : 'out' } })
      setGps(l(`أنت على بعد ${Math.round(km)} كم من قرية النور`, `You are ${Math.round(km)} km from Al-Nour village`))
    }, () => setGps(l('الموقع غير متاح أو مرفوض', 'Location unavailable or refused')), { timeout: 10_000 })
  }
  return <Sheet title={l('المحاكاة', 'Simulation')} close={close}>
    {hasPeople(s) ? <Acting /> : null}
    {visit ? <>
    {opt('face', l('الوجه أمام الكاميرا', 'Face at the camera'), [['match', l('مطابق', 'Match')], ['other', l('شخص آخر', 'Someone else')], ['photo', l('صورة', 'A photo')], ['covered', l('نقاب أو إضاءة ضعيفة', 'Veil or dark')]])}
    {opt('camera', l('كشف الرمش', 'Blink check'), [[false, l('محاكاة', 'Simulated')], [true, l('كاميرا حقيقية', 'Real camera')]])}
    {opt('gps', l('المكان', 'Place'), [['in', l('داخل القرية', 'In village')], ['out', l('خارجها 6 كم', '6 km away')], ['off', l('الـGPS مغلق', 'GPS off')]])}
    <div className="row"><Btn kind="sm" ar="استخدم مكاني الحقيقي" en="Use my real location" go={realGps} />{gps ? <T x={gps} /> : null}</div>
    {opt('device', l('جهاز الضغط', 'BP device'), [['ok', l('سليم', 'OK')], ['expired', l('معايرة منتهية', 'Calibration expired')], ['disconnected', l('فصل', 'Disconnected')]])}
    {opt('reading', l('القراءة القادمة', 'Next reading'), [['green', l('خضراء', 'Green')], ['yellow', l('صفراء', 'Yellow')], ['red', l('حمراء', 'Red')]])}
    {opt('repeat', l('إن كانت حمراء، الإعادة', 'If red, the repeat'), [['still', l('ما زالت حمراء', 'Still red')], ['down', l('نزلت', 'Came down')]])}
    {opt('online', l('النت', 'Network'), [[true, l('متصل', 'Online')], [false, l('مقطوع', 'Offline')]])}
    <div className="row"><Btn kind="sm" ar="الجلسة انتهت" en="End session" go={() => { d({ t: 'sessionEnd' }); close() }} /></div>
    {s.supervisor.length ? <div className="card yellow"><b><T ar="تنبيهات المشرف" en="Supervisor alerts" /></b>{s.supervisor.map((x, i) => <T key={i} x={x} />)}</div> : null}</> : null}
    {s.screen === 'hub' && s.sel ? <TxSim close={close} /> : null}
    {s.screen === 'claims' ? <Btn ar="وصلت دفعة قراءات مشبوهة" en="A suspicious batch arrives" go={() => { d({ t: 'fraudBatch' }); close() }} /> : null}
  </Sheet>
}

/** A faint diagonal line on every screen, so any screenshot still says what this is and whose it is. */
const MARK = 'نموذج تجريبي • فكرة وإعداد د/ أحمد محمود العزب • Tammeny prototype'
const WATERMARK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="300"><g transform="rotate(-28 230 150)" text-anchor="middle" direction="rtl" font-family="Tahoma, Segoe UI, Arial, sans-serif" font-size="15" font-weight="700"><text x="230" y="150" fill="#5d6b67">${MARK}</text></g></svg>`)}")`

export default function App() {
  const [s, raw] = useReducer((st: State, a: Action | Action[] | 'leaveStory') => (a === 'leaveStory' ? { ...load(), lang: st.lang, big: st.big } : (Array.isArray(a) ? a : [a]).reduce((x, y) => reduce(x, resolve(y, x)), st)), null, () => { const s = load(), { lang } = fromUrl(location.search); return lang ? { ...s, lang } : s })
  const d = useCallback((a: Action) => raw(a), []), [panel, setPanel] = useState<'sim' | 'menu' | null>(null), shown = useRef(s.screen), from = useRef<State['screen']>('home')

  // Each step replays from a clean start, so "back" always shows the true earlier state.
  const goStep = useCallback((id: string, step: number) => {
    const st = STORIES.find((x) => x.id === id)!
    raw([{ t: 'reset' }, { t: 'story', id, step }, ...st.steps.slice(0, step + 1).flatMap((x) => x.run)])
  }, [])
  // A shared link can open the tour directly, for example ?lang=ar&story=tour
  useEffect(() => { const { story, page } = fromUrl(location.search); if (story) goStep(story, 0); else if (page) raw({ t: 'nav', to: page }) }, [goStep])
  const play = useCallback((id: string) => { from.current = shown.current; goStep(id, 0) }, [goStep]), leave = () => { raw('leaveStory'); raw({ t: 'nav', to: from.current }); from.current = 'home' }, ctx = useMemo(() => ({ s, d, play }), [s, d, play])
  const story = s.story ? STORIES.find((x) => x.id === s.story!.id)! : null, step = s.story?.step ?? 0

  const [auto, setAuto] = useState(false)
  // Presenter mode: the tour moves on by itself, giving each step time to be read aloud.
  useEffect(() => { if (!auto || !story) { if (!story) setAuto(false); return } const last = step === story.steps.length - 1, i = setTimeout(() => (last ? setAuto(false) : goStep(story.id, step + 1)), 9000); return () => clearTimeout(i) }, [auto, story, step, goStep])
  const inStory = useRef(false)
  useEffect(() => { inStory.current = !!s.story; shown.current = s.screen; save(s) }, [s])
  // The patient bar sticks right under this header, whose height changes with the screen.
  const barRef = useRef<HTMLElement>(null)
  useEffect(() => { const el = barRef.current; if (!el) return; const o = new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${el.offsetHeight}px`)); o.observe(el); return () => o.disconnect() }, [])
  // The story bar and the next button sit over the page. Its end leaves as much space as they really take.
  useEffect(() => { const el = document.querySelector<HTMLElement>('.story, .nextbar'); if (!el) return; const o = new ResizeObserver(() => document.documentElement.style.setProperty('--foot', `${Math.ceil(innerHeight - el.getBoundingClientRect().top)}px`)); o.observe(el); return () => o.disconnect() })
  useEffect(() => { document.documentElement.style.fontSize = s.big ? '118%' : '' }, [s.big])
  useEffect(() => { document.documentElement.dir = s.lang === 'en' ? 'ltr' : 'rtl'; document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar' }, [s.lang])
  useEffect(() => { window.scrollTo(0, 0); if (history.state?.screen !== s.screen) history[history.state ? 'pushState' : 'replaceState']({ screen: s.screen }, '') }, [s.screen, s.job, s.group])
  // A step can point at one item in a list.
  useEffect(() => { if (s.see) document.querySelector(`[data-see="${s.see}"]`)?.scrollIntoView({ block: 'center' }) }, [s.see, s.screen])
  // On a phone the part a story step talks about can sit below the fold.
  useEffect(() => { if (s.story) document.querySelector('[data-focus]')?.scrollIntoView({ block: 'start' }) }, [s.story, s.screen])
  useEffect(() => { const f = (e: PopStateEvent) => { if (!e.state?.screen) return; if (inStory.current) raw('leaveStory'); raw({ t: 'nav', to: inStory.current ? 'home' : e.state.screen }) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!s.toast) return; const i = setTimeout(() => raw({ t: 'toast', toast: null }), 5000); return () => clearTimeout(i) }, [s.toast])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanel(null) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  const home = () => (story ? raw('leaveStory') : d({ t: 'nav', to: 'home' })), cap = capNow(s), who = cap && face(s, cap.id), desk = !cap ? l('الدخول', 'Sign in') : cap.pid ? l('خدماتي وملفي', 'My services') : l('مكتبي', 'My desk'), shut = !story && !opens(cap, s.screen)
  // Dates read the page language while they are drawn, so it is set before the page and not after it.
  if (typeof document !== 'undefined') document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar'
  const View = VIEW[s.screen], back = backOf(s), dark = OFFICIAL.includes(s.screen), en = s.lang === 'en', patient = s.job === 'patient' || s.screen === 'me'
  const title = s.screen === 'roles' ? cap ? desk : DOORS.find((x) => x.id === s.door)?.name ?? l('من أنت؟', 'Who are you?') : TITLE[s.screen] ?? APP.platform
  const goBack = () => d({ t: 'nav', to: back! })
  const up: [L, State['screen']] | null = s.screen === 'home' || s.screen === 'roles' || !back || back === 'home' ? null : inRole(s) ? [desk, 'roles'] : BACK[s.screen] === 'about' ? [l('عن المنصة', 'About the platform'), 'about'] : [l('كل الخدمات', 'All services'), 'services']
  const sos = !story && patient && s.whom !== 'street', sim = !story && !shut && hasSim(s)
  return <Ctx.Provider value={ctx}><div className={`app ${story ? 'has-story' : s.next ? 'has-next' : ''}`}>
    <div className="watermark" aria-hidden="true" style={{ backgroundImage: WATERMARK }} />
    <header ref={barRef} className={`bar ${dark ? 'dark' : ''}`}>
      <div className="bar-1">{back && !story ? <button type="button" className="back" aria-label={en ? 'Back' : 'رجوع'} onClick={goBack}><Icon n="back" flip={!en} /></button> : <span className="logo" aria-hidden="true"><Pulse /></span>}
        <h2 className="grow"><T x={title} />{who && s.screen !== 'roles' ? <span className="whoami">{en ? `${who.name.en} · ${who.title.en}` : `${who.name.ar} · ${who.title.ar}`}</span> : null}</h2>
        <button type="button" className="menu-btn lang-btn" lang={en ? 'ar' : 'en'} aria-label={en ? 'العربية: تغيير اللغة' : 'English: change the language'} onClick={() => d({ t: 'lang', lang: en ? 'ar' : 'en' })}><Icon n="globe" size={22} /><span>{en ? 'العربية' : 'English'}</span></button>
        <button type="button" className="menu-btn set-btn" aria-expanded={panel === 'menu'} aria-label={en ? 'Menu' : 'القائمة'} onClick={() => setPanel('menu')}><Icon n="menu" size={22} /><span>{en ? 'Menu' : 'القائمة'}</span></button></div>
      {!story && (up || sos || sim) ? <div className="bar-2">{up ? <p className="crumb"><button type="button" onClick={() => d({ t: 'nav', to: up[1] })}><T x={up[0]} /></button><span aria-hidden="true">›</span><span><T x={title} /></span></p> : null}<span className="grow" />
        {sim ? <button type="button" className="btn sm with" aria-expanded={panel === 'sim'} onClick={() => setPanel('sim')}><Icon n="sim" size={18} /><T ar="المحاكاة" en="Simulation" /></button> : null}
        {sos ? <button type="button" className="sos" onClick={() => { d({ t: 'whom', whom: 'street' }); d({ t: 'nav', to: 'me' }) }}><Icon n="sos" size={20} /><T ar="طوارئ" en="Emergency" /></button> : null}</div> : null}
    </header>
    {PROFILE !== 'main' ? <div className="proto"><T ar="بلد توضيحي مؤلف" en="Invented sample country" /> <button type="button" className="back-main" onClick={() => openProfile('main')}><T ar="العودة إلى الملف الأساسي" en="Back to the main profile" /></button></div> : null}
    {dark ? <div className="proto"><T x={l('نموذج مقترح، وليس نظامًا رسميًا · بيانات توضيحية', 'Proposed prototype, not an official system · illustrative data')} /></div> : null}
    <main className="wrap" key={s.screen}>{s.screen === 'home' ? <Home /> : shut ? <Closed /> : <>{story ? null : <LawTag ids={BY_SCREEN[s.screen]} />}<View /></>}{s.screen === 'home' || shut ? null : <Suggest key={s.screen} />}
      <footer className="author"><span>فكرة وإعداد: <b>{AUTHOR.name.ar}</b></span><span lang="en" className="ltr">Concept and design: <b>{AUTHOR.name.en}</b></span><Contact /><span className="ltr">© {AUTHOR.year}</span></footer></main>
    <NextBar /><PassBar />
    {s.toast && !story ? <button type="button" className={`toast ${s.toast.tone}`} role="status" onClick={() => d({ t: 'toast', toast: null })}><T x={s.toast.text} /></button> : null}
    {story ? <div className="story"><div><div className="row between small"><b><T x={story.title} /></b><span className="ltr">{step + 1} / {story.steps.length}</span></div><p><T x={story.steps[step].cap} /></p>
      <div className="row"><Btn kind="sm fill" ar={step === story.steps.length - 1 ? 'النهاية' : 'التالي'} en={step === story.steps.length - 1 ? 'Finish' : 'Next'} go={() => (step === story.steps.length - 1 ? leave() : goStep(story.id, step + 1))} /><Btn kind="sm" ar="السابق" en="Back" disabled={!step} go={() => goStep(story.id, step - 1)} /><Btn kind="sm" x={auto ? l('أوقف التشغيل التلقائي', 'Stop auto-play') : l('تشغيل تلقائي', 'Auto-play')} pressed={auto} go={() => setAuto(!auto)} /><Btn kind="sm" ar="خروج" en="Exit" go={leave} /></div></div></div> : null}
    {story ? null : <nav className={`tabs ${dark ? 'dark' : ''}`} aria-label={en ? 'Main' : 'التنقل'}>
      <button type="button" aria-current={s.screen === 'home' ? 'page' : undefined} onClick={home}><Icon n="home" /><T ar="الرئيسية" en="Home" /></button>
      <button type="button" aria-current={s.screen === 'roles' ? 'page' : undefined} onClick={() => d({ t: 'nav', to: 'roles' })}><Icon n="role" /><T x={desk} /></button>
      <button type="button" aria-current={s.screen === 'services' ? 'page' : undefined} onClick={() => d({ t: 'nav', to: 'services' })}><Icon n="services" /><T ar="كل الخدمات" en="All services" /></button>
    </nav>}
    {panel === 'menu' ? <Settings close={() => setPanel(null)} /> : panel === 'sim' ? <Presenter close={() => setPanel(null)} /> : null}
  </div></Ctx.Provider>
}
