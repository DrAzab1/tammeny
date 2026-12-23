import { say } from './say'
import { useState } from 'react'
import { Bars } from './Bars'
import { NODES, nodeOf } from './org'
import { ACT_ST, actsUnder, AREAS, brief, closedBy, deptName, gapList, gapOf, goalOf, linesOf, matches, million, OWN, progress, report, rollUp, securedOf, SOURCES, STAGES, stageOf, sum, TOOLS, top, type Act, type ActSt, type Deal, type PlanTab, type Tool } from './plan'
import { SAMPLE_GOVS, govName } from './places'
import { bodyOf } from './relations'
import { l, type L } from './rules'
import { Pick, StopCard, Tabs } from './screensHospital'
import { Btn, day, Kpi, N, NOW, Pill, T, useApp, useT } from './ui'

const none = <p className="small muted"><T ar="لا يوجد" en="None" /></p>
const M = ({ v }: { v: number }) => <T x={million(v)} />
const num = (v: string) => v.replace(/[^\d.]/g, '')
/** Secured against need, in one bar. The empty part is the gap. */
const Cover = ({ have, need }: { have: number; need: number }) => <span className="bar-track" title={`${have} / ${need}`} style={{ display: 'block' }}><span className="bar-fill" style={{ inlineSize: `${need ? Math.min(100, (100 * have) / need) : 0}%` }} /></span>
const Money = ({ have, need }: { have: number; need: number }) => <><Cover have={have} need={need} /><span className="small row between"><span><T ar="المدبَّر" en="Secured" /> <N>{have} / {need}</N></span><span><T ar="الفجوة" en="Gap" /> <b><N>{sum([need, -have])}</N></b></span></span></>

