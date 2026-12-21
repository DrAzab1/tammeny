import { useState } from 'react'
import { GROUPS, typesOf } from './catalog'
import { count } from './count'
import { allOf, clerk, title, type Draft, type MdTab } from './master'
import { NODES, nodeOf } from './org'
import { affiliationAt, bodyName, directorate, DISTRICTS, districtLabel, districtName, facOf, GOVS, govName, typeName } from './places'
import { l, type L } from './rules'
import { Pick, StopCard, Tabs } from './screensHospital'
import { Btn, N, Pill, T, To, useApp, useT } from './ui'

const iso = (ts: number) => { const x = new Date(ts); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
const full = (ts: number) => new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
const Names = ({ ar, en, set }: { ar: string; en: string; set: (p: { ar?: string; en?: string }) => void }) => <div className="grid wide"><label className="field"><T ar="الاسم بالعربية" en="Name in Arabic" /><input value={ar} onChange={(e) => set({ ar: e.target.value })} /></label><label className="field"><T ar="الاسم بالإنجليزية" en="Name in English" /><input className="ltr" value={en} onChange={(e) => set({ en: e.target.value })} /></label></div>
function Many({ x, opts, on, set }: { x: L; opts: [string, L][]; on: string[]; set: (v: string[]) => void }) {
  return <div className="stack"><b className="small"><T x={x} /></b><div className="row">{opts.map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={on.includes(k)} go={() => set(on.includes(k) ? on.filter((y) => y !== k) : [...on, k])} />)}</div></div>
}
const Enter = ({ go }: { go: () => void }) => <><Btn kind="fill" ar="أدخل وأرسل للاعتماد" en="Enter and send for approval" go={go} /><p className="small muted"><T ar="لا يظهر أي شيء في المنصة قبل اعتماد زميل آخر." en="Nothing appears on the platform until a colleague approves it." /></p></>

