import { useState } from 'react'
import { flowHome } from './access'
import { nameOfPerson } from './people'
import { say } from './profile/sample/say'
import { GROUPS, typesOf } from './catalog'
import { controlOf } from './controls'
import { count } from './count'
import { flowProblems, REVIEW_EVERY, ROLES, STEP_CONTROLS, VERBS, type FlowStatus, type Role, type Step, type Verb } from './flow'
import { ownerName } from './platform'
import { l, type L } from './rules'
import { BY_STEP, BY_TYPE } from './legal'
import { ServiceCard } from './screensCard'
import { LawTag } from './screensLegal'
import { StopCard } from './screensHospital'
import { Btn, day, N, Pill, T, useApp, useT } from './ui'
import { UN } from './profile/main/units'

const STATUS: Record<FlowStatus | 'none', [string, L]> = {
  none: ['yellow', l('مسودة لم تُراجع بعد', 'Draft, not reviewed yet')],
  draft: ['yellow', l('مسودة تعدّلها الإدارة', 'A draft the department is editing')],
  review: ['blue', l('عند الشئون القانونية للفحص', 'With Legal Affairs for checking')],
  reviewed: ['blue', l('فحصتها الشئون القانونية، وتنتظر الاعتماد', 'Checked by Legal Affairs, waiting for approval')],
  returned: ['red', l('عادت إلى الإدارة بملاحظات للتعديل', 'Back with the department, with changes advised')],
  approved: ['green', l('اعتمدها مدير الإدارة، وتسري على الطلبات الجديدة', 'Approved by the department head and used for new requests')],
}

