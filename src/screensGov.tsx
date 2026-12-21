import { Triangle } from './Triangle'
import { useState } from 'react'
import qr from './assets/qr.svg'
import { APP, AUTHOR } from './config'
import { PAID, patientOf } from './engine'
import { canSee, isLate, isOpen, letterOps, ORGS, type LetterOp, type LetterStatus } from './letters'
import { partiesOf } from './master'
import { affiliationAt, facOf } from './places'
import { reachedTarget } from './record'
import { l, type L, type Stamps } from './rules'
import { Where } from './screensPlace'
import { WHO, type Claim, type ClaimStatus, type Screen } from './state'
import { STORIES } from './stories'
import { Btn, clock, day, Kpi, LogList, N, Pill, Sample, T, useApp, useT } from './ui'

type Svc = { id: string; to: Screen; name: L; sub: L; live?: boolean; see?: { to: Screen; t: L }[] }
export const SERVICES: Svc[] = [
  { id: 'id', to: 'roles', live: true, name: APP.service, sub: APP.tagline },
  { id: 'letters', to: 'letters', live: true, name: l('المخاطبات', 'Correspondence'), sub: l('خطابات الوزارة دون ورق', 'Ministry letters with no paper') },
  { id: 'physio', to: 'physio', live: true, name: l('العلاج الطبيعي', 'Physiotherapy'), sub: l('الكاميرا تتابع حركة المفاصل في التمارين', 'The camera follows joint movement in exercises') },
  { id: 'hospital', to: 'hospital', live: true, name: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), sub: l('ملف واحد يرافق المريض في كل الأقسام', 'One record follows the patient through every department') },
  { id: 'rx', to: 'svc-rx', name: l('الروشتة الإلكترونية', 'e-Prescription'), sub: l('من الطبيب إلى الصيدلية', 'From doctor to pharmacy'), see: [{ to: 'doctor', t: l('الطبيب يعدّل العلاج', 'The doctor changes a medicine') }, { to: 'unit', t: l('الصيدلية تجهّزه', 'The pharmacy packs it') }] },
  { id: 'claims', to: 'svc-claims', name: l('مطالبات التأمين', 'Insurance claims'), sub: l('الدفع للرعاية الموثّقة', 'Pay for verified care'), see: [{ to: 'claims', t: l('مراجعة بالأختام الأربعة', 'Review with four stamps') }] },
  { id: 'supply', to: 'svc-supply', name: l('الإمداد والتموين', 'Supply chain'), sub: l('من المخزن حتى المريض', 'From warehouse to patient'), see: [{ to: 'unit', t: l('شرائط السكر والأدوية الناقصة', 'Strips and missing medicines') }] },
  { id: 'map', to: 'healthmap', live: true, name: l('الخريطة الصحية', 'Health map'), sub: l('بيانات لصانع القرار', 'Data for decision makers'), see: [{ to: 'ministry', t: l('لوحة الوزارة', 'The Ministry dashboard') }] },
]

