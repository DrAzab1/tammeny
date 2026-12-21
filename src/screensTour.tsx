import { useState } from 'react'
import { DOCS } from './care'
import { count } from './count'
import { finalLevel, l, type L, type Level } from './rules'
import { Btn, Kpi, LEVEL, N, Pill, T, To, useApp, useT } from './ui'

/** One row of a simple bar chart: label, value, and a bar that shares one scale with its siblings. */
function Bars({ rows, unit }: { rows: { x: L; v: number; tone?: string }[]; unit: L }) {
  const t = useT(), max = Math.max(1, ...rows.map((r) => r.v))
  return <div className="bars" role="table">{rows.map((r) => <div key={r.x.en} className="bar-row" role="row" title={`${t(r.x)}: ${r.v} ${t(unit)}`}>
    <span role="cell" className="bar-x">{r.tone ? <i className={`dot ${r.tone}`} aria-hidden="true" /> : null}<T x={r.x} /></span>
    <span role="cell" className="bar-track"><span className={`bar-fill ${r.tone ?? ''}`} style={{ inlineSize: `${(r.v / max) * 100}%` }} /></span>
    <b role="cell" className="ltr bar-v">{r.v}</b></div>)}</div>
}

/** The end of the guided tour: numbers counted live from what happened in this demo, on this device. */
export function Overview() {
  const { s, d } = useApp()
  const done = s.readings.filter((r) => r.done), by = (k: Level) => done.filter((r) => finalLevel(r) === k).length
  const docs = Object.values(s.charts).reduce((n, c) => n + c.docs.length, 0)
  const paid = s.claims.filter((c) => ['pay', 'payLogged', 'paidAfter'].includes(c.status)).length
  const held = s.claims.filter((c) => ['hold', 'asked', 'review'].includes(c.status)).length
  const refused = s.claims.filter((c) => ['reject', 'refused'].includes(c.status)).length
  const open = s.tx.filter((x) => x.status === 'open' || x.status === 'returned').length, closedTx = s.tx.filter((x) => x.status === 'done').length
  return <>
    <div className="row no-print"><Btn kind="sm fill" ar="طباعة صفحة واحدة أو حفظها PDF" en="Print one page or save as PDF" go={() => window.print()} /></div>
    <div className="card note"><b><T ar="لوحة توضيحية" en="Illustrative overview" /></b> <span className="small"><T ar="كل رقم هنا محسوب الآن مما حدث في هذه التجربة على هذا الجهاز، وليس إحصاءً حقيقيًا." en="Every number here is counted now from what happened in this demo on this device. None is a real statistic." /></span></div>
    <div className="grid">
      <Kpi x={l('مرضى في التجربة', 'Demo patients')} v={s.patients.length} />
      <Kpi x={l('قراءات منزلية', 'Home readings')} v={done.length} go={() => d({ t: 'nav', to: 'ministry' })} />
      <Kpi x={l('تنبيهات أُغلقت بإجراء مسجّل', 'Alerts closed with a recorded action')} v={<N>{s.alerts.filter((a) => a.closed).length} / {s.alerts.length}</N>} tone="green" go={() => d({ t: 'nav', to: 'doctor' })} />
      <Kpi x={l('وثائق صدرت من الملف', 'Documents issued from the record')} v={docs} />
      <Kpi x={l('خطوات في السجل المختوم', 'Steps in the sealed log')} v={s.log.length} go={() => d({ t: 'nav', to: 'log' })} />
      <Kpi x={l('محاولات أوقفتها الضوابط', 'Attempts stopped by controls')} v={s.blocked.length} tone={s.blocked.length ? 'red' : ''} go={() => d({ t: 'nav', to: 'controls' })} />
    </div>
    <div className="cols two">
      <div className="card"><h3><T ar="القراءات المنزلية حسب النتيجة" en="Home readings by result" /></h3>
        {done.length ? <Bars unit={l('قراءة', 'readings')} rows={(['green', 'yellow', 'red'] as Level[]).map((k) => ({ x: LEVEL[k], v: by(k), tone: k }))} /> : <p className="small muted"><T ar="لا توجد قراءات بعد. شغّل الجولة أو جرّب دور الرائدة." en="No readings yet. Run the tour or try the visitor role." /></p>}</div>
      <div className="card"><h3><T ar="مطالبات التأمين" en="Insurance claims" /></h3>
        <Bars unit={l('مطالبة', 'claims')} rows={[{ x: l('دُفعت', 'Paid'), v: paid, tone: 'green' }, { x: l('موقوفة للمراجعة', 'Held for review'), v: held, tone: 'yellow' }, { x: l('مرفوضة', 'Refused'), v: refused, tone: 'red' }]} /></div>
      <div className="card"><h3><T ar="معاملات الوزارة" en="Ministry requests" /></h3>
        <Bars unit={l('معاملة', 'requests')} rows={[{ x: l('مفتوحة ولها مسئول', 'Open, with an owner'), v: open }, { x: l('أُنجزت', 'Completed'), v: closedTx }]} /></div>
      <div className="card"><h3><T ar="وثائق يمكن إصدارها من الملف" en="Documents the record can issue" /></h3><p className="small muted"><T ar={`${count(DOCS.length, 'kind').ar}، تصدر فقط عندما يكون التحليل أو الكشف موجودًا وساريًا في الملف.`} en={`${DOCS.length} kinds, issued only when the test or check is already valid in the record.`} /></p>
        <div className="row"><Btn kind="sm" ar="من يتصل بمن؟" en="Who connects with whom?" go={() => d({ t: 'nav', to: 'connect' })} /><Btn kind="sm" ar="السياحة العلاجية" en="Medical tourism" go={() => d({ t: 'nav', to: 'tourism' })} /></div></div>
    </div>
  </>
}

