import { bandOf, isNewborn } from './proof'
import { bodyOf } from './fit'
import { found } from './search'
import { Trail } from './screensLinks'
import { Icon } from './Icon'
import { useState } from 'react'
import { stillValid } from './care'
import { controlOf } from './controls'
import { count } from './count'
import { knownDx, needsReason } from './dx'
import { capNow } from './accounts'
import { isMine } from './duty'
import type { Tx } from './flow'
import type { State } from './state'
import { COVERAGE, access, activeMeds, ALLERGY_TYPES, beforeDischarge, DEPTS, G, isOpenOrder, ITEMS, KINDS, orderOps, SITES, waitingAck, warnings, type AllergyType, type EntryKind, type Order, type OrderOp } from './hospital'
import { seesSecret } from './family'
import { rvBlock } from './review'
import { RvStatus } from './screensClinical'
import { chartOf, type HospTab } from './platform'
import { l, type L } from './rules'
import { DxPick } from './screensCare2'
import { Where } from './screensPlace'
import { Btn, day, N, NOW, Pill, T, To, useApp, useT, NoReal } from './ui'

/** A refusal stays on screen until the person acts on it. */
export function StopCard() {
  const { s, d } = useApp()
  return s.stop ? <div className="card red" role="alert" data-focus data-film="stop"><div className="row between"><h3><Icon n="stop" size={20} /> <T x={controlOf(s.stop.control).name} /></h3><Btn kind="sm" ar="فهمت" en="Got it" go={() => d({ t: 'clearStop' })} /></div><p><T x={s.stop.msg} /></p></div> : null
}
export function Tabs<K extends string>({ xs, at, go }: { xs: [K, L, number?][]; at: K; go: (k: K) => void }) {
  return <div className="row" role="group">{xs.map(([k, n, c]) => <button type="button" key={k} className="btn sm" aria-pressed={at === k} onClick={() => go(k)}><span className="row" style={{ gap: 6 }}><T x={n} />{c ? <span className="count">{c}</span> : null}</span></button>)}</div>
}
export const Pick = ({ x, v, set, opts }: { x: L; v: string; set: (v: string) => void; opts: [string, L][] }) => { const t = useT(); return <label className="field"><T x={x} /><select value={v} onChange={(e) => set(e.target.value)}>{opts.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label> }
/** Choosing a patient: the one chosen, and a search to change it. Never a list of everyone. */
export function Who({ x = l('المريض', 'Patient'), v, set, opts }: { x?: L; v: string; set: (v: string) => void; opts: [string, L][] }) {
  const t = useT(), at = opts.find(([k]) => k === v), [open, setOpen] = useState(!at), [q, setQ] = useState(''), [all, setAll] = useState(false), hit = opts.filter(([, n]) => !q.trim() || found(q, n))
  if (at && !open) return <div className="field"><span><T x={x} /></span><div className="row between"><b><T x={at[1]} /></b>{opts.length > 1 ? <Btn kind="sm" ar="غيّر المريض" en="Change patient" go={() => setOpen(true)} /> : null}</div></div>
  return <div className="stack"><label className="field"><T x={x} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('ابحث بالاسم', 'Search by name'))} /></label>
    <div className="row">{hit.slice(0, all ? 60 : 10).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={k === v} go={() => { set(k); setOpen(false); setQ('') }} />)}{hit.length > 10 && !all ? <Btn kind="sm" x={l(`المزيد (${hit.length - 10})`, `More (${hit.length - 10})`)} go={() => setAll(true)} /> : null}</div>
    {hit.length ? null : <p className="small muted"><T ar="لا مريض بهذا الاسم. جرّب اسمًا آخر." en="No patient by that name. Try another." /></p>}</div>
}
const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>

