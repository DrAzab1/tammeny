import { useState } from 'react'
import { CUTS, GROUPS, typesOf } from './catalog'
import { DOCS } from './care'
import { count } from './count'
import { l, type L } from './rules'
import { Btn, day, N, Pill, T, useApp, useT } from './ui'

/** Anyone holding a document (an employer, a school, a court) types its code and sees whether the service issued it. */
export function CheckDoc() {
  const { s, d } = useApp(), [code, setCode] = useState(''), [asked, setAsked] = useState('')
  const all = Object.entries(s.charts).flatMap(([pid, c]) => c.docs.map((x) => ({ ...x, pid })))
  const work = asked ? s.asks.find((x) => x.code?.toUpperCase() === asked) : undefined, person = work && s.staff.find((x) => x.id === work.emp)
  const hit = asked ? all.find((x) => x.code.toUpperCase() === asked) : undefined, p = hit && s.patients.find((x) => x.id === hit.pid), doc = hit && (DOCS.find((x) => x.id === hit.id) ?? (hit.name ? { name: hit.name } : undefined))
  const mask = (n: string) => n.split(' ').map((w, i) => (i ? `${w[0]}.` : w)).join(' ')
  return <>
    <div className="card note small"><T ar="الوثيقة تصدر من الملف برمز تحقق. أي جهة تستلمها تكتب الرمز هنا فتعرف هل هي صحيحة، دون الاتصال بأحد ودون أن ترى أي بيانات طبية." en="Each document is issued from the record with a verification code. Whoever receives it types the code here to see whether it is genuine, without calling anyone and without seeing any medical data." /></div>
    <div className="card"><label className="field"><T ar="رمز التحقق المطبوع على الوثيقة" en="Verification code printed on the document" /><input className="ltr" value={code} placeholder="TM-…" onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') setAsked(code.trim().toUpperCase()) }} /></label>
      <div className="row"><Btn kind="sm fill" ar="تحقق" en="Check" disabled={!code.trim()} go={() => setAsked(code.trim().toUpperCase())} />{all[0] ? <Btn kind="sm" ar="جرّب رمز آخر وثيقة صدرت" en="Try the latest issued code" go={() => { setCode(all[0].code); setAsked(all[0].code.toUpperCase()) }} /> : null}</div>
    </div>
    {work && person ? <div className="card green"><h3>✓ <T ar="وثيقة صحيحة صادرة من المنصة" en="A genuine document issued by the platform" /></h3><p><b><T ar="شهادة عمل" en="Certificate of employment" /></b> · <T ar="صدرت في" en="issued" /> <N>{day(work.ts)}</N></p><p className="small"><T ar="صاحب الوثيقة: " en="Holder: " /><T x={l(mask(person.name.ar), mask(person.name.en))} /></p></div> : asked ? hit && doc && p ? <div className="card green"><h3>✓ <T ar="وثيقة صحيحة صادرة من المنصة" en="A genuine document issued by the platform" /></h3>
      <p><b><T x={doc.name} /></b> · <T ar="صدرت في" en="issued" /> <N>{day(hit.ts)}</N></p>
      <p className="small"><T ar="صاحب الوثيقة: " en="Holder: " /><T x={l(mask(p.name.ar), mask(p.name.en))} /></p>
      <p className="small muted"><T ar="تظهر صحة الوثيقة فقط، ولا يظهر أي شيء من الملف الطبي. وفي التشغيل الفعلي يُسجَّل كل استعلام في سجل الملف." en="Only validity is shown, nothing from the medical record. In real use every check would be logged in the record." /></p></div>
      : <div className="card red"><h3>✗ <T ar="لا توجد وثيقة بهذا الرمز" en="No document has this code" /></h3><p className="small"><T ar="قد يكون الرمز مكتوبًا خطأ، أو تكون الوثيقة غير صادرة من المنصة." en="The code may be mistyped, or the document was not issued by the platform." /></p></div> : null}
    {all.length ? null : <div className="card small"><T ar="لم تصدر وثيقة في هذه الجلسة بعد. أصدر بطاقة فصيلة الدم من ملف المريض ثم ارجع هنا." en="No document has been issued in this session yet. Issue a blood group card from a patient's record, then come back." /> <Btn kind="sm" ar="إلى ملفي وخدماتي" en="To my record" go={() => d({ t: 'nav', to: 'me' })} /></div>}
  </>
}

