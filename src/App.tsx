import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, type JSX } from 'react'
import { APP, AUTHOR, RULES } from './config'
import { reduce } from './engine'
import { openProfile } from './screensRollout'
import { l, type L } from './rules'
import { Built, Suggest } from './screensBuilt'
import { Closed, DOORS, NextBar, PassBar, Roles } from './screensRoles'
import { opens } from './access'
import { SAME_PAGE, tabsOf } from './groups'
import { PageWork } from './screensPageWork'
import { Tabs } from './screensHospital'
import { capNow, face } from './accounts'
import { Home, Services, Stories } from './screensHome'
import { Acting, hasPeople, hasSim, TxSim, VISIT } from './picks'
import { inRole } from './profile/main/roles'
import { Icon } from './Icon'
import { AlertBar, AlertCount, chime } from './AlertBar'
import { clearFiles } from './files'
import { type Action, type Lang, type Screen, type Sim, type State } from './state'
import { adopt, isSave, load, save } from './storage'
import { resolve, STORIES } from './profile/sample/stories'
import { fromUrl } from './link'
import { realPage } from './realPage'
import { filmOf } from './profile/sample/films'
import { dep } from './org'
import { LawTag, Legal } from './screensLegal'
import { BY_SCREEN } from './legal'
import { PROFILE } from './profile/id'
import { BACK, backOf, Btn, Contact, Ctx, Dialog, NOW, Pulse, T, useApp } from './ui'
import { U } from './profile/main/units'
import { VILLAGE } from './profile/main/places'
import { taskOf } from './firstTask'