/** Each department edits its own workflow; Legal Affairs checks it; the department head publishes it. Internal Audit may only advise. */
export function Flows() {
  const { s, d } = useApp(), t = useT(), TYPES = typesOf(s)
  const [group, setGroup] = useState('buy'), [id, setId] = useState(TYPES.find((x) => x.group === 'buy')!.id), [shown, setShown] = useState(!!s.story), [q, setQ] = useState(''), [as, setAs] = useState<'dept' | 'legal' | 'audit'>('dept'), [note, setNote] = useState('')
  const type = TYPES.find((x) => x.id === id)!, saved = s.flows?.[id], [edit, setEdit] = useState<{ id: string; steps: Step[] } | null>(null)
  const steps = edit?.id === id ? edit.steps : (saved?.steps ?? type.steps), dirty = edit?.id === id
  const status: FlowStatus | 'none' = saved?.status ?? 'none', locked = status === 'review' || status === 'reviewed', canEdit = as === 'dept' && !locked
  const problems = flowProblems(type, steps), dept = ownerName(id)
  const change = (f: (x: Step[]) => Step[]) => setEdit({ id, steps: f(steps.map((x) => ({ ...x }))) })
  const play = (who: 'dept' | 'legal' | 'audit') => { setAs(who); setNote(''); d({ t: 'sign', id: who === 'dept' ? `head@${flowHome(id)}` : who === 'legal' ? `spec@${UN.legal}` : `auditor@${UN.audit}`, quiet: true }) }, advice = s.advice.filter((x) => x.type === id)
  const pick = (g: string) => { setGroup(g); setId(TYPES.find((x) => x.group === g)!.id); setEdit(null) }
  if (!shown) { const k = q.trim().toLowerCase(), xs = TYPES.filter((x) => (k ? x.name.ar.includes(k) || x.name.en.toLowerCase().includes(k) : x.group === group)); return <><label className="field"><T ar="ابحث عن معاملة" en="Find a request" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>{k ? null : <label className="field"><T ar="القسم" en="Section" /><select value={group} onChange={(e) => pick(e.target.value)}>{Object.entries(GROUPS).filter(([g]) => TYPES.some((x) => x.group === g)).map(([g, n]) => <option key={g} value={g}>{t(n)}</option>)}</select></label>}
    <div className="card">{xs.slice(0, k ? 30 : 80).map((x) => <button type="button" key={x.id} className="node-btn" onClick={() => { setGroup(x.group); setId(x.id); setEdit(null); setNote(''); setShown(true) }}><span><b><T x={x.name} /></b><br /><span className="small muted"><T x={ownerName(x.id)} /> · <T x={count(x.steps.length, 'step')} /></span></span></button>)}{xs.length ? null : <p className="small muted"><T ar="لا معاملة بهذا الاسم. جرّب كلمة أخرى." en="No request by that name. Try another word." /></p>}</div><GuideParts /></> }
  return <>
    {s.story ? null : <div><Btn kind="sm" ar="كل المسارات" en="All workflows" go={() => setShown(false)} /></div>}
    <div className="card note small"><T ar="عدّل الخطوات، ثم أرسلها للمراجعة والاعتماد." en="Edit the steps, then send for review and approval." /></div>
    <div className="card"><label className="field"><T ar="القسم" en="Section" /><select value={group} onChange={(e) => pick(e.target.value)}>{Object.entries(GROUPS).filter(([g]) => TYPES.some((x) => x.group === g)).map(([g, n]) => <option key={g} value={g}>{t(n)}</option>)}</select></label>
      <label className="field"><T ar="المعاملة" en="Request" /><select value={id} onChange={(e) => { setId(e.target.value); setEdit(null); setNote('') }}>{TYPES.filter((x) => x.group === group).map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select></label><LawTag ids={BY_TYPE[id]} />
      <p className="small"><T ar="الإدارة المسئولة: " en="Owning department: " /><b><T x={dept} /></b> · <Pill tone={STATUS[status][0]} x={STATUS[status][1]} />{saved?.v ? <> · <T ar="الإصدار المعتمد" en="Published version" /> <N>{saved.v}</N>{saved.ts ? <> · <T ar="بتاريخ" en="dated" /> <N>{day(saved.ts)}</N> · <T ar="المراجعة القادمة" en="next review" /> <N>{day(saved.ts + REVIEW_EVERY)}</N></> : null}</> : null}</p>
      <div className="row" role="group" aria-label={t(l('تعمل باسم', 'Acting as'))}><Btn kind="sm" x={l(`باسم ${dept.ar}`, `As ${dept.en}`)} pressed={as === 'dept'} go={() => play('dept')} /><Btn kind="sm" x={l(`باسم ${ROLES.legal.ar}`, `As ${ROLES.legal.en}`)} pressed={as === 'legal'} go={() => play('legal')} /><Btn kind="sm" x={l(`رأي ${ROLES.audit.ar}`, `Advice from ${ROLES.audit.en}`)} pressed={as === 'audit'} go={() => play('audit')} /></div>
    </div>
    <StopCard />
    <ServiceCard id={id} />
    {saved?.status === 'returned' && saved.note ? <div className="card red small"><b><T ar="سبب الإرجاع: " en="Returned because: " /></b>{saved.note}</div> : null}
    <div className="card"><div className="row between"><h3><T ar="الخطوات" en="Steps" /></h3><LawTag ids={steps.flatMap((x) => BY_STEP[x.verb] ?? [])} /></div>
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
      
    </div>
    <div className="card"><h3><T ar="جدول الصلاحيات" en="Authorities table" /></h3>
      <div className="scroll" role="region" tabIndex={0} aria-label="table · جدول"><table><thead><tr><th><T ar="النشاط" en="Activity" /></th><th><T ar="المسئول" en="Responsible" /></th><th><T ar="تحتاج موافقة؟" en="Approval needed?" /></th><th><T ar="جهة الموافقة" en="Approved by" /></th></tr></thead>
        <tbody>{steps.map((x, i) => { const next = steps.slice(i + 1).find((y) => y.verb === 'approve' || y.verb === 'decide'), self = x.verb === 'approve' || x.verb === 'decide' || !next; return <tr key={i}><td><T x={VERBS[x.verb]} /></td><td><T x={ROLES[x.role]} /></td><td>{self ? <T ar="لا" en="No" /> : <T ar="نعم" en="Yes" />}</td><td>{self ? '—' : <T x={ROLES[next!.role]} />}</td></tr> })}</tbody></table></div>
    </div>
    <div className="card"><h3><T ar="فحص تلقائي على الضوابط" en="Automatic check against the controls" /></h3>
      {problems.length ? problems.map((p, i) => <div key={i} className="line red-ink"><span>✗ <T x={p.msg} /> <span className="small muted">(<T x={controlOf(p.control).name} />)</span></span></div>) : <p className="green-ink">✓ <T ar="مطابق للضوابط" en="Matches the controls" /></p>}
    </div>
    <div className="card"><div className="row">
      {as === 'dept' ? <>
        <Btn kind="sm" ar="حفظ المسودة" en="Save draft" disabled={!dirty || locked} go={() => { d({ t: 'flowSave', type: id, steps }); setEdit(null) }} />
        <Btn kind="sm fill" ar="إرسال للمراجعة" en="Send for review" disabled={dirty || locked} go={() => d({ t: 'flowSubmit', type: id })} />
        <Btn kind="sm fill" ar="اعتماد مدير الإدارة ونشر" en="Head approves and publishes" disabled={status !== 'reviewed'} go={() => d({ t: 'flowPublish', type: id })} />
      </> : as === 'audit' ? <>
        <label className="field grow"><T ar="الرأي، وهو غير ملزم" en="Advice, which is not an approval" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <Btn kind="sm fill" ar="سجّل الرأي" en="Record the advice" go={() => { d({ t: 'flowAdvise', type: id, note }); if (note.trim()) setNote('') }} />
      </> : <>
        <label className="field grow"><T ar="الملاحظات (إلزامية عند طلب التعديل)" en="Notes (required to advise changes)" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <Btn kind="sm fill" ar="مطابق للضوابط" en="Matches the controls" disabled={status !== 'review'} go={() => d({ t: 'flowReview', type: id, ok: true, note: '' })} />
        <Btn kind="sm" ar="ملاحظات للتعديل" en="Advise changes" disabled={status !== 'review'} go={() => { d({ t: 'flowReview', type: id, ok: false, note }); setNote('') }} />
      </>}
    </div>
      <p className="small muted">{dirty ? <T ar="احفظ المسودة أولًا، ثم أرسلها للمراجعة." en="Save the draft first, then send it for review." /> : as === 'audit' ? <T ar="من يبدي الرأي لا يراجع سير العمل قبل 12 شهرًا." en="Whoever advises does not audit this workflow for 12 months." /> : as === 'legal' ? <T ar="الشئون القانونية تفحص، ومدير الإدارة يعتمد." en="Legal Affairs checks; the department head approves." /> : <T ar="الإصدار الجديد يسري على الطلبات الجديدة فقط." en="A new version applies only to new requests." />}</p>
    </div>
    {advice.length ? <div className="card"><h3><T ar="آراء المراجعة الداخلية" en="Internal Audit advice" /></h3>{advice.map((x) => <div key={x.ts} className="line small"><span><T x={say(x.note)} /><br /><span className="muted"><T x={nameOfPerson(x.by)} /> · <T ar="رأي وليس اعتمادًا" en="Advice, not approval" /></span></span><N>{day(x.ts)}</N></div>)}</div> : null}
    <GuideParts />
  </>
}

/** The parts of a department's procedure-governance guide, and where the platform already helps with each. */
const PARTS: [L, L | null][] = [
  [l('الوظيفة الأساسية والأدوار والصلاحيات', 'Core function, roles and authorities'), l('جدول الصلاحيات لكل معاملة', 'An authorities table for each request')],
  [l('إطار الحوكمة والهيكل التنظيمي', 'Governance framework and structure'), l('الهيكل المعتمد في شاشة المعاملات', 'The approved structure on the requests screen')],
  [l('القوانين واللوائح الحاكمة', 'Governing laws and regulations'), null],
  [l('السياسات والإجراءات', 'Policies and procedures'), l('خطوات كل معاملة ومهلها', 'The steps and deadlines of each request')],
  [l('العمليات الرئيسية وخرائطها', 'Key processes and process maps'), l('مخطط سير العمليات بإصداره وتاريخه', 'The dated, versioned process flowchart')],
  [l('الأهداف ومؤشرات الأداء', 'Objectives and KPIs'), l('مؤشرات تُحسب تلقائيًا من أوقات الخدمة', 'Indicators calculated from service times')],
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