/** For each service: what the person had to do on paper, and what disappears on the platform. */
export function BeforeAfter() {
  const { s } = useApp(), t = useT(), TYPES = typesOf(s), [group, setGroup] = useState('visit'), list = TYPES.filter((x) => x.group === group)
  const per = Object.fromEntries(Object.keys(CUTS).map((c) => [c, TYPES.filter((x) => x.cuts.includes(c)).length]))
  return <>
    <div className="card note small"><T ar="لكل خدمة: ما كان يُطلب على الورق، وما يختفي على المنصة لأن البيانات موجودة في الملف من قبل." en="For each service: what paper used to require, and what disappears on the platform because the data is already in the record." /></div>
    <div className="card"><h3><T ar="ما يختفي عبر كل الخدمات" en="What disappears across all services" /></h3>
      <div className="bars">{Object.entries(CUTS).sort((a, b) => per[b[0]] - per[a[0]]).map(([c, n]) => <div key={c} className="bar-row" title={`${t(n)}: ${per[c]}`}><span><T x={n} /></span><span className="bar"><span className="bar-fill" style={{ inlineSize: `${(100 * per[c]) / TYPES.length}%` }} /></span><b className="ltr">{per[c]}</b></div>)}</div>
      <p className="small muted"><T x={l(`عدد الخدمات التي يختفي منها كل عبء، من ${count(TYPES.length, 'service', true).ar}`, `Number of services each burden disappears from, out of ${TYPES.length}`)} /></p>
    </div>
    <div className="card"><div className="row">{Object.entries(GROUPS).map(([g, n]) => <Btn key={g} kind="sm" x={n} pressed={g === group} go={() => setGroup(g)} />)}</div>
      <table><thead><tr><th><T ar="الخدمة" en="Service" /></th><th><T ar="قبل: على الورق" en="Before: on paper" /></th><th><T ar="بعد: على المنصة" en="After: on the platform" /></th></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}><td><b><T x={x.name} /></b></td><td className="small">{x.cuts.map((c) => <div key={c}>✗ <T x={CUTS[c]} /></div>)}</td><td className="small">✓ <T x={l(`طلب واحد، و${count(x.steps.length, 'step').ar} لها مسئول ومهلة`, `One request; ${count(x.steps.length, 'step').en}, each with an owner and a deadline`)} /></td></tr>)}</tbody></table>
    </div>
  </>
}

const PHASES: { days: string; title: L; items: L[]; gate: L }[] = [
  { days: '1–30', title: l('الإعداد', 'Preparation'), items: [l('اختيار مستشفى ووحدتين ومركز طب أسرة في مديرية واحدة', 'Pick one hospital, two units and a family health centre in one directorate'), l('كل إدارة مشاركة تراجع سير عمل معاملاتها وتعتمده', 'Each participating department reviews and approves its workflows'), l('تدريب العاملين في المواقع المختارة', 'Train the staff at the chosen sites'), l('قياس الوضع الحالي: زمن الانتظار، والورق، والمعاملات المتأخرة', 'Measure the baseline: waiting time, paper, late requests')], gate: l('كل سير عمل معتمد، وكل عامل مُدرَّب', 'Every workflow approved and every worker trained') },
  { days: '31–60', title: l('التشغيل المحدود', 'Limited run'), items: [l('تشغيل الملف الواحد ومتابعة الأمراض المزمنة في المواقع المختارة', 'Run the single record and chronic-care follow-up at the chosen sites'), l('إصدار الوثائق من الملف برمز تحقق', 'Issue documents from the record with a verification code'), l('تشغيل معاملات المشتريات وشئون العاملين للمديرية', 'Run procurement and staff requests for the directorate'), l('مراجعة أسبوعية للمشكلات وحلها', 'A weekly review of problems and their fixes')], gate: l('لا خطأ في أمان المرضى، والبيانات مكتملة', 'No patient-safety error, and the data is complete') },
  { days: '61–90', title: l('القياس والقرار', 'Measure and decide'), items: [l('مقارنة المؤشرات التلقائية بالوضع قبل التجربة', 'Compare the automatic indicators with the baseline'), l('رأي المراجعة الداخلية في الضوابط', 'Internal Audit opinion on the controls'), l('استبيان رضا المرضى والعاملين', 'A satisfaction survey of patients and staff'), l('تقرير للتوسع أو التعديل أو الإيقاف', 'A report recommending scale-up, changes or a stop')], gate: l('قرار مكتوب من صاحب الصلاحية', 'A written decision by the competent authority') },
]
/** A 90-day pilot that tests the idea in one directorate before any wider decision. No costs are assumed here. */
export function Pilot() {
  return <>
    <div className="card note small"><T ar="تجربة محدودة في مديرية واحدة قبل أي قرار أوسع. لكل مرحلة شرط لا تبدأ المرحلة التالية دونه. التكلفة تُقدَّر بعد اختيار المواقع، ولا يفترض النموذج أرقامًا." en="A limited trial in one directorate before any wider decision. Each phase has a gate the next phase cannot start without. Costs are estimated once sites are chosen; the model assumes no figures." /></div>
    <ol className="steps">{PHASES.map((p) => <li key={p.days} className="card"><div className="row between"><h3><T x={p.title} /></h3><Pill tone="blue" x={l(`اليوم ${p.days}`, `Day ${p.days}`)} /></div>
      <ul>{p.items.map((x) => <li key={x.en}><T x={x} /></li>)}</ul><p className="small"><b><T ar="شرط الانتقال: " en="Gate: " /></b><T x={p.gate} /></p></li>)}</ol>
    <div className="card"><h3><T ar="كيف نعرف أنها نجحت؟" en="How do we know it worked?" /></h3>
      <ul><li><T ar="انخفاض زمن انتظار المريض حتى أول تشخيص، محسوبًا من الأختام" en="Lower waiting time until the first diagnosis, calculated from the stamps" /></li><li><T ar="نسبة المعاملات المنجزة في مهلتها" en="Share of requests completed within their deadline" /></li><li><T ar="عدد الأوراق والزيارات التي لم يعد المريض يحتاجها" en="Papers and trips the patient no longer needs" /></li><li><T ar="نسبة الضغط المنضبط بين مرضى المتابعة" en="Share of follow-up patients with controlled blood pressure" /></li></ul>
    </div>
  </>
}
