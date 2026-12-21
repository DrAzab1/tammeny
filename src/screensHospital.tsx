import { useState } from 'react'
import { DOCS, docStatus, dueList, priceOf, requestType, selfRequest, stillValid } from './care'
import { GROUPS, typeOf, typesOf } from './catalog'
import { controlOf } from './controls'
import { count } from './count'
import { holder, ROLES, type Tx } from './flow'
import { access, activeMeds, ALLERGY_TYPES, beforeDischarge, DEPTS, isOpenOrder, ITEMS, KINDS, orderOps, SITES, waitingAck, warnings, type AllergyType, type EntryKind, type Order, type OrderOp } from './hospital'
import { chartOf, type HospTab, type MeTab } from './platform'
import { nearest } from './places'
import { l, type L } from './rules'
import { PlacePick, Where } from './screensPlace'
import { Btn, day, N, NOW, Pill, T, To, useApp, useT } from './ui'

/** A refusal stays on screen until the person acts on it. */
export function StopCard() {
  const { s, d } = useApp()
  return s.stop ? <div className="card red" role="alert" data-focus><div className="row between"><h3>⛔ <T x={controlOf(s.stop.control).name} /></h3><Btn kind="sm" ar="فهمت" en="Got it" go={() => d({ t: 'clearStop' })} /></div><p><T x={s.stop.msg} /></p></div> : null
}
export function Tabs<K extends string>({ xs, at, go }: { xs: [K, L, number?][]; at: K; go: (k: K) => void }) {
  return <div className="row" role="group">{xs.map(([k, n, c]) => <button type="button" key={k} className="btn sm" aria-pressed={at === k} onClick={() => go(k)}><span className="row" style={{ gap: 6 }}><T x={n} />{c ? <span className="count">{c}</span> : null}</span></button>)}</div>
}
export const Pick = ({ x, v, set, opts }: { x: L; v: string; set: (v: string) => void; opts: [string, L][] }) => { const t = useT(); return <label className="field"><T x={x} /><select value={v} onChange={(e) => set(e.target.value)}>{opts.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label> }
const none = <p className="small muted"><T ar="لا يوجد" en="None" /></p>

/** The same record everywhere. `viewer` is a department, or 'self' for the person. */
export function RecordView({ pid, viewer }: { pid: string; viewer: string }) {
  const { s, d } = useApp(), t = useT(), [kind, setKind] = useState<EntryKind | 'all'>('all'), c = chartOf(s, pid), meds = activeMeds(c), past = c.meds.filter((m) => m.stopped)
  const tests = c.orders.filter((o) => o.status === 'done' && ITEMS[o.item].test).sort((a, b) => b.ts - a.ts), rows = c.entries.map((e, i) => ({ e, i })).filter(({ e }) => kind === 'all' || e.kind === kind).sort((a, b) => b.e.ts - a.e.ts)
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
        <div className="card"><h3><T ar="آخر التحاليل والأشعة" en="Latest tests and imaging" /></h3>{tests.length ? tests.slice(0, 6).map((o) => { const ok = stillValid(c, o.item, NOW); return <div key={o.id} className="line small"><span><b>{t(ITEMS[o.item].name)}</b><br />{t(o.result ?? ITEMS[o.item].ok)}</span><span style={{ textAlign: 'end' }}><N>{day(o.ts)}</N>{ok ? <><br /><Pill tone="green" x={l('ساري', 'Valid')} /></> : null}</span></div> }) : none}</div>
      </div>
    </div>
    <div className="card"><h3><T ar="التاريخ المرضي من كل الأماكن" en="History from every place" /></h3>
      <div className="row">{([['all', l('الكل', 'All')], ...Object.entries(KINDS)] as [EntryKind | 'all', L][]).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={kind === k} go={() => setKind(k)} />)}</div>
      {rows.length ? rows.slice(0, 14).map(({ e, i }) => <div key={i} className="line small"><span><Pill tone={e.site === 'old' ? 'yellow' : 'blue'} x={SITES[e.site]} /> {e.secret && viewer !== 'self' && viewer !== 'psych' ? <i><T ar="قيد محجوب بطبيعته السرية" en="Entry hidden: confidential care" /></i> : <>{t(DEPTS[e.dept]?.name ?? SITES[e.site])}: {t(e.text)}</>}
        {e.old ? <span className="row"><Pill tone="yellow" x={l('من أوراق قديمة ولم تُؤكَّد بعد', 'From paper, not confirmed')} />{care ? <><Btn kind="sm" ar="صحيحة" en="Correct" go={() => d({ t: 'oldPaper', i, right: true })} /><Btn kind="sm" ar="غير صحيحة" en="Wrong" go={() => d({ t: 'oldPaper', i, right: false })} /></> : null}</span> : null}</span><N>{new Date(e.ts).getFullYear() === new Date(NOW).getFullYear() ? day(e.ts) : new Date(e.ts).getFullYear()}</N></div>) : none}</div>
  </>
}

