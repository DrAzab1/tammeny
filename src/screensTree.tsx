import { useState, type ReactNode } from 'react'
import { DEPTS } from './hospital'
import { Icon } from './Icon'
import { AUTHORITIES, boxNo, isLead, leadOf, levelName, named, parse, peopleAt, placeName, placeOf, RUNGS, rung, titleOf, unitAbove, unitsUnder, wardsOf, STARTS } from './people'
import { affiliationAt, bodyName, districtLabel, districtsOf, facOf, GOVS, isSample, kindOfType, parentsOf, typeName } from './places'
import { NODES } from './org'
import { CLASSES, TIERS, type Cls, type Tier } from './posts'
import { useRef27 } from './ref'
import { l, type L } from './rules'
import { gradeOf } from './profile/main/refs'
import { Pick, StopCard, Tabs } from './screensHospital'
import { Levels } from './screensPowers'
import { ACTING, FOLLOWS, holderOf } from './seats'
import { Btn, day, N, NOW, Pill, T, useApp, useT } from './ui'
import { UN } from './profile/main/units'

const TABS: ['tree' | 'places' | 'posts' | 'levels', L][] = [['tree', l('الهيكل', 'Structure')], ['places', l('المنشآت', 'Facilities')], ['posts', l('الوظائف والتفويض', 'Posts and delegation')], ['levels', l('صلاحيات المستويات', 'Rights by level')]]
/** Search ignores the spellings people mix up. */
const plain = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ً-ْ]/g, '')
const Loading = () => <p className="muted"><T ar="جارٍ تحميل القائمة..." en="Loading the list..." /></p>

export function Tree() {
  const { s, d } = useApp()
  return <><Tabs at={s.tree.tab} go={(tab) => d({ t: 'tree', tab: tab as 'tree' })} xs={TABS} /><StopCard />{s.tree.tab === 'tree' ? <Structure /> : s.tree.tab === 'places' ? <Places /> : s.tree.tab === 'levels' ? <Levels /> : <Posts />}</>
}

function Structure() {
  const { s, d } = useApp(), t = useT(), ref = useRef27(), [q, setQ] = useState(''), at = s.tree.at, path: string[] = []
  for (let x: string | null = at; x; x = unitAbove(x)) path.unshift(x)
  const hits = q.trim().length > 1 ? [...NODES.map((n) => `n${n.n}`), ...GOVS.map((g) => `gov:${g.id}`), ...GOVS.flatMap((g) => districtsOf(g.id)).map((x) => `ds:${x.id}`), ...Object.keys(AUTHORITIES).map((b) => `b:${b}`)].filter((x) => plain(t(placeName(x))).includes(plain(q.trim())) || x === `n${q.trim()}`).slice(0, 12) : null
  const row = (x: string, deep: number): ReactNode => {
    const open = path.includes(x), under = open ? unitsUnder(x) : [], next = under.find((y) => path.includes(y)), kids = next ? [next] : under
    return <li key={x}><button type="button" className="twig" style={{ paddingInlineStart: 12 + deep * 18 }} aria-expanded={open} aria-current={x === at || undefined} onClick={() => d({ t: 'tree', at: x === at ? unitAbove(x) ?? 'top' : x })}><Icon n="next" size={16} flip /><span className="grow"><T x={placeName(x)} /></span></button>{kids.length ? <ul>{kids.map((y) => row(y, deep + 1))}</ul> : null}</li>
  }
  if (hits) hits.push(...STARTS.filter((x) => x !== 'top' && plain(t(placeName(x))).includes(plain(q.trim()))))
  return <div className="cols side"><div className="card">
    <label className="field"><T ar="ابحث باسم الإدارة أو رقمها" en="Search by department name or number" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    {hits ? <ul className="tree">{hits.length ? hits.map((x) => <li key={x}><button type="button" className="twig" onClick={() => { setQ(''); d({ t: 'tree', at: x }) }}><span className="grow"><T x={placeName(x)} /></span></button></li>) : <li className="muted"><T ar="لا توجد نتيجة" en="No result" /></li>}</ul> : <ul className="tree">{STARTS.map((x) => row(x, 0))}</ul>}
    {ref ? null : <Loading />}</div>{at.startsWith('root:') ? <Root at={at} /> : <Unit at={at} />}</div>
}
/** A branch above the bodies: it has no staff here, only the bodies that report to it. */
function Root({ at }: { at: string }) {
  const { d } = useApp()
  return <div className="card" data-focus><h2><T x={placeName(at)} /></h2><p className="small muted"><T ar="الجهات التي تتبعها:" en="Bodies that report to it:" /></p>{unitsUnder(at).map((x) => <div key={x} className="line"><T x={placeName(x)} /><Btn kind="sm" ar="افتح" en="Open" go={() => d({ t: 'tree', at: x })} /></div>)}</div>
}