const IDEAS: [L, L][] = [
  [l('متابعة القدم السكري', 'Diabetic foot follow-up'), l('صور منتظمة للجرح يقارن بينها الطبيب', 'Regular wound photos for a doctor to compare')],
  [l('قراءة علبة الدواء', 'Medicine box reader'), l('تتأكد الكاميرا أنه الدواء الصحيح في موعده', 'The camera checks it is the right medicine at the right time')],
  [l('تمارين النطق بعد الجلطة', 'Speech exercises after a stroke'), l('تمارين في المنزل، ويتابع الأخصائي التقدم', 'Home practice that a therapist can follow')],
  [l('من يحتاج الزيارة أولًا؟', 'Who needs a visit first?'), l('ترتيب الزيارات حسب الخطورة، والقرار للإنسان', 'Visits ordered by risk, with a person deciding')],
]
const BIG: { to: Screen; i: string; name: L; sub: L }[] = [
  { to: 'me', i: '🧑‍⚕️', name: l('ملفي وخدماتي', 'My record and services'), sub: l('كل خدمات المريض، ووثائق تصدر من الملف، وتذكير بالمواعيد', 'Every patient service, documents from the record, and reminders') },
  { to: 'hospital', i: '🏥', name: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), sub: l('ملف واحد يرافق المريض في كل الأقسام', 'One record follows the patient through every department') },
  { to: 'hub', i: '🏛️', name: l('معاملات الوزارة', 'Ministry work'), sub: l('المعاملات والتقارير والتوجيهات على الهيكل المعتمد', 'Requests, reports and directives on the approved structure') },
  { to: 'staff', i: '👥', name: l('القوى العاملة والتكليف', 'Workforce and placement'), sub: l('أين يوجد عجز في الأطباء، وتوزيع بقاعدة معلنة', 'Who is short of doctors, and placement by a public rule') },
  { to: 'views', i: '🔭', name: l('المنصة من كل ناحية', 'Every viewpoint'), sub: l('المريض والدولة والمالية والرقابة والمجتمع', 'Patient, state, finance, oversight and public') },
  { to: 'controls', i: '🛡️', name: l('جرّب أن تكسرها', 'Try to break it'), sub: l('ضوابط رقابية تُختبر أمامك', 'Internal controls tested in front of you') },
]
export const LINK = 'https://drazab1.github.io/tammeny/'
/** Opens the tour straight away, in Arabic only. */
export const TOUR_LINK = `${LINK}?lang=ar&story=tour`
function Share() {
  const [copied, setCopied] = useState<string | null>(null), copy = (x: string) => () => void navigator.clipboard?.writeText(x).then(() => setCopied(x), () => {})
  return <div className="card center"><h2><T ar="افتحه على هاتفك" en="Open it on your phone" /></h2><img src={qr} width="180" height="180" alt={LINK} /><p className="small ltr" style={{ userSelect: 'all' }}>{LINK}</p>
    <div className="row" style={{ justifyContent: 'center' }}>{([[LINK, l('انسخ الرابط', 'Copy link')], [TOUR_LINK, l('انسخ رابط الجولة بالعربية', 'Copy the Arabic tour link')]] as [string, L][]).map(([x, n]) => <Btn key={x} kind="sm" x={copied === x ? l('تم النسخ ✓', 'Copied ✓') : n} go={copy(x)} />)}</div></div>
}
export function Home({ play }: { play: (id: string) => void }) {
  const { s, d } = useApp()
  return <>
    <div className="hero"><p className="muted"><T ar="نموذج مقترح · بيانات توضيحية" en="Proposed prototype · illustrative data" /></p><h1><T x={APP.platform} /></h1><p className="slogan"><T ar="أسهل للمريض. أيسر لمقدم الخدمة. أوضح لمتخذ القرار." en="Easier for patients. Simpler for providers. Clearer for decision makers." /></p><p><T ar="منظومة طبية موحدة، تحيطها رقابة تحفظ الموارد وتقلل مخاطر الفساد" en="One unified medical system, surrounded by oversight that protects resources and reduces corruption risk" /></p><p><b><T x={AUTHOR.hope} /></b></p>
      <div className="row"><button type="button" className="btn gold" onClick={() => play('tour')}>▶ <T ar="جولة 3 دقائق: رحلة مريض واحد" en="3-minute tour: one patient's journey" /></button><button type="button" className="btn ghost" onClick={() => d({ t: 'nav', to: 'roles' })}><T ar="جرّب بنفسك" en="Try it yourself" /></button></div><div style={{ height: 40 }} />
      <svg className="pulse" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44h330l22-30 34 52 22-22h300l22-34 34 58 22-24h414" fill="none" stroke="#3fcf9f" strokeWidth="3" /></svg></div>
    <h2><T ar="لمن هذه المنظومة؟" en="Who is it for?" /></h2>
    <Triangle />
    <h2><T ar="متاح الآن" en="Working now" /></h2>
    <div className="grid big">{BIG.map((x) => <button type="button" key={x.to} className="card pick" onClick={() => d({ t: 'nav', to: x.to })}><span style={{ fontSize: '1.7rem', lineHeight: 1 }} aria-hidden="true">{x.i}</span><h2><T x={x.name} /></h2><span className="small muted"><T x={x.sub} /></span></button>)}</div>
    <div className="grid wide">{SERVICES.filter((x) => x.live && x.to !== 'hospital').map((x) => <button type="button" key={x.id} className="card pick green" onClick={() => d({ t: 'nav', to: x.to })}><h2><T x={x.name} /></h2><span className="small"><T x={x.sub} /></span></button>)}</div>
    <h2><T ar="قصص جاهزة للعرض" en="Stories to present" /></h2>
    <div className="grid tight">{STORIES.map((x) => <button type="button" key={x.id} className="card pick" onClick={() => play(x.id)}><h3>▶ <T x={x.title} /></h3><span className="small muted"><T x={x.sub} /></span></button>)}</div>
    <h2><T ar="الصورة الأكبر" en="The bigger picture" /></h2>
    <div className="grid wide">{([['overview', l('لوحة عامة توضيحية', 'Illustrative overview'), l('أرقام ورسوم من بيانات التجربة', 'Numbers and charts from the demo data')], ['connect', l('من يتصل بمن؟', 'Who connects with whom?'), l('الجهات وما يتبادلونه مع المنصة (مقترح)', 'Bodies and what they exchange with the platform (proposed)')], ['tourism', l('السياحة العلاجية', 'Medical tourism'), l('رحلة مقترحة في 4 خطوات', 'A proposed journey in 4 steps')], ['flows', l('سير العمل لكل إدارة', 'Each department’s workflow'), l('الإدارة تعدّله، والحوكمة تراجعه، ثم تعتمده الإدارة', 'The department edits it, governance reviews it, the department approves it')], ['healthmap', l('الخريطة الصحية', 'Health map'), l('أربع طبقات: وقائية وعلاجية ووبائية ومالية', 'Four layers: prevention, treatment, epidemics, finance')], ['kpis', l('مؤشرات الأداء التلقائية', 'Automatic performance indicators'), l('تُحسب من أوقات الخدمة نفسها، دون إدخال يدوي', 'Calculated from the service’s own times, with no manual entry')], ['before', l('قبل وبعد', 'Before and after'), l('ما يختفي من الورق في كل خدمة', 'The paper each service no longer needs')], ['checkdoc', l('التحقق من وثيقة', 'Check a document'), l('أي جهة تتأكد من الوثيقة برمزها', 'Anyone can confirm a document by its code')], ['master', l('البيانات الأساسية', 'Master data'), l('الخدمات والمنشآت ونقل التبعية: يُدخل موظف ويعتمد آخر', 'Services, facilities and transfers: one enters, another approves')], ['security', l('أمن البيانات', 'Data security'), l('ما يحمي البيانات الآن، وما يحتاجه نظام حقيقي', 'What protects data now, and what a real system needs')], ['pilot', l('تجربة 90 يومًا', 'A 90-day pilot'), l('مديرية واحدة، وثلاث مراحل، ولكل مرحلة شرط', 'One directorate, three phases, a gate for each')]] as [Screen, L, L][]).map(([to, n, sub]) => <button type="button" key={to} className="card pick" onClick={() => d({ t: 'nav', to })}><h2><T x={n} /></h2><span className="small muted"><T x={sub} /></span></button>)}</div>
    <h2><T ar="مرحلة قادمة" en="Coming phase" /></h2>
    <div className="grid tight">{SERVICES.filter((x) => !x.live).map((x) => <button type="button" key={x.id} className="card pick" onClick={() => d({ t: 'nav', to: x.to })}><h3><T x={x.name} /></h3><span className="small muted"><T x={x.sub} /></span></button>)}</div>
    <div className="cols two"><div className="stack">
      <button type="button" className="card pick" onClick={() => d({ t: 'nav', to: 'questions' })}><h2><T ar="أسئلة المسئولين" en="Questions officials ask" /></h2><span className="small muted"><T ar="ما الحقيقي، وما المحاكاة، وكيف نبدأ" en="What is real, what is simulated, how to start" /></span></button>
      <details className="card"><summary><b><T ar="أفكار للمستقبل" en="Future ideas" /></b></summary>{IDEAS.map(([a, b]) => <div key={a.en} className="line"><span><b><T x={a} /></b><span className="small muted"><T x={b} /></span></span></div>)}</details></div>
      {s.story ? null : <Share />}</div>
  </>
}

const CHAIN: [L, L][] = [
  [l('المخازن', 'Warehouses'), l('العقود والتوريد من هيئة الشراء الموحد', 'Contracts and supply from the Unified Procurement Authority')], [l('المديريات والمستشفيات', 'Directorates and hospitals'), l('طلب قبل النفاد', 'Reorder before running out')],
  [l('الصيدلية', 'Pharmacy'), l('صرف مرتبط ببيانات هيئة الدواء (ربط مقترح)', 'Dispensing linked to Drug Authority data (proposed link)')], [l('المريض', 'Patient'), l('الإضافة المقترحة: هل استلم الدواء؟ هل يتناوله؟ هل قارب على النفاد؟', 'Proposed addition: received, taken, running out?')],
]
export function Service() {
  const { s, d } = useApp(), x = SERVICES.find((y) => y.to === s.screen)!
  return <div className="card"><Pill tone="yellow" x={l('مرحلة قادمة', 'Coming phase')} /><h1><T x={x.name} /></h1><p><T x={x.sub} /></p>
    {x.id === 'supply' ? <div className="grid">{CHAIN.map(([a, b], i) => <div key={i} className={`card ${i === 3 ? 'green' : ''}`}><span className="badge-n">{i + 1}</span><h3><T x={a} /></h3><p className="small"><T x={b} /></p></div>)}</div> : null}
    <h2><T ar="شاهد بدايتها في طمّني" en="See where it starts in Tammeny" /></h2><div className="row">{x.see!.map((y) => <Btn key={y.to} kind="fill" x={y.t} go={() => d({ t: 'nav', to: y.to })} />)}</div></div>
}