/** Every visit and event, from every place. */
export function History({ pid, viewer }: { pid: string; viewer: string }) {
  const { s, d } = useApp(), t = useT(), [kind, setKind] = useState<EntryKind | 'all'>('all'), c = chartOf(s, pid), rows = c.entries.map((e, i) => ({ e, i })).filter(({ e }) => kind === 'all' || e.kind === kind).sort((a, b) => b.e.ts - a.e.ts), care = viewer !== 'self' && DEPTS[viewer]?.kind === 'care' && access(c, viewer) === 'full'
  return <div className="card"><h3><T ar="التاريخ المرضي من كل الأماكن" en="History from every place" /></h3>
      <div className="row">{([['all', l('الكل', 'All')], ...Object.entries(KINDS)] as [EntryKind | 'all', L][]).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={kind === k} go={() => setKind(k)} />)}</div>
      {rows.length ? rows.slice(0, 14).map(({ e, i }) => <div key={i} className="line small"><span><Pill tone={e.site === 'old' ? 'yellow' : 'blue'} x={SITES[e.site]} /> {e.secret && !(viewer === 'self' ? seesSecret(s, s.user, pid) : viewer === 'psych') ? <i><T ar="قيد محجوب بطبيعته السرية" en="Entry hidden: confidential care" /></i> : <>{t(DEPTS[e.dept]?.name ?? SITES[e.site])}: {t(e.text)}</>}
        {e.old ? <span className="row"><Pill tone="yellow" x={l('من أوراق قديمة ولم تُؤكَّد بعد', 'From paper, not confirmed')} />{care ? <><Btn kind="sm" ar="صحيحة" en="Correct" go={() => d({ t: 'oldPaper', i, right: true })} /><Btn kind="sm" ar="غير صحيحة" en="Wrong" go={() => d({ t: 'oldPaper', i, right: false })} /></> : null}</span> : null}</span><N>{new Date(e.ts).getFullYear() === new Date(NOW).getFullYear() ? day(e.ts) : new Date(e.ts).getFullYear()}</N></div>) : none}</div>
}
/** The same record everywhere. `viewer` is a department, or 'self' for the person. */
export function RecordView({ pid, viewer }: { pid: string; viewer: string }) {
  const { s, d } = useApp(), t = useT(), c = chartOf(s, pid), meds = activeMeds(c), past = c.meds.filter((m) => m.stopped)
  const open = viewer !== 'self' || seesSecret(s, s.user, pid), tests = c.orders.filter((o) => (open || (o.from !== 'psych' && ITEMS[o.item].to !== 'psych')) && o.status === 'done' && ITEMS[o.item].test).sort((a, b) => b.ts - a.ts)
  const care = viewer !== 'self' && DEPTS[viewer]?.kind === 'care' && access(c, viewer) === 'full'
  return <>
    <div className="cols two">
      <div className="stack">
        <div className={`card ${c.allergies.length ? 'red' : ''}`}><h3><T ar="الحساسية" en="Allergies" /></h3>{c.allergies.length ? c.allergies.map((a) => <div key={a.id} className="line small"><b><T x={a.name} /></b><span>{t(ALLERGY_TYPES[a.type])} · {t(a.reaction)}</span></div>) : <p className="small"><T ar="لا توجد حساسية مسجّلة" en="No recorded allergies" /></p>}</div>
        <div className="card"><h3><T ar="الأدوية الحالية" en="Current medicines" /></h3>{meds.length ? meds.map((m) => <div key={m.id + m.from} className="line small"><span><b>{t(m.name)}</b> {t(m.dose)}<br /><span className="muted">{t(SITES[m.site])} · <N>{day(m.from)}</N></span></span>{care ? <Btn kind="sm" ar="إيقاف" en="Stop" go={() => d({ t: 'stopMed', id: m.id })} /> : null}</div>) : none}
          {past.length ? <details><summary className="small"><T ar={`أدوية سابقة (${past.length})`} en={`Past medicines (${past.length})`} /></summary>{past.map((m) => <p key={m.id + m.from} className="small muted">{t(m.name)} {t(m.dose)} · <N>{day(m.from)} – {day(m.stopped!)}</N></p>)}</details> : null}</div>
      </div>
      <div className="stack">
        <div className="card"><h3><T ar="أساسيات" en="Basics" /></h3><div className="line small"><T ar="فصيلة الدم" en="Blood group" /><b><N>{c.blood}</N></b></div>{c.problems.map((p) => <div key={p.en} className="line small"><T x={p} /></div>)}{c.family.map((p) => <div key={p.en} className="line small muted"><T x={p} /></div>)}</div>
        <div className="card"><h3><T ar="آخر التحاليل والأشعة" en="Latest tests and imaging" /></h3>{tests.length ? tests.slice(0, 6).map((o) => { const ok = stillValid(c, o.item, NOW); return <div key={o.id} className="line small"><span><b>{t(ITEMS[o.item].name)}</b><br />{t(o.result ?? ITEMS[o.item].ok)}</span><span style={{ textAlign: 'end' }}><N>{day(o.ts)}</N>{ok ? <><br /><Pill tone="green" x={l('سارٍ', 'Valid')} /></> : null}</span></div> }) : none}</div>
      </div>
    </div>
    <History pid={pid} viewer={viewer} />
  </>
}