function Unit({ at }: { at: string }) {
  const { s, d } = useApp(), up = unitAbove(at), lead = leadOf(at), hold = holderOf(s, lead, NOW), fac = at.startsWith('f:') ? placeOf(at.slice(2)) : null, two = fac ? parentsOf(fac.body, fac.gov) : null, staff = peopleAt(at).filter((x) => x !== lead), edit = s.role === 'master' && named(at) && at !== 'top', [no, setNo] = useState('')
  return <div className="stack"><div className="card" data-focus><h2><T x={placeName(at)} /></h2>
    <div className="line"><T ar="المستوى" en="Level" /><b><T x={levelName(at)} /></b></div>
    {gradeOf(at) ? <div className="line"><T ar="المستوى الوظيفي" en="Job grade" /><b><T x={gradeOf(at)!} /></b></div> : null}
    {at.startsWith('b:') ? <div className="row"><Btn kind="sm" ar="صفحة الجهة" en="The body’s page" go={() => { d({ t: 'net', body: at.replace(':', '-') }); d({ t: 'nav', to: 'bodies' }) }} /></div> : null}
    {two ? <><div className="line"><T ar="الإشراف الفني" en="Technical parent" /><b><T x={two.technical} /></b></div><div className="line"><T ar="الإشراف الإداري" en="Administrative parent" /><b><T x={two.admin} /></b></div></> : up ? <div className="line"><T ar="يتبع" en="Reports to" /><b><T x={placeName(up)} /></b></div> : null}
    <div className="line"><T ar="الوظيفة الرئيسة" en="Leading post" /><b><T x={titleOf(lead)} /></b></div>
    <div className="line"><T ar="شاغلها" en="Holder" /><b>{hold ? <><T x={hold.who} />{hold.kind === 'holder' ? null : <> <Pill tone="yellow" x={hold.kind === 'leave' ? l('ينوب أثناء إجازة', 'Stands in during leave') : ACTING} /></>}</> : <Pill tone="yellow" x={l('شاغرة', 'Vacant')} />}</b></div>
    {hold?.by ? <p className="small muted"><T ar="قرار" en="Decision" /> <N>{hold.by.no}</N> · <T ar="من" en="from" /> <N>{day(hold.by.from)}</N>{hold.by.to ? <> <T ar="إلى" en="to" /> <N>{day(hold.by.to)}</N></> : null}</p> : null}
    <div className="line"><T ar="صندوق البريد" en="Mailbox" /><b><T ar="صادر ووارد برقم" en="Registers under number" /> <N>{boxNo(at)}</N></b></div>
    {edit ? <><label className="field"><T ar="رقم القرار" en="Decision number" /><input value={no} onChange={(e) => setNo(e.target.value)} /></label><div className="row"><Btn kind="sm" ar="سجّل قائمًا بالأعمال" en="Record an acting holder" go={() => d({ t: 'seatState', seat: lead, kind: 'acting', by: staff[0], no })} /><Btn kind="sm" ar="إجازة أسبوع" en="One week of leave" go={() => d({ t: 'seatState', seat: lead, kind: 'leave', by: staff[0], days: 7, no })} />{hold?.kind === 'holder' ? <Btn kind="sm red" ar="أصبحت شاغرة" en="Now vacant" go={() => d({ t: 'seatState', seat: lead, kind: 'vacant' })} /> : <Btn kind="sm" ar="عاد شاغلها" en="The holder is back" go={() => d({ t: 'seatState', seat: lead, kind: 'back' })} />}</div></> : null}</div>
    {fac && !fac.unit ? <div className="card"><h3><T ar="الأقسام" en="Departments" /></h3><div className="row">{wardsOf(fac.id).map((w) => <Pill key={w} x={DEPTS[w].name} />)}</div></div> : null}
    <div className="card"><h3><T ar="الوظائف فيها" en="Posts inside" /></h3>{staff.map((x) => <div key={x} className="line small"><span><T x={titleOf(x)} />{FOLLOWS[x] ? <span className="muted"> · <T ar="يتابع" en="Follows" /> {FOLLOWS[x].map((y, i) => <span key={y}>{i ? '، ' : ''}<T x={placeName(y)} /></span>)}</span> : null}</span><Pill tone={isLead(x) ? 'green' : 'gray'} x={TIERS[rung(parse(x).post.id === 'head' ? 'head.unit' : parse(x).post.id).tier]} /></div>)}</div>
    {fac && !isSample(fac.gov) ? <NoData /> : null}</div>
}
const NoData = () => <p className="small muted"><T ar="لا توجد بيانات تشغيل لهذه المنشأة في النموذج." en="The prototype holds no operational data for this facility." /></p>