// ---- Who connects with whom: each link is a proposal, not a claim that it exists ----
interface Link { name: L; inside: boolean; gives: L; gets: L; owner: L }
const LINKS: Link[] = [
  { inside: true, name: l('السياحة العلاجية', 'Medical tourism'), gives: l('الباقات العلاجية المعتمدة وطلبات المرضى من الخارج', 'Approved treatment packages and requests from abroad'), gets: l('المنشآت المعتمدة وطاقتها، ومتابعة المريض بعد سفره', 'Accredited facilities and capacity, and follow-up after travel'), owner: l('الإدارة المختصة بالسياحة العلاجية', 'The medical tourism department') },
  { inside: true, name: l('المشروعات ومتابعتها والإنشاءات', 'Projects, follow-up and construction'), gives: l('مواعيد تسليم المنشآت الجديدة ونسب التنفيذ', 'Handover dates and progress of new facilities'), gets: l('أماكن العجز وحجم العمل الفعلي لترتيب الأولويات', 'Service gaps and real workload to set priorities'), owner: l('قطاع المشروعات', 'Projects sector') },
  { inside: true, name: l('التخطيط', 'Planning'), gives: l('الخطط والمستهدفات المعتمدة', 'Approved plans and targets'), gets: l('مؤشرات الخدمة والعجز بالأرقام لكل منطقة', 'Service indicators and gaps by area, in numbers'), owner: l('الإدارة المختصة بالتخطيط', 'The planning department') },
  { inside: true, name: l('الموازنة', 'Budget'), gives: l('الاعتمادات المتاحة لكل بند', 'Available allocations per line'), gets: l('الارتباطات والصرف من المعاملات لحظة حدوثها', 'Commitments and payments from requests as they happen'), owner: l('الإدارة المختصة بالموازنة', 'The budget department') },
  { inside: false, name: l('هيئة الدواء المصرية', 'Egyptian Drug Authority'), gives: l('بيانات تسجيل الأدوية والتتبع الدوائي وسحب التشغيلات', 'Drug registration, tracking and batch recalls'), gets: l('بلاغات الأعراض الجانبية ونقص الأدوية من الصرف الفعلي', 'Side-effect reports and shortages seen at dispensing'), owner: l('هيئة الدواء المصرية', 'Egyptian Drug Authority') },
  { inside: false, name: l('هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority'), gives: l('قرارات المطالبات والتغطية', 'Claim and coverage decisions'), gets: l('المطالبات بأختامها الأربعة والخدمة المقدّمة فعلًا', 'Claims with their four stamps and the care actually given'), owner: l('هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority') },
  { inside: false, name: l('هيئة الرعاية الصحية', 'Egypt Healthcare Authority'), gives: l('خدمات منشآتها في محافظات التأمين الشامل', 'Services of its facilities in universal insurance governorates'), gets: l('ملف المريض نفسه عند انتقاله بين المنشآت', 'The same patient record when the patient moves between facilities'), owner: l('هيئة الرعاية الصحية', 'Egypt Healthcare Authority') },
  { inside: false, name: l('الهيئة العامة للاعتماد والرقابة الصحية', 'GAHAR'), gives: l('مستوى اعتماد كل منشأة', 'Each facility’s accreditation level'), gets: l('مؤشرات الجودة وسلامة المرضى من الخدمة نفسها', 'Quality and patient-safety indicators from the service itself'), owner: l('الهيئة العامة للاعتماد والرقابة الصحية', 'GAHAR') },
  { inside: false, name: l('هيئة الشراء الموحد والإمداد والتموين الطبي', 'Unified Procurement Authority'), gives: l('العقود والأصناف المتاحة ومواعيد التوريد', 'Contracts, available items and delivery dates'), gets: l('طلبات الصرف والأرصدة قبل النفاد', 'Dispensing requests and stock before it runs out'), owner: l('هيئة الشراء الموحد', 'Unified Procurement Authority') },
  { inside: false, name: l('السفارات: الملحقون الطبيون والإداريون', 'Embassies: medical and administrative attachés'), gives: l('معلومات الطلب على العلاج في كل بلد', 'Demand for treatment in each country'), gets: l('المنشآت المعتمدة والباقات لاستخدامها في التسويق', 'Accredited facilities and packages for marketing'), owner: l('وزارة الخارجية بالتنسيق مع الوزارة', 'Foreign Affairs, with the Ministry') },
]
function Node({ x, sel, go }: { x: Link; sel: boolean; go: () => void }) {
  return <button type="button" className={`card pick link ${sel ? 'on' : ''}`} aria-pressed={sel} onClick={go}><b><T x={x.name} /></b><Pill tone="yellow" x={l('ربط مقترح', 'Proposed link')} /></button>
}
export function Connect() {
  const [sel, pick] = useState(0), x = LINKS[sel]
  // On a phone the details sit above the list, so bring them into view after a tap.
  const setSel = (i: number) => { pick(i); if (innerWidth < 760) document.querySelector('.core')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  return <>
    <div className="card note small"><T ar="خريطة مقترحة: كل خط هنا اقتراح للنقاش، وليس ربطًا قائمًا. الربط الفعلي يحتاج إلى اتفاق مع كل جهة ومراجعة قانونية وفنية." en="A proposed map: every line here is a proposal for discussion, not an existing connection. Real links need an agreement with each body plus legal and technical review." /></div>
    <div className="hubmap">
      <div className="side"><h3><T ar="داخل الوزارة" en="Inside the Ministry" /></h3>{LINKS.map((y, i) => y.inside ? <Node key={y.name.en} x={y} sel={i === sel} go={() => setSel(i)} /> : null)}</div>
      <div className="core"><div className="core-dot"><T ar="المنصة الطبية الموحدة" en="Unified Medical Platform" /></div>
        <div className="card flow"><h3><T x={x.name} /></h3>
          <p><b><T ar="إلى المنصة" en="To the platform" /><To /></b> <T x={x.gives} /></p>
          <p><b><T ar="من المنصة" en="From the platform" /><To /></b> <T x={x.gets} /></p>
          <p className="small muted"><T ar="المسئول عن صحة البيانات: " en="Responsible for the data: " /><T x={x.owner} /></p></div></div>
      <div className="side"><h3><T ar="خارج الوزارة" en="Outside the Ministry" /></h3>{LINKS.map((y, i) => y.inside ? null : <Node key={y.name.en} x={y} sel={i === sel} go={() => setSel(i)} />)}</div>
    </div>
  </>
}

// ---- Medical tourism, from the author's proposal. Places and price positions are invented for the demo ----
const SPECS: L[] = [l('طب الأسنان وخلع الضروس', 'Dentistry and extractions'), l('الولادة', 'Childbirth'), l('الليزك وتصحيح الإبصار', 'LASIK and vision correction'), l('تصحيح تشوهات العمود الفقري', 'Spinal deformity correction'), l('زراعة الشعر', 'Hair transplant'), l('عمليات التجميل', 'Cosmetic surgery'), l('عمليات التكميم', 'Sleeve gastrectomy'), l('الاستشفاء والتأهيل', 'Recovery and rehabilitation')]
const WHO: [L, L][] = [
  [l('مريض من الخارج', 'Patient from abroad'), l('الأولوية لمن لا يغطيه تأمين في بلده', 'Priority to people without insurance cover at home')],
  [l('شركة تأمين في الخارج', 'Insurer abroad'), l('تعاقد مباشر على باقات محددة السعر', 'A direct contract on fixed-price packages')],
  [l('وكالة سياحة علاجية', 'Medical travel agency'), l('باقة كاملة: علاج وإقامة وبرنامج سياحي', 'A full package: treatment, stay and a tourism programme')],
]
const FROM: L[] = [l('بلد أ', 'Country A'), l('بلد ب', 'Country B'), l('بلد ج', 'Country C')]
const PRICE: [string, L][] = [['green', l('أقل من سعرها في بلد المريض', 'Lower than in the patient’s country')], ['yellow', l('قريب من سعرها في بلد المريض', 'About the same as in the patient’s country')], ['red', l('أعلى من سعرها في بلد المريض', 'Higher than in the patient’s country')]]
const PLACES: [L, L, L][] = [
  [l('منشأة توضيحية 1 · القاهرة', 'Sample facility 1 · Cairo'), l('معتمدة (مستوى توضيحي)', 'Accredited (sample level)'), l('فندقان قريبان · 40 غرفة متاحة', '2 hotels nearby · 40 rooms free')],
  [l('منشأة توضيحية 2 · الإسكندرية', 'Sample facility 2 · Alexandria'), l('معتمدة (مستوى توضيحي)', 'Accredited (sample level)'), l('3 فنادق قريبة · 65 غرفة متاحة', '3 hotels nearby · 65 rooms free')],
  [l('منشأة توضيحية 3 · جنوب سيناء', 'Sample facility 3 · South Sinai'), l('اعتماد مبدئي (مستوى توضيحي)', 'Provisional (sample level)'), l('فندق قريب · 25 غرفة متاحة', '1 hotel nearby · 25 rooms free')],
]
const RUN: [L, L][] = [
  [l('لجنة عليا', 'A higher committee'), l('تضم ممثلين عن الصحة والسياحة والآثار والمالية والخارجية والاتصالات، وخبراء في التسويق والتعاون الدولي والتحول الرقمي', 'Health, tourism and antiquities, finance, foreign affairs and communications, with experts in marketing, international cooperation and digital transformation')],
  [l('الوجهات والتكلفة', 'Destinations and cost'), l('اختيار المدن والمستشفيات والفنادق وقدرتها الاستيعابية، وتحديد التكلفة الفعلية لكل خدمة', 'Choosing cities, hospitals and hotels with their capacity, and the real cost of each service')],
  [l('الدول والتخصصات', 'Countries and specialties'), l('دول مستهدفة على مراحل، وخطة لكل دولة وكل تخصص حسب موقع السعر فيها', 'Target countries in phases, with a plan per country and specialty based on where the price stands')],
  [l('السفارات', 'Embassies'), l('الملحق الطبي والملحق الإداري يجمعان معلومات الطلب ويسوّقان الخدمات', 'The medical and administrative attachés gather demand information and market the services')],
  [l('الترويج', 'Promotion'), l('أفلام دعائية احترافية تعرض الرحلة كاملة: السفر والفندق والمستشفى والغرفة والفريق الطبي', 'Professional films that show the whole trip: travel, hotel, hospital, room and medical team')],
  [l('المراحل', 'Phases'), l('مرحلة أولى 6 أشهر للتجهيز، ثم 3 أشهر للترويج وبدء التسويق، ثم تقييم وتعديل خلال عام', 'A 6-month set-up phase, then 3 months of promotion and launch, then review and adjustment within a year')],
]
export function Tourism() {
  const [step, setStep] = useState(0), [who, setWho] = useState(0), [spec, setSpec] = useState(0), [from, setFrom] = useState(0), [place, setPlace] = useState(0)
  const steps = [l('الطلب', 'The request'), l('المنشأة والإقامة', 'Facility and stay'), l('بعد التعافي', 'After recovery'), l('بعد السفر', 'After travel')]
  const price = PRICE[(spec + from * 2) % 3]
  return <>
    <div className="card note small"><T ar="رحلة مقترحة مبنية على مقترح (خطة استراتيجية لتعزيز ملف السياحة العلاجية في مصر) للدكتور أحمد محمود العزب. أسماء المنشآت والفنادق ومواقع الأسعار افتراضية للعرض فقط." en="A proposed journey based on Dr. Ahmed Mahmoud ElAzab's proposal for strengthening medical tourism in Egypt. Facility and hotel names and price positions are invented for presentation only." /></div>
    <ol className="steps">{steps.map((x, i) => <li key={x.en}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}><N>{i + 1}</N> <T x={x} /></button></li>)}</ol>
    {step === 0 ? <div className="card"><h3><T ar="من يطلب؟" en="Who is asking?" /></h3><div className="row">{WHO.map(([x], i) => <Btn key={x.en} kind="sm" x={x} pressed={i === who} go={() => setWho(i)} />)}</div><p className="small muted"><T x={WHO[who][1]} /></p>
      <h3><T ar="اختر التخصص" en="Choose a specialty" /></h3><div className="row">{SPECS.map((x, i) => <Btn key={x.en} kind="sm" x={x} pressed={i === spec} go={() => setSpec(i)} />)}</div>
      <h3><T ar="من أي بلد؟" en="From which country?" /></h3><div className="row">{FROM.map((x, i) => <Btn key={x.en} kind="sm" x={x} pressed={i === from} go={() => setFrom(i)} />)}</div>
      <Btn kind="fill" ar="اعرض المنشآت" en="Show facilities" go={() => setStep(1)} /></div> : null}
    {step === 1 ? <div className="stack">
      {PLACES.map(([n, acc, hotel], i) => <button type="button" key={n.en} className={`card pick ${i === place ? 'on' : ''}`} aria-pressed={i === place} onClick={() => setPlace(i)}><b><T x={n} /></b><span className="small"><Pill tone="green" x={acc} /> <T x={hotel} /></span></button>)}
      <div className={`card ${price[0]}`}><h3><T ar="موقع السعر في مصر" en="Where the price stands in Egypt" /></h3><Pill x={SPECS[spec]} /> <Pill x={FROM[from]} /><p><b><T x={price[1]} /></b></p>
        <p className="small"><T ar="مثال توضيحي. موقع السعر الحقيقي لكل تخصص ولكل دولة تحدده اللجنة المختصة بعد دراسة التكلفة الفعلية." en="An illustrative example. The real price position per specialty and country is set by the committee after a study of real cost." /></p>
        <Btn kind="fill" ar="تم العلاج، التالي" en="Treated, next" go={() => setStep(2)} /></div></div> : null}
    {step === 2 ? <div className="card"><h3><T ar="برنامج متكامل بعد التعافي" en="A full programme after recovery" /></h3>
      <div className="line"><span><T ar="أيام نقاهة في الفندق القريب، مع زيارة متابعة في المنشأة" en="Recovery days at the nearby hotel, with a follow-up visit at the facility" /></span></div>
      <div className="line"><span><T ar="زيارة الأماكن السياحية بعد موافقة الطبيب المعالج" en="Visits to tourist sites once the treating doctor agrees" /></span></div>
      <div className="line"><span><T ar="ملخص الخروج والأدوية في ملف المريض نفسه، وبلغته" en="Discharge summary and medicines in the same record, in the patient's language" /></span></div>
      <Btn kind="fill" ar="سافر المريض، التالي" en="Patient travels, next" go={() => setStep(3)} /></div> : null}
    {step === 3 ? <div className="card"><h3><T ar="المتابعة بعد السفر بالملف نفسه" en="Follow-up after travel, same record" /></h3>
      <div className="line"><span><T ar="استشارة عن بعد مع الطبيب المعالج في المواعيد المحددة" en="Remote consultations with the treating doctor on schedule" /></span></div>
      <div className="line"><span><T ar="يطّلع طبيب المريض في بلده على الملف بموافقة المريض فقط" en="The patient's home doctor sees the record only with the patient's consent" /></span></div>
      <div className="line"><span><T ar="تصل إلى السفارة أرقام مجمّعة عن الطلب والرضا، دون أي بيانات شخصية" en="The embassy receives totals on demand and satisfaction, with no personal data" /></span></div>
      <Btn kind="sm" ar="ابدأ من جديد" en="Start again" go={() => setStep(0)} /></div> : null}
    <details className="card"><summary><b><T ar="كيف تُدار الفكرة؟ (من المقترح)" en="How is it run? (from the proposal)" /></b></summary>{RUN.map(([a, b]) => <div key={a.en} className="line"><span><b><T x={a} /></b><br /><span className="small muted"><T x={b} /></span></span></div>)}</details>
  </>
}