const TITLE: Partial<Record<Screen, L>> = {
  work: l('عملي', 'My work'), affairs: l('شئوني الوظيفية', 'My job affairs'), bodies: l('الهيئات والجهات', 'Health bodies'), sites: l('سجل المنشآت', 'Facility register'), find: l('تحقق قبل أن تذهب', 'Check before you go'), pracs: l('السجل المهني', 'Professional register'), track: l('تتبع الدواء والأجهزة', 'Medicine and device tracking'), payer: l('من يدفع', 'Who pays'), now: l('صحة {country} الآن', '{country}’s health now'), liab: l('المسئولية الطبية', 'Medical liability'), amb: l('الإسعاف', 'Ambulance'),
  login: l('دخول الرائدة', 'Visitor sign-in'), visits: l('الزيارات المنزلية', 'Home visits'), verify: l('التحقق', 'Verification'), reading: l('القياس والنتيجة', 'Reading and result'), doctor: l('المتابعة عن بعد', 'Remote follow-up'),
  family: l('القياس بجهاز الأسرة', 'Family device readings'), sms: l('الرسائل والمكالمات', 'Messages and calls'), unit: l('تجهيز الأدوية والمستلزمات', 'Medicines and supplies'), claims: l('مطالبات الزيارات', 'Home visit claims'), physio: l('العلاج الطبيعي', 'Physiotherapy'), file: l('ملف المريض', 'Patient file'), log: l('السجل المختوم', 'Sealed log'), audit: dep(U.audit), questions: l('أسئلة المسئولين', "Officials' questions"), ministry: l('أولويات التدخل', 'Where to act'), letters: l('البريد', 'Mail'),
  study: l('بحث على بيانات المنصة', 'Research on platform data'), checks: l('فحوص المراجعة', 'Audit checks'), reports: l('التقارير والإحصائيات', 'Reports and statistics'), dash: l('لوحة القيادة', 'Leadership dashboard'), openings: l('الفتح الطارئ للملفات', 'Emergency openings'), hospital: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), me: l('ملفي وخدماتي', 'My record and services'), hub: l('المعاملات', 'Requests'), controls: l('اختبر الضوابط', 'Test the controls'), about: l('عن المنصة', 'About the platform'), staff: l('القوى العاملة والتكليف', 'Workforce and placement'), views: l('أرقام كل طرف', 'Figures for each party'), overview: l('لوحة عامة', 'Overview'), connect: l('من يتصل بمن؟', 'Who connects with whom?'), tourism: l('السياحة العلاجية', 'Medical tourism'), flows: l('سير العمل لكل إدارة', 'Each department’s workflow'), healthmap: l('الخريطة الصحية', 'Health map'), kpis: l('مؤشرات الأداء', 'Performance indicators'), checkdoc: l('التحقق من وثيقة', 'Check a document'), before: l('قبل وبعد', 'Before and after'), pilot: l('تجربة 90 يومًا', 'A 90-day pilot'), master: l('البيانات الأساسية', 'Master data'), security: l('أمن البيانات', 'Data security'),
}
Object.assign(TITLE, { brief: l('الموجز التنفيذي', 'Executive brief'), published: l('ما ننشره للناس', 'What we publish'), rollout: l('خطة التطبيق', 'Implementation plan'), cover: l('التغطية والمطالبات', 'Cover and claims'), rx: l('الروشتات', 'Prescriptions'), review: l('مراجعة الروشتات', 'Prescription review'), refer: l('الإحالات', 'Referrals'), samples: l('العينات', 'Samples'), hr: dep(U.staff), between: l('الجهات والعلاقات', 'Bodies and relations'), plan: l('الخطة والتمويل', 'Plan and funding'), built: l('كيف بُنيت المنصة', 'How the platform is built'), services: l('كل الخدمات', 'All services'), stories: l('القصص', 'Stories'), tree: l('هيكل {ministry}', '{ministry.a} structure'), 'svc-claims': l('التغطية والمطالبات', 'Cover and claims'), legal: l('الأساس القانوني', 'Legal basis'), 'svc-supply': l('الإمداد والتموين', 'Supply chain'), stock: l('رصيد المخازن والأجهزة', 'Stock and devices'), money: l('أين ذهب المال؟', 'Where did the money go?') } satisfies Partial<Record<Screen, L>>)
/** Pages arrive when they are first opened, so the first screen stays light. The rest follow quietly, for offline use. */
const PARTS = {
  Physio: () => import('./Physio'),
  About: () => import('./screensAbout'),
  Work: () => import('./screensWork'), Affairs: () => import('./screensAffairs'), Bodies: () => import('./screensBodies'), Sites: () => import('./screensSites'), Prac: () => import('./screensPrac'), Track: () => import('./screensTrack'), Payer: () => import('./screensPayer'), Rights: () => import('./screensRights'), Now: () => import('./screensNow'),
  Brief: () => import('./screensBrief'),
  Care: () => import('./screensCare'),
  Care2: () => import('./screensCare2'),
  Dash: () => import('./screensDash'),
  Clinical: () => import('./screensClinical'),
  Emr: () => import('./screensEmr'),
  Extra: () => import('./screensExtra'),
  File: () => import('./screensFile'),
  Flows: () => import('./screensFlows'),
  Gov: () => import('./screensGov'),
  Hr: () => import('./screensHr'),
  Hub: () => import('./screensHub'),
  Kpi: () => import('./screensKpi'),
  Mail: () => import('./screensMail'),
  Map: () => import('./screensMap'),
  Master: () => import('./screensMaster'),
  Me: () => import('./screensMe'),
  Money: () => import('./screensMoney'),
  Net: () => import('./screensNet'),
  Plan: () => import('./screensPlan'),
  Study: () => import('./screensStudy'),
  Checks: () => import('./screensChecks'),
  Reports: () => import('./screensReports'),
  Rollout: () => import('./screensRollout'),
  Security: () => import('./screensSecurity'),
  Tour: () => import('./screensTour'),
  Tree: () => import('./screensTree'),
}
const warm: (() => Promise<unknown>)[] = []
export const loadParts = async () => { for (const f of warm) await f() }
type Page = () => JSX.Element | null
/** A page that has already arrived opens at once. Which one is used is settled when it opens, so it never restarts midway. */
function part<M>(from: () => Promise<M>, pick: (m: M) => Page): Page {
  let ready: Page | null = null
  const get = () => from().then((m) => ({ default: (ready = pick(m)) })), Late = lazy(get)
  warm.push(get)
  return function Part() { const [Now] = useState<Page | typeof Late>(() => ready ?? Late); return <Now /> }
}
const BodiesPage = part(PARTS.Bodies, (m) => m.Bodies)
const PracsPage = part(PARTS.Prac, (m) => m.Pracs)
const NowPage = part(PARTS.Now, (m) => m.NowBoard)
const LiabPage = part(PARTS.Rights, (m) => m.Liability)
const AmbPage = part(PARTS.Rights, (m) => m.Ambulance)
const PayerPage = part(PARTS.Payer, (m) => m.Payer)
const TrackPage = part(PARTS.Track, (m) => m.Track)
const SitesPage = part(PARTS.Sites, (m) => m.Sites), FindPage = part(PARTS.Sites, (m) => m.Find)
const PhysioPage = part(PARTS.Physio, (m) => m.Physio)
const FullLogPage = part(PARTS.File, (m) => m.FullLog)
const PatientFilePage = part(PARTS.File, (m) => m.PatientFile)
const DoctorPage = part(PARTS.Care, (m) => m.Doctor)
const FamilyPage = part(PARTS.Care, (m) => m.Family)
const LoginPage = part(PARTS.Care, (m) => m.Login)
const MeasurePage = part(PARTS.Care, (m) => m.Measure)
const WorkPage = part(PARTS.Work, (m) => m.WorkScreen)
const AffairsPage = part(PARTS.Affairs, (m) => m.Affairs)
const SmsPage = part(PARTS.Care, (m) => m.Sms)
const VerifyPage = part(PARTS.Care, (m) => m.Verify)
const VisitsPage = part(PARTS.Care, (m) => m.Visits)
const CoverScreenPage = part(PARTS.Care2, (m) => m.CoverScreen)
const ReferScreenPage = part(PARTS.Care2, (m) => m.ReferScreen)
const RxScreenPage = part(PARTS.Care2, (m) => m.RxScreen)
const DashPage = part(PARTS.Dash, (m) => m.Dashboard)
const ReviewPage = part(PARTS.Clinical, (m) => m.ReviewScreen)
const SamplesScreenPage = part(PARTS.Care2, (m) => m.SamplesScreen)
const EmrPage = part(PARTS.Emr, (m) => m.Emr)
const OpeningsPage = part(PARTS.Emr, (m) => m.Openings)
const HrPage = part(PARTS.Hr, (m) => m.Hr)
const MePage = part(PARTS.Me, (m) => m.Me)
const BetweenPage = part(PARTS.Net, (m) => m.Between)
const PlanPage = part(PARTS.Plan, (m) => m.Plan)
const BriefPage = part(PARTS.Brief, (m) => m.Brief)
const PublishedPage = part(PARTS.Brief, (m) => m.Published)
const AboutPage = part(PARTS.About, (m) => m.About)
const ControlsPage = part(PARTS.Hub, (m) => m.Controls)
const HubPage = part(PARTS.Hub, (m) => m.Hub)
const StaffPage = part(PARTS.Hub, (m) => m.Staff)
const ViewsPage = part(PARTS.Hub, (m) => m.Views)
const AuditPage = part(PARTS.Gov, (m) => m.Audit)
const ClaimsPage = part(PARTS.Gov, (m) => m.Claims)
const FinalePage = part(PARTS.Gov, (m) => m.Finale)
const MinistryPage = part(PARTS.Gov, (m) => m.Ministry)
const QuestionsPage = part(PARTS.Gov, (m) => m.Questions)
const UnitPage = part(PARTS.Gov, (m) => m.Unit)
const LettersPage = part(PARTS.Mail, (m) => m.Letters)
const FlowsPage = part(PARTS.Flows, (m) => m.Flows)
const StudyPage = part(PARTS.Study, (m) => m.StudyScreen)
const ChecksPage = part(PARTS.Checks, (m) => m.Checks)
const ReportsPage = part(PARTS.Reports, (m) => m.Reports)
const KpisPage = part(PARTS.Kpi, (m) => m.Kpis)
const BeforeAfterPage = part(PARTS.Extra, (m) => m.BeforeAfter)
const CheckDocPage = part(PARTS.Extra, (m) => m.CheckDoc)
const PilotPage = part(PARTS.Extra, (m) => m.Pilot)
const HealthMapPage = part(PARTS.Map, (m) => m.HealthMap)
const MasterPage = part(PARTS.Master, (m) => m.Master)
const TreePage = part(PARTS.Tree, (m) => m.Tree)
const RolloutPage = part(PARTS.Rollout, (m) => m.Rollout)
const MoneyScreenPage = part(PARTS.Money, (m) => m.MoneyScreen)
const StockScreenPage = part(PARTS.Money, (m) => m.StockScreen)
const SecurityPage = part(PARTS.Security, (m) => m.Security)
const ConnectPage = part(PARTS.Tour, (m) => m.Connect)
const OverviewPage = part(PARTS.Tour, (m) => m.Overview)
const TourismPage = part(PARTS.Tour, (m) => m.Tourism)
export const VIEW: Record<Screen, () => JSX.Element | null> = {
  home: () => null, study: StudyPage, work: WorkPage, affairs: AffairsPage, bodies: BodiesPage, sites: SitesPage, find: FindPage, pracs: PracsPage, track: TrackPage, payer: PayerPage, now: NowPage, liab: LiabPage, amb: AmbPage, brief: BriefPage, dash: DashPage, reports: ReportsPage, checks: ChecksPage, published: PublishedPage, rollout: RolloutPage, roles: Roles, login: LoginPage, visits: VisitsPage, verify: VerifyPage, reading: MeasurePage, doctor: DoctorPage, family: FamilyPage, sms: SmsPage, unit: UnitPage, claims: ClaimsPage, ministry: MinistryPage, finale: FinalePage, letters: LettersPage, audit: AuditPage, questions: QuestionsPage, physio: PhysioPage, file: PatientFilePage, log: FullLogPage, hospital: EmrPage, openings: OpeningsPage, me: MePage, hub: HubPage, controls: ControlsPage, about: AboutPage, staff: StaffPage, views: ViewsPage, overview: OverviewPage, connect: ConnectPage, tourism: TourismPage, flows: FlowsPage, healthmap: HealthMapPage, kpis: KpisPage, checkdoc: CheckDocPage, before: BeforeAfterPage, pilot: PilotPage, master: MasterPage, security: SecurityPage, cover: CoverScreenPage, rx: RxScreenPage, review: ReviewPage, refer: ReferScreenPage, samples: SamplesScreenPage, hr: HrPage, between: BetweenPage, plan: PlanPage, built: Built, services: Services, stories: Stories, tree: TreePage, legal: Legal,
  'svc-rx': RxScreenPage, 'svc-claims': CoverScreenPage, 'svc-supply': StockScreenPage, stock: StockScreenPage, money: MoneyScreenPage, 'svc-hospital': EmrPage, 'svc-map': HealthMapPage,
}
const OFFICIAL: Screen[] = ['brief', 'dash', 'published', 'rollout', 'ministry', 'claims', 'unit', 'doctor', 'letters', 'audit', 'questions', 'log', 'hospital', 'openings', 'hub', 'controls', 'staff', 'views', 'overview', 'connect', 'flows', 'healthmap', 'kpis', 'reports', 'checks', 'study', 'checkdoc', 'before', 'pilot', 'master', 'security', 'cover', 'rx', 'review', 'refer', 'samples', 'hr', 'between', 'plan', 'built', 'tree', 'legal', 'stock', 'money']