const ROLES: [Screen, L, L][] = [
  ['login', l('الرائدة الصحية', 'Health visitor'), l('زيارات وقياس في المنزل', 'Home visits and readings')], ['family', l('الأسرة', 'Family'), l('القياس بجهاز الأسرة', 'Measuring with the family device')], ['sms', l('المريض دون هاتف ذكي', 'Patient without a smartphone'), l('رسائل ومكالمات', 'SMS and voice')],
  ['doctor', l('الطبيب', 'Doctor'), l('مركز المتابعة عن بعد', 'Telemonitoring hub')], ['unit', l('الوحدة والصيدلية', 'Health unit and pharmacy'), l('إحالات وأدوية وشرائط', 'Referrals, medicines, strips')], ['claims', l('هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority'), l('مراجعة المطالبات والدفع', 'Claims review and payment')], ['audit', l('المراجعة الداخلية', 'Internal Audit'), l('عينات عشوائية وبلاغات الفساد', 'Random samples and corruption reports')], ['ministry', l('الوزارة', 'Ministry'), l('المؤشرات وأولويات التدخل', 'Indicators and where to act')],
]
export function Roles() {
  const { s, d } = useApp()
  return <><h1><T ar="بأي صفة ستدخل؟" en="Who are you today?" /></h1><div className="grid wide">{ROLES.map(([to, a, b]) => <button type="button" key={to} className="card pick" onClick={() => d({ t: 'nav', to: to === 'login' && s.auth.step === 'in' ? 'visits' : to })}><h2><T x={a} /></h2><span className="small muted"><T x={b} /></span></button>)}</div></>
}

export function Unit() {
  const { s, d } = useApp(), t = useT(), st = { booked: ['blue', l('محجوز', 'Booked')], arrived: ['green', l('وصل', 'Arrived')], noshow: ['red', l('لم يحضر', 'No-show')] } as const
  return <>
    <div className="grid"><Kpi x={l('إحالات اليوم', 'Referrals today')} v={s.referrals.length} /><Kpi x={l('وصلوا', 'Arrived')} v={s.referrals.filter((r) => r.status === 'arrived').length} /><Kpi x={l('رائدات مخزونهن قليل', 'Visitors low on strips')} v={s.strips.filter((x) => x.n < 50 && !x.ordered).length} tone="yellow" /></div>
    <div className="cols main">
      <div className="card"><h2><T ar="الإحالات: الملف يصل قبل المريض" en="Referrals: the file arrives first" /></h2>{s.referrals.map((r) => <div key={r.id} className="line" style={{ flexWrap: 'wrap' }}><div className="grow"><b><T x={patientOf(s, r.pid).name} /></b><p className="small muted"><N>{r.slot}</N> · {t(r.reason)} · {t(r.from)}</p></div><Pill tone={st[r.status][0]} x={st[r.status][1]} /><Btn kind="sm" ar="الملف" en="File" go={() => d({ t: 'openFile', pid: r.pid, who: WHO.unit })} />{r.status === 'booked' ? <div className="row"><Btn kind="sm fill" ar="وصل" en="Arrived" go={() => d({ t: 'arrive', id: r.id })} /><Btn kind="sm red" ar="لم يحضر" en="No-show" go={() => d({ t: 'noshow', id: r.id })} /></div> : null}</div>)}</div>
      <div className="stack">
        <div className="card"><h2><T ar="الصيدلية" en="Pharmacy" /></h2>{s.packs.map((p) => <div key={p.id} className="card"><b>{t(patientOf(s, p.pid).name)}</b><span>{t(p.drug)}</span><span className="small muted">{t(p.by)}</span>{p.status === 'topack' ? <div className="row"><Btn kind="sm fill" ar="تم التجهيز" en="Mark packed" go={() => d({ t: 'pack', id: p.id })} /><Btn kind="sm red" ar="ناقص" en="Out of stock" go={() => d({ t: 'short', id: p.id })} /></div> : <Pill tone={p.status === 'packed' ? 'green' : 'yellow'} x={p.status === 'packed' ? l('جاهز مع الرائدة', 'Packed for the visitor') : l('في انتظار بديل من الطبيب', 'Waiting for the doctor')} />}</div>)}</div>
        <div className="card"><h2><T ar="شرائط السكر" en="Glucose strips" /></h2>{s.strips.map((x, i) => <div key={i} className="line"><T x={x.who} /><span className="row"><b>{x.n}</b>{x.ordered ? <Pill tone="green" x={l('طُلب', 'Ordered')} /> : x.n < 50 ? <Btn kind="sm" ar="اطلب" en="Reorder" go={() => d({ t: 'reorder', i })} /> : null}</span></div>)}</div>
      </div>
    </div>
  </>
}

const CS: Record<ClaimStatus, [string, L]> = {
  pay: ['green', l('دفع', 'Pay')], payLogged: ['yellow', l('دفع مع تسجيل', 'Pay, logged')], hold: ['red', l('إيقاف', 'Hold')], reject: ['red', l('لا تُدفع', 'Not paid')],
  asked: ['blue', l('في انتظار الرد', 'Waiting for answer')], review: ['blue', l('تحت الفحص', 'Under review')], paidAfter: ['green', l('دفع بعد المراجعة', 'Paid after review')], refused: ['red', l('مرفوضة بعد الفحص', 'Refused after review')],
}
const STAMPS: [keyof Stamps, L, (s: Stamps) => boolean][] = [['face', l('الوجه', 'Face'), (s) => s.face === 'face'], ['gps', l('المكان', 'Place'), (s) => s.gps === 'in'], ['time', l('الوقت', 'Time'), (s) => s.time === 'ok'], ['device', l('الجهاز', 'Device'), (s) => s.device === 'ok']]