// ---- The tree ----
function ActCard({ a, sel }: { a: Act; sel: boolean }) {
  const { s, d } = useApp(), st = ACT_ST[a.st]
  return <button type="button" className="card pick" aria-pressed={sel} onClick={() => d({ t: 'pl', sel: a.id })}><span className="row between"><b><T x={a.name} /></b><Pill tone={st.tone} x={st.name} /></span>{a.cost ? <Money have={securedOf(s, a.id)} need={a.cost} /> : null}</button>
}
function Next({ a }: { a: Act }) {
  const { s, d } = useApp(), [to, setTo] = useState(s.subs[0].id), [v, setV] = useState(''), [src, setSrc] = useState<'state' | 'own'>('state')
  return <><p className="small"><b><T ar="الخطوة التالية لدى:" en="Next step with:" /> <T x={deptName(ACT_ST[a.st].next)} /></b></p>
    {a.st === 'proposed' ? <><Pick x={l('اربطه بهدف فرعي', 'Link to a sub-goal')} v={to} set={setTo} opts={s.subs.map((x) => [x.id, x.name])} /><div className="row"><Btn kind="fill" ar="اربط النشاط" en="Link the activity" go={() => d({ t: 'actLink', id: a.id, sub: to, as: OWN.plan })} /><Btn kind="sm red" ar="جرّب: موازنة قبل الربط" en="Try: budget it first" go={() => d({ t: 'actLine', id: a.id, amount: 5, source: 'state', as: OWN.budget })} /></div></>
      : a.st === 'lined' ? <Btn kind="fill" ar="اعتمد النشاط" en="Approve" go={() => d({ t: 'actOk', id: a.id, as: OWN.minister })} />
        : <><label className="field"><T x={a.st === 'linked' ? l('التكلفة بالمليون', 'Cost in millions') : l('المبلغ بالمليون', 'Amount in millions')} /><input inputMode="decimal" value={v} onChange={(e) => setV(num(e.target.value))} /></label>
          {a.st === 'costed' ? <Pick x={l('مصدر التمويل', 'Source')} v={src} set={(x) => setSrc(x as 'state')} opts={[['state', SOURCES.state], ['own', SOURCES.own]]} /> : null}
          <Btn kind="fill" x={a.st === 'linked' ? l('سجّل التكلفة', 'Set the cost') : l('أضف البند', 'Add the line')} disabled={!v} go={() => { d(a.st === 'linked' ? { t: 'actCost', id: a.id, cost: +v, as: OWN.cost } : { t: 'actLine', id: a.id, amount: +v, source: src, as: OWN.budget }); setV('') }} /></>}</>
}
function ActPanel({ a }: { a: Act }) {
  const { s, d } = useApp(), g = goalOf(s, a), sub = s.subs.find((x) => x.id === a.sub), [ind, setInd] = useState(''), lines = linesOf(s, a.id), order: ActSt[] = ['proposed', 'linked', 'costed', 'lined', 'approved'], at = order.indexOf(a.st)
  return <div className="card" data-focus><h2><T x={a.name} /></h2><p className="small"><T x={nodeOf(a.owner).name} /> · {a.govs.length ? <T x={l(a.govs.map((q) => govName(q).ar).join('، '), a.govs.map((q) => govName(q).en).join(', '))} /> : <T ar="كل المحافظات" en="All governorates" />} · <N>{a.from} – {a.to}</N></p>{g ? <p className="small muted"><T x={g.name} /> › <T x={sub!.name} /></p> : null}
    <ol className="chain">{order.map((k, i) => <li key={k} className={i <= at ? 'on' : ''}><i aria-hidden="true">{i <= at ? '✓' : ''}</i><T x={ACT_ST[k].name} /></li>)}</ol>
    <div className="line small"><T x={a.ind.name} /><b><N>{a.ind.base} → {a.ind.at} → {a.ind.target}</N></b></div>{a.cost ? <Money have={securedOf(s, a.id)} need={a.cost} /> : null}
    {lines.length ? <details open={lines.length < 3}><summary className="small"><b><T ar={`بنود الموازنة (${lines.length})`} en={`Budget lines (${lines.length})`} /></b></summary>{lines.map((x) => <div key={x.id} className="line small"><span><b><T x={SOURCES[x.source]} /></b> · <N>{x.year}</N><br /><span className="muted"><T x={x.program} /> · <T x={x.chapter} /></span></span><span style={{ textAlign: 'end' }}><b><M v={x.amount} /></b><br /><Btn kind="sm keep" ar="تتبّع المال" en="Follow the money" go={() => { d({ t: 'mo', k: 'line', id: x.id }); d({ t: 'nav', to: 'money' }) }} /></span></div>)}</details> : null}
    {a.st === 'approved' ? <>{a.auto ? <p className="small muted"><T ar="يُحسب هذا المؤشر من سجل الصرف." en="This indicator is counted from dispensing records." /></p> : <div className="row score"><span className="small"><T ar="حدّث المؤشر" en="Update the indicator" /></span><input inputMode="numeric" aria-label="indicator" value={ind} placeholder={String(a.ind.at)} onChange={(e) => setInd(num(e.target.value))} /><Btn kind="sm" ar="احفظ" en="Save" disabled={!ind} go={() => { d({ t: 'indSet', act: a.id, v: +ind, as: OWN.follow }); setInd('') }} /></div>}<Btn ar="ابحث عن تمويل للفجوة" en="Find funding for the gap" disabled={gapOf(s, a) <= 0} go={() => d({ t: 'pl', tab: 'donors', sel: a.id })} /></> : <Next a={a} />}</div>
}
function NewAct({ close }: { close: () => void }) {
  const { d } = useApp(), [p, setP] = useState({ ar: '', owner: '87', gov: 'dma', ind: '', base: '0', target: '', capital: false }), set = (x: Partial<typeof p>) => setP({ ...p, ...x })
  return <div className="card"><h2><T ar="نشاط جديد" en="New activity" /></h2><label className="field"><T ar="اسم النشاط" en="Activity" /><input value={p.ar} onChange={(e) => set({ ar: e.target.value })} /></label><div className="grid wide"><Pick x={l('الإدارة المسئولة', 'Owner')} v={p.owner} set={(owner) => set({ owner })} opts={NODES.map((x) => [String(x.n), x.name])} /><Pick x={l('المحافظة', 'Governorate')} v={p.gov} set={(gov) => set({ gov })} opts={[['', l('كل المحافظات', 'All')], ...SAMPLE_GOVS.map((g) => [g.id, g.name] as [string, L])]} /></div>
    <div className="grid wide"><label className="field"><T ar="المؤشر" en="Indicator" /><input value={p.ind} onChange={(e) => set({ ind: e.target.value })} /></label><label className="field"><T ar="الوضع الحالي" en="Baseline" /><input inputMode="numeric" value={p.base} onChange={(e) => set({ base: num(e.target.value) })} /></label><label className="field"><T ar="المستهدف" en="Target" /><input inputMode="numeric" value={p.target} onChange={(e) => set({ target: num(e.target.value) })} /></label></div>
    <label className="row"><input type="checkbox" checked={p.capital} onChange={(e) => set({ capital: e.target.checked })} /><T ar="مشروع استثماري" en="Capital project" /></label><div className="row"><Btn kind="fill" ar="اقترح النشاط" en="Propose" go={() => { d({ t: 'actNew', ar: p.ar, en: '', owner: +p.owner, gov: p.gov, ind: p.ind, base: +p.base, target: +p.target, capital: p.capital }); if (p.ar.trim() && p.ind.trim() && +p.target) close() }} /><Btn kind="sm" ar="إلغاء" en="Cancel" go={close} /></div></div>
}
function Tree() {
  const { s, d } = useApp(), a = s.acts.find((x) => x.id === s.pl.sel), [adding, setAdding] = useState(false), loose = s.acts.filter((x) => !x.sub), all = rollUp(s), sent = s.reqs.filter((q) => q.kind === 'plan' || q.kind === 'money')
  return <><div className="card"><div className="row between"><h2><T x={s.plan.name} /></h2>{s.plan.sent ? <Pill tone="blue" x={l('قُدّمت للجهات', 'Submitted')} /> : null}</div><Money have={all.have} need={all.need} />{s.plan.sent ? sent.map((q) => <div key={q.id} className="line small"><T x={bodyOf(s, q.to).name} /><Btn kind="sm" x={q.st === 'done' ? l('وافقت', 'Agreed') : q.st === 'refused' ? l('اعتذرت', 'Declined') : l('قيد المراجعة', 'Under review')} go={() => { d({ t: 'net', tab: 'reqs', sel: q.id }); d({ t: 'nav', to: 'between' }) }} /></div>) : null}
      <div className="row"><Btn kind="sm fill" ar="نشاط جديد" en="New activity" go={() => setAdding(true)} />{s.plan.sent ? null : <Btn kind="sm" ar="قدّم الخطة للجهات" en="Submit the plan" go={() => d({ t: 'planSend' })} />}</div></div>
    {adding ? <NewAct close={() => setAdding(false)} /> : null}
    <div className="cols main plan-cols"><div className="stack">{loose.length ? <><h3><T ar="أنشطة تنتظر الربط" en="Waiting for a goal" /></h3>{loose.map((x) => <ActCard key={x.id} a={x} sel={x.id === a?.id} />)}</> : null}
      {s.goals.map((g) => { const r = rollUp(s, g.id); return <details key={g.id} className="card" open={g.rank === 1 || (!!a && goalOf(s, a)?.id === g.id)}><summary><b>{g.rank}. <T x={g.name} /></b><Money have={r.have} need={r.need} /></summary><div className="stack">{s.subs.filter((u) => u.goal === g.id).map((u) => <div key={u.id} className="branch stack"><h3><T x={u.name} /></h3>{s.acts.filter((x) => x.sub === u.id).map((x) => <ActCard key={x.id} a={x} sel={x.id === a?.id} />)}</div>)}</div></details> })}</div>
      <div className="stack sticky">{a ? <ActPanel key={a.id + a.st} a={a} /> : <div className="card center muted"><T ar="اختر نشاطًا" en="Choose an activity" /></div>}</div></div></>
}
function Invest() {
  const { s, d } = useApp(), xs = s.acts.filter((a) => a.capital)
  return <><div className="grid"><Kpi x={l('مشروعات', 'Projects')} v={xs.length} /><Kpi x={l('التكلفة بالمليون', 'Cost, millions')} v={sum(xs.map((a) => a.cost))} /><Kpi x={l('الفجوة بالمليون', 'Gap, millions')} v={sum(xs.map((a) => gapOf(s, a)))} tone="red" /></div>
    <div className="grid wide">{xs.map((a) => <button type="button" key={a.id} className="card pick" onClick={() => d({ t: 'pl', tab: 'tree', sel: a.id })}><b><T x={a.name} /></b><span className="small muted">{goalOf(s, a) ? <T x={goalOf(s, a)!.name} /> : null}</span><Money have={securedOf(s, a.id)} need={a.cost} /></button>)}</div></>
}