const OPS: Record<OrderOp, L> = { consent: l('المريض وافق', 'Patient consents'), decline: l('المريض رفض', 'Patient declines'), accept: l('استلام', 'Accept'), reject: l('رفض بسبب', 'Refuse with reason'), check: l('تأكيد خطوة الأمان', 'Confirm safety step'), result: l('تمت، النتيجة مطمئنة', 'Done, reassuring result'), critical: l('نتيجة حرجة', 'Critical result'), ack: l('اطلعت على النتيجة الحرجة', 'I have seen the critical result') }
const ST: Record<Order['status'], [string, L]> = { new: ['yellow', l('جديد', 'New')], accepted: ['blue', l('قيد التنفيذ', 'In progress')], done: ['green', l('تم', 'Done')], rejected: ['red', l('مرفوض', 'Refused')] }
export function OrderRow({ o }: { o: Order }) {
  const { s, d } = useApp(), [why, setWhy] = useState(''), c = chartOf(s, s.hospPid), it = ITEMS[o.item], held = it.kind === 'med' && !!rvBlock(s, s.hospPid, o, NOW), ops = orderOps(o, c, s.dept).filter((x) => !held || (x !== 'accept' && x !== 'result')), [tone, n] = ST[o.status]
  return <div className={`card ${waitingAck(o) ? 'red' : ''}`}><div className="row between"><h3><T x={it.name} /></h3><Pill tone={tone} x={n} /></div><p className="small muted"><T x={DEPTS[o.from].name} /><To /><T x={DEPTS[it.to].name} /></p>
    {it.checks?.map((k, i) => <p key={i} className="small"><Icon n={o.checks[i] ? 'yes' : 'no'} size={18} /> <T x={k} /></p>)}{o.result ? <><p><b><T x={o.result} /></b></p><Trail pid={s.hospPid} oid={o.id} /></> : null}{o.due ? <p className="small"><T ar="يُجرى بين" en="To be done between" /> <N>{day(o.notBefore ?? o.ts)} – {day(o.due)}</N></p> : null}
    {it.kind === 'med' ? <RvStatus pid={s.hospPid} o={o} /> : null}{o.draft && o.status === 'accepted' ? <p className="small"><T ar="سُجلت النتيجة، وتنتظر اعتماد الطبيب المختص" en="Result entered, waiting for the specialist’s approval" /></p> : null}
    {ops.includes('reject') ? <label className="field"><T ar="سبب الرفض إن رفضت" en="Reason, if refusing" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label> : null}
    <div className="row">{ops.map((op) => <Btn key={op} kind={`sm ${op === 'critical' || op === 'reject' || op === 'decline' ? 'red' : op === 'result' || op === 'accept' ? 'fill' : ''}`} x={op === 'result' && !it.test ? l('تم التنفيذ', 'Done') : OPS[op]} go={() => d({ t: 'orderOp', id: o.id, op, text: why })} />)}</div></div>
}