const OPS: Record<OrderOp, L> = { consent: l('المريض وافق', 'Patient consents'), decline: l('المريض رفض', 'Patient declines'), accept: l('استلام', 'Accept'), reject: l('رفض بسبب', 'Refuse with reason'), check: l('تأكيد خطوة الأمان', 'Confirm safety step'), result: l('تمت، النتيجة مطمئنة', 'Done, reassuring result'), critical: l('نتيجة حرجة', 'Critical result'), ack: l('اطلعت على النتيجة الحرجة', 'I have seen the critical result') }
const ST: Record<Order['status'], [string, L]> = { new: ['yellow', l('جديد', 'New')], accepted: ['blue', l('قيد التنفيذ', 'In progress')], done: ['green', l('تم', 'Done')], rejected: ['red', l('مرفوض', 'Refused')] }
function OrderRow({ o }: { o: Order }) {
  const { s, d } = useApp(), [why, setWhy] = useState(''), c = chartOf(s, s.hospPid), it = ITEMS[o.item], ops = orderOps(o, c, s.dept), [tone, n] = ST[o.status]
  return <div className={`card ${waitingAck(o) ? 'red' : ''}`}><div className="row between"><h3><T x={it.name} /></h3><Pill tone={tone} x={n} /></div><p className="small muted"><T x={DEPTS[o.from].name} /><To /><T x={DEPTS[it.to].name} /></p>
    {it.checks?.map((k, i) => <p key={i} className="small">{o.checks[i] ? '✅' : '⬜'} <T x={k} /></p>)}{o.result ? <p><b><T x={o.result} /></b></p> : null}{o.due ? <p className="small"><T ar="يُجرى بين" en="To be done between" /> <N>{day(o.notBefore ?? o.ts)} – {day(o.due)}</N></p> : null}
    {ops.includes('reject') ? <label className="field"><T ar="سبب الرفض إن رفضت" en="Reason, if refusing" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label> : null}
    <div className="row">{ops.map((op) => <Btn key={op} kind={`sm ${op === 'critical' || op === 'reject' || op === 'decline' ? 'red' : op === 'result' || op === 'accept' ? 'fill' : ''}`} x={OPS[op]} go={() => d({ t: 'orderOp', id: o.id, op, text: why })} />)}</div></div>
}