// ---- The gap ----
function Gap() {
  const { s, d } = useApp(), [goal, setGoal] = useState(''), [sector, setSector] = useState(''), [gov, setGov] = useState(''), xs = gapList(s, { goal, sector: +sector, gov }), all: [string, L] = ['', l('الكل', 'All')]
  return <><div className="card"><div className="grid wide"><Pick x={l('الهدف', 'Goal')} v={goal} set={setGoal} opts={[all, ...s.goals.map((g) => [g.id, g.name] as [string, L])]} /><Pick x={l('القطاع', 'Sector')} v={sector} set={setSector} opts={[all, ...[...new Set(s.acts.map((a) => top(a.owner)))].map((n) => [String(n), nodeOf(n).name] as [string, L])]} /><Pick x={l('المحافظة', 'Governorate')} v={gov} set={setGov} opts={[all, ...[...new Set(s.acts.flatMap((a) => a.govs))].map((g) => [g, govName(g)] as [string, L])]} /></div><p><b><T ar="إجمالي الفجوة" en="Total gap" />: <M v={sum(xs.map((a) => gapOf(s, a)))} /></b></p></div>
    <div className="stack" data-focus>{xs.length ? xs.map((a) => <div key={a.id} className="card"><div className="row between"><span><b><T x={a.name} /></b><br /><span className="small muted">{goalOf(s, a)!.rank}. <T x={goalOf(s, a)!.name} /></span></span><Btn kind="sm" ar="ابحث عن تمويل" en="Find funding" go={() => d({ t: 'pl', tab: 'donors', sel: a.id })} /></div><Money have={securedOf(s, a.id)} need={a.cost} /></div>) : <div className="card center">{none}</div>}</div></>
}

