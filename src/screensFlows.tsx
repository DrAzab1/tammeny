import { useState } from 'react'
import { GROUPS, typesOf } from './catalog'
import { controlOf } from './controls'
import { count } from './count'
import { flowProblems, REVIEW_EVERY, ROLES, STEP_CONTROLS, VERBS, type FlowStatus, type Role, type Step, type Verb } from './flow'
import { ownerName } from './platform'
import { l, type L } from './rules'
import { StopCard } from './screensHospital'
import { Btn, day, N, Pill, T, useApp, useT } from './ui'

const STATUS: Record<FlowStatus | 'none', [string, L]> = {
  none: ['yellow', l('مسودة مقترحة من النموذج، لم تراجعها الإدارة بعد', 'A draft proposed by the model, not yet reviewed by the department')],
  draft: ['yellow', l('مسودة تعدّلها الإدارة', 'A draft the department is editing')],
  review: ['blue', l('عند المراجعة الداخلية والحوكمة لإبداء الرأي', 'With Internal Audit and Governance for an opinion')],
  reviewed: ['blue', l('أبدت المراجعة الداخلية رأيها، وتنتظر اعتماد مدير الإدارة', 'Internal Audit has given its opinion; waiting for the department head to approve')],
  returned: ['red', l('عادت إلى الإدارة بملاحظات للتعديل', 'Back with the department, with changes advised')],
  approved: ['green', l('اعتمدها مدير الإدارة، وتسري على الطلبات الجديدة', 'Approved by the department head and used for new requests')],
}