const KIND = { referral: l('شبهة من هيئة التأمين', 'Suspicion from the insurer'), tip: l('بلاغ سري', 'Confidential report'), sample: l('عينة', 'Sample') }
export function Audit() {
  const { s, d } = useApp(), t = useT(), open = s.cases.filter((c) => c.status === 'open')
  return <>
    <p className="muted"><T ar="جهة مستقلة عن مراجعة المطالبات. لا تقرر الدفع، بل تفحص عينات وتحقق في البلاغات." en="Separate from claims review. It does not decide payment: it checks samples and looks into reports." /></p>
    <div className="grid"><Kpi x={l('بلاغات مفتوحة', 'Open reports')} v={open.filter((c) => c.kind !== 'sample').length} tone="red" /><Kpi x={l('عينات مفتوحة', 'Open samples')} v={open.filter((c) => c.kind === 'sample').length} /><Kpi x={l('مخالفات مؤكدة', 'Violations confirmed')} v={s.cases.filter((c) => c.status === 'confirmed').length} /></div>
    <div className="row"><Btn kind="fill" ar="اسحب عينة عشوائية من المدفوع" en="Draw a random sample of paid claims" go={() => d({ t: 'drawSample' })} /><Btn ar="محاكاة: وصل بلاغ سري" en="Simulate: a confidential report arrives" go={() => d({ t: 'tip' })} /></div>
    <div className="cols main">
      <div className="stack" data-focus>{s.cases.length ? [...s.cases].sort((a, b) => +(a.status !== 'open') - +(b.status !== 'open') || +(a.kind === 'sample') - +(b.kind === 'sample')).map((c) => { const x = s.claims.find((y) => y.id === c.claim); return <div key={c.id} className={`card ${c.status === 'open' && c.kind !== 'sample' ? 'edge-red' : ''}`}>
        <div className="row between"><Pill tone={c.kind === 'sample' ? 'blue' : 'red'} x={KIND[c.kind]} /><Pill tone={c.status === 'open' ? 'yellow' : c.status === 'cleared' ? 'green' : 'red'} x={c.status === 'open' ? l('مفتوحة', 'Open') : c.status === 'cleared' ? l('لا مخالفة', 'No violation') : l('مخالفة مؤكدة', 'Violation confirmed')} /></div>
        <h2><T x={c.text} /></h2><p className="small muted"><T ar="مسجّل القراءة" en="Recorded by" />: <N>{c.by}</N></p>
        {x ? STAMPS.map(([k, name, ok]) => <div key={k} className="line small"><T x={name} /><b>{ok(x.stamps) ? '✓' : k === 'face' && x.stamps.face !== 'none' ? t(l('بديل مسجّل', 'Logged fallback')) : '✗'}</b></div>) : <p className="small"><T ar={`كل مطالبات المسجّل: ${s.claims.filter((y) => y.by === c.by).length}، منها موقوف أو مرفوض: ${s.claims.filter((y) => y.by === c.by && !PAID.includes(y.status)).length}`} en={`This person's claims: ${s.claims.filter((y) => y.by === c.by).length}, held or refused: ${s.claims.filter((y) => y.by === c.by && !PAID.includes(y.status)).length}`} /></p>}
        {c.status === 'open' ? <div className="row"><Btn kind="sm red" ar="مخالفة مؤكدة" en="Confirm violation" go={() => d({ t: 'caseResult', id: c.id, confirmed: true })} /><Btn kind="sm" ar="لا توجد مخالفة" en="No violation" go={() => d({ t: 'caseResult', id: c.id, confirmed: false })} /></div> : null}
      </div> }) : <div className="card center muted"><T ar="لا توجد حالات مفتوحة. اسحب عينة، أو انتظر بلاغًا" en="No cases yet. Draw a sample or wait for a report" /></div>}</div>
      <div className="stack"><Btn kind="fill full" ar="السجل الكامل، وجرّب العبث به" en="Full log: try to tamper with it" go={() => d({ t: 'nav', to: 'log' })} /><LogList /></div>
    </div>
  </>
}