function NewOrder() {
  const { s, d } = useApp(), t = useT(), [item, setItem] = useState('troponin'), [why, setWhy] = useState(''), [q, setQ] = useState(''), c = chartOf(s, s.hospPid), preg = !!s.patients.find((p) => p.id === s.hospPid)?.pregnant
  const list = Object.entries(ITEMS).filter(([, x]) => !q || x.name.ar.includes(q) || x.name.en.toLowerCase().includes(q.toLowerCase())), groups = [...new Set(list.map(([, x]) => x.group))], at = list.some(([k]) => k === item) ? item : list[0]?.[0], warn = at ? warnings(at, c, preg, NOW) : []
  return <div className="card"><h3><T ar="طلب جديد" en="New order" /></h3><label className="field"><T ar={`ابحث في ${count(Object.keys(ITEMS).length, 'service', true).ar}`} en={`Search ${count(Object.keys(ITEMS).length, 'service').en}`} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: أشعة', 'e.g. scan'))} /></label>
    {at ? <><label className="field"><T ar="الخدمة" en="Service" /><select value={at} onChange={(e) => setItem(e.target.value)}>{groups.map((g) => <optgroup key={g.en} label={t(g)}>{list.filter(([, x]) => x.group === g).map(([k, x]) => <option key={k} value={k}>{t(x.name)}</option>)}</optgroup>)}</select></label>
      {warn.map((w, i) => <div key={i} className={`card ${w.hard ? 'red' : 'yellow'}`}><b><T x={w.msg} /></b></div>)}
      {warn.some((w) => !w.hard) ? <label className="field"><T ar="السبب إن كان لا بد من الاستمرار" en="Reason to go ahead" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label> : null}
      <Btn kind="fill" ar="اطلب" en="Order" go={() => { d({ t: 'order', item: at, why }); setWhy('') }} /></> : <p className="small muted"><T ar="لا توجد خدمة بهذا الاسم" en="No service by that name" /></p>}</div>
}

function Glass() {
  const { s, d } = useApp(), [why, setWhy] = useState(''), home = !chartOf(s, s.hospPid).at && DEPTS[s.dept].kind === 'care', admin = DEPTS[s.dept].kind === 'admin'
  return <div className="card yellow"><h2>🔒 <T ar="هذا المريض ليس في هذا القسم" en="This patient is not with this department" /></h2>
    <p><T ar="الملف مغلق. يمكن فتحه في الطوارئ فقط مع سبب مكتوب، ويصل ذلك إلى المراجعة الداخلية، ويرى المريض من فتح ملفه." en="The record is locked. In an emergency you can open it with a written reason. Internal audit is told, and the patient sees who opened it." /></p>
    {home ? <div className="row"><Btn kind="sm fill" x={l(`وصل المريض إلى ${DEPTS[s.dept].name.ar}`, `The patient arrived at ${DEPTS[s.dept].name.en}`)} go={() => d({ t: 'arriveHosp', pid: s.hospPid, to: s.dept })} /></div> : null}
    {admin ? null : <><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="red" ar="فتح طارئ" en="Emergency access" go={() => { d({ t: 'glass', why }); setWhy('') }} /></>}</div>
}

function EndVisit() {
  const { s, d } = useApp(), c = chartOf(s, s.hospPid), [dx, setDx] = useState(''), [meds, setMeds] = useState(false), [follow, setFollow] = useState(false), [to, setTo] = useState('clinic'), left = beforeDischarge(c, { dx, meds, follow })
  if (!c.at) return <div className="card"><h3><T ar="المريض ليس في زيارة الآن" en="No visit is open" /></h3><Pick x={l('سجّل وصوله إلى', 'Record arrival at')} v={to} set={setTo} opts={Object.entries(DEPTS).filter(([, x]) => x.kind === 'care').map(([k, x]) => [k, x.name])} /><Btn kind="fill" ar="وصل" en="Arrived" go={() => d({ t: 'arriveHosp', pid: s.hospPid, to })} /></div>
  return <div className="card"><h3><T ar="إنهاء الزيارة" en="End the visit" /></h3><label className="field"><T ar="التشخيص" en="Diagnosis" /><input value={dx} onChange={(e) => setDx(e.target.value)} /></label>
    <label className="row"><input type="checkbox" checked={meds} onChange={(e) => setMeds(e.target.checked)} /><T ar="راجعت أدوية المريض كلها" en="All medicines reviewed" /></label><label className="row"><input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /><T ar="حُجز موعد المتابعة في وحدته الصحية" en="Follow-up booked at their health unit" /></label>
    {left.length ? <p className="small"><b><T ar="ما زال ينقصه:" en="Still missing:" /></b> {left.map((x) => <Pill key={x.en} tone="yellow" x={x} />)}</p> : null}
    <Btn kind="fill" ar="خروج آمن" en="Safe discharge" go={() => d({ t: 'leaveHosp', p: { dx, meds, follow } })} /></div>
}