/** The service the form starts on, by department. */
const FIRST: Record<string, string> = { dental: 'filling', obgyn: 'cbc', unit: 'hba1c', dialysis: 'kidney' }
export function NewOrder() {
  const { s, d } = useApp(), t = useT(), [item, setItem] = useState(FIRST[s.dept] ?? 'troponin'), [why, setWhy] = useState(''), [q, setQ] = useState(''), c = chartOf(s, s.hospPid), body = bodyOf(s.patients.find((p) => p.id === s.hospPid), NOW)
  const [dx, setDx] = useState(knownDx(c))
  const list = Object.entries(ITEMS).filter(([, x]) => !(x.group === G.ref && DEPTS[x.to].kind === 'care' && DEPTS[s.dept].site === 'hosp') && (s.dept !== 'dental' || x.to === 'dental' || ['lab', 'img', 'med'].includes(x.kind)) && (!q || x.name.ar.includes(q) || x.name.en.toLowerCase().includes(q.toLowerCase()))), groups = [...new Set(list.map(([, x]) => x.group))], at = list.some(([k]) => k === item) ? item : list[0]?.[0], warn = at ? warnings(at, c, body, NOW) : []
  return <div className="card"><h3><T ar="طلب جديد" en="New order" /></h3><label className="field"><T ar={`ابحث في ${count(Object.keys(ITEMS).length, 'service', true).ar}`} en={`Search ${count(Object.keys(ITEMS).length, 'service').en}`} /><input data-film="order.q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: أشعة', 'e.g. scan'))} /></label>
    {at ? <><label className="field"><T ar="الخدمة" en="Service" /><select value={at} onChange={(e) => setItem(e.target.value)}>{groups.map((g) => <optgroup key={g.en} label={t(g)}>{list.filter(([, x]) => x.group === g).map(([k, x]) => <option key={k} value={k}>{t(x.name)}</option>)}</optgroup>)}</select></label>
      {warn.map((w, i) => <div key={i} className={`card ${w.hard ? 'red' : 'yellow'}`}><b><T x={w.msg} /></b></div>)}
      {ITEMS[at].kind === 'med' ? <p className="small muted"><T x={COVERAGE()} /></p> : null}
      {at && needsReason(at) ? <DxPick v={dx} set={setDx} pid={s.hospPid} at={at} /> : null}
      {warn.some((w) => !w.hard) || needsReason(at) ? <label className="field">{needsReason(at) ? <T ar="السبب الطبي" en="Medical reason" /> : <T ar="السبب إن كان لا بد من الاستمرار" en="Reason to go ahead" />}<input value={why} onChange={(e) => setWhy(e.target.value)} /></label> : null}
      <Btn kind="fill" film="order.go" ar="اطلب" en="Order" go={() => { d({ t: 'order', item: at, why, dx: needsReason(at) ? dx : undefined }); setWhy('') }} /></> : <p className="small muted"><T ar="لا توجد خدمة بهذا الاسم" en="No service by that name" /></p>}</div>
}

export function Glass() {
  const { s, d } = useApp(), [why, setWhy] = useState(''), home = !chartOf(s, s.hospPid).at && DEPTS[s.dept].kind === 'care', admin = DEPTS[s.dept].kind === 'admin'
  return <div className="card yellow"><h2><Icon n="lock" size={22} /> <T ar="هذا المريض ليس في هذا القسم" en="This patient is not with this department" /></h2>
    <p><T ar="الملف مغلق. يمكن فتحه في الطوارئ فقط مع سبب مكتوب، ويصل ذلك إلى مسئول حماية البيانات، ويرى المريض من فتح ملفه." en="The record is locked. In an emergency you can open it with a written reason. The data protection officer is told, and the patient sees who opened it." /></p>
    {home ? <div className="row"><Btn kind="sm fill" x={l(`وصل المريض إلى ${DEPTS[s.dept].name.ar}`, `The patient arrived at ${DEPTS[s.dept].name.en}`)} go={() => d({ t: 'arriveHosp', pid: s.hospPid, to: s.dept })} /></div> : null}
    {admin ? null : <><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="red" ar="فتح طارئ" en="Emergency access" go={() => { d({ t: 'glass', why }); setWhy('') }} /></>}</div>
}