const ASKED: [L, L][] = [
  [l('هل هذا نظام رسمي؟', 'Is this an official system?'), l('لا. هذا نموذج مقترح ببيانات توضيحية، ولا يضم أي مريض حقيقي.', 'No. It is a proposed prototype with illustrative data and no real patients.')],
  [l('ما الذي يميّز هذه الفكرة؟', 'What makes this idea different?'), l('فكرة مستقلة تقوم على مبدأ واحد: نُصلح الإجراء أولًا، ثم نرقمنه. لكل معاملة مسئول واحد وموعد، والضوابط توقف المخالفة قبل وقوعها، وكل إدارة تضع سير عملها بنفسها بعد المراجعة، والوثيقة تصدر من الخدمة نفسها.', 'An independent idea built on one principle: fix the procedure first, then digitise it. Each request has one owner and a deadline, controls stop a violation before it happens, each department sets its own workflow after review, and documents come from the service itself.')],
  [l('من المسئول عن كل خدمة؟', 'Who answers for each service?'), l('كل خدمة مرتبطة بإدارة من الهيكل المعتمد، ولكل معاملة مسئول واحد وموعد. هذا الربط مقترح ويحتاج إلى تأكيد من الوزارة. المراجعة الداخلية تفحص فقط، ولا تعتمد ولا تصرف.', 'Each service is linked to a department in the approved structure, and each request has one responsible role and a date. The link is proposed and needs confirming. Internal audit only examines; it never approves or pays.')],
  [l('كيف تتعامل المنصة مع البرامج الصحية القائمة، مثل المبادرات والقوافل؟', 'How does the platform work with existing health programmes, such as initiatives and convoys?'), l('تسجّل خدمات كل برنامج في ملف المريض نفسه، فلا يتكرر الفحص ولا تضيع نتيجته. وترسل تذكيرًا لكل شخص حان موعد فحصه، وتُظهر أماكن العجز بالأرقام لتساعد في التخطيط. المنصة لا تقرر استمرار أي برنامج أو تغييره.', 'It records each programme\'s services in the same patient file, so no test is repeated or lost. It reminds each person when a check is due and shows gaps in numbers to help planning. The platform does not decide whether any programme continues or changes.')],
  [l('ما الذي يعمل فعلًا، وما المحاكاة؟', 'What really works, and what is simulated?'), l('يعمل فعلًا: قواعد الإنذار، وقرارات الأختام الأربعة، والمطالبات، والمخاطبات، والحفظ دون إنترنت، وحساب زوايا المفاصل وعدّ التمارين. محاكاة: مطابقة الوجه، وجهاز الضغط، والبصمة، والرسائل، والمكالمات، والإسعاف. كل الأدوار على الجهاز نفسه، ولا يوجد بعد خادم يربط الأجهزة.', 'Working: alert rules, four-stamp decisions, claims, correspondence, offline saving, joint angles and exercise counting. Simulated: face matching, the BP device, fingerprint, SMS, calls and ambulance. All roles run on one device; no server links devices yet.')],
  [l('كيف تتصل المنصة بالجهات الأخرى؟', 'How does the platform connect with other bodies?'), l('بروابط مقترحة تتفق عليها كل جهة، دون أن تحل محل عملها: تتلقى المنصة منها ما تحتاجه الخدمة، وترسل إليها ما يخصها، ولكل رابط مسئول عن صحة بياناته. شاشة (من يتصل بمن؟) توضح ذلك.', 'Through proposed links agreed with each body, without replacing its work: the platform receives what the service needs and sends each body what concerns it, and every link has an owner for its data. The "Who connects with whom?" screen shows this.')],
  [l('من يراجع المطالبات، ومن يراقب؟', 'Who reviews claims, and who oversees?'), l('تفحص هيئة التأمين الصحي الشامل وتقرر الدفع. والمراجعة الداخلية جهة منفصلة تفحص العينات وبلاغات الفساد. ولا يراجع أحد عمله بنفسه.', 'The Universal Health Insurance Authority reviews and decides payment. Internal Audit is separate: samples and corruption reports. Nobody checks their own work.')],
  [l('وخصوصية المرضى؟', 'What about patient privacy?'), l('في التجربة لا تُحفظ صورة الوجه ولا تخرج من الجهاز. وقبل أي تشغيل حقيقي: مراجعة قانونية وفق قانون حماية البيانات الشخصية 151 لسنة 2020، وصلاحيات لكل دور، واختبار أمان.', 'In this demo the face image is never stored and never leaves the device. Before real use: legal review under Personal Data Protection Law 151 of 2020, access rights per role, and security testing.')],
  [l('وماذا لو لم يتوفر إنترنت أو هاتف ذكي؟', 'What if there is no internet or smartphone?'), l('تُحفظ القراءة على جهاز الرائدة وتُرسل عند عودة الإنترنت، ويصل الكلام إلى المريض برسالة أو مكالمة.', 'Readings stay on the visitor device and are sent when the network returns. Patients get an SMS or a voice call.')],
  [l('كيف نبدأ؟', 'How would it start?'), l('تجربة 90 يومًا في مديرية واحدة، بعدد محدود من المنشآت والرائدات، وبموافقة المرضى. نقيس قبل التجربة وبعدها: نسبة القراءات الموثّقة، وسرعة الرد على الإنذار، وانضباط الضغط. ثم يُتخذ القرار: توسع أو تعديل أو توقف.', 'A 90-day pilot in one directorate, with a few facilities and visitors, and patient consent. Measure before and after: verified readings, alert response time and BP control. Then decide: expand, change or stop.')],
  [l('ما الذي ما زال ناقصًا؟', 'What is still missing?'), l('اعتماد طبي لحدود الإنذار، وموافقات الجهات، ودراسة تكلفة، واختبار على أجهزة ضغط حقيقية، واتفاقات ربط مع الجهات المعنية.', 'Clinical approval of the alert limits, approvals from the authorities, a cost study, tests with real BP devices, and link agreements with the bodies concerned.')],
]
export function Questions() {
  return <><h1><T ar="أسئلة المسئولين" en="Questions officials ask" /></h1><div className="stack">{ASKED.map(([q, a], i) => <details key={i} className="card" open={i === 0}><summary><b><T x={q} /></b></summary><p><T x={a} /></p></details>)}</div></>
}

