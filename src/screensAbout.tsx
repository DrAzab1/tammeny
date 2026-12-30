import { CHECKS } from './checks'
import { AUTHOR } from './config'
import { CONTROLS } from './controls'
import { count } from './count'
import { MEASURES } from './profile/main/measures'
import { Icon, type IconName } from './Icon'
import { l, type L } from './rules'
import { IDEAS, SERVICES, Share } from './screensGov'
import type { Screen } from './state'
import { Triangle } from './Triangle'
import { Contact, T, useApp } from './ui'

const PAGES: [IconName, L, Screen][] = [
  
  ['security', l('أمان البيانات', 'Data security'), 'security'], ['legal', l('الأساس القانوني', 'Legal basis'), 'legal'], ['rollout', l('خطة التطبيق', 'Implementation plan'), 'rollout'], ['film', l('القصص', 'Stories'), 'stories'],
]
const PRINCIPLES: [L, L][] = [
  [l('الملف الواحد', 'One record'), l('ملف واحد في المستشفى والوحدة والعيادة', 'One record across hospital, unit and clinic')],
  [l('الوثائق', 'Documents'), l('الوثيقة تصدر من الخدمة، ولا يُطلب إلا الناقص', 'Documents come out of the service; only what is missing is requested')],
  [l('المواعيد والمسئوليات', 'Deadlines and owners'), l('لكل طلب موعد ومسئول، والرفض بسبب مكتوب', 'Every request has a date and an owner; refusals need reasons')],
  [l('التكليف', 'Placement'), l('حركة تكليف لكل نتيجة فيها سببها', 'Placement where each result carries its reason')],
  [l('المستحقات', 'Entitlements'), l('المستحقات تُحسب من البيانات', 'Entitlements come from the data')],
  [l('الرقابة', 'Oversight'), l(`${count(CONTROLS.length, 'control').ar} توقف المخالفة في حينها، وسجل لا يُعدَّل`, `${count(CONTROLS.length, 'control').en} stop a breach as it happens, with a sealed log`)],
  [l('التقارير', 'Reports'), l(`سؤال مكتوب، وإجابة من السجلات. المؤشرات: ${MEASURES.length}`, `A written question, answered from the records. Indicators: ${MEASURES.length}`)],
  [l('المراجعة الداخلية', 'Internal audit'), l(`فحوص تقرأ كل السجلات. عددها: ${CHECKS.length}`, `Checks that read every record: ${CHECKS.length}`)],
  [l('البحث العلمي', 'Research'), l('بيانات بلا هوية، ومن حق المواطن أن يرفض', 'Data without identity, and a person may refuse')],
]
/** Everything about the platform itself, so the working screens do not have to explain it. */
/** Pages that stand only in the lists of the people whose job they are. */
const SPECIALS: typeof PAGES = [['log', l('السجل المختوم', 'Sealed log'), 'log'], ['controls', l('اختبر الضوابط', 'Test the controls'), 'controls'], ['kpis', l('مؤشرات الأداء', 'Performance indicators'), 'kpis'], ['master', l('البيانات الأساسية', 'Master data'), 'master']]
export function About() {
  const { d } = useApp(), go = (to: Screen) => () => d({ t: 'nav', to })
  return <>
    <Triangle />
    <div className="grid wide">{PAGES.map(([i, n, to]) => <button type="button" key={to} className="card pick menu" onClick={go(to)}><Icon n={i} size={28} /><b><T x={n} /></b></button>)}</div>
    <details className="card"><summary><b><T ar="صفحات متخصصة" en="Specialised pages" /></b></summary><div className="grid wide">{SPECIALS.map(([i, n, to]) => <button type="button" key={to} className="card pick menu" onClick={go(to)}><Icon n={i} size={28} /><b><T x={n} /></b></button>)}</div></details>
    <div className="card"><h2><T ar="ما هذه المنصة؟" en="What is this platform?" /></h2><p><T ar="نموذج تجريبي لمنصة طبية موحدة." en="A prototype of a unified medical platform." /></p><p className="small"><T ar="{disclaimer} كل المرضى والأرقام خيالية. وقبل أي استخدام حقيقي تلزم مراجعة طبية وقانونية ومراجعة لأمن المعلومات." en="{disclaimer} All patients and figures are fictional. Real use needs medical, legal and security review first." /></p>
      <p className="small"><T ar="{basis} ربط الخدمات بالإدارات مقترح ويحتاج إلى تأكيد." en="{basis} The link between services and departments is proposed and needs confirming." /></p></div>
    <h2><T ar="المبادئ" en="Principles" /></h2><div className="grid wide">{PRINCIPLES.map(([a, b]) => <div key={a.en} className="card"><h3><T x={a} /></h3><p className="small"><T x={b} /></p></div>)}</div>
    <h2><T ar="مراحل قادمة" en="Coming phases" /></h2><div className="grid wide">{SERVICES.filter((x) => !x.live).map((x) => <button type="button" key={x.id} className="card pick menu" onClick={go(x.to)}><Icon n={x.id === 'supply' ? 'supply' : 'bills'} size={28} /><span><b><T x={x.name} /></b><span className="small muted"><T x={x.sub} /></span></span></button>)}</div>
    <h2><T ar="أفكار للمستقبل" en="Future ideas" /></h2><div className="grid wide">{IDEAS.map(([a, b]) => <div key={a.en} className="card"><h3><T x={a} /></h3><p className="small"><T x={b} /></p></div>)}</div>
    <Share />
    <div className="card"><h2><T ar="صاحب الفكرة والتصميم والإعداد" en="Concept, design and authorship" /></h2><h3>{AUTHOR.name.ar}</h3><h3 lang="en" className="ltr">{AUTHOR.name.en}</h3><p className="small"><T x={AUTHOR.role} /></p><p><b><T ar="للتواصل بشأن الفكرة:" en="Contact about the idea:" /></b></p><Contact />
      <p><T ar={`© ${AUTHOR.year} ${AUTHOR.name.ar}. جميع الحقوق محفوظة. يلزم لأي نقل أو استخدام ذكرُ صاحب العمل وإذنٌ مكتوب منه.`} en={`© ${AUTHOR.year} ${AUTHOR.name.en}. All rights reserved. Any reuse must credit the author and needs written permission.`} /></p><p className="small muted"><T ar="كل نسخة مسجّلة بتاريخها في مستودع المشروع. نُفّذ بمساعدة أدوات ذكاء اصطناعي." en="Each version is dated in the project repository. Built with the help of AI tools." /></p></div>
  </>
}