/** Every affiliation a facility has had: the old lines stay as they were. */
export function History({ id }: { id: string }) {
  const { s } = useApp(), f = facOf(s, id)!, xs = [...f.aff].sort((a, b) => a.from - b.from)
  return <div className="card" data-focus><h3><T x={f.name} />: <T ar="تاريخ التبعية" en="Affiliation history" /></h3>{xs.map((a, i) => <div key={i} className="line small"><span>{i ? <><span className="muted"><T x={bodyName(s, xs[i - 1].body)} /></span><To /></> : null}<b><T x={bodyName(s, a.body)} /></b><br /><span className="muted">{a.no ? <T ar={`بالقرار ${a.no}`} en={`Decision ${a.no}`} /> : <T ar="التبعية عند التسجيل" en="Affiliation when registered" />}</span></span><span className="row">{a.from > Date.now() ? <Pill tone="yellow" x={l('لم يسرِ بعد', 'Not in effect yet')} /> : null}<N>{full(a.from)}</N></span></div>)}
    <p className="small muted"><T ar="النقل يضيف سطرًا بتاريخه ولا يمحو ما قبله. كل سجل قديم يحتفظ بالجهة الصحيحة في يومه." en="A transfer adds a dated line and erases nothing. Every past record keeps the body that was right on its day." /></p></div>
}
function Facilities() {
  const { s, d } = useApp(), f = facOf(s, s.md.sel ?? '') ?? s.facs[0], [gov, setGov] = useState(f.gov), list = s.facs.filter((x) => x.gov === gov), used = GOVS.filter((g) => s.facs.some((x) => x.gov === g.id))
  return <div className="cols side"><div className="stack"><Pick x={l('المحافظة', 'Governorate')} v={gov} set={(g) => { setGov(g); d({ t: 'md', sel: s.facs.find((x) => x.gov === g)!.id }) }} opts={used.map((g) => [g.id, g.name])} />
    {list.map((x) => <button type="button" key={x.id} className="card pick" aria-pressed={x.id === f.id} onClick={() => d({ t: 'md', sel: x.id })}><b><T x={x.name} /></b><span className="small muted"><T x={typeName(s, x.type)} /> · <T x={bodyName(s, affiliationAt(x, Date.now()).body)} /></span></button>)}</div>
    <div className="stack"><div className="card"><h2><T x={f.name} /></h2><div className="line small"><T ar="النوع" en="Type" /><b><T x={typeName(s, f.type)} /></b></div><div className="line small"><T ar="المديرية" en="Directorate" /><b><T x={directorate(f.gov)} /></b></div><div className="line small"><T x={districtLabel(f.gov)} /><b><T x={districtName(f.district)} /></b></div><div className="line small"><T ar="جهة التبعية الآن" en="Affiliation now" /><b><T x={bodyName(s, affiliationAt(f, Date.now()).body)} /></b></div>
      <p className="small"><T ar="الخدمات:" en="Services:" /> {f.services.map((g) => <Pill key={g} x={GROUPS[g]} />)}</p></div><History id={f.id} /></div></div>
}
function AddService() {
  const { s, d } = useApp(), [p, setP] = useState({ ar: '', en: '', side: 'patient' as 'patient' | 'staff', group: 'visit', owner: 56, offers: ['hospital'], days: 3, doc: false }), set = (x: Partial<typeof p>) => setP({ ...p, ...x }), groups = [...new Set(typesOf(s).filter((x) => x.side === p.side).map((x) => x.group))]
  return <div className="card"><h2><T ar="إضافة خدمة" en="Add a service" /></h2><Names ar={p.ar} en={p.en} set={set} />
    <div className="grid wide"><Pick x={l('من يطلبها؟', 'Who asks for it?')} v={p.side} set={(v) => set({ side: v as 'patient', group: v === 'patient' ? 'visit' : 'buy' })} opts={[['patient', l('المواطن', 'Citizen')], ['staff', l('الموظف', 'Employee')]]} /><Pick x={l('المجموعة', 'Group')} v={p.group} set={(group) => set({ group })} opts={groups.map((g) => [g, GROUPS[g]])} />
      <Pick x={l('الإدارة المسئولة', 'Responsible department')} v={String(p.owner)} set={(v) => set({ owner: +v })} opts={NODES.map((n) => [String(n.n), n.name])} /><label className="field"><T ar="مهلة الطلب بالأيام" en="Request deadline in days" /><input inputMode="numeric" value={p.days || ''} onChange={(e) => set({ days: +e.target.value.replace(/\D/g, '') })} /></label></div>
    <Many x={l('أنواع المنشآت التي تقدمها', 'Facility types that give it')} opts={s.facTypes.map((x) => [x.id, x.name])} on={p.offers} set={(offers) => set({ offers })} />
    <label className="row"><input type="checkbox" checked={p.doc} onChange={(e) => set({ doc: e.target.checked })} /><T ar="تصدر عنها وثيقة برمز تحقق" en="It issues a document with a verification code" /></label>
    <Enter go={() => d({ t: 'mdDraft', draft: { kind: 'service', p } })} /></div>
}
function AddFacility() {
  const { s, d } = useApp(), [p, setP] = useState({ ar: '', en: '', type: 'hospital', gov: 'mny', district: 'mlw', body: 'curative', services: ['visit', 'test'] }), set = (x: Partial<typeof p>) => setP({ ...p, ...x })
  return <div className="card"><h2><T ar="إضافة منشأة" en="Add a facility" /></h2><Names ar={p.ar} en={p.en} set={set} />
    <div className="grid wide"><Pick x={l('النوع', 'Type')} v={p.type} set={(type) => set({ type })} opts={s.facTypes.map((x) => [x.id, x.name])} /><Pick x={l('المحافظة', 'Governorate')} v={p.gov} set={(gov) => set({ gov, district: DISTRICTS.find((x) => x.gov === gov)!.id })} opts={GOVS.map((g) => [g.id, g.name])} /><Pick x={districtLabel(p.gov)} v={p.district} set={(district) => set({ district })} opts={DISTRICTS.filter((x) => x.gov === p.gov).map((x) => [x.id, x.name])} /><Pick x={l('جهة التبعية', 'Affiliation')} v={p.body} set={(body) => set({ body })} opts={s.bodies.map((x) => [x.id, x.name])} /></div>
    <Many x={l('الخدمات التي تقدمها', 'Services it offers')} opts={[...new Set(typesOf(s).filter((x) => x.side === 'patient').map((x) => x.group))].map((g) => [g, GROUPS[g]])} on={p.services} set={(services) => set({ services })} />
    <Enter go={() => d({ t: 'mdDraft', draft: { kind: 'facility', p } })} /></div>
}
function MoveBody() {
  const { s, d } = useApp(), t = useT(), [gov, setGov] = useState('mny'), [from, setFrom] = useState('curative'), [to, setTo] = useState('smc'), [facs, setFacs] = useState<string[]>([]), [at, setAt] = useState(iso(Date.now())), [no, setNo] = useState('')
  const now = Date.now(), here = s.facs.filter((x) => x.gov === gov), all = allOf(s, from, gov, now), when = at === iso(now) ? now : new Date(`${at}T00:00:00`).getTime()
  return <div className="card"><h2><T ar="نقل التبعية" en="Transfer affiliation" /></h2><p className="small"><T ar="منشأة واحدة، أو أكثر، أو كل منشآت جهة في محافظة." en="One facility, several, or everything one body has in a governorate." /></p>
    <div className="grid wide"><Pick x={l('المحافظة', 'Governorate')} v={gov} set={(g) => { setGov(g); setFacs([]) }} opts={GOVS.filter((g) => s.facs.some((x) => x.gov === g.id)).map((g) => [g.id, g.name])} /><Pick x={l('كل ما يتبع', 'Everything under')} v={from} set={setFrom} opts={s.bodies.map((x) => [x.id, x.name])} /></div>
    <Btn kind="sm" x={l(`اختر كل ما يتبعها هنا (${all.length})`, `Select all of it here (${all.length})`)} disabled={!all.length} go={() => setFacs(all)} />
    <Many x={l('المنشآت', 'Facilities')} opts={here.map((x) => [x.id, x.name])} on={facs} set={setFacs} />
    <div className="grid wide"><Pick x={l('جهة التبعية الجديدة', 'New affiliation')} v={to} set={setTo} opts={s.bodies.map((x) => [x.id, x.name])} /><label className="field"><T ar="تاريخ السريان" en="Effective date" /><input type="date" className="ltr" value={at} min={iso(now)} onChange={(e) => setAt(e.target.value)} /></label><label className="field"><T ar="رقم القرار" en="Decision number" /><input value={no} placeholder={t(l('مثلًا: 45 لسنة 2026', 'e.g. 45 of 2026'))} onChange={(e) => setNo(e.target.value)} /></label></div>
    <p className="small muted"><T ar="من تاريخ السريان تنتقل الخطابات والمعاملات المفتوحة إلى الجهة الجديدة، ولكل منها سطر في السجل. أما المغلق فلا يتغير." en="From the effective date, open letters and requests move to the new body, each with a line in the log. Closed ones never change." /></p>
    <Enter go={() => d({ t: 'mdDraft', draft: { kind: 'transfer', p: { facs, to, at: when, no } } })} /></div>
}
function Lists() {
  const { s, d } = useApp(), [p, setP] = useState({ list: 'body' as 'type' | 'body', ar: '', en: '' }), set = (x: Partial<typeof p>) => setP({ ...p, ...x })
  return <div className="cols two"><div className="card"><h2><T ar="القوائم" en="Lists" /></h2><h3><T ar="أنواع المنشآت" en="Facility types" /></h3>{s.facTypes.map((x) => <div key={x.id} className="line small"><T x={x.name} /></div>)}<h3><T ar="جهات التبعية" en="Affiliation bodies" /></h3>{s.bodies.map((x) => <div key={x.id} className="line small"><span><T x={x.name} />{x.only ? <><br /><span className="muted"><T ar="في:" en="In:" /> <T x={l(x.only.map((g) => govName(g).ar).join('، '), x.only.map((g) => govName(g).en).join(', '))} /></span></> : null}</span></div>)}<p className="small muted"><T ar="قوائم توضيحية تحتاج إلى مراجعة، وجهة التبعية صفة للمنشأة وليست مستوى إداريًا." en="Illustrative lists that need checking. Affiliation is an attribute of a facility, not an administrative level." /></p></div>
    <div className="card"><h2><T ar="إضافة إلى قائمة" en="Add to a list" /></h2><Pick x={l('القائمة', 'List')} v={p.list} set={(v) => set({ list: v as 'type' })} opts={[['body', l('جهات التبعية', 'Affiliation bodies')], ['type', l('أنواع المنشآت', 'Facility types')]]} /><Names ar={p.ar} en={p.en} set={set} /><Enter go={() => d({ t: 'mdDraft', draft: { kind: 'list', p } })} /></div></div>
}
const ST: Record<Draft['status'], [string, L]> = { review: ['yellow', l('ينتظر الاعتماد', 'Waiting for approval')], ok: ['green', l('معتمد', 'Approved')], refused: ['red', l('مرفوض', 'Refused')] }
function DraftCard({ x }: { x: Draft }) {
  const { s, d } = useApp(), [note, setNote] = useState('')
  return <div className={`card ${x.status === 'review' ? 'yellow' : ''}`} data-focus={x.id === s.md.sel || undefined}><div className="row between"><h3><T x={title(s, x)} /></h3><Pill tone={ST[x.status][0]} x={ST[x.status][1]} /></div>
    {x.kind === 'transfer' ? <>{x.p.facs.map((id) => { const f = facOf(s, id)!, i = f.aff.findIndex((a) => a.no === x.p.no && a.body === x.p.to), was = i > 0 ? f.aff[i - 1].body : affiliationAt(f, Date.now()).body; return <div key={id} className="line small"><b><T x={f.name} /></b><span><T x={bodyName(s, was)} /><To /><b><T x={bodyName(s, x.p.to)} /></b></span></div> })}<p className="small"><T ar="يسري من" en="In effect from" /> <N>{full(x.p.at)}</N></p></> : null}
    {x.kind === 'service' ? <p className="small"><T x={nodeOf(x.p.owner).name} /> · <T x={count(x.p.days, 'day')} />{x.p.doc ? <> · <T ar="تصدر وثيقة" en="issues a document" /></> : null}</p> : null}
    {x.kind === 'facility' ? <p className="small"><T x={govName(x.p.gov)} /> › <T x={districtName(x.p.district)} /> · <T x={bodyName(s, x.p.body)} /></p> : null}
    <p className="small muted"><T ar="أدخله:" en="Entered by:" /> <T x={clerk(x.by)} />{x.checked ? <> · {x.status === 'ok' ? <T ar="اعتمده:" en="Approved by:" /> : <T ar="رفضه:" en="Refused by:" />} <T x={clerk(x.checked)} /></> : null}</p>{x.note ? <p className="small"><b>{x.note}</b></p> : null}
    {x.status === 'review' ? <><label className="field"><T ar="السبب عند الرفض" en="Reason, if refusing" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="row"><Btn kind="sm fill" ar="اعتمد" en="Approve" go={() => d({ t: 'mdRule', id: x.id, ok: true })} /><Btn kind="sm red" ar="ارفض" en="Refuse" go={() => d({ t: 'mdRule', id: x.id, ok: false, note })} /></div></> : null}
    {x.kind === 'transfer' && x.status === 'ok' && !x.settled ? <Btn kind="sm" ar="محاكاة: حلّ تاريخ السريان" en="Simulate: the effective date has come" go={() => d({ t: 'mdDue', id: x.id })} /> : null}</div>
}
export function Master() {
  const { s, d } = useApp(), wait = s.drafts.filter((x) => x.status === 'review').length
  if (s.role !== 'master') return <><StopCard /><div className="card yellow"><h2>🔒 <T ar="هذه الشاشة لوحدة البيانات الأساسية فقط" en="This screen is only for the master data unit" /></h2><p><T ar="الخدمات والمنشآت وجهات التبعية أساس كل رقم في المنصة، فلا يعدّلها إلا أصحاب هذا الدور، ولا يعتمد أحد ما أدخله بنفسه." en="Services, facilities and affiliations sit under every number on the platform. Only this role changes them, and nobody approves their own entry." /></p><Btn kind="fill" ar="جرّب بهذا الدور" en="Try it in this role" go={() => d({ t: 'hub', role: 'master' })} /></div></>
  return <>
    <div className="card note small"><T ar="يُدخل موظف، ويعتمد موظف آخر، وكل خطوة في السجل المختوم. المنشآت والقرارات هنا توضيحية." en="One employee enters, another approves, and every step is in the sealed log. Facilities and decisions here are illustrative." /></div>
    <div className="card"><div className="row small"><T ar="أنت الآن:" en="You are now:" />{[1, 2].map((n) => <Btn key={n} kind="sm" x={l(`الموظف ${n}`, `Employee ${n}`)} pressed={s.person === n} go={() => d({ t: 'hosp', person: n })} />)}<Btn kind="sm" ar="السجل المختوم" en="The sealed log" go={() => d({ t: 'nav', to: 'log' })} /></div></div>
    <Tabs<MdTab> at={s.md.tab} go={(tab) => d({ t: 'md', tab })} xs={[['facs', l('المنشآت', 'Facilities')], ['service', l('إضافة خدمة', 'Add a service')], ['facility', l('إضافة منشأة', 'Add a facility')], ['transfer', l('نقل التبعية', 'Transfer affiliation')], ['list', l('القوائم', 'Lists')], ['review', l('الاعتماد', 'Approval'), wait]]} />
    <StopCard />
    {s.md.tab === 'facs' ? <Facilities /> : s.md.tab === 'service' ? <AddService /> : s.md.tab === 'facility' ? <AddFacility /> : s.md.tab === 'transfer' ? <MoveBody /> : s.md.tab === 'list' ? <Lists /> : s.drafts.length ? <div className="stack">{s.drafts.map((x) => <DraftCard key={x.id + x.status} x={x} />)}</div> : <div className="card center muted"><T ar="لا يوجد ما ينتظر الاعتماد" en="Nothing is waiting for approval" /></div>}
  </>
}