// ---- Donors, matching and the brief ----
function Donors() {
  const { s, d } = useApp(), want = s.acts.find((x) => x.id === s.pl.sel), able = want ? s.donors.filter((x) => matches(s, x.id).some((y) => y.id === want.id)) : [], dn = able.find((x) => x.id === s.pl.donor) ?? able[0] ?? s.donors.find((x) => x.id === s.pl.donor)!, fit = matches(s, dn.id), a = fit.find((x) => x.id === s.pl.sel) ?? fit[0]
  const [tool, setTool] = useState<Tool>('grant'), kind = dn.tools.includes(tool) ? tool : dn.tools[0], [amount, setAmount] = useState(''), [offer, setOffer] = useState({ on: false, text: '', amount: '' })
  return <div className="cols side"><div className="stack">{s.donors.map((x) => <button type="button" key={x.id} className="card pick" aria-pressed={x.id === dn.id} onClick={() => { d({ t: 'pl', donor: x.id, sel: null }); setAmount('') }}><b><T x={bodyOf(s, x.id).name} /></b><span className="chips" style={{ justifyContent: 'start' }}>{x.tools.map((k) => <span key={k} className="chip"><T x={TOOLS[k]} /></span>)}{x.areas.map((k) => <span key={k} className="chip"><T x={AREAS[k]} /></span>)}</span><span className="small muted"><T x={x.cycle} /></span></button>)}
      {offer.on ? <div className="card"><h3><T ar="عرض خارج الخطة" en="Offer outside the plan" /></h3><label className="field"><T ar="موضوع العرض" en="What it is for" /><input value={offer.text} onChange={(e) => setOffer({ ...offer, text: e.target.value })} /></label>{kind === 'support' ? null : <label className="field"><T ar="المبلغ بالمليون" en="Amount in millions" /><input inputMode="decimal" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: num(e.target.value) })} /></label>}<Btn kind="fill" ar="سجّل العرض" en="Record the offer" go={() => d({ t: 'dealOffer', donor: dn.id, text: offer.text, tool: kind, amount: +offer.amount })} /></div> : <Btn kind="sm" ar="سجّل عرضًا خارج الخطة" en="Record an offer outside the plan" go={() => setOffer({ ...offer, on: true })} />}</div>
    <div className="stack"><h2><T ar="أنشطة تناسب الجهة" en="Activities that fit" /></h2>{want && !able.length ? <div className="card yellow small"><T ar="لا توجد جهة تموّل هذا المجال. سجّل جهة جديدة." en="No recorded body funds this area. Add a new one." /></div> : null}{fit.length ? <div className="row">{fit.map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={x.id === a?.id} go={() => d({ t: 'pl', sel: x.id, donor: dn.id })} />)}</div> : none}
      {a ? <div className="card brief" data-focus><h2><T ar="ملخص للجهة الممولة" en="Funding brief" /></h2>{brief(s, a.id).map((r) => <div key={r.x.en} className="line small"><span className="muted"><T x={r.x} /></span><b style={{ textAlign: 'end' }}><T x={r.v} /></b></div>)}<div className="row no-print"><Btn kind="sm" ar="اطبع الملخص" en="Print the brief" go={() => window.print()} /></div>
        <div className="grid wide no-print"><Pick x={l('نوع التمويل', 'Kind')} v={kind} set={(v) => setTool(v as Tool)} opts={dn.tools.map((k) => [k, TOOLS[k]])} />{kind === 'support' ? null : <label className="field"><T ar="المبلغ بالمليون" en="Amount in millions" /><input inputMode="decimal" value={amount} placeholder={String(gapOf(s, a))} onChange={(e) => setAmount(num(e.target.value))} /></label>}</div><Btn kind="fill" ar="ابدأ الاتفاقية" en="Start the agreement" go={() => d({ t: 'dealNew', donor: dn.id, act: a.id, tool: kind, amount: amount ? +amount : gapOf(s, a) })} /></div> : null}</div></div>
}

