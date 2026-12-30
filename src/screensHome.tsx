import { useState } from 'react'
import { APP } from './config'
import { Icon, type IconName } from './Icon'
import { JOB_GROUPS, STORY_GROUPS } from './profile/main/roles'
import { dep } from './org'
import { l, type L } from './rules'
import { STORIES } from './profile/sample/stories'
import { FILMS, lengthOf } from './profile/sample/films'
import { Doors } from './screensRoles'
import type { Screen } from './state'
import { capNow } from './accounts'
import { typesOf } from './catalog'
import { mayAsk } from './duty'
import { NotFound } from './screensGrid'
import { SERVICES5 } from './profile/main/doors'
import { Tabs } from './screensHospital'
import { Btn, N, RealHelp, T, useApp, useT } from './ui'
import { U } from './profile/main/units'
import { given } from './layout'
import { found } from './search'
import { owns } from './owners'
import { openOffer } from './screensSay'
import { Badge } from './screensNext'
import { offer, searched } from './talk'
import type { Mode } from './profile/main/modes'

/** The length of a film, counted from its scenes. */
const minutes = (ms: number) => { const n = Math.round(ms / 1000); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }
export function Home() {
  const { d, play } = useApp()
  return <>
    <div className="top"><h1><T x={APP.platform} /></h1><p className="slogan"><T ar="أسهل للمريض. أيسر لمقدم الخدمة. أوضح لمتخذ القرار." en="Easier for patients. Simpler for providers. Clearer for decision makers." /></p><p className="lead"><T ar="قل ما تحتاجه، ونحدد لك: مكالمة، أو موعد في مكان قريب، أو زيارة في منزلك. ثم تابع طلبك حتى ينتهي." en="Say what you need. We set a call, a nearby visit or a home visit. Then follow it to the end." /></p><span className="tag"><T ar="نموذج مقترح · بيانات توضيحية" en="Proposed prototype · illustrative data" /></span></div>
    <RealHelp />
    <h2><T ar="من أنت؟" en="Who are you?" /></h2>
    <Doors />
    <div className="two-up films">{FILMS.map((x) => <button type="button" key={x.id} className="btn with" onClick={() => play(x.id)}><Icon n="play" size={20} /><span><T x={x.title} /> <small><N>{minutes(lengthOf(x))}</N></small></span></button>)}</div>
    <div className="quiet"><button type="button" onClick={() => d({ t: 'nav', to: 'services' })}><T ar="كل الخدمات" en="All services" /></button><button type="button" onClick={() => d({ t: 'nav', to: 'published' })}><T ar="ما ننشره للناس" en="What we publish" /></button><button type="button" onClick={() => d({ t: 'nav', to: 'about' })}><T ar="عن المنصة" en="About the platform" /></button></div>
  </>
}