/** One district at a time, with a search inside it. There is no full list and no export. */
function Places() {
  const { s, d } = useApp(), t = useT(), ref = useRef27(), [gov, setGov] = useState('dma'), zones = districtsOf(gov), [dist, setDist] = useState('a1'), [kind, setKind] = useState('all'), [q, setQ] = useState(''), [sel, setSel] = useState<string | null>(null), at = zones.some((x) => x.id === dist) ? dist : zones[0]?.id
  const all = isSample(gov) ? s.facs.filter((f) => f.district === at).map((f) => ({ id: f.id, name: f.name, type: f.type, body: affiliationAt(f, NOW).body })) : [...(ref?.facs ?? []).filter((f) => f.district === at).map((f) => ({ id: f.id, name: l(f.name, f.name), type: f.type, body: f.body })), ...s.facs.filter((f) => f.district === at).map((f) => ({ id: f.id, name: f.name, type: f.type, body: affiliationAt(f, NOW).body }))]
  const xs = all.filter((f) => (kind === 'all' || kindOfType(f.type) === kind) && (!q.trim() || plain(t(f.name)).includes(plain(q.trim())))), f = all.find((x) => x.id === sel) ?? xs[0], own = f ? facOf(s, f.id) : undefined, two = f ? parentsOf(f.body, gov) : null
  return <div className="cols side"><div className="card">
    <Pick x={l('{governorate}', '{Governorate}')} v={gov} set={(g) => { setGov(g); setSel(null) }} opts={GOVS.map((g) => [g.id, g.name])} />
    {zones.length ? <><Pick x={districtLabel(gov)} v={at} set={(x) => { setDist(x); setSel(null) }} opts={zones.map((x) => [x.id, x.name])} />
      <Pick x={l('النوع', 'Type')} v={kind} set={setKind} opts={[['all', l('كل الأنواع', 'All types')], ['hospital', l('مستشفيات', 'Hospitals')], ['center', l('مراكز طب أسرة', 'Family medicine centres')], ['unit', l('وحدات طب أسرة', 'Family medicine units')], ['office', l('مكاتب صحة', 'Health offices')]]} />
      <label className="field"><T ar="ابحث داخل هذه الإدارة" en="Search within this district" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <ul className="tree">{xs.map((x) => <li key={x.id}><button type="button" className="twig" aria-current={x.id === f?.id || undefined} onClick={() => setSel(x.id)}><span className="grow"><T x={x.name} /></span></button></li>)}</ul>{xs.length ? null : <p className="muted"><T ar="لا توجد منشأة بهذا الاختيار" en="No facility matches this choice" /></p>}</> : <Loading />}</div>
    {f ? <div className="card" data-focus><h2><T x={f.name} /></h2><div className="line"><T ar="النوع" en="Type" /><b><T x={typeName(s, f.type)} /></b></div>
      {two ? <><div className="line"><T ar="الإشراف الفني" en="Technical parent" /><b><T x={two.technical} /></b></div><div className="line"><T ar="الإشراف الإداري" en="Administrative parent" /><b><T x={two.admin} /></b></div></> : <div className="line"><T ar="جهة التبعية" en="Affiliation" /><b><T x={bodyName(s, f.body)} /></b></div>}
      {own ? own.aff.map((a) => <div key={a.from} className="line small"><T x={bodyName(s, a.body)} /><span><T ar="من" en="From" /> <N>{new Date(a.from).toLocaleDateString('en-GB')}</N></span></div>) : <div className="line"><T ar="تاريخ التبعية" en="Affiliation date" /><span className="muted"><T ar="غير مسجل" en="Not recorded" /></span></div>}
      {own ? null : <NoData />}<div><Btn kind="sm" ar="مكانها في الهيكل" en="Its place in the structure" go={() => d({ t: 'tree', tab: 'tree', at: `f:${f.id}` })} /></div></div> : null}</div>
}