// ---- Pipeline ----
function Amend({ x }: { x: Deal }) {
  const { s, d } = useApp(), [sub, setSub] = useState(s.subs[0].id), [why, setWhy] = useState('')
  return <div className="card yellow"><b><T ar="خارج الخطة المعتمدة" en="Outside the approved plan" /></b>{x.wait ? <><p className="small"><T x={s.subs.find((y) => y.id === x.wait!.sub)!.name} /> · <T x={say(x.wait.why)} /></p><Btn kind="sm fill" ar="اعتماد الوزير للتعديل" en="Minister approves the change" go={() => d({ t: 'dealAmendOk', id: x.id, as: OWN.minister })} /></>
    : <><Pick x={l('أقرب هدف فرعي', 'Closest sub-goal')} v={sub} set={setSub} opts={s.subs.map((y) => [y.id, y.name])} /><label className="field"><T ar="سبب التعديل" en="Reason for the change" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="sm fill" ar="اطلب تعديل الخطة" en="Ask to amend the plan" go={() => d({ t: 'dealAmend', id: x.id, sub, why })} /></>}</div>
}
function DealPanel({ x }: { x: Deal }) {
  const { s, d } = useApp(), [pay, setPay] = useState(''), [move, setMove] = useState({ to: s.acts[0].id, why: '' }), a = s.acts.find((y) => y.id === x.act), here = stageOf(x.stage), at = STAGES.indexOf(here), r = report(s, x), left = sum([x.amount, -x.got]), miss = Object.entries(x.ext).filter(([, v]) => !v), line = s.lines.find((y) => y.deal === x.id)
  return <div className="card" data-focus><h2><N>{x.no}</N> · <T x={bodyOf(s, x.donor).name} /></h2><p><b>{a ? <T x={a.name} /> : <T x={say(x.offer)} />}</b></p><p className="small"><T x={TOOLS[x.tool]} />{x.amount ? <> · <M v={x.amount} /></> : null}</p>
    {a ? null : <Amend x={x} />}
    <ol className="chain tall">{STAGES.map((g, i) => { const done = x.trail.find((y) => y.stage === g.id); return <li key={g.id} className={i <= at ? 'on' : ''}><i aria-hidden="true">{i < at ? '✓' : i === at ? '•' : ''}</i><T x={g.name} />{done ? <N>{day(done.ts)}</N> : null}</li> })}</ol>
    {x.stage === 'closed' ? null : <p className="small"><b><T ar="الآن لدى:" en="Now with:" /> <T x={deptName(here.by)} /></b> · <T ar="المهلة" en="due" /> <N>{day(x.due)}</N>{x.due < NOW ? <> <Pill tone="red" x={l('متأخر', 'Late')} /></> : null}</p>}
    {x.stage === 'approvals' && Object.keys(x.ext).length ? <div>{Object.entries(x.ext).map(([b, ok]) => <div key={b} className="line small"><T x={bodyOf(s, b).name} />{ok ? <Pill tone="green" x={l('وافقت', 'Agreed')} /> : <Btn kind="sm" ar="سجّل الموافقة" en="Record approval" go={() => d({ t: 'dealExt', id: x.id, body: b })} />}</div>)}</div> : null}
    {x.stage === 'disbursing' && left > 0 ? <div className="row score"><input inputMode="decimal" aria-label="payment" value={pay} placeholder={String(left)} onChange={(e) => setPay(num(e.target.value))} /><Btn kind="sm fill" ar="سجّل دفعة وصلت" en="Record a payment" go={() => { d({ t: 'dealPay', id: x.id, amount: pay ? +pay : left }); setPay('') }} /></div> : null}
    {line && x.got > line.spent ? <Btn kind="sm" x={l(`اصرف ${sum([x.got, -line.spent])} مليون على النشاط`, `Spend ${sum([x.got, -line.spent])} million on the activity`)} go={() => d({ t: 'spend', line: line.id, amount: sum([x.got, -line.spent]) })} /> : null}
    {x.stage === 'closed' || !a || (x.stage === 'disbursing' && left > 0) ? null : <Btn kind="fill" x={l(`انقل إلى: ${STAGES[at + 1].name.ar}`, `Move to: ${STAGES[at + 1].name.en}`)} go={() => d({ t: 'dealStep', id: x.id, as: here.by })} />}
    {miss.length && x.stage !== 'approvals' ? <p className="small muted"><T ar="يحتاج إلى موافقة:" en="Needs approval from:" /> {miss.map(([b]) => <Pill key={b} x={bodyOf(s, b).name} />)}</p> : null}
    {x.repay.length ? <details><summary className="small"><b><T ar="جدول السداد" en="Repayment schedule" /></b></summary>{x.repay.map((y) => <div key={y.year} className="line small"><N>{y.year}</N><M v={y.amount} /></div>)}</details> : null}
    {r && at >= 6 ? <details><summary className="small"><b><T ar="تقرير التقدم للجهة الممولة" en="Progress report" /></b></summary><div className="line small"><T x={r.a.ind.name} /><b><N>{r.a.ind.at} / {r.a.ind.target} · {r.done}%</N></b></div>{x.amount ? <><div className="line small"><T ar="المستلم" en="Received" /><b><N>{r.got} / {r.amount}</N></b></div><div className="line small"><T ar="المنصرف" en="Spent" /><b><N>{r.spent}</N></b></div></> : null}</details> : null}
    {line ? <details><summary className="small"><b><T ar="نقل التمويل إلى نشاط آخر" en="Move funding to another activity" /></b></summary><div className="stack"><Pick x={l('النشاط', 'Activity')} v={move.to} set={(to) => setMove({ ...move, to })} opts={s.acts.map((y) => [y.id, y.name])} /><label className="field"><T ar="السبب" en="Reason" /><input value={move.why} onChange={(e) => setMove({ ...move, why: e.target.value })} /></label><div className="row"><Btn kind="sm" ar="اعتماد الوزير للنقل" en="Minister approves the move" go={() => d({ t: 'dealShift', id: x.id, act: move.to, why: move.why, as: OWN.minister })} /><Btn kind="sm red" ar="جرّب: اصرف عليه مباشرة" en="Try: spend on it directly" go={() => d({ t: 'spend', line: line.id, amount: 1, act: move.to })} /></div></div></details> : null}</div>
}
function Deals() {
  const { s, d } = useApp(), x = s.deals.find((y) => y.id === s.pl.sel) ?? s.deals[0]
  return <div className="cols side"><div className="stack">{s.deals.map((y) => <button type="button" key={y.id} className="card pick" aria-pressed={y.id === x.id} onClick={() => d({ t: 'pl', sel: y.id })}><span className="row between"><b><N>{y.no}</N> · <T x={TOOLS[y.tool]} /></b><Pill tone={!y.act ? 'yellow' : y.stage === 'disbursing' || y.stage === 'closed' ? 'green' : 'blue'} x={y.act ? stageOf(y.stage).name : l('خارج الخطة', 'Outside the plan')} /></span><span className="small"><T x={bodyOf(s, y.donor).name} /></span></button>)}</div><DealPanel key={x.id} x={x} /></div>
}