/** Every live service, once, under one heading. */
export const CATALOG: { name: L; xs: { to: Screen; i: IconName; name: L; sub: L }[] }[] = [
  { name: l('رعاية المريض', 'Patient care'), xs: [
    { to: 'me', i: 'me', name: l('ملفي وخدماتي', 'My record and services'), sub: l('حجز وملف ووثائق وتذكير بالمواعيد', 'Booking, record, documents and reminders') },
    { to: 'hospital', i: 'hospital', name: l('المستشفى والوحدة والعيادة', 'Hospital, unit and clinic'), sub: l('ملف المريض وطلبات الأقسام', 'The patient’s record and department orders') },
    { to: 'visits', i: 'visits', name: l('الزيارات المنزلية', 'Home visits'), sub: l('قياس الضغط في المنزل', 'Blood pressure measured at home') },
    { to: 'doctor', i: 'doctor', name: l('المتابعة عن بعد', 'Remote follow-up'), sub: l('تنبيهات القراءات ورد الطبيب', 'Reading alerts and the doctor’s response') },
    { to: 'review', i: 'done', name: l('مراجعة الصيدلي الإكلينيكي', 'Clinical pharmacist review'), sub: l('قبل تجهيز الدواء', 'Before a medicine is prepared') },
    { to: 'rx', i: 'rx', name: l('الروشتات', 'Prescriptions'), sub: l('من الطبيب إلى الصيدلية', 'From doctor to pharmacy') },
    { to: 'refer', i: 'refer', name: l('الإحالات', 'Referrals'), sub: l('حجز ومتابعة حتى وصول المريض', 'Booked and followed until the patient arrives') },
    { to: 'samples', i: 'samples', name: l('العينات', 'Samples'), sub: l('من أخذ العينة إلى النتيجة', 'From taking the sample to the result') },
    { to: 'unit', i: 'unit', name: l('تجهيز الأدوية والمستلزمات', 'Medicines and supplies'), sub: l('أدوية المرضى ومخزون الرائدات', 'Patients’ medicines and visitors’ stock') },
    { to: 'family', i: 'family', name: l('القياس بجهاز الأسرة', 'Family device readings'), sub: l('قراءة أسبوعية من المنزل', 'A weekly reading from home') },
    { to: 'physio', i: 'physio', name: l('العلاج الطبيعي', 'Physiotherapy'), sub: l('تمارين منزلية بمتابعة الكاميرا', 'Home exercises followed by the camera') },
    { to: 'sms', i: 'sms', name: l('الرسائل والمكالمات', 'Messages and calls'), sub: l('رسائل المريض وردوده', 'The patient’s messages and replies') },
    { to: 'tourism', i: 'tourism', name: l('السياحة العلاجية', 'Medical tourism'), sub: l('رحلة مقترحة في 4 خطوات', 'A proposed journey in 4 steps') },
  ] },
  { name: l('التأمين والدفع', 'Insurance and payment'), xs: [
    { to: 'cover', i: 'cover', name: l('التغطية والمطالبات', 'Cover and claims'), sub: l('موافقة قبل الخدمة ومطالبة بعدها', 'Approval before the service, a claim after') },
  ] },
  { name: l('العاملون', 'Staff'), xs: [
    { to: 'hr', i: 'hr', name: dep(U.staff), sub: l('ملف الموظف ومؤهلاته وتدريبه', 'Employee file, qualifications and training') },
    { to: 'staff', i: 'staff', name: l('القوى العاملة والتكليف', 'Workforce and placement'), sub: l('العجز والزيادة في كل منشأة', 'Shortage and surplus in every facility') },
  ] },
  { name: l('الإدارة والتخطيط', 'Administration and planning'), xs: [
    { to: 'hub', i: 'hub', name: l('المعاملات', 'Requests'), sub: l('معاملات وتقارير وتوجيهات بمواعيدها', 'Requests, reports and directives with due dates') },
    { to: 'letters', i: 'letters', name: l('البريد', 'Mail'), sub: l('خطابات بين {sectors} و{directorates}', 'Letters between {sectors} and {directorates}') },
    { to: 'between', i: 'between', name: l('الجهات والعلاقات', 'Bodies and relations'), sub: l('التبعية والمفتوح بين كل جهتين', 'Who reports to whom, and what is open') },
    { to: 'work', i: 'office', name: l('عملي', 'My work'), sub: l('ما ينتظرني وسجل عملي وتخصصي ولجاني', 'My waiting work, register, specialty and committees') },
    { to: 'affairs', i: 'papers', name: l('شئوني الوظيفية', 'My job affairs'), sub: l('إجازة وحضور ونوبات وعهدة وراتب', 'Leave, attendance, shifts, items and pay') },
    { to: 'plan', i: 'plan', name: l('الخطة والتمويل', 'Plan and funding'), sub: l('من الهدف إلى البند إلى التمويل', 'From goal to budget line to funding') },
    { to: 'money', i: 'money', name: l('أين ذهب المال؟', 'Where did the money go?'), sub: l('من البند إلى الخدمة، وبالعكس', 'From the line to the service, and back') },
    { to: 'stock', i: 'stock', name: l('رصيد المخازن والأجهزة', 'Stock and devices'), sub: l('الصنف والتشغيلة والصلاحية والمكان', 'Item, batch, expiry and place') },
    { to: 'openings', i: 'lock', name: l('الفتح الطارئ للملفات', 'Emergency openings'), sub: l('مراجعة من فتح ملفًا ولماذا', 'Who opened a record, and why') },
    { to: 'flows', i: 'flows', name: l('سير العمل لكل إدارة', 'Each department’s workflow'), sub: l('خطوات المعاملة ومراجعتها واعتمادها', 'Request steps, their review and approval') },
    { to: 'tree', i: 'tree', name: l('هيكل {ministry}', '{ministry.a} structure'), sub: l('الإدارات والمنشآت والوظائف والتفويض', 'Departments, facilities, posts and delegation') },
    { to: 'sites', i: 'home', name: l('سجل المنشآت', 'Facility register'), sub: l('الترخيص والمرور والاعتماد والتعاقد', 'Licence, visits, accreditation and contract') },
    { to: 'find', i: 'legal', name: l('تحقق قبل أن تذهب', 'Check before you go'), sub: l('مكان أو طبيب أو عبوة دواء، دون تسجيل دخول', 'A place, a doctor or a pack, with no sign-in') },
    { to: 'pracs', i: 'card', name: l('السجل المهني', 'Professional register'), sub: l('الترخيص والنقاط والنوبات', 'Licence, points and shifts') },
    { to: 'liab', i: 'voice', name: l('المسئولية الطبية', 'Medical liability'), sub: l('شكوى خطأ طبي بمدة معروفة', 'A medical error complaint with a known period') },
    { to: 'amb', i: 'sos', name: l('الإسعاف', 'Ambulance'), sub: l('البلاغ والرحلة والتسليم بتوقيعين', 'Call, trip and a handover with two signatures') },
    { to: 'payer', i: 'connect', name: l('من يدفع', 'Who pays'), sub: l('نظام واحد لكل مواطن، وحساب كل جهة', 'One system for each citizen, and each body’s account') },
    { to: 'track', i: 'supply', name: l('تتبع الدواء والأجهزة', 'Medicine and device tracking'), sub: l('عبوة وشحنة وتشغيلة ورقم وطني للجهاز', 'Packs, shipments, batches and device numbers') },
    { to: 'bodies', i: 'rollout', name: l('الهيئات والجهات', 'Health bodies'), sub: l('صفحة لكل جهة: عملها وهيكلها وعلاقاتها', 'A page for each: work, structure and links') },
    { to: 'master', i: 'master', name: l('البيانات الأساسية', 'Master data'), sub: l('الخدمات والمنشآت ونقل التبعية', 'Services, facilities and transfers') },
  ] },
  { name: l('الرقابة', 'Oversight'), xs: [
    { to: 'controls', i: 'controls', name: l('اختبر الضوابط', 'Test the controls'), sub: l('اختر مخالفة، وشاهد كيف تُمنع', 'Choose a violation and see it blocked') },
    { to: 'audit', i: 'audit', name: l('المراجعة الداخلية', 'Internal audit'), sub: l('البلاغات والعينات العشوائية', 'Reports and random samples') },
    { to: 'log', i: 'log', name: l('السجل المختوم', 'Sealed log'), sub: l('كل إجراء بصاحبه ووقته', 'Every action with who and when') },
    { to: 'checkdoc', i: 'checkdoc', name: l('التحقق من وثيقة', 'Check a document'), sub: l('تأكد من الوثيقة برمزها', 'Confirm a document by its code') },
  ] },
  { name: l('البيانات والمؤشرات', 'Data and indicators'), xs: [
    { to: 'brief', i: 'brief', name: l('الموجز التنفيذي', 'Executive brief'), sub: l('المريض والخدمة والمال والقرار', 'Patient, service, money and decisions') },
    { to: 'published', i: 'published', name: l('ما ننشره للناس', 'What we publish'), sub: l('أرقام مجمعة دون أسماء', 'Totals with no names') },
    { to: 'healthmap', i: 'healthmap', name: l('الخريطة الصحية', 'Health map'), sub: l('وقائية وعلاجية ووبائية ومالية', 'Prevention, treatment, epidemics and finance') },
    { to: 'now', i: 'decision', name: l('صحة {country} الآن', '{country}’s health now'), sub: l('ستة أرقام تُفتح حتى آخر سجل', 'Six figures, each open to its last record') },
    { to: 'reports', i: 'overview', name: l('التقارير والإحصائيات', 'Reports and statistics'), sub: l('اسأل بالكلام، وشاهد كيف حُسب الرقم', 'Ask in words, and see how it was counted') },
    { to: 'study', i: 'findings', name: l('بحث على بيانات المنصة', 'Research on platform data'), sub: l('من السؤال إلى نتيجة مفحوصة، دون هوية', 'From a question to a checked result, with no identity') },
    { to: 'kpis', i: 'kpis', name: l('مؤشرات الأداء', 'Performance indicators'), sub: l('تُحسب من أوقات الخدمة', 'Calculated from service times') },
  ] },
]
/** What a citizen opens. Everything else belongs to those who work here. */
const FOR_ALL: Screen[] = ['me', 'family', 'sms', 'physio', 'find', 'payer', 'liab', 'tourism', 'checkdoc', 'published']
export function Services() {
  const { s, d } = useApp(), t = useT(), c = capNow(s), [q, setQ] = useState(''), [who, setWho] = useState<'ask' | 'work'>(c && !c.pid ? 'work' : 'ask'), hit = (...xs: L[]) => found(q, ...xs), k = q.trim()
  const shown = CATALOG.map((g) => ({ ...g, xs: g.xs.filter((x) => (k || owns(c, x.to)) && (k ? hit(x.name, x.sub, g.name) : FOR_ALL.includes(x.to) === (who === 'ask'))) })).filter((g) => g.xs.length)
  // A search finds the service itself, and opens it for whoever may use it.
  const own = !k ? [] : !c || c.pid ? [...new Map([...searched(k), ...SERVICES5.filter((x) => given(x) && hit(x.name)).map((x) => offer(String(x.no)))].filter((x) => !x.where).map((x) => [x.id, x])).values()].slice(0, 8).map((x) => ({ id: `c${x.id}`, name: x.name, ways: x.ways as Mode[] | null, go: () => { if (!c) d({ t: 'sign', id: 'pt:p1' }); for (const a of openOffer(x)) d(a); d({ t: 'nav', to: 'roles' }) } }))
    : typesOf(s).filter((x) => x.side === 'staff' && mayAsk(c, x) && hit(x.name)).slice(0, 8).map((x) => ({ id: x.id, name: x.name, ways: null as Mode[] | null, go: () => { d({ t: 'hub', tab: 'new', sel: null, want: x.id }); d({ t: 'nav', to: 'hub' }) } }))
  const Card = (x: (typeof CATALOG)[number]['xs'][number]) => <button type="button" key={x.to} className="card pick menu" onClick={() => d({ t: 'nav', to: x.to })}><Icon n={x.i} size={28} /><span><b><T x={x.name} /></b><span className="small muted"><T x={x.sub} /></span></span></button>
  return <>
    <label className="field"><T ar="ابحث عن خدمة" en="Find a service" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: روشتة', 'e.g. prescription'))} /></label>
    {k ? null : <Tabs<'ask' | 'work'> at={who} go={setWho} xs={[['ask', l('للمواطن', 'For citizens')], ['work', l('للعاملين', 'For staff')]]} />}
    {own.length ? <section className="card"><h2><T ar="ابدأ الخدمة" en="Start the service" /></h2><div className="grid wide">{own.map((x) => <button type="button" key={x.id} className="card pick menu tile" onClick={x.go}><b><T x={x.name} /></b>{x.ways ? <Badge w={x.ways} /> : null}</button>)}</div></section> : null}
    {who === 'work' && !k ? shown.map((g, i) => <details key={g.name.en} className="card" open={!i}><summary><b><T x={g.name} /></b> <span className="count">{g.xs.length}</span></summary><div className="grid wide">{g.xs.map(Card)}</div></details>) : <div className="grid wide">{shown.flatMap((g) => g.xs).map(Card)}</div>}
    {shown.length || own.length ? null : <div className="card center muted"><T ar="لا توجد خدمة بهذا الاسم. جرّب كلمة أخرى." en="No service by that name. Try another word." /></div>}
    <NotFound />
    <Btn ar="شاهد القصص" en="See the stories" go={() => d({ t: 'nav', to: 'stories' })} />
  </>
}

export function StoryList({ ids }: { ids: string[] }) {
  const { play } = useApp()
  return <div className="grid wide">{ids.map((id) => { const x = STORIES.find((y) => y.id === id); return !x ? null : <button type="button" key={id} className="card pick menu" onClick={() => play(id)}><Icon n="film" size={28} /><span><b><T x={x.title} /></b><span className="small muted"><T x={x.sub} /></span></span></button> })}</div>
}
export function Stories() {
  return <>{JOB_GROUPS.map((g) => <section key={g.id} className="stack"><h2><T x={g.name} /></h2><StoryList ids={STORY_GROUPS[g.id].slice(0, 3)} />{STORY_GROUPS[g.id].length > 3 ? <details className="card fold"><summary><b><T ar="المزيد" en="More" /></b> <span className="count"><N>{STORY_GROUPS[g.id].length - 3}</N></span></summary><StoryList ids={STORY_GROUPS[g.id].slice(3)} /></details> : null}</section>)}</>
}