function Posts() {
  const { s, d } = useApp(), admin = s.role === 'master', live = s.grants.filter((g) => g.end > NOW), [p, setP] = useState({ from: `head@${UN.curative}`, to: 'advisor@top', scope: `n${NODES.find((x) => x.level === 'general')!.n}`, days: 30, no: '' }), set = (x: Partial<typeof p>) => setP({ ...p, ...x })
  const givers = ['minister@top', ...NODES.filter((n) => n.level === 'sector' || n.level === 'central').map((n) => `head@n${n.n}`)], takers = ['vice@top', 'assistant@top', 'advisor@top', 'aide@top', ...NODES.filter((n) => n.level === 'central').map((n) => `head@n${n.n}`)], full = (x: string) => { const a = titleOf(x), b = placeName(parse(x).place); return parse(x).place === 'top' ? a : l(`${a.ar} · ${b.ar}`, `${a.en} · ${b.en}`) }
  return <><div className="card"><div className="row between"><h2><T ar="التفويضات السارية" en="Delegations in force" /></h2>{admin ? null : <Btn kind="sm" ar="ادخل كمسئول الهيكل" en="Enter as structure administrator" go={() => d({ t: 'hub', role: 'master' })} />}</div>
    {live.length ? live.map((g) => <div key={g.id} className="line"><span><b><T x={full(g.to)} /></b><br /><span className="small"><T ar="يعتمد نيابة عن" en="Approves for" /> <T x={full(g.from)} /> · <T ar="في" en="in" /> <T x={placeName(g.scope)} /></span><br /><span className="small muted"><N>{g.no}</N> · <N>{day(g.start)}</N> - <N>{day(g.end)}</N></span></span>{admin ? <Btn kind="sm red" ar="أنهِ التفويض" en="End it" go={() => d({ t: 'grantEnd', id: g.id })} /> : null}</div>) : <p className="muted"><T ar="لا يوجد تفويض ساري" en="No delegation in force" /></p>}
    {admin ? <><h3><T ar="تفويض جديد" en="New delegation" /></h3><div className="grid wide"><Pick x={l('من', 'From')} v={p.from} set={(from) => set({ from })} opts={givers.map((x) => [x, full(x)])} /><Pick x={l('إلى', 'To')} v={p.to} set={(to) => set({ to })} opts={takers.map((x) => [x, full(x)])} /><Pick x={l('النطاق', 'Scope')} v={p.scope} set={(scope) => set({ scope })} opts={NODES.map((n) => [`n${n.n}`, placeName(`n${n.n}`)])} />
      <label className="field"><T ar="المدة بالأيام" en="Days" /><input inputMode="numeric" value={p.days || ''} onChange={(e) => set({ days: +e.target.value.replace(/\D/g, '') })} /></label><label className="field"><T ar="رقم القرار" en="Decision number" /><input value={p.no} onChange={(e) => set({ no: e.target.value })} /></label></div><div><Btn kind="fill" ar="سجّل التفويض" en="Record the delegation" go={() => d({ t: 'grant', ...p })} /></div></> : null}</div>
    {(Object.keys(TIERS) as Tier[]).map((tier) => { const xs = RUNGS.map((x) => rung(x.id)).filter((x) => x.tier === tier); return xs.length ? <div key={tier} className="card"><h2><T x={TIERS[tier]} /></h2>{xs.map((x) => <div key={x.id} className="line"><T x={x.name} />{admin && x.id !== 'minister' ? <span className="row"><Sel v={x.tier} xs={TIERS} set={(v) => d({ t: 'rung', id: x.id, tier: v, cls: x.cls })} name={l('المستوى', 'Tier')} /><Sel v={x.cls} xs={CLASSES} set={(v) => d({ t: 'rung', id: x.id, tier: x.tier, cls: v as Cls })} name={l('التصنيف القانوني', 'Legal class')} /></span> : <Pill x={CLASSES[x.cls]} />}</div>)}</div> : null })}
    <p className="small muted"><T ar="تصنيف الوظائف خارج الديوان مقترح وقابل للتعديل." en="Classes of posts outside headquarters are proposed and editable." /></p></>
}
function Sel<K extends string>({ v, xs, set, name }: { v: K; xs: Record<K, L>; set: (v: K) => void; name: L }) {
  const t = useT()
  return <select aria-label={t(name)} value={v} onChange={(e) => set(e.target.value as K)}>{(Object.keys(xs) as K[]).map((k) => <option key={k} value={k}>{t(xs[k])}</option>)}</select>
}