function AddAllergy() {
  const { d } = useApp(), [kind, setKind] = useState<AllergyType>('drug'), [name, setName] = useState('')
  return <details className="card"><summary><b><T ar="إضافة حساسية" en="Add an allergy" /></b></summary><div className="stack"><Pick x={l('النوع', 'Type')} v={kind} set={(v) => setKind(v as AllergyType)} opts={Object.entries(ALLERGY_TYPES)} /><label className="field"><T ar="من ماذا؟" en="To what?" /><input value={name} onChange={(e) => setName(e.target.value)} /></label><Btn kind="sm" ar="سجّل" en="Record" go={() => { d({ t: 'allergy', kind, name }); setName('') }} /></div></details>
}

export function Hospital() {
  const { s, d } = useApp(), [real, setReal] = useState('p2'), dept = DEPTS[s.dept], known = s.patients.filter((p) => s.charts[p.id]), p = known.find((x) => x.id === s.hospPid) ?? known[0], c = chartOf(s, p.id), right = access(c, s.dept)
  const here = known.filter((x) => chartOf(s, x.id).at === s.dept), incoming = known.flatMap((x) => chartOf(s, x.id).orders.filter((o) => isOpenOrder(o) && ITEMS[o.item].to === s.dept).map((o) => ({ x, o }))), open = c.orders.filter((o) => isOpenOrder(o) || waitingAck(o)), care = dept.kind === 'care'
  const group = (k: string, n: L) => <optgroup key={k} label={n.ar}>{Object.entries(DEPTS).filter(([, x]) => x.kind === k).map(([id, x]) => <option key={id} value={id}>{s.lang === 'en' ? x.name.en : x.name.ar}</option>)}</optgroup>
  return <>
    <p className="muted"><T ar="مستشفى أو وحدة أو عيادة خاصة: الملف نفسه. غيّر القسم لترى ما يراه كل قسم." en="Hospital, health unit or private clinic: the same record. Switch department to see what each one sees." /></p>
    <div className="cols two"><div className="card"><label className="field"><T ar="أنت في قسم" en="You are in" /><select value={s.dept} onChange={(e) => d({ t: 'hosp', dept: e.target.value })}>{group('care', l('أقسام علاجية', 'Care'))}{group('service', l('أقسام خدمات', 'Services'))}{group('admin', l('أقسام إدارية', 'Administrative'))}</select></label>
      <div className="row small"><T ar="الشخص:" en="Person:" />{[1, 2].map((n) => <Btn key={n} kind="sm" ar={n === 1 ? 'الأول' : 'زميل آخر'} en={n === 1 ? 'First' : 'A colleague'} pressed={s.person === n} go={() => d({ t: 'hosp', person: n })} />)}</div></div>
      <div className="card"><label className="field"><T ar="المريض" en="Patient" /><select value={p.id} onChange={(e) => d({ t: 'hosp', pid: e.target.value })}>{known.map((x) => <option key={x.id} value={x.id}>{s.lang === 'en' ? x.name.en : x.name.ar}</option>)}</select></label>
        <div className="row small">{here.length ? <><T ar="لديك الآن:" en="With you now:" />{here.map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={x.id === p.id} go={() => d({ t: 'hosp', pid: x.id })} />)}</> : <span className="muted"><T ar="لا يوجد مرضى في هذا القسم الآن" en="No patients here now" /></span>}</div>
        {s.dept === 'er' ? <Btn kind="sm" ar="وصل مريض مجهول الهوية" en="Unidentified patient arrived" go={() => d({ t: 'unknown' })} /> : null}</div></div>
    {incoming.length ? <div className="card yellow"><h3><T ar={`طلبات في انتظاركم (${incoming.length})`} en={`Orders waiting for you (${incoming.length})`} /></h3>{incoming.map(({ x, o }) => <div key={o.id} className="line small"><span><b><T x={ITEMS[o.item].name} /></b> · <T x={x.name} /></span><Btn kind="sm" ar="افتح" en="Open" go={() => d({ t: 'hosp', pid: x.id, tab: 'ask' })} /></div>)}</div> : null}
    <StopCard />
    <div className="card" data-focus><div className="row between"><h1><T x={p.name} /></h1>{c.at ? <Pill tone="blue" x={DEPTS[c.at].name} /> : <Pill x={l('ليس في زيارة', 'No open visit')} />}</div><p className="muted">{p.age || '؟'} · <T x={p.place} /> · <N>ID ••••••{p.nid}</N></p><Where fac={p.fac} /></div>
    {p.id.startsWith('u') ? <div className="card yellow"><h3><T ar="هل عُرفت هويته؟" en="Identity found?" /></h3><Pick x={l('الملف الأصلي', 'Their real record')} v={real} set={setReal} opts={known.filter((x) => !x.id.startsWith('u')).map((x) => [x.id, x.name])} /><Btn kind="sm" ar="ادمج الملفين" en="Join the records" go={() => d({ t: 'merge', real })} /></div> : null}
    {right === 'limited' ? <div className="card"><h3><T ar="بيانات إدارية فقط" en="Administrative data only" /></h3><p><T ar={`عدد الخدمات: ${c.orders.length} · ${c.at ? 'زيارة مفتوحة' : 'لا توجد زيارة'}`} en={`Services: ${c.orders.length} · ${c.at ? 'visit open' : 'no open visit'}`} /></p><p className="small muted"><T ar="التشخيص والتحاليل والأدوية لا تظهر للأقسام الإدارية." en="Diagnoses, tests and medicines are never shown to administrative departments." /></p></div>
      : right === 'none' ? <Glass /> : <>
        <Tabs<HospTab> at={s.hospTab} go={(tab) => d({ t: 'hosp', tab })} xs={[['sum', l('الملف', 'Record')], ['ask', l('الطلبات', 'Orders'), open.length], ...(care ? [['end', l('خروج', 'Discharge')] as [HospTab, L]] : [])]} />
        {s.hospTab === 'ask' ? <>{care ? <NewOrder /> : null}<div className="grid wide">{[...c.orders].filter((o) => isOpenOrder(o) || waitingAck(o) || !o.id.startsWith('h')).reverse().map((o) => <OrderRow key={o.id} o={o} />)}</div></>
          : s.hospTab === 'end' && care ? <EndVisit /> : <><RecordView pid={p.id} viewer={s.dept} /><AddAllergy /></>}
      </>}
  </>
}