// ---- Dashboards, counted from the tree ----
function Board() {
  const { s } = useApp(), t = useT(), c = closedBy(s), funded = actsUnder(s).filter((a) => s.deals.some((x) => x.act === a.id && ['disbursing', 'closed'].includes(x.stage))), all = rollUp(s), share = (n: number) => (c.had ? Math.round((100 * n) / c.had) : 0)
  return <><div className="grid"><Kpi x={l('الاحتياج بالمليون', 'Need, millions')} v={all.need} /><Kpi x={l('المدبَّر بالمليون', 'Secured, millions')} v={all.have} tone="green" /><Kpi x={l('الفجوة بالمليون', 'Gap, millions')} v={all.gap} tone="red" /></div>
    <div className="cols two"><div className="card"><h3><T ar="تغطية التمويل حسب الهدف" en="Funding coverage by goal" /></h3>{s.goals.map((g) => { const r = rollUp(s, g.id); return <div key={g.id} className="stack"><b className="small">{g.rank}. <T x={g.name} /></b><Money have={r.have} need={r.need} /></div> })}</div>
      <div className="card"><h3><T ar="ما أغلقته المنح والقروض من الفجوة" en="Gap closed by grants and loans" /></h3><Bars max={100} unit={l('%', '%')} rows={[{ x: l('منح %', 'Grants %'), v: share(c.grant) }, { x: l('قروض %', 'Loans %'), v: share(c.loan) }, { x: l('ما زال مفتوحًا %', 'Still open %'), v: Math.max(0, 100 - share(c.grant) - share(c.loan)) }]} /></div>
      <div className="card"><h3><T ar="المنصرف من المخطط بالمليون" en="Spent of planned, millions" /></h3>{actsUnder(s).filter((a) => linesOf(s, a.id).length).map((a) => { const xs = linesOf(s, a.id), plan = sum(xs.map((x) => x.amount)), got = sum(xs.map((x) => x.spent)); return <div key={a.id} className="bar-row" title={t(a.name)}><span className="bar-x small"><T x={a.name} /></span><Cover have={got} need={plan} /><b className="ltr small">{got} / {plan}</b></div> })}</div>
      <div className="card"><h3><T ar="تقدم الأنشطة الممولة" en="Progress of funded activities" /></h3>{funded.map((a) => <div key={a.id} className="bar-row"><span className="bar-x small"><span><T x={a.name} /><br /><span className="muted"><T x={a.ind.name} /></span></span></span><Cover have={progress(a)} need={100} /><b className="ltr small">{progress(a)}%</b></div>)}</div></div></>
}
export function Plan() {
  const { s, d } = useApp(), at = s.pl.tab
  return <><Tabs<PlanTab> at={at} go={(tab) => d({ t: 'pl', tab })} xs={[['tree', l('الخطة', 'Plan')], ['invest', l('الخطة الاستثمارية', 'Investment plan')], ['gap', l('فجوة التمويل', 'Funding gap')], ['donors', l('الجهات الممولة', 'Donors')], ['deals', l('الاتفاقيات', 'Agreements')], ['board', l('المؤشرات', 'Dashboard')]]} /><StopCard />
    {at === 'tree' ? <Tree /> : at === 'invest' ? <Invest /> : at === 'gap' ? <Gap /> : at === 'donors' ? <Donors /> : at === 'deals' ? <Deals /> : <Board />}</>
}