export function EndVisit() {
  const { s, d } = useApp(), c = chartOf(s, s.hospPid), [dx, setDx] = useState(''), [meds, setMeds] = useState(false), [follow, setFollow] = useState(false), [band, setBand] = useState(''), [to, setTo] = useState('clinic'), left = beforeDischarge(c, { dx, meds, follow })
  if (!c.at) return <div className="card"><h3><T ar="المريض ليس في زيارة الآن" en="No visit is open" /></h3><Pick x={l('سجّل وصوله إلى', 'Record arrival at')} v={to} set={setTo} opts={Object.entries(DEPTS).filter(([, x]) => x.kind === 'care').map(([k, x]) => [k, x.name])} /><Btn kind="fill" ar="وصل" en="Arrived" go={() => d({ t: 'arriveHosp', pid: s.hospPid, to })} /></div>
  return <div className="card"><h3><T ar="إنهاء الزيارة" en="End the visit" /></h3><label className="field"><T ar="التشخيص" en="Diagnosis" /><input value={dx} onChange={(e) => setDx(e.target.value)} /></label>
    <label className="row"><input type="checkbox" checked={meds} onChange={(e) => setMeds(e.target.checked)} /><T ar="راجعت أدوية المريض كلها" en="All medicines reviewed" /></label><label className="row"><input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /><T ar="حُجز موعد المتابعة في وحدته الصحية" en="Follow-up booked at their health unit" /></label>
    {left.length ? <p className="small"><b><T ar="ما زال ينقصه:" en="Still missing:" /></b> {left.map((x) => <Pill key={x.en} tone="yellow" x={x} />)}</p> : null}
    {isNewborn(s, s.hospPid, NOW) ? <><label className="field"><T ar="رقم سوار الأم" en="The mother’s bracelet number" /><input className="ltr" value={band} onChange={(e) => setBand(e.target.value)} /></label><div><Btn kind="sm" ar="امسح سوار الأم (محاكاة)" en="Scan her bracelet (simulated)" go={() => setBand(bandOf(s, s.hospPid))} /></div></> : null}
    <Btn kind="fill" ar="خروج آمن" en="Safe discharge" go={() => d({ t: 'leaveHosp', p: { dx, meds, follow, ...(band ? { band } : {}) } })} /></div>
}

export function AddAllergy() {
  const { d } = useApp(), [kind, setKind] = useState<AllergyType>('drug'), [name, setName] = useState('')
  return <details className="card"><summary><b><T ar="إضافة حساسية" en="Add an allergy" /></b></summary><div className="stack"><NoReal /><Pick x={l('النوع', 'Type')} v={kind} set={(v) => setKind(v as AllergyType)} opts={Object.entries(ALLERGY_TYPES)} /><label className="field"><T ar="من ماذا؟" en="To what?" /><input value={name} onChange={(e) => setName(e.target.value)} /></label><Btn kind="sm" ar="سجّل" en="Record" go={() => { d({ t: 'allergy', kind, name }); setName('') }} /></div></details>
}