// ---- The person's own side: services, documents and reminders from one record ----
export const TX_ST: Record<Tx['status'], [string, L]> = { open: ['blue', l('قيد التنفيذ', 'In progress')], returned: ['yellow', l('يحتاج إلى استكمال', 'Needs completing')], done: ['green', l('اكتمل', 'Done')], refused: ['red', l('رُفض بسبب', 'Refused, with reason')] }
function MyRequest({ x }: { x: Tx }) {
  const { d } = useApp(), [tone, n] = TX_ST[x.status], h = holder(x)
  return <div className="line small"><span><b><T x={typeOf(x.type).name} /></b> · {x.title}<br /><span className="muted"><N>{x.no}</N>{h ? <> · <T ar={`عند: ${ROLES[h].ar} · آخره`} en={`With: ${ROLES[h].en} · due`} /> <N>{day(x.due)}</N></> : <> · <T x={x.trail.at(-1)!.what} /></>}</span><Where fac={x.fac} ts={x.ts} body={x.body} /></span>
    <span className="row"><Pill tone={tone} x={n} />{h ? <Btn kind="sm" ar="اعرضه من جهة الموظف" en="See the staff side" go={() => { d({ t: 'hub', role: h, tab: 'mine', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /> : null}</span></div>
}
function MyHome() {
  const { s, d } = useApp(), t = useT(), p = s.patients.find((x) => x.id === s.me)!, c = chartOf(s, p.id), due = dueList(c, p.age, NOW).filter((x) => x.state !== 'ok'), planned = c.orders.filter((o) => isOpenOrder(o) && o.due), mine = s.tx.filter((x) => x.pid === p.id), asked = (item: string) => mine.some((x) => x.item === item && holder(x))
  return <>
    {due.length ? <div className="card yellow"><h2>🔔 <T ar="مواعيد فحوصاتك" en="Your check dates" /></h2><p className="small"><T ar="تذكّرك المنصة تلقائيًا بمواعيد فحوصك." en="The platform reminds you of your check-ups automatically." /></p>{due.map((x) => <div key={x.rule.id} className="line small"><span><b><T x={ITEMS[x.item].name} /></b><br /><T x={x.rule.why} />{x.last ? <> · <T ar="آخر مرة" en="Last" /> <N>{day(x.last)}</N></> : null}</span><span className="row"><Pill tone={x.state === 'late' ? 'red' : 'yellow'} x={x.state === 'late' ? l('حان موعده', 'Due now') : l('اقترب موعده', 'Soon')} />{asked(x.item) ? <Pill tone="blue" x={l('طُلب', 'Requested')} /> : <Btn kind="sm fill" ar="احجز" en="Book" go={() => d({ t: 'txStart', type: requestType(x.item), p: { title: t(ITEMS[x.item].name), pid: p.id, item: x.item } })} />}</span></div>)}</div> : null}
    {planned.length ? <div className="card yellow"><h2><T ar="تحاليل طلبها طبيبك" en="Tests your doctor ordered" /></h2>{planned.map((o) => <div key={o.id} className="line small"><b><T x={ITEMS[o.item].name} /></b><N>{day(o.notBefore ?? o.ts)} – {day(o.due!)}</N></div>)}</div> : null}
    <h2><T ar="وثائقك تصدر من ملفك" en="Your documents come from your record" /></h2>
    <div className="grid wide">{DOCS.map((doc) => { const st = docStatus(c, doc, NOW), got = c.docs.find((x) => x.id === doc.id), waiting = st.missing.filter((m) => asked(m.item))
      // Shown to those it is for. The premarital certificate is planned ahead, so it shows before the first test.
      if (!doc.fits(p, c) || (!st.rows.some((x) => x.ok) && doc.id !== 'marriage')) return null
      return <div key={doc.id} data-focus={got ? true : undefined} className={`card ${got ? 'green' : ''}`}><h3><T x={doc.name} /></h3>
        {got ? <><p><T x={doc.says} /></p><p className="small"><T ar="رمز التحقق" en="Verification code" /> <b><N>{got.code}</N></b> · <N>{day(got.ts)}</N></p>{s.story ? null : <Btn kind="sm" ar="تحقق من الوثيقة كما تفعل أي جهة" en="Check it as any receiver would" go={() => d({ t: 'nav', to: 'checkdoc' })} />}<p className="small"><T ar="عيّنة توضيحية، وليست وثيقة رسمية" en="Sample only, not an official document" /></p></> : <>
          <p className="small">{st.rows.map((x) => <span key={x.item} style={{ display: 'block' }}>{x.ok ? '✅' : '⬜'} <T x={ITEMS[x.item].name} />{x.ok ? <span className="muted"> · <N>{day(x.ts)}</N></span> : null}</span>)}</p>
          {st.ready ? <Btn kind="fill" ar="أصدرها الآن" en="Issue it now" go={() => d({ t: 'docIssue', pid: p.id, doc: doc.id })} /> : waiting.length === st.missing.length ? <Pill tone="blue" x={l('طُلب الناقص، وستصدر فور اكتماله', 'Missing items requested. Ready once they are done')} /> : <Btn ar={`اطلب الناقص فقط (${st.missing.length})`} en={`Request only what is missing (${st.missing.length})`} go={() => d({ t: 'docMissing', pid: p.id, doc: doc.id })} />}</>}</div> })}</div>
    {c.docs.some((x) => x.name) ? <div className="grid wide">{c.docs.filter((x) => x.name).map((x) => <div key={x.id} className="card green"><h3><T x={x.name!} /></h3><p className="small"><T ar="رمز التحقق" en="Verification code" /> <b><N>{x.code}</N></b> · <N>{day(x.ts)}</N></p><p className="small"><T ar="عيّنة توضيحية، وليست وثيقة رسمية" en="Sample only, not an official document" /></p></div>)}</div> : null}
    <div className="card"><h2><T ar="طلباتي" en="My requests" /></h2>{mine.length ? mine.slice(0, 10).map((x) => <MyRequest key={x.id} x={x} />) : none}</div>
  </>
}
function MyServices() {
  const { s, d } = useApp(), t = useT(), [q, setQ] = useState(''), [pick, setPick] = useState<string | null>(null), [text, setText] = useState(''), [amount, setAmount] = useState(''), c = chartOf(s, s.me), [fac, setFac] = useState('')
  const hit = (n: L) => !q.trim() || n.ar.includes(q.trim()) || n.en.toLowerCase().includes(q.trim().toLowerCase()), items = Object.entries(ITEMS).filter(([, x]) => hit(x.name)), types = typesOf(s).filter((x) => x.side === 'patient' && hit(x.name)), total = Object.keys(ITEMS).length + typesOf(s).filter((x) => x.side === 'patient').length
  const start = () => { d({ t: 'txStart', type: pick!, p: { title: text || t(typeOf(pick!).name), pid: s.me, amount: amount ? +amount : undefined, fac } }); setPick(null); setText(''); setAmount('') }
  return <><div className="card"><h2><T ar={`${count(total, 'service').ar} في مكان واحد`} en={`${count(total, 'service').en} in one place`} /></h2><label className="field"><T ar="ماذا تحتاج؟" en="What do you need?" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: نظر، أشعة، تأمين', 'e.g. eye, scan, insurance'))} /></label></div>
    {pick ? <div className="card green" data-focus><h3><T x={typeOf(pick).name} /></h3><label className="field"><T ar="تفاصيل (اختياري)" en="Details (optional)" /><input value={text} onChange={(e) => setText(e.target.value)} /></label>{typeOf(pick).money ? <label className="field"><T ar="المبلغ" en="Amount" /><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} /></label> : null}
      <PlacePick key={pick} v={fac} set={setFac} type={typeOf(pick)} />
      <p className="small"><T ar="لن نطلب منك أي ورقة موجودة لدينا." en="We will not ask for anything already on file." /></p><div className="row"><Btn kind="fill" ar="أرسل الطلب" en="Send request" disabled={!fac} go={start} /><Btn ar="إلغاء" en="Cancel" go={() => setPick(null)} /></div></div> : null}
    {[...new Set(types.map((x) => x.group))].map((g) => <details key={g} className="card" open={!!q}><summary><b><T x={GROUPS[g]} /></b> <span className="muted small">({types.filter((x) => x.group === g).length})</span></summary><div className="row">{types.filter((x) => x.group === g).map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={pick === x.id} go={() => { setPick(x.id); setFac(nearest(s.facs, s.patients.find((y) => y.id === s.me)?.fac, x)?.id ?? '') }} />)}</div></details>)}
    {[...new Set(items.map(([, x]) => x.group))].map((g) => { const xs = items.filter(([, x]) => x.group === g); return <details key={g.en} className="card" open={!!q}><summary><b><T x={g} /></b> <span className="muted small">({xs.length})</span></summary>{xs.map(([id, x]) => { const ok = stillValid(c, id, NOW), open = s.tx.some((y) => y.pid === s.me && y.item === id && holder(y))
      return <div key={id} className="line small"><span><b><T x={x.name} /></b><br /><span className="muted">{ok ? <T ar="موجود لديك وساري، فلن تعيده ولن تدفع مرة أخرى" en="On file and valid. No repeat, no second payment" /> : <T ar={`السعر المعلن (مثال): ${priceOf(id)} ج`} en={`Published price (sample): EGP ${priceOf(id)}`} />}</span></span>
        {ok ? <Pill tone="green" x={l('ساري', 'Valid')} /> : open ? <Pill tone="blue" x={l('طُلب', 'Requested')} /> : selfRequest(id) ? <Btn kind="sm" ar="اطلب" en="Request" go={() => d({ t: 'txStart', type: requestType(id), p: { title: t(x.name), pid: s.me, item: id } })} /> : <Pill x={l('يطلبها الطبيب', 'Ordered by a doctor')} />}</div> })}</details> })}
    {items.length + types.length ? null : <div className="card center muted"><T ar="لا توجد خدمة بهذا الاسم. أرسل اقتراحًا من (صوتك مسموع)." en="No service by that name. Send a suggestion under Your voice." /></div>}
  </>
}
function MyPrivacy() {
  const { s, d } = useApp(), t = useT(), [name, setName] = useState(''), c = chartOf(s, s.me), views = s.views.filter((v) => v.pid === s.me)
  return <div className="cols two"><div className="card"><h3><T ar="من المسموح له بإدارة ملفي؟" en="Who may manage my record?" /></h3>{c.delegates.map((x) => <div key={x.ar} className="line small"><T x={x} /><Btn kind="sm red" ar="إلغاء" en="Remove" go={() => d({ t: 'delegate', pid: s.me, name: x.ar, on: false })} /></div>)}<label className="field"><T ar="وكّل أحد أفراد أسرتك" en="Name a relative" /><input value={name} onChange={(e) => setName(e.target.value)} /></label><Btn kind="sm" ar="توكيل" en="Allow" disabled={!name.trim()} go={() => { d({ t: 'delegate', pid: s.me, name, on: true }); setName('') }} /></div>
    <div className="card"><h3><T ar="من فتح ملفي؟" en="Who opened my record?" /></h3>{views.length ? views.slice(-8).reverse().map((v, i) => <div key={i} className="line small"><span>{t(v.who)}</span><N>{day(v.ts)}</N></div>) : <p className="small muted"><T ar="لم يفتحه أحد في هذه التجربة" en="Nobody in this demo yet" /></p>}</div>
    <div className="card red"><h3>🆘 <T ar="بطاقة الطوارئ" en="Emergency card" /></h3><p><T ar="فصيلة الدم" en="Blood group" />: <b><N>{c.blood}</N></b></p><p><T ar="حساسية" en="Allergies" />: {c.allergies.map((a) => t(a.name)).join('، ') || '-'}</p><p><T ar="أدوية" en="Medicines" />: {activeMeds(c).map((m) => t(m.name)).join('، ') || '-'}</p><p><T ar="أمراض" en="Conditions" />: {c.problems.map(t).join('، ') || '-'}</p></div></div>
}
export function Me() {
  const { s, d } = useApp(), people = s.patients.filter((p) => s.charts[p.id] && !p.id.startsWith('u')), p = people.find((x) => x.id === s.me) ?? people[0]
  return <>
    <div className="card"><label className="field"><T ar="جرّب بصفة" en="Try as" /><select value={p.id} onChange={(e) => d({ t: 'me', pid: e.target.value })}>{people.map((x) => <option key={x.id} value={x.id}>{s.lang === 'en' ? `${x.name.en}, ${x.tag.en}` : `${x.name.ar} · ${x.tag.ar}`}</option>)}</select></label><p className="small muted"><T ar="سُجّلت بياناتك مرة واحدة، والمنصة هي التي تتنقل بها بدلًا منك." en="Your data was entered once. The platform does the running, not you." /></p><Where fac={p.fac} /></div>
    <Tabs<MeTab> at={s.meTab} go={(tab) => d({ t: 'me', tab })} xs={[['home', l('مواعيدي ووثائقي', 'Dates and documents')], ['services', l('كل الخدمات', 'All services')], ['record', l('ملفي', 'My record')], ['privacy', l('خصوصيتي', 'My privacy')]]} />
    <StopCard />
    {s.meTab === 'services' ? <MyServices key={p.id} /> : s.meTab === 'record' ? <RecordView pid={p.id} viewer="self" /> : s.meTab === 'privacy' ? <MyPrivacy /> : <MyHome />}
  </>
}