function ClaimPanel({ c }: { c: Claim }) {
  const { s, d } = useApp(), t = useT(), [q, setQ] = useState(''), [asking, setAsking] = useState(false), batch = s.readings.filter((r) => r.by === c.by), bad = !['pay', 'payLogged', 'paidAfter'].includes(c.status), asked = s.letters.find((x) => x.link === `claim:${c.id}`)
  return <div data-focus className={`card ${bad ? 'edge-red' : ''}`}>
    <div className="row between"><h2><N>{c.id}</N></h2><Pill tone={CS[c.status][0]} x={CS[c.status][1]} /></div>
    <p className="small muted">{t(c.site)} · <N>{c.by}</N></p><Where fac={c.fac} ts={c.ts} />
    {STAMPS.map(([k, name, ok]) => <div key={k} className="line"><T x={name} /><b>{k === 'face' && ['fingerprint', 'otp'].includes(c.stamps.face) ? t(c.stamps.face === 'otp' ? l('كود', 'Code') : l('بصمة', 'Fingerprint')) : ok(c.stamps) ? '✓' : '✗'}</b></div>)}
    {c.reason ? <p><b><T x={c.reason} /></b></p> : <p><T ar="الأختام الأربعة سليمة. الدفع تلقائي." en="All four stamps are good. Paid automatically." /></p>}
    {c.status === 'hold' ? <>
      <Btn kind="fill" ar="افتح فحصًا تفصيليًا" en="Open full review" go={() => d({ t: 'examine', id: c.id })} /><Btn ar="طلب توضيح من الإدارة" en="Ask the district" pressed={asking} go={() => setAsking(!asking)} />
      {asking ? <form className="stack" onSubmit={(e) => { e.preventDefault(); if (q.trim()) d({ t: 'ask', id: c.id, q: q.trim() }) }}><label className="field"><T ar="السؤال" en="Question" /><textarea value={q} onChange={(e) => setQ(e.target.value)} /></label><button className="btn sm" disabled={!q.trim()}><T ar="إرسال" en="Send" /></button></form> : null}
    </> : null}
    {['hold', 'reject', 'asked', 'review', 'refused'].includes(c.status) ? <Btn kind="sm red" ar="محاولة دفعها كما هي" en="Try to pay it anyway" go={() => d({ t: 'tryPay', id: c.id })} /> : null}
    {c.status === 'asked' ? <><p><T ar="السؤال" en="Question" />: {c.question}</p>{asked?.reply ? <div className="card green"><b><T ar="رد الإدارة" en="District's reply" /></b><p>{asked.reply}</p></div> : <><p className="small"><T ar="أُرسل السؤال إلى الإدارة خطابًا رسميًا، ولم ترد بعد." en="The question went to the district as an official letter. No reply yet." /></p>{asked ? <Btn kind="sm" ar="رد باسم الإدارة في المخاطبات" en="Reply as the district in Correspondence" go={() => { d({ t: 'seat', org: asked.to, rank: 'manager' }); d({ t: 'nav', to: 'letters' }) }} /> : null}</>}<p className="small"><T ar="قرارك في الرد (أو محاكاة رد سريع):" en="Your decision on the reply (or simulate a quick one):" /></p><div className="row"><Btn kind="sm fill" ar="الرد مقنع: ادفع" en="Good answer: pay" go={() => d({ t: 'answer', id: c.id, ok: true })} /><Btn kind="sm red" ar="الرد غير مقنع: افحص" en="Weak answer: review" go={() => d({ t: 'answer', id: c.id, ok: false })} /></div></> : null}
    {c.status === 'review' ? <><h3><T ar="الأدلة" en="Evidence" /></h3>{c.rid ? <div className="scroll"><table><thead><tr><th><T ar="الوقت" en="Time" /></th><th><T ar="الضغط" en="BP" /></th><th><T ar="المكان" en="Place" /></th></tr></thead><tbody>{batch.map((r) => <tr key={r.id} className={r.stamps.gps === 'in' ? '' : 'bad'}><td><N>{clock(r.ts)}</N></td><td><N>{r.first.sys}/{r.first.dia}</N></td><td>{r.stamps.gps === 'in' ? '✓' : t(l('خارج القرية', 'Outside'))}</td></tr>)}</tbody></table></div> : <p><T ar="9 قراءات في 12 دقيقة، 7 منها 120/80 تمامًا، واثنتان على بعد 6 كم." en="9 readings in 12 minutes, 7 exactly 120/80, two 6 km away." /></p>}
      <div className="row"><Btn kind="sm fill" ar="مقبولة: ادفع" en="Accept and pay" go={() => d({ t: 'examined', id: c.id, outcome: 'pay' })} /><Btn kind="sm red" ar="مرفوضة" en="Refuse" go={() => d({ t: 'examined', id: c.id, outcome: 'refuse' })} /><Btn kind="sm red fill" ar="مرفوضة، وبلاغ بشبهة تلفيق" en="Refuse and report suspected fraud" go={() => d({ t: 'examined', id: c.id, outcome: 'suspect' })} /></div></> : null}
  </div>
}
export function Claims() {
  const { s } = useApp(), t = useT(), [sel, setSel] = useState<string | null>(null), n = (...x: ClaimStatus[]) => s.claims.filter((c) => x.includes(c.status)).length, c = (s.story ? null : s.claims.find((x) => x.id === sel)) ?? (s.story?.id === 'fraud' ? s.claims.find((x) => x.id === 'C-104238') : null) ?? s.claims[0]
  return <>
    <div className="grid"><Kpi x={l('المطالبات المعروضة', 'Claims shown')} v={s.claims.length} /><Kpi x={l('مدفوعة', 'Paid')} v={n('pay', 'payLogged', 'paidAfter')} tone="green" /><Kpi x={l('موقوفة أو تحت المراجعة', 'Held or under review')} v={n('hold', 'asked', 'review')} tone="red" /><Kpi x={l('لا تُدفع', 'Not paid')} v={n('reject', 'refused')} /></div>
    <div className="cols main">
      <div className="card"><h2><T ar="أربعة أختام لكل مطالبة" en="Four stamps on every claim" /></h2><div className="scroll"><table><thead><tr><th><T ar="المطالبة" en="Claim" /></th>{STAMPS.map(([k, x]) => <th key={k}><T x={x} /></th>)}<th><T ar="القرار" en="Decision" /></th></tr></thead>
        <tbody>{s.claims.map((x) => <tr key={x.id} className={['hold', 'reject', 'refused'].includes(x.status) ? 'bad' : ''}><td><button type="button" className="btn sm" aria-pressed={x.id === c.id} onClick={() => setSel(x.id)}><N>{x.id}</N></button></td>{STAMPS.map(([k, , ok]) => <td key={k}>{ok(x.stamps) ? '✓' : k === 'face' && x.stamps.face !== 'none' ? '≈' : '✗'}</td>)}<td><span className={`pill ${CS[x.status][0]}`}>{t(CS[x.status][1])}</span></td></tr>)}</tbody></table></div></div>
      <div className="stack"><ClaimPanel key={c.id} c={c} /><LogList /></div>
    </div>
  </>
}

type Dist = { id: string; name: L; v: number; x: number; y: number; why: L }
const DIST: Dist[] = [
  { id: 'ps', name: l('بورسعيد', 'Port Said'), v: 66, x: 183, y: 42, why: l('أجهزة الأسرة تعمل، وبعض الأسر تفوّت القياس الأسبوعي', 'Family devices work well; some families miss the weekly reading') },
  { id: 'ml', name: l('ملوي، المنيا', 'Mallawi, Minya'), v: 59, x: 142, y: 122, why: l('الزيارات منتظمة، مع نقص في الشرائط بوحدتين', 'Visits are regular; two units are short of strips') },
  { id: 'dm', name: l('دير مواس، المنيا', 'Deir Mawas, Minya'), v: 49, x: 146, y: 140, why: l('6 قرى بلا زيارة منذ 30 يومًا', '6 villages with no visit for 30 days') },
]
export function Ministry() {
  const { s, d } = useApp(), t = useT(), [sel, setSel] = useState('dm'), [cell, setCell] = useState(false), x = DIST.find((y) => y.id === sel)!, bp = reachedTarget(s.patients, s.readings), red = s.alerts.filter((a) => a.level === 'red')
  return <>
    <div className="grid"><Kpi x={l('المسجلون في هذه التجربة', 'Enrolled in this demo')} v={s.patients.length} /><Kpi x={l('ضغطهم منضبط في آخر قراءة', 'BP on target at the last reading')} v={<N>{bp.ok} / {bp.n}</N>} tone="green" /><Kpi x={l('تنبيهات حمراء أُغلقت بإجراء', 'Red alerts closed with an action')} v={<N>{red.filter((a) => a.closed).length} / {red.length}</N>} go={() => d({ t: 'nav', to: 'doctor' })} /><Kpi x={l('مطالبات تحت المراجعة', 'Claims under review')} v={s.claims.filter((c) => ['hold', 'asked', 'review'].includes(c.status)).length} tone="red" go={() => d({ t: 'nav', to: 'claims' })} /><Kpi x={l('قرى بلا زيارة منذ 30 يومًا', 'Villages unvisited 30+ days')} v="6" sample tone="yellow" go={() => setSel('dm')} /></div>
    <div className="cols two">
      <div className="card"><h2><T ar="الخريطة الصحية · رسم توضيحي" en="Health map · schematic" /></h2>
        <svg viewBox="0 0 300 250" style={{ direction: 'ltr' }} role="img" aria-label={t(l('خريطة توضيحية لمصر', 'Schematic map of Egypt'))}><path d="M40 40l85 6 30-5 28 4 34-3 14 34-12 30-22-22 26 62 34 70 6 14H40z" fill="#e6edea" stroke="#b9c8c2" strokeWidth="2" /><path d="M172 44l-12 18 6 22-18 34 4 26 32 30 4 30-14 26" fill="none" stroke="#8dbfdd" strokeWidth="4" />
          {DIST.map((y) => <circle key={y.id} cx={y.x} cy={y.y} r={sel === y.id ? 10 : 7} fill={y.v < 50 ? '#c5302b' : '#0c6e5e'} stroke="#fff" strokeWidth="2" />)}<circle cx="78" cy="196" r="7" fill="#9aa8a3" stroke="#fff" strokeWidth="2" /></svg>
        <div className="row">{DIST.map((y) => <Btn key={y.id} kind="sm" x={y.name} pressed={sel === y.id && !cell} go={() => { setSel(y.id); setCell(false) }} />)}<Btn kind="sm" ar="منطقة بعدد قليل" en="Area with few patients" pressed={cell} go={() => setCell(true)} /></div>
        {cell ? <p className="pill yellow"><T ar="مخفية: العدد قليل وقد يكشف هوية المرضى" en="Hidden: too few patients, they could be identified" /></p> : <p><b>{t(x.name)} · {x.v}%</b> <Sample /><br />{t(x.why)}</p>}
      </div>
      <div className="stack">
        <div className="card bars"><div className="row between"><h2><T ar="انضباط الضغط حسب المركز" en="BP control by district" /></h2><Sample /></div>{DIST.map((y) => <div key={y.id}><div className="row between"><span>{t(y.name)}</span><b>{y.v}%</b></div><div className="track"><i className={y.v < 50 ? 'red' : ''} style={{ width: `${y.v}%` }} /></div></div>)}</div>
        <div className="card" data-focus={s.story?.id === 'letter' || undefined}><div className="row between"><h2><T ar="أولويات التدخل" en="Where to act next" /></h2><Sample /></div>{s.recs.map((r) => <div key={r.id} className="line" style={{ flexWrap: 'wrap' }}><span className="grow" style={{ minWidth: 200 }}><T x={r.text} /></span>{r.started ? <Btn kind="sm" ar="✓ صدر الخطاب، تابعه" en="✓ Letter sent, follow it" go={() => { d({ t: 'seat', org: 'primary', rank: 'manager' }); d({ t: 'nav', to: 'letters' }) }} /> : <Btn kind="sm fill" ar="اعتمد وأرسل خطابًا" en="Approve and send letter" go={() => d({ t: 'rec', id: r.id })} />}</div>)}</div>
      </div>
    </div>
  </>
}