/** Name and post, once when the post is already in the name. */
const post = (w: { name: L; title: L }, k: 'ar' | 'en') => (w.name[k].includes(w.title[k]) ? w.name[k] : `${w.name[k]} · ${w.title[k]}`)
/** Language and text size, and a clean start. */
function Settings({ close, sim }: { close: () => void; sim?: () => void }) {
  const { s, d } = useApp(), [sure, setSure] = useState(false)
  return <Sheet title={l('القائمة', 'Menu')} close={close}>
    {taskOf(s, NOW) ? <button type="button" className="btn with" onClick={() => { d({ t: 'try', on: true }); close() }}><Icon n="play" size={18} /><T ar="جرّب هذا" en="Try this" /></button> : null}
    {sim ? <button type="button" className="btn with" onClick={sim}><Icon n="sim" size={18} /><T ar="المحاكاة: جرّب ما يحدث" en="Simulation: try what happens" /></button> : null}
    <div className="stack"><b><T ar="اللغة" en="Language" /></b><div className="row" role="group" aria-label="Language">{([['ar', 'العربية'], ['en', 'English'], ['both', 'العربية + English']] as [Lang, string][]).map(([k, n]) => <Btn key={k} kind="sm" x={l(n, n)} pressed={s.lang === k} go={() => d({ t: 'lang', lang: k })} />)}</div></div>
    <div className="stack"><b><T ar="حجم الخط" en="Text size" /></b><div className="row"><Btn kind="sm" ar="عادي" en="Normal" pressed={!s.big} go={() => d({ t: 'big', on: false })} /><Btn kind="sm" ar="كبير" en="Large" pressed={!!s.big} go={() => d({ t: 'big', on: true })} /></div></div>
    <div className="stack"><b><T ar="صوت التنبيه" en="Alert sound" /></b><div className="row"><Btn kind="sm" ar="مغلق" en="Off" pressed={!s.sound} go={() => d({ t: 'sound', on: false })} /><Btn kind="sm" ar="مفتوح" en="On" pressed={s.sound} go={() => { d({ t: 'sound', on: true }); chime() }} /></div></div>
    <div className="stack"><b><T ar="بيانات التجربة" en="Demo data" /></b>{sure ? <><p className="small"><T ar="سيُمسح كل ما سجلته هنا، ولا يمكن استرجاعه." en="Everything you recorded here will be erased for good." /></p><div className="row"><Btn kind="sm red" ar="نعم، امسح" en="Yes, erase" go={() => { void clearFiles(); d({ t: 'reset' }); close() }} /><Btn kind="sm" ar="لا" en="No" go={() => setSure(false)} /></div></> : <div><Btn kind="sm red" ar="امسحها وابدأ من جديد" en="Clear it and start over" go={() => setSure(true)} /></div>}</div>
  </Sheet>
}
/** What happens to anything typed or shown to the camera. */
function Privacy({ close }: { close: () => void }) {
  const { d } = useApp()
  return <Sheet title={l('الخصوصية', 'Privacy')} close={close}><ul className="stack">{PRIVACY.map((x) => <li key={x.en}><T x={x} /></li>)}</ul>
    <div className="row"><Btn kind="sm red" ar="امسحها وابدأ من جديد" en="Clear it and start over" go={() => { void clearFiles(); d({ t: 'reset' }); close() }} /></div><Contact /></Sheet>
}
const PRIVACY: L[] = [
  l('النموذج للتجربة. لا تُدخل أسماء أو بيانات حقيقية.', 'This is a demo. Do not enter real names or data.'),
  l('ما تكتبه وما ترفقه يُحفظ في متصفحك فقط، ولا يصل إلينا.', 'What you type or attach stays in your browser only.'),
  l('تعمل الكاميرا على جهازك فقط. لا تُحفظ الصور ولا تُرسل.', 'The camera runs on your device. No image is saved or sent.'),
  l('يُستخدم موقعك إن طلبت ذلك، ولا تُحفظ إحداثياته.', 'Your location is used only on request. Coordinates are not kept.'),
  l('الموقع مستضاف على GitHub، وقد تسجل عنوان الإنترنت للزائر.', 'The site is hosted on GitHub, which may log visitors’ IP addresses.'),
  l('يمكنك مسح كل بيانات التجربة في أي وقت.', 'You can erase all demo data at any time.'),
]
const Sheet = Dialog