export function Hospital() {
  const { s, d } = useApp(), [real, setReal] = useState('p2'), dept = DEPTS[s.dept], known = s.patients.filter((p) => s.charts[p.id]), p = known.find((x) => x.id === s.hospPid) ?? known[0], c = chartOf(s, p.id), right = access(c, s.dept)
  const here = known.filter((x) => chartOf(s, x.id).at === s.dept), incoming = known.flatMap((x) => chartOf(s, x.id).orders.filter((o) => isOpenOrder(o) && ITEMS[o.item].to === s.dept).map((o) => ({ x, o }))), open = c.orders.filter((o) => isOpenOrder(o) || waitingAck(o)), care = dept.kind === 'care'
  return <>
    <div className="card"><p className="small"><T ar="القسم:" en="Department:" /> <b><T x={dept.name} /></b>{s.person === 2 ? <> · <T ar="زميل آخر" en="A colleague" /></> : null}</p><Who v={p.id} set={(pid) => d({ t: 'hosp', pid })} opts={known.map((x) => [x.id, x.name])} />
        <div className="row small">{here.length ? <><T ar="لديك الآن:" en="With you now:" />{here.map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={x.id === p.id} go={() => d({ t: 'hosp', pid: x.id })} />)}</> : <span className="muted"><T ar="لا يوجد مرضى في هذا القسم الآن" en="No patients here now" /></span>}</div>
        {s.dept === 'er' ? <Btn kind="sm" ar="وصل مريض مجهول الهوية" en="Unidentified patient arrived" go={() => d({ t: 'unknown' })} /> : null}</div>
    {incoming.length ? <div className="card yellow"><h3><T ar={`طلبات في انتظاركم (${incoming.length})`} en={`Orders waiting for you (${incoming.length})`} /></h3>{incoming.map(({ x, o }) => <div key={o.id} className="line small"><span><b><T x={ITEMS[o.item].name} /></b> · <T x={x.name} /></span><Btn kind="sm" ar="افتح" en="Open" go={() => d({ t: 'hosp', pid: x.id, tab: 'ask' })} /></div>)}</div> : null}
    <StopCard />
    <div className="card" data-focus><div className="row between"><h2 className="h1"><T x={p.name} /></h2>{c.at ? <Pill tone="blue" x={DEPTS[c.at].name} /> : <Pill x={l('ليس في زيارة', 'No open visit')} />}</div><p className="muted">{p.age || '؟'} · <T x={p.place} /> · <N>ID ••••••{p.nid}</N></p><Where fac={p.fac} /></div>
    {p.id.startsWith('u') ? <div className="card yellow"><h3><T ar="هل عُرفت هويته؟" en="Identity found?" /></h3><Pick x={l('الملف الأصلي', 'Their real record')} v={real} set={setReal} opts={known.filter((x) => !x.id.startsWith('u')).map((x) => [x.id, x.name])} /><Btn kind="sm" ar="ادمج الملفين" en="Join the records" go={() => d({ t: 'merge', real })} /></div> : null}
    {right === 'limited' ? <div className="card"><h3><T ar="بيانات إدارية فقط" en="Administrative data only" /></h3><p><T ar={`عدد الخدمات: ${c.orders.length} · ${c.at ? 'زيارة مفتوحة' : 'لا توجد زيارة'}`} en={`Services: ${c.orders.length} · ${c.at ? 'visit open' : 'no open visit'}`} /></p><p className="small muted"><T ar="التشخيص والتحاليل والأدوية لا تظهر للأقسام الإدارية." en="Diagnoses, tests and medicines are never shown to administrative departments." /></p></div>
      : right === 'none' ? <Glass /> : <>
        <Tabs<HospTab> at={s.hospTab} go={(tab) => d({ t: 'hosp', tab })} xs={[['sum', l('الملف', 'Record')], ['ask', l('الطلبات', 'Orders'), open.length], ...(care ? [['end', l('خروج', 'Discharge')] as [HospTab, L]] : [])]} />
        {s.hospTab === 'ask' ? <>{care ? <NewOrder key={p.id} /> : null}<div className="grid wide">{[...c.orders].filter((o) => isOpenOrder(o) || waitingAck(o) || !o.id.startsWith('h')).reverse().map((o) => <OrderRow key={o.id} o={o} />)}</div></>
          : s.hospTab === 'end' && care ? <EndVisit /> : <><RecordView pid={p.id} viewer={s.dept} /><AddAllergy /></>}
      </>}
  </>
}

export const TX_ST: Record<Tx['status'], [string, L]> = { open: ['blue', l('قيد التنفيذ', 'In progress')], returned: ['yellow', l('يحتاج إلى استكمال', 'Needs completing')], done: ['green', l('اكتمل', 'Done')], closed: ['info', l('أُغلق', 'Closed')], refused: ['red', l('رُفض بسبب', 'Refused, with reason')] }
/** The state as this reader sees it: whoever holds the step is told it waits for them. */
export const txState = (s: State, x: Tx): [string, L] => { const c = capNow(s); return x.status === 'open' && c && isMine(c, x) ? ['yellow', l('ينتظر قرارك', 'Waiting for you')] : TX_ST[x.status] }