const LS: Record<LetterStatus, [string, L]> = {
  approval: ['yellow', l('في انتظار الاعتماد', 'Waiting for approval')], returned: ['red', l('أُعيد للتعديل', 'Returned')], sent: ['blue', l('أُرسل', 'Sent')], received: ['blue', l('تم الاستلام', 'Received')],
  assigned: ['blue', l('مع الموظف', 'With staff')], replied: ['green', l('تم الرد', 'Replied')], closed: ['green', l('مغلق', 'Closed')],
}
const OPS: Record<LetterOp, L> = { approve: l('اعتماد وإرسال', 'Approve and send'), return: l('إرجاع للتعديل', 'Return'), resubmit: l('تقديم للاعتماد مرة أخرى', 'Submit again'), receive: l('تأكيد الاستلام', 'Confirm receipt'), assign: l('تكليف موظف', 'Assign to staff'), reply: l('إرسال الرد', 'Send reply'), close: l('إغلاق الموضوع', 'Close'), reopen: l('الرد غير كافٍ', 'Answer not enough') }
export function Letters() {
  const { s, d } = useApp(), t = useT(), now = Date.now(), [tab, setTab] = useState<'in' | 'out' | 'cc'>('in'), [sel, setSel] = useState<string | null>(null), [writing, setWriting] = useState(false), [text, setText] = useState('')
  const [to, setTo] = useState('primary'), [subject, setSubject] = useState(''), [body, setBody] = useState(''), [urgent, setUrgent] = useState(false), [about, setAbout] = useState('')
  const mine = s.letters.filter((x) => canSee(x, s.org)), tabs = { in: mine.filter((x) => x.to === s.org), out: mine.filter((x) => x.from === s.org), cc: mine.filter((x) => x.to !== s.org && x.from !== s.org) }
  const x = (s.story ? (s.letters.find((y) => y.id === s.letterId) ?? s.letters[0]) : mine.find((y) => y.id === sel)) ?? null, ops = x ? letterOps(x, s.org, s.rank) : []
  const org = (id: string) => (s.lang === 'en' ? ORGS[id].name.en : ORGS[id].name.ar), others = partiesOf(s).filter((o) => o !== s.org), dest = to === s.org ? others[0] : to
  return <>
    <h1><T ar="المخاطبات بين قطاعات الوزارة ومديرياتها" en="Letters between Ministry sectors and directorates" /></h1>
    {s.story ? null : <><div className="card"><div className="row"><label className="field grow"><T ar="داخل باسم" en="Signed in as" /><select value={s.org} onChange={(e) => { d({ t: 'seat', org: e.target.value }); setSel(null); setWriting(false) }}>{partiesOf(s).map((o) => <option key={o} value={o}>{org(o)}</option>)}</select></label>
      <div className="row"><Btn kind="sm" ar="مدير" en="Manager" pressed={s.rank === 'manager'} go={() => d({ t: 'seat', rank: 'manager' })} /><Btn kind="sm" ar="موظف" en="Staff" pressed={s.rank === 'staff'} go={() => d({ t: 'seat', rank: 'staff' })} /></div></div>
      <p className="small muted"><T ar="الهيكل توضيحي. الموظف يكتب، والمدير وحده يعتمد." en="Illustrative structure. Staff write; only a manager approves." /></p></div>
    <div className="grid"><Kpi x={l('وارد مفتوح', 'Open incoming')} v={tabs.in.filter(isOpen).length} /><Kpi x={l('متأخر', 'Overdue')} v={mine.filter((y) => isLate(y, now)).length} tone="red" /><Kpi x={l('ينتظر اعتمادي', 'Waiting for approval')} v={tabs.out.filter((y) => y.status === 'approval').length} tone="yellow" /></div></>}
    <div className={s.story ? 'cols' : 'cols side'}>
      {s.story ? null : <div className="stack">
        <div className="row">{([['in', l('وارد', 'Incoming')], ['out', l('صادر', 'Outgoing')], ['cc', l('للعلم', 'Copies')]] as const).map(([k, n]) => <Btn key={k} kind="sm" x={l(`${n.ar} (${tabs[k].length})`, `${n.en} (${tabs[k].length})`)} pressed={tab === k} go={() => setTab(k)} />)}<Btn kind="sm fill" ar="خطاب جديد" en="New letter" go={() => { setWriting(true); setSel(null) }} /></div>
        {tabs[tab].length ? tabs[tab].map((y) => <button type="button" key={y.id} className={`card pick ${isLate(y, now) ? 'edge-red' : ''}`} aria-pressed={x?.id === y.id} onClick={() => { setSel(y.id); setWriting(false); setText('') }}><div className="row between"><Pill tone={LS[y.status][0]} x={LS[y.status][1]} />{y.urgent ? <Pill tone="red" x={l('عاجل', 'Urgent')} /> : null}</div><b><T x={y.subject} /></b><span className="small muted">{org(y.from)} ← {org(y.to)}</span></button>) : <div className="card center muted"><T ar="لا توجد خطابات هنا" en="No letters here" /></div>}
      </div>}
      <div className="stack">
        {writing && !s.story ? <form className="card" onSubmit={(e) => { e.preventDefault(); d({ t: 'letterNew', to: dest, subject: subject.trim(), body: body.trim(), urgent, fac: about || undefined }); setAbout(''); setWriting(false); setTab('out'); setSubject(''); setBody(''); setUrgent(false) }}><h2><T ar="خطاب جديد" en="New letter" /></h2>
          <label className="field"><T ar="إلى" en="To" /><select value={dest} onChange={(e) => setTo(e.target.value)}>{others.map((o) => <option key={o} value={o}>{org(o)}</option>)}</select></label>
          <label className="field"><T ar="بشأن منشأة (اختياري)" en="About a facility (optional)" /><select value={about} onChange={(e) => { const f = facOf(s, e.target.value); setAbout(e.target.value); if (f) { const b = affiliationAt(f, Date.now()).body; if (others.includes(b)) setTo(b) } }}><option value="">-</option>{s.facs.map((f) => <option key={f.id} value={f.id}>{s.lang === 'en' ? f.name.en : f.name.ar}</option>)}</select></label>{about ? <><Where fac={about} /><p className="small muted"><T ar="تُختار الجهة من تبعية المنشأة اليوم." en="The addressee follows the facility’s affiliation today." /></p></> : null}
          <label className="field"><T ar="الموضوع" en="Subject" /><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label><label className="field"><T ar="النص" en="Text" /><textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} /></label>
          <label className="row"><input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} style={{ width: 24, height: 24 }} /><T ar="عاجل (الرد خلال يومين)" en="Urgent (reply within 2 days)" /></label>
          <button className="btn fill" disabled={!subject.trim() || !body.trim()}><T ar="تقديم للاعتماد" en="Submit for approval" /></button></form> : null}
        {x && !(writing && !s.story) ? <div className="card" data-focus>
          <div className="row between"><span className="small muted">{x.no ? <N>{x.no}</N> : t(l('مسودة دون رقم', 'Draft, no number'))}</span><Pill tone={LS[x.status][0]} x={LS[x.status][1]} /></div>
          <h1><T x={x.subject} /></h1><p><T x={x.body} /></p><Where fac={x.fac} ts={isOpen(x) ? undefined : x.trail[0].ts} body={x.fac && s.bodies.some((b) => b.id === x.to) ? x.to : undefined} />
          <div className="line"><T ar="من" en="From" /><b>{org(x.from)}</b></div><div className="line"><T ar="إلى" en="To" /><b>{org(x.to)}</b></div>{x.cc.length ? <div className="line"><T ar="نسخة تلقائية" en="Automatic copy" /><b>{x.cc.map(org).join('، ')}</b></div> : null}
          {x.due ? <div className="line"><T ar="آخر موعد للرد" en="Reply by" /><b><N>{day(x.due)}</N></b></div> : null}
          {x.escalated ? <p className="pill red"><T ar="صُعّد إلى المستوى الأعلى" en="Escalated one level up" /></p> : null}{x.reply ? <div className="card green"><b><T ar="الرد" en="Reply" /></b><p>{x.reply}</p></div> : null}
          {ops.includes('reply') ? <label className="field"><T ar="نص الرد" en="Reply text" /><textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label> : null}
          {ops.length ? <div className="row">{ops.map((o) => <Btn key={o} kind={o === 'return' || o === 'reopen' ? 'sm red' : 'sm fill'} x={OPS[o]} disabled={o === 'reply' && !text.trim()} go={() => { d({ t: 'letterOp', id: x.id, op: o, text: o === 'reply' ? text.trim() : undefined }); setText('') }} />)}</div> : <p className="small muted"><T ar="لا يوجد إجراء متاح لك الآن" en="No action is open to you right now" /></p>}
          {isOpen(x) && !x.escalated ? <Btn kind="sm" ar="محاكاة: انقضت المهلة" en="Simulate: deadline passed" go={() => d({ t: 'letterLate', id: x.id })} /> : null}
          <h3><T ar="خط سير الخطاب" en="Letter history" /></h3>{x.trail.map((e, i) => <div key={i} className="line small"><span>{t(e.who)}: {t(e.what)}</span><N>{day(e.ts)} {clock(e.ts)}</N></div>)}
        </div> : null}
        {!x && !writing ? <div className="card center muted"><T ar="اختر خطابًا أو اكتب خطابًا جديدًا" en="Choose a letter or write a new one" /></div> : null}
      </div>
    </div>
  </>
}