function Presenter({ close }: { close: () => void }) {
  const { s, d } = useApp(), [gps, setGps] = useState<L | null>(null), visit = VISIT.includes(s.screen)
  const opt = <K extends keyof Sim>(k: K, title: L, xs: [Sim[K], L][]) => <div className="stack"><b><T x={title} /></b><div className="row">{xs.map(([v, n]) => <Btn key={String(v)} kind="sm" x={n} pressed={s.sim[k] === v} go={() => d({ t: 'sim', patch: { [k]: v } as Partial<Sim> })} />)}</div></div>
  const realGps = () => {
    setGps(l('جارٍ تحديد الموقع...', 'Locating...'))
    if (!navigator.geolocation) { setGps(l('هذا الجهاز لا يدعم تحديد الموقع (GPS)', 'This device cannot find its location (GPS)')); return }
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
    {opt('reading', l('القراءة القادمة', 'Next reading'), [['green', l('خضراء', 'Green')], ['yellow', l('صفراء', 'Yellow')], ['red', l('حمراء', 'Red')], ['sugar', l('سكر منخفض', 'Low sugar')]])}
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

/** The copy of the site inside the film's phone never saves anything. */
const FRAMED = typeof window !== 'undefined' && window !== window.parent && new URLSearchParams(location.search).get('frame') === '1'
const LateFilm = lazy(() => import('./Film')), LatePhone = lazy(() => import('./Film').then((m) => ({ default: m.FilmPhone })))
/** The state last taken from another tab. It is already saved, so it is not saved again. */
let synced: State | null = null
/** Refreshing ends the demo sign-in. A page that needs no account opens again; for any other, the reason is said. */
function start(): State {
  const s = load(), { lang, story, page } = fromUrl(location.search), at = location.hash.slice(2) as Screen, y = lang ? { ...s, lang } : s
  if (story || page || at === 'home' || !(at in VIEW)) return y
  return opens(null, at) ? { ...y, screen: at } : { ...y, toast: { id: s.seq + 1, tone: 'info', text: l('انتهى الدخول عند تحديث الصفحة. بياناتك محفوظة، فادخل من جديد.', 'Refreshing signed you out. Your data is saved, so sign in again.') } }
}
export default function App() {
  const [s, raw] = useReducer((st: State, a: Action | Action[] | 'leaveStory' | 'sync' | { back: State }) => (a === 'sync' ? (synced = adopt(st)) : typeof a === 'object' && 'back' in a ? { ...a.back, lang: st.lang, big: st.big, toast: null } : a === 'leaveStory' ? { ...load(), lang: st.lang, big: st.big } : (Array.isArray(a) ? a : [a]).reduce((x, y) => reduce(x, resolve(y, x)), st)), null, start)
  const d = useCallback((a: Action) => raw(a), []), [panel, setPanel] = useState<'sim' | 'menu' | 'privacy' | null>(null), shown = useRef(s.screen), from = useRef<State['screen']>('home'), kept = useRef<{ s: State; y: number } | null>(null), now = useRef(s), [phone, setPhone] = useState<string | null>(null)

  // Each step replays from a clean start, so "back" always shows the true earlier state.
  const goStep = useCallback((id: string, step: number) => {
    const st = STORIES.find((x) => x.id === id) ?? filmOf(id)!
    raw([{ t: 'reset' }, { t: 'story', id, step }, ...st.steps.slice(0, step + 1).flatMap((x) => x.run)])
  }, [])
  // A film keeps the visitor's page as it was, and starts any scene from a clean copy.
  const film = filmOf(s.story?.id), filmAt = useCallback((id: string, i: number) => raw([{ t: 'reset' }, { t: 'story', id, step: i }, ...filmOf(id)!.steps.slice(0, i).flatMap((x) => x.run)]), [])
  const openFilm = useCallback((id: string) => { if (!FRAMED && innerWidth >= 700) { setPhone(id); return } if (!kept.current) kept.current = { s: now.current, y: scrollY }; filmAt(id, 0) }, [filmAt])
  // A shared link can open the tour directly, for example ?lang=ar&story=tour
  useEffect(() => { const { story, page } = fromUrl(location.search); if (filmOf(story)) openFilm(story!); else if (story) goStep(story, 0); else if (page) raw({ t: 'nav', to: page }) }, [goStep, openFilm])
  const play = useCallback((id: string) => { if (filmOf(id)) { openFilm(id); return } from.current = shown.current; goStep(id, 0) }, [goStep, openFilm]), leave = () => { raw('leaveStory'); raw({ t: 'nav', to: from.current }); from.current = 'home' },
    /** The end of a story opens its page for real: the same person, on the visitor's own data. */
    openReal = ({ id, to }: NonNullable<ReturnType<typeof realPage>>) => { from.current = 'home'; raw('leaveStory'); raw(id ? { t: 'sign', id } : { t: 'signOut' }); raw({ t: 'nav', to }) }, ctx = useMemo(() => ({ s, d, play }), [s, d, play])
  /** Closing a film brings the page back. Trying it opens the real thing. */
  const filmEnd = useCallback((how: 'close' | 'try' | 'other', id: string) => {
    if (FRAMED) { parent.postMessage({ film: how }, '*'); return }
    const other = filmOf(id)!.other
    if (how === 'other') { if (phone) setPhone(other); else filmAt(other, 0); return }
    setPhone(null); const k = kept.current; kept.current = null
    if (k) raw({ back: k.s })
    if (how === 'close') { if (k) setTimeout(() => scrollTo(0, k.y), 60); return }
    raw(id === 'tour' ? [{ t: 'sign', id: 'pt:p1' }, { t: 'door5' }] : [{ t: 'signOut' }, { t: 'door', door: 'give' }])
    if (id === 'tour') setTimeout(() => document.querySelector('[data-say]')?.scrollIntoView({ block: 'center' }), 200)
  }, [filmAt, phone])
  const story = s.story && !film ? STORIES.find((x) => x.id === s.story!.id)! : null, step = s.story?.step ?? 0, real = useMemo(() => (story && step === story.steps.length - 1 ? realPage(story, s.lang) : null), [story, step, s.lang])

  const [auto, setAuto] = useState(false)
  // Presenter mode: the tour moves on by itself, giving each step time to be read aloud.
  useEffect(() => { if (!auto || !story) { if (!story) setAuto(false); return } const last = step === story.steps.length - 1, i = setTimeout(() => (last ? setAuto(false) : goStep(story.id, step + 1)), 9000); return () => clearTimeout(i) }, [auto, story, step, goStep])
  const inStory = useRef(false)
  useEffect(() => { inStory.current = !!s.story; shown.current = s.screen; now.current = s; if (!FRAMED && s !== synced && !save(s)) raw('sync') }, [s])
  // Another tab saved: show its records here, so neither tab writes over the other.
  useEffect(() => { const f = (e: StorageEvent) => { if (isSave(e.key) && !inStory.current) raw('sync') }; addEventListener('storage', f); return () => removeEventListener('storage', f) }, [])
  // The patient bar sticks right under this header, whose height changes with the screen.
  const barRef = useRef<HTMLElement>(null)
  useEffect(() => { const el = barRef.current; if (!el) return; const o = new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${el.offsetHeight}px`)); o.observe(el); return () => o.disconnect() }, [])
  // The story bar and the next button sit over the page. Its end leaves as much space as they really take.
  useEffect(() => { const el = document.querySelector<HTMLElement>('.story, .nextbar'); if (!el) return; const o = new ResizeObserver(() => document.documentElement.style.setProperty('--foot', `${Math.ceil(innerHeight - el.getBoundingClientRect().top)}px`)); o.observe(el); return () => o.disconnect() })
  useEffect(() => { document.documentElement.style.fontSize = s.big ? '118%' : '' }, [s.big])
  useEffect(() => { document.documentElement.dir = s.lang === 'en' ? 'ltr' : 'rtl'; document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar' }, [s.lang])
  useEffect(() => { window.scrollTo(0, 0); if (history.state?.screen !== s.screen) history[history.state && !film ? 'pushState' : 'replaceState']({ screen: s.screen }, '', `#/${s.screen}`) }, [s.screen, s.job, s.group]) // eslint-disable-line react-hooks/exhaustive-deps
  // A new page starts at its heading, for the keyboard and for screen readers.
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } const h = document.querySelector<HTMLElement>(s.screen === 'home' ? '.wrap h1' : '.bar-title'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } }, [s.screen])
  // A step can point at one item in a list.
  useEffect(() => { if (s.see) document.querySelector(`[data-see="${s.see}"]`)?.scrollIntoView({ block: 'center' }) }, [s.see, s.screen])
  // On a phone the part a story step talks about can sit below the fold.
  useEffect(() => { if (s.story && !film) document.querySelector('[data-focus]')?.scrollIntoView({ block: 'start' }) }, [s.story, s.screen, film])
  useEffect(() => { const f = (e: PopStateEvent) => { if (!e.state?.screen) return; if (kept.current) { raw({ back: kept.current.s }); kept.current = null; return } if (inStory.current) raw('leaveStory'); raw({ t: 'nav', to: inStory.current ? 'home' : e.state.screen }) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!s.toast || s.toast.tone === 'red' || s.toast.tone === 'yellow') return; const i = setTimeout(() => raw({ t: 'toast', toast: null }), 5000); return () => clearTimeout(i) }, [s.toast])

  const home = () => (story ? raw('leaveStory') : d({ t: 'nav', to: 'home' })), cap = capNow(s), who = cap && face(s, cap.id), desk = !cap ? l('الدخول', 'Sign in') : cap.pid ? l('خدماتي وملفي', 'My services') : l('مكتبي', 'My desk'), shut = !s.story && !opens(cap, s.screen)
  // Dates read the page language while they are drawn, so it is set before the page and not after it.
  if (typeof document !== 'undefined') document.documentElement.lang = s.lang === 'en' ? 'en' : 'ar'
  const group = shut ? [] : tabsOf(cap, s.screen), View = VIEW[s.screen], back = backOf(s), dark = OFFICIAL.includes(s.screen), en = s.lang === 'en', patient = s.job === 'patient' || s.screen === 'me'
  const title = s.screen === 'roles' ? cap ? desk : DOORS.find((x) => x.id === s.door)?.name ?? l('من أنت؟', 'Who are you?') : TITLE[group[0]?.[0] ?? SAME_PAGE[s.screen] ?? s.screen] ?? APP.platform
  const Bar = s.screen === 'home' ? 'p' : 'h1', name = `${en ? title.en : title.ar} · ${en ? APP.platform.en : APP.platform.ar}`
  useEffect(() => { document.title = s.screen === 'home' ? (en ? APP.platform.en : APP.platform.ar) : name }, [name, s.screen, en])
  const goBack = () => d({ t: 'nav', to: back! })
  const up: [L, State['screen']] | null = s.screen === 'home' || s.screen === 'roles' || !back || back === 'home' ? null : inRole(s) ? [desk, 'roles'] : BACK[s.screen] === 'about' ? [l('عن المنصة', 'About the platform'), 'about'] : [l('كل الخدمات', 'All services'), 'services']
  const sos = !story && patient && s.whom !== 'street', sim = !story && !shut && hasSim(s)
  // Warnings stay until they are read. Good news leaves by itself.
  const note = s.toast && !story ? <button type="button" className={`toast ${s.toast.tone} ${['red', 'yellow'].includes(s.toast.tone) ? 'stay' : ''}`} onClick={() => d({ t: 'toast', toast: null })}><T x={s.toast.text} /></button> : null
  return <Ctx.Provider value={ctx}><div className={`app ${film ? 'filming' : story ? 'has-story' : s.next ? 'has-next' : ''}`}>
    <div className="watermark" aria-hidden="true" style={{ backgroundImage: WATERMARK }} />
    <header ref={barRef} className={`bar ${dark ? 'dark' : ''}`}>
      <div className="bar-1">{back && !story ? <button type="button" className="back" aria-label={en ? 'Back' : 'رجوع'} onClick={goBack}><Icon n="back" flip={!en} /></button> : <span className="logo" aria-hidden="true"><Pulse /></span>}
        <Bar className="grow bar-title"><T x={title} />{who && s.screen !== 'roles' ? <span className="whoami">{post(who, en ? 'en' : 'ar')}</span> : null}</Bar>
        <button type="button" className="menu-btn lang-btn" lang={en ? 'ar' : 'en'} aria-label={en ? 'العربية: تغيير اللغة' : 'English: change the language'} onClick={() => d({ t: 'lang', lang: en ? 'ar' : 'en' })}><Icon n="globe" size={22} /><span>{en ? 'العربية' : 'English'}</span></button>
        <button type="button" className="menu-btn set-btn" aria-expanded={panel === 'menu'} aria-label={en ? 'Menu' : 'القائمة'} onClick={() => setPanel('menu')}><Icon n="menu" size={22} /><span>{en ? 'Menu' : 'القائمة'}</span></button></div>
      {!story && (up || sos) ? <div className={`bar-2 ${sos ? '' : 'wide-only'}`}>{up ? <p className="crumb"><button type="button" onClick={() => d({ t: 'nav', to: up[1] })}><T x={up[0]} /></button><span aria-hidden="true">›</span><span><T x={title} /></span></p> : null}<span className="grow" />
        {sos ? <button type="button" className="sos" onClick={() => { d({ t: 'whom', whom: 'street' }); d({ t: 'nav', to: 'me' }) }}><Icon n="sos" size={20} /><T ar="طوارئ" en="Emergency" /></button> : null}</div> : null}
      {s.screen === 'home' ? null : <AlertBar />}
    </header>
    {PROFILE !== 'main' ? <div className="proto"><T ar="بلد توضيحي مؤلف" en="Invented sample country" /> <button type="button" className="back-main" onClick={() => openProfile('main')}><T ar="العودة إلى الملف الأساسي" en="Back to the main profile" /></button></div> : null}
    {dark ? <div className="proto"><T x={l('نموذج مقترح، وليس نظامًا رسميًا · بيانات توضيحية', 'Proposed prototype, not an official system · illustrative data')} /></div> : null}
    <main className="wrap" key={s.screen}>{s.screen === 'home' ? <Home /> : shut ? <Closed /> : <>{story ? null : <LawTag ids={BY_SCREEN[s.screen]} />}<Suspense fallback={<p className="muted" role="status"><T ar="جارٍ فتح الصفحة" en="Opening the page" /></p>}>{group.length && !story ? <Tabs<Screen> xs={group} at={s.screen} go={(to) => d({ t: 'nav', to })} /> : null}<View /><PageWork /></Suspense></>}{s.screen === 'home' || shut ? null : <Suggest key={s.screen} />}
      <footer className="author"><span>فكرة وإعداد: <b>{AUTHOR.name.ar}</b></span><span lang="en" className="ltr">Concept and design: <b>{AUTHOR.name.en}</b></span><Contact /><button type="button" className="linkbtn" onClick={() => setPanel('privacy')}><T ar="الخصوصية" en="Privacy" /></button><span className="ltr">© {AUTHOR.year}</span></footer></main>
    {film ? null : <><NextBar /><PassBar /></>}
    <div className="toasts" role="alert">{s.toast?.tone === 'red' ? note : null}</div><div className="toasts" role="status">{s.toast && s.toast.tone !== 'red' ? note : null}</div>
    {story ? <div className="story"><div><div className="row between small"><b><T x={story.title} /></b><span className="ltr">{step + 1} / {story.steps.length}</span></div><p><T x={story.steps[step].cap} /></p>
      <div className="row"><Btn kind="sm fill" ar={step === story.steps.length - 1 ? 'النهاية' : 'التالي'} en={step === story.steps.length - 1 ? 'Finish' : 'Next'} go={() => (step === story.steps.length - 1 ? leave() : goStep(story.id, step + 1))} />{real ? <Btn kind="sm" ar="افتح الخدمة" en="Open the service" go={() => openReal(real)} /> : null}<Btn kind="sm" ar="السابق" en="Back" disabled={!step} go={() => goStep(story.id, step - 1)} /><Btn kind="sm" x={auto ? l('أوقف التشغيل التلقائي', 'Stop auto-play') : l('تشغيل تلقائي', 'Auto-play')} pressed={auto} go={() => setAuto(!auto)} /><Btn kind="sm" ar="خروج" en="Exit" go={leave} /></div></div></div> : null}
    {story ? null : <nav className={`tabs ${dark ? 'dark' : ''}`} aria-label={en ? 'Main' : 'التنقل'}>
      <button type="button" aria-current={s.screen === 'home' ? 'page' : undefined} onClick={home}><Icon n="home" /><T ar="الرئيسية" en="Home" /></button>
      <button type="button" aria-current={s.screen === 'roles' ? 'page' : undefined} onClick={() => d({ t: 'nav', to: 'roles' })}><span className="tab-i"><Icon n="role" /><AlertCount /></span><T x={desk} /></button>
      <button type="button" aria-current={s.screen === 'services' ? 'page' : undefined} onClick={() => d({ t: 'nav', to: 'services' })}><Icon n="services" /><T ar="كل الخدمات" en="All services" /></button>
    </nav>}
    {film || phone ? <Suspense fallback={null}>{phone ? <LatePhone id={phone} en={en} end={(how) => filmEnd(how, phone)} /> : <LateFilm key={film!.id} x={film!} en={en} start={(i) => filmAt(film!.id, i)} go={raw} end={(how) => filmEnd(how, film!.id)} />}</Suspense> : null}
    {panel === 'privacy' ? <Privacy close={() => setPanel(null)} /> : panel === 'menu' ? <Settings close={() => setPanel(null)} sim={sim ? () => setPanel('sim') : undefined} /> : panel === 'sim' ? <Presenter close={() => setPanel(null)} /> : null}
  </div></Ctx.Provider>
}