/** Each department edits its own workflow; Internal Audit gives an advisory opinion; the department head publishes it. */
export function Flows() {
  const { s, d } = useApp(), t = useT(), TYPES = typesOf(s)
  const [group, setGroup] = useState('buy'), [id, setId] = useState(TYPES.find((x) => x.group === 'buy')!.id), [as, setAs] = useState<'dept' | 'gov'>('dept'), [note, setNote] = useState('')
  const type = TYPES.find((x) => x.id === id)!, saved = s.flows?.[id], [edit, setEdit] = useState<{ id: string; steps: Step[] } | null>(null)
  const steps = edit?.id === id ? edit.steps : (saved?.steps ?? type.steps), dirty = edit?.id === id
  const status: FlowStatus | 'none' = saved?.status ?? 'none', locked = status === 'review' || status === 'reviewed', canEdit = as === 'dept' && !locked
  const problems = flowProblems(type, steps), dept = ownerName(id)
  const change = (f: (x: Step[]) => Step[]) => setEdit({ id, steps: f(steps.map((x) => ({ ...x }))) })
  const pick = (g: string) => { setGroup(g); setId(TYPES.find((x) => x.group === g)!.id); setEdit(null) }
  return <>
    <div className="card note small"><T ar="كل إدارة تضع سير عمل معاملاتها بنفسها: النموذج يقدّم مسودة، والإدارة تعدّلها، وتبدي المراجعة الداخلية والحوكمة رأيها على الضوابط دون أن تعتمد، ثم يعتمد مدير الإدارة الإصدار ويُنشر بتاريخه، ويُراجع كل ستة أشهر. المسودات الحالية توضيحية." en="Each department sets its own workflow: the model offers a draft, the department edits it, Internal Audit and Governance gives an opinion against the controls without approving, and the department head approves a dated version, reviewed every six months. The current drafts are illustrative." /></div>
    <div className="card"><div className="row">{Object.entries(GROUPS).map(([g, n]) => <Btn key={g} kind="sm" x={n} pressed={g === group} go={() => pick(g)} />)}</div>
      <label className="field"><T ar="المعاملة" en="Request" /><select value={id} onChange={(e) => { setId(e.target.value); setEdit(null); setNote('') }}>{TYPES.filter((x) => x.group === group).map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select></label>
      <p className="small"><T ar="الإدارة المسئولة: " en="Owning department: " /><b><T x={dept} /></b> · <Pill tone={STATUS[status][0]} x={STATUS[status][1]} />{saved?.v ? <> · <T ar="الإصدار المعتمد" en="Published version" /> <N>{saved.v}</N>{saved.ts ? <> · <T ar="بتاريخ" en="dated" /> <N>{day(saved.ts)}</N> · <T ar="المراجعة القادمة" en="next review" /> <N>{day(saved.ts + REVIEW_EVERY)}</N></> : null}</> : null}</p>
      <div className="row" role="group" aria-label={t(l('تعمل باسم', 'Acting as'))}><Btn kind="sm" x={l(`باسم ${dept.ar}`, `As ${dept.en}`)} pressed={as === 'dept'} go={() => setAs('dept')} /><Btn kind="sm" x={l('باسم المراجعة الداخلية والحوكمة', 'As Internal Audit and Governance')} pressed={as === 'gov'} go={() => setAs('gov')} /></div>
    </div>
    <StopCard />
    {saved?.status === 'returned' && saved.note ? <div className="card red small"><b><T ar="سبب الإرجاع: " en="Returned because: " /></b>{saved.note}</div> : null}
    <div className="card"><h3><T ar="الخطوات" en="Steps" /></h3>
      <ol className="flow-steps">{steps.map((x, i) => <li key={i} className="flow-step">
        <N>{i + 1}</N>
        <select aria-label={t(l('الجهة', 'Who'))} disabled={!canEdit} value={x.role} onChange={(e) => change((y) => { y[i].role = e.target.value as Role; return y })}>{Object.entries(ROLES).map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select>
        <select aria-label={t(l('الإجراء', 'Action'))} disabled={!canEdit} value={x.verb} onChange={(e) => change((y) => { y[i].verb = e.target.value as Verb; return y })}>{Object.entries(VERBS).map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select>
        <label className="days"><input type="number" min={0} max={30} disabled={!canEdit} value={x.days} onChange={(e) => change((y) => { y[i].days = Number(e.target.value); return y })} /> <T ar="المهلة بالأيام" en="days allowed" /></label>
        {canEdit ? <span className="row"><Btn kind="sm" ar="▲" en="▲" disabled={!i} go={() => change((y) => { [y[i - 1], y[i]] = [y[i], y[i - 1]]; return y })} /><Btn kind="sm" ar="▼" en="▼" disabled={i === steps.length - 1} go={() => change((y) => { [y[i + 1], y[i]] = [y[i], y[i + 1]]; return y })} /><Btn kind="sm" ar="حذف" en="Remove" go={() => change((y) => y.filter((_, k) => k !== i))} /></span> : null}
      </li>)}</ol>
      {canEdit ? <Btn kind="sm" ar="+ إضافة خطوة" en="+ Add step" go={() => change((y) => [...y, { role: 'head', verb: 'check', days: 2 }])} /> : null}
    </div>
    <div className="card"><h3><T ar="مخطط سير العمليات" en="Process flowchart" /></h3>
      <div className="chart-flow" role="list">
        <div className="fc oval" role="listitem"><T ar="بداية: تقديم الطلب" en="Start: request filed" /><span className="small muted"><T x={type.side === 'patient' ? ROLES.citizen : ROLES.emp} /></span></div>
        {steps.map((x, i) => { const dec = x.verb === 'approve' || x.verb === 'decide'; return <div key={i} className={`fc ${dec ? 'diamond' : 'box'}`} role="listitem">
          <b><N>{i + 1}</N> <T x={VERBS[x.verb]} /></b><span><T x={ROLES[x.role]} /></span><span className="small muted"><T x={x.days ? count(x.days, 'day') : l('اليوم نفسه', 'Same day')} /></span>
          {dec ? <span className="small"><T ar="قبول ← الخطوة التالية · رفض بسبب مكتوب ← إغلاق" en="Yes → next step · No, with a written reason → closed" /></span> : null}
          <span className="chips">{['deadline', ...(STEP_CONTROLS[x.verb] ?? []), ...(x.coi ? ['coi'] : [])].map((c) => <span key={c} className="chip"><T x={controlOf(c).name} /></span>)}</span></div> })}
        <div className="fc oval" role="listitem"><T ar="نهاية: إنجاز الطلب وتسجيله" en="End: request completed and logged" /></div>
      </div>
      <p className="small muted"><T ar="تحت كل خطوة الضوابط التي تحرسها، فيظهر الضابط في موضعه من العملية." en="Under each step are the controls that guard it, so each control shows where it sits in the process." /></p>
    </div>
    <div className="card"><h3><T ar="جدول الصلاحيات" en="Authorities table" /></h3>
      <table><thead><tr><th><T ar="النشاط" en="Activity" /></th><th><T ar="المسئول" en="Responsible" /></th><th><T ar="تحتاج موافقة؟" en="Approval needed?" /></th><th><T ar="جهة الموافقة" en="Approved by" /></th></tr></thead>
        <tbody>{steps.map((x, i) => { const next = steps.slice(i + 1).find((y) => y.verb === 'approve' || y.verb === 'decide'), self = x.verb === 'approve' || x.verb === 'decide' || !next; return <tr key={i}><td><T x={VERBS[x.verb]} /></td><td><T x={ROLES[x.role]} /></td><td>{self ? <T ar="لا" en="No" /> : <T ar="نعم" en="Yes" />}</td><td>{self ? '—' : <T x={ROLES[next!.role]} />}</td></tr> })}</tbody></table>
    </div>
    <div className="card"><h3><T ar="فحص تلقائي على الضوابط" en="Automatic check against the controls" /></h3>
      {problems.length ? problems.map((p, i) => <div key={i} className="line red-ink"><span>✗ <T x={p.msg} /> <span className="small muted">(<T x={controlOf(p.control).name} />)</span></span></div>) : <p className="green-ink">✓ <T ar="مطابق للضوابط" en="Matches the controls" /></p>}
    </div>
    <div className="card"><div className="row">
      {as === 'dept' ? <>
        <Btn kind="sm" ar="حفظ المسودة" en="Save draft" disabled={!dirty || locked} go={() => { d({ t: 'flowSave', type: id, steps }); setEdit(null) }} />
        <Btn kind="sm fill" ar="إرسال للمراجعة" en="Send for review" disabled={dirty || locked} go={() => d({ t: 'flowSubmit', type: id })} />
        <Btn kind="sm fill" ar="اعتماد مدير الإدارة ونشر" en="Head approves and publishes" disabled={status !== 'reviewed'} go={() => d({ t: 'flowPublish', type: id })} />
      </> : <>
        <label className="field grow"><T ar="الملاحظات (إلزامية عند طلب التعديل)" en="Notes (required to advise changes)" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <Btn kind="sm fill" ar="مطابق للضوابط" en="Matches the controls" disabled={status !== 'review'} go={() => d({ t: 'flowReview', type: id, ok: true, note: '' })} />
        <Btn kind="sm" ar="ملاحظات للتعديل" en="Advise changes" disabled={status !== 'review'} go={() => { d({ t: 'flowReview', type: id, ok: false, note }); setNote('') }} />
      </>}
    </div>
      <p className="small muted">{dirty ? <T ar="احفظ المسودة أولًا، ثم أرسلها للمراجعة." en="Save the draft first, then send it for review." /> : as === 'gov' ? <T ar="المراجعة الداخلية تقدّم التأكيد والرأي فقط، ولا تعدّل سير العمل ولا تعتمده، وتبقى المسئولية كاملة على الإدارة." en="Internal Audit gives assurance and advice only; it neither edits nor approves the workflow, and responsibility stays fully with the department." /> : <T ar="الطلبات المفتوحة تكمل على النسخة التي بدأت بها، والطلبات الجديدة تتبع آخر إصدار معتمد." en="Open requests finish on the version they started with; new requests follow the latest published version." />}</p>
    </div>
    <GuideParts />
  </>
}

/** The parts of a department's procedure-governance guide, and where the platform already helps with each. */
const PARTS: [L, L | null][] = [
  [l('الوظيفة الأساسية والأدوار والصلاحيات', 'Core function, roles and authorities'), l('جدول الصلاحيات لكل معاملة', 'An authorities table for each request')],
  [l('إطار الحوكمة والهيكل التنظيمي', 'Governance framework and structure'), l('الهيكل المعتمد في شاشة معاملات الوزارة', 'The approved structure in the Ministry work screen')],
  [l('القوانين واللوائح الحاكمة', 'Governing laws and regulations'), null],
  [l('السياسات والإجراءات', 'Policies and procedures'), l('خطوات كل معاملة ومهلها', 'The steps and deadlines of each request')],
  [l('العمليات الرئيسية وخرائطها', 'Key processes and process maps'), l('مخطط سير العمليات بإصداره وتاريخه', 'The dated, versioned process flowchart')],
  [l('الأهداف ومؤشرات الأداء', 'Objectives and KPIs'), l('مؤشرات تُحسب تلقائيًا من أوقات الخدمة، مثل زمن الانتظار حتى أول تشخيص', 'Indicators calculated automatically from service times, such as the wait until the first diagnosis')],
  [l('خطة إدارة المخاطر وسجل المخاطر', 'Risk plan and register'), l('سجل المخاطر ضمن التقارير', 'The risk register among the reports')],
  [l('الضوابط الداخلية', 'Internal controls'), l('الضوابط مربوطة بكل خطوة، وسجل بكل محاولة أُوقفت', 'Controls tied to each step, and a log of every attempt stopped')],
  [l('الإفصاح عن المعلومات', 'Information disclosure'), l('ما يراه الجمهور من أرقام وأسباب', 'What the public sees: numbers and reasons')],
  [l('أمن البيانات', 'Data security'), l('صلاحيات لكل دور وسجل مختوم', 'Role-based access and a sealed log')],
]
export function GuideParts() {
  return <details className="card"><summary><b><T ar="مكونات دليل حوكمة الإجراءات لكل إدارة" en="The parts of each department’s procedure-governance guide" /></b></summary>
    {PARTS.map(([a, b]) => <div key={a.en} className="line"><span><b><T x={a} /></b><br /><span className="small muted">{b ? <T x={b} /> : <T ar="تعدّه الإدارة خارج المنصة" en="Prepared by the department outside the platform" />}</span></span><span>{b ? '✓' : '—'}</span></div>)}
  </details>
}