export function Finale() {
  const { s } = useApp(), t = useT(), n = SERVICES.length - 1, on = (id: string) => s.touched.includes(id)
  return <div className="hero center"><h1><T ar="ما رأيتموه خدمة واحدة، والبقية على النهج نفسه." en="What you just saw is one service. Imagine the rest." /></h1>
    <svg viewBox="0 0 640 400" style={{ direction: 'ltr', width: '100%', maxWidth: 760, maxHeight: '52dvh' }} role="img" aria-label={t(l('الخدمات التي مرّت بها القصة', 'Services this story touched'))}>
      {SERVICES.slice(1).map((x, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, cx = 320 + Math.cos(a) * 225, cy = 200 + Math.sin(a) * 145; return <g key={x.id} className={`node ${on(x.id) ? 'on' : ''}`} style={{ transitionDelay: `${i * .25}s` }}><line x1="320" y1="200" x2={cx} y2={cy} stroke="#3fcf9f" strokeWidth="3" /><rect x={cx - 82} y={cy - 24} width="164" height="48" rx="14" fill={on(x.id) ? '#0c6e5e' : '#24403a'} stroke="#3fcf9f" /><text x={cx} y={cy + 6} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">{s.lang === 'en' ? x.name.en : x.name.ar}</text></g> })}
      <circle cx="320" cy="200" r="56" fill="#c98a28" /><text x="320" y="208" textAnchor="middle" fontSize="25" fontWeight="700" fill="#1d1402">{s.lang === 'en' ? APP.service.en : APP.service.ar}</text></svg>
    <p className="muted"><T ar="المضيء: الخدمات التي مرّت القصة ببدايتها" en="Lit: services whose first step this story passed through" /></p></div>
}
