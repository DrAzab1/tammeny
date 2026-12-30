import type { TxType } from './flow'
import { claimsIn, WAITING } from './claims'
import { capNow, face } from './accounts'
import { headFor, isMine, mayAsk, nearMe, postsFor } from './duty'
import { ActingCard } from './picks'
import { Icon } from './Icon'
import { say } from './profile/sample/say'
import { Ideas } from './screensBuilt'
import { useState } from 'react'
import { dueList } from './care'
import { GROUPS, typeOf, typesOf } from './catalog'
import { CONTROLS, type Control } from './controls'
import { count } from './count'
import { EVIDENCE, holder, isLateTx, ROLES, stepName, type Role, type Tx } from './flow'
import { ITEMS } from './hospital'
import { Orders, Reports } from './screensNet'
import { LEVELS, nodeOf, NODES, OWNER, SEAT, SHIFT } from './org'
import { chartOf, ownerName, type HubTab } from './platform'
import { placeName } from './people'
import { PROBES } from './profile/sample/probes'
import { EMPLOYEES, rightsDue } from './rights'
import { dep } from './org'
import { BY_CONTROL, BY_TYPE } from './legal'
import { needsAction } from './cards'
import { AUDIT, FOLLOWS_RISK } from './assure'
import { RiskRegister } from './screensAssure'
import { About, ServiceCard } from './screensCard'
import { LawTag } from './screensLegal'
import { WHY } from './near'
import { fieldsOf, startFields } from './fields'
import { NEEDS_SITE } from './guards'
import { sitesOf } from './facility'
import { facOf } from './places'
import { l, type L } from './rules'
import { Pick, StopCard, Tabs, txState } from './screensHospital'
import { PlacePick, Where } from './screensPlace'
import { opens } from './access'
import { total, type Wanted } from './money'
import { postById } from './posts'
import { MoneyPick } from './screensMoney'
import type { Screen, State } from './state'
import { Btn, day, Kpi, N, NOW, Pill, T, To, useApp, useT } from './ui'
import { CANDIDATES, FACILITIES, facility, fit, moves, need, SPECS, type Fit } from './workforce'
import { U } from './profile/main/units'
import { reaches } from './brief'
import { decides } from './modes'
import { wayOf } from './next'
import { LEAVE_YEAR, leaveLeft } from './leave'
import { limitOf } from './people'
import { Fields } from './screensFields'
import { aroundOf, stepAt, kgOf, tryData, written } from './work'
import { Linked, valueOf } from './screensWork'

const egp = (n: number) => n.toLocaleString('en')
const sha = async (f: File) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('')
const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
/** Where a role sits in the approved structure, or an honest note that it is not there. */
const Seat = ({ r }: { r: Role }) => { const n = SEAT[r]; return <span className="small muted">{n ? <T ar={`في الهيكل: ${LEVELS[nodeOf(n).level].ar} · ${nodeOf(n).name.ar}`} en={`In the structure: ${nodeOf(n).name.en}`} /> : <T ar="دور يتحدد حسب المعاملة" en="Role depends on the request" />}</span> }

/** Who holds a request now, by the name of the post and not of the part. */
const whoNow = (s: State, x: Tx): L => { const id = headFor(x), p = postsFor(x)?.[0]; return id ? face(s, id).title : p ? postById(p).name : ROLES[holder(x)!] }
function Act({ x, role }: { x: Tx; role: Role }) {
  const { s, d } = useApp(), [note, setNote] = useState(''), [file, setFile] = useState<{ name: string; hash: string }>(), [inv, setInv] = useState(''), [amount, setAmount] = useState(''), [coi, setCoi] = useState<'none' | 'conflict'>(), [qty, setQty] = useState(String(x.goods?.qty ?? '')), [lot, setLot] = useState(''), [until, setUntil] = useState(''), [data, setData] = useState<Record<string, string>>({}), me = capNow(s), st = x.steps[x.at], back = x.status === 'returned', form = back ? undefined : stepAt(x), name = stepName(x.type, x.at, st.verb), rows = (x.rows ?? []).filter((r) => r.at === x.at)
  const go = (op: 'ok' | 'return' | 'refuse') => d({ t: 'txAct', id: x.id, op, p: { note, file, invoice: inv, invoiceAmount: amount ? +amount : undefined, coi, qty: x.goods && qty ? +qty : undefined, batch: lot || undefined, expiry: until ? Date.parse(until) : undefined, ...(Object.keys(data).length ? { data } : {}) } })
  return <div className="card green"><h3><T ar={`دورك الآن: ${back ? 'استكمال' : name.ar}`} en={`Your step: ${back ? 'complete it' : name.en}`} /></h3>
    {st.coi && !back ? <div className="stack"><b className="small"><T ar="هل لك صلة بأي طرف؟" en="Any link to a party here?" /></b><div className="row"><Btn kind="sm" ar="لا يوجد تعارض مصالح" en="No conflict" pressed={coi === 'none'} go={() => setCoi('none')} /><Btn kind="sm" ar="لي صلة، أتنحّى" en="I have one, I step aside" pressed={coi === 'conflict'} go={() => setCoi('conflict')} /></div></div> : null}
    {EVIDENCE.includes(st.verb) && !back ? <div className="stack"><label className="field"><T ar="صورة أو محضر (لا يخرج الملف من جهازك)" en="Photo or report (the file never leaves your device)" /><input type="file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void sha(f).then((hash) => setFile({ name: f.name, hash })) }} /></label><div className="row"><Btn kind="sm" ar="استخدم محضرًا تجريبيًا" en="Use a sample report" go={() => { setFile({ name: 'محضر تجريبي', hash: `sample-${x.id}-${x.at}` }); if (x.goods?.kind === 'stock') { setLot('L-501'); setUntil(new Date(NOW + 365 * 86_400_000).toISOString().slice(0, 10)) } }} />{file ? <span className="small"><Icon n="clip" size={16} /> {file.name}</span> : null}</div></div> : null}
    {st.verb === 'receive' && x.goods && !back ? <div className="grid"><label className="field"><T ar="الكمية المستلمة" en="Quantity received" /><input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} /></label>{x.goods.kind === 'stock' ? <><label className="field"><T ar="رقم التشغيلة" en="Batch number" /><input value={lot} onChange={(e) => setLot(e.target.value)} /></label><label className="field"><T ar="تاريخ الصلاحية" en="Expiry date" /><input type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></label></> : null}</div> : null}
    {st.verb === 'pay' && x.amount && !back ? <div className="grid"><label className="field"><T ar="رقم الفاتورة" en="Invoice number" /><input value={inv} onChange={(e) => setInv(e.target.value)} /></label><label className="field"><T ar="قيمتها" en="Its amount" /><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} /></label></div> : null}
    {back ? null : <Fields fs={fieldsOf(s, x)} data={data} set={setData} around={{ ...aroundOf(s, x.pid, NOW, rows.map((r) => r.data)), ...(me && !me.pid ? { cap: limitOf(me.id) || undefined } : {}) }} />}
    {form?.asks.length ? <div className="row"><Btn kind="sm" ar="املأ بمثال" en="Fill with an example" go={() => { setData({ ...data, ...tryData(form.asks.filter((f) => !f.opts || f.opts.length), NOW, kgOf(s, x.pid)) }) }} />{form.many ? <Btn kind="sm fill" ar="سجّل هذه المرة" en="Record this time" go={() => { d({ t: 'txRow', id: x.id, data, ...(note.trim() ? { note } : {}) }); setData({}) }} /> : null}</div> : null}
    {rows.length ? <div className="stack small"><b><T ar={`سُجل ${rows.length}`} en={`${rows.length} recorded`} /></b>{rows.slice(-6).map((r, i) => <p key={i}><N>{day(r.ts)}</N> · {form!.asks.map((f) => <span key={f.k}><T x={f.name} />: <T x={f.opts?.find(([k]) => k === r.data[f.k])?.[1] ?? say(String(r.data[f.k] ?? '-'))} /> </span>)}</p>)}</div> : null}
    <label className="field"><T x={needsAction(x) ? l('الإجراء الذي تم (إلزامي)', 'The action taken (required)') : l('ملاحظة (إلزامية عند الرفض أو الإرجاع)', 'Note (required to refuse or return)')} /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
    <div className="row"><Btn kind="sm fill" x={back ? l('اكتمل، أرسله مرة أخرى', 'Completed, send again') : l(`تم: ${name.ar}`, `Done: ${name.en}`)} go={() => go('ok')} />{back ? <Btn kind="sm red" ar="اسحب الطلب" en="Withdraw" go={() => go('refuse')} /> : <><Btn kind="sm" ar="أرجعه للاستكمال" en="Return" go={() => go('return')} /><Btn kind="sm red" ar="ارفض" en="Refuse" go={() => go('refuse')} /></>}</div>
    <Seat r={role} /></div>
}
function Detail({ x }: { x: Tx }) {
  const { s, d } = useApp(), t = useT(), type = typeOf(x.type), h = holder(x), me = capNow(s), [tone, n] = txState(s, x), hide = type.secret && !['audit', 'gov', 'hospital'].includes(s.role)
  return <div className="stack" data-focus>
    <div className="row"><Btn kind="sm" ar="كل المعاملات" en="All requests" go={() => d({ t: 'hub', sel: null })} /></div>
    <div className="card"><div className="row between"><h2 className="h1"><T x={type.name} /></h2><Pill tone={tone} x={n} /></div><LawTag ids={BY_TYPE[x.type]} /><p>{hide ? <T ar="تفاصيل سرية" en="Confidential" /> : <T x={say(x.title)} />}</p><p className="small muted"><N>{x.no}</N>{x.amount ? <> · <N><T x={l('{cur}', '{cur}')} /> {egp(x.amount)}</N></> : null}{x.vendor ? ` · ${x.vendor}` : ''} · <T x={ownerName(x.type)} /></p>{x.unit ? <p className="small"><T ar="الجهة الطالبة:" en="Requested by:" /> <T x={placeName(x.unit)} /></p> : <Where fac={x.fac} ts={x.ts} body={x.body} />}
      {x.line ? <p className="small"><T ar="النشاط:" en="Activity:" /> <T x={s.acts.find((a) => a.id === s.lines.find((y) => y.id === x.line)?.act)!.name} />{x.goods ? <> · <T x={x.goods.name} /> · <N>{x.goods.qty.toLocaleString('en')}</N></> : null}{me && opens(me, 'money') ? <> <Btn kind="sm" ar="تتبّع المال" en="Follow the money" go={() => { d({ t: 'mo', k: 'tx', id: x.id }); d({ t: 'nav', to: 'money' }) }} /></> : null}</p> : null}{x.why ? <p className="small"><Pill tone="yellow" x={l('خارج خطة الشراء', 'Outside the purchase plan')} /> {x.why}</p> : null}
      <About x={x} />
      {x.away ? <p className="small"><Pill tone="blue" x={l(`زائر · ${WHY[x.away.why].ar}`, `Visitor · ${WHY[x.away.why].en}`)} /> <T ar="مسجل في:" en="Registered at:" /> <T x={facOf(s, x.away.home)!.name} /></p> : null}
      <div className="row small">{x.steps.map((y, i) => <span key={i} className={`pill ${i < x.at || x.status === 'done' ? 'green' : i === x.at && h ? 'yellow' : 'gray'}`}>{i + 1}. {t(i === x.at && h ? whoNow(s, x) : ROLES[y.role])} · {t(stepName(x.type, i, y.verb))}</span>)}</div>
      {h ? <p><b><T ar={`المسئول الآن: ${whoNow(s, x).ar}`} en={`Responsible now: ${whoNow(s, x).en}`} /></b> · <T ar="آخر موعد" en="due" /> <N>{day(x.due)}</N> {x.escalated ? <Pill tone="red" x={l('صُعّد', 'Escalated')} /> : null}</p> : null}</div>
    <StopCard />
    {h && decides(x.type) && !x.met && (me ? isMine(me, x) : h === s.role) ? <div className="card green"><h3><T ar="هل يحتاج إلى الحضور؟" en="Does this need a visit?" /></h3><div className="row"><button type="button" className="btn fill" data-film="far" onClick={() => d({ t: 'txMet', id: x.id, how: 'far' })}><T ar="يكفي عن بعد" en="Remote care is enough" /></button><button type="button" className="btn" data-film="come" onClick={() => d({ t: 'txMet', id: x.id, how: 'place' })}><T ar="يلزم الحضور" en="A visit is needed" /></button></div></div> : null}
    {h && (me ? isMine(me, x) : h === s.role) ? <Act key={`${x.id}${x.at}${x.status}`} x={x} role={h} /> : h && !me ? <div className="card yellow"><p><T ar={`هذه الخطوة ليست لديك. يمكنك تجربتها بدور: ${ROLES[h].ar}`} en={`This step is not yours. Try it as: ${ROLES[h].en}`} /></p><div className="row"><Btn kind="sm fill" x={l(`أكمل بدور ${ROLES[h].ar}`, `Continue as: ${ROLES[h].en}`)} go={() => d({ t: 'hub', role: h, sel: x.id })} /><Btn kind="sm red" ar="جرّب اعتمادها من موقعك" en="Try to approve it anyway" go={() => d({ t: 'txAct', id: x.id, op: 'ok', p: {} })} /></div></div> : null}
    {h && !x.escalated && !me ? <Btn kind="sm" ar="محاكاة: فات الموعد" en="Simulate: deadline passed" go={() => d({ t: 'txLate', id: x.id })} /> : null}
    {!hide && written(x).length ? <div className="card"><h3><T ar="ما سُجل" en="What was recorded" /></h3>{written(x).map((y, i) => <div key={i} className="line small"><T x={y.name} /><b><T x={valueOf(s, y)} /></b></div>)}</div> : null}
    <Linked x={x} />
    <div className="cols two"><div className="card"><h3><T ar="من فعل ماذا ومتى" en="Who did what, and when" /></h3>{x.trail.map((e, i) => <div key={i} className="line small"><span><b>{type.secret && e.role === 'citizen' ? t(l('مقدم الطلب (سري)', 'Requester (confidential)')) : e.role === 'system' ? t(l('النظام', 'System')) : t(ROLES[e.role])}</b>: {hide ? '•••' : t(e.what)}</span><N>{day(e.ts)}</N></div>)}</div></div></div>
}
const Row = ({ x }: { x: Tx }) => { const { s, d } = useApp(), h = holder(x), [tone, n] = txState(s, x); return <div className="line small"><span><b><T x={typeOf(x.type).name} /></b> · {typeOf(x.type).secret ? <T ar="سري" en="confidential" /> : <T x={say(x.title)} />}<br /><span className="muted"><N>{x.no}</N>{h ? <> · <T ar="لدى" en="With" /> <T x={whoNow(s, x)} /></> : null}</span>{x.unit ? null : <Where fac={x.fac} ts={x.ts} body={x.body} />}</span><span className="row">{wayOf(s, x) ? <Pill tone="blue" x={wayOf(s, x)!} /> : null}{isLateTx(x, NOW) ? <Pill tone="red" x={l('متأخر', 'Late')} /> : <Pill tone={tone} x={n} />}<Btn kind="sm" ar="افتح" en="Open" go={() => d({ t: 'hub', sel: x.id })} /></span></div> }

function NewTx() {
  const { s, d } = useApp(), [q, setQ] = useState(''), [type, setType] = useState(s.want ?? ''), [title, setTitle] = useState(''), [amount, setAmount] = useState(''), [vendor, setVendor] = useState(''), [w, setW] = useState<Wanted>({}), me = capNow(s), own = me?.place.startsWith('f:') ? me.place.slice(2) : null, [fac, setFac] = useState(own ?? 'mal'), [site, setSite] = useState(''), [odd, setOdd] = useState(''), [data, setData] = useState<Record<string, string>>({}), t = useT(), mine = typesOf(s).filter((x) => x.side === 'staff' && (!me || mayAsk(me, x))), y = typeOf(mine.some((x) => x.id === type) ? type : (mine.find((x) => x.id === 'leave') ?? mine[0]).id), xs = mine.filter((x) => !q || x.name.ar.includes(q) || x.name.en.toLowerCase().includes(q.toLowerCase()))
  const mineFirst = (x: TxType) => !!me && (`n${OWNER[x.id]}` === me.place || (x.steps[0].role !== 'emp' && me.roles.includes(x.steps[0].role))), first = xs.filter(mineFirst).slice(0, 12), rest = xs.filter((x) => !first.includes(x)), pick = (x: TxType) => <Btn key={x.id} kind="sm" x={x.name} pressed={y.id === x.id} go={() => setType(x.id)} />
  const ask = NEEDS_SITE.includes(y.id) && !!me && !/^[pf]:/.test(me.place)
  return <div className="cols two"><div className="stack"><label className="field"><T ar={`ابحث في ${count(mine.length, 'request', true).ar}`} en={`Search ${mine.length} procedures`} /><input value={q} onChange={(e) => setQ(e.target.value)} /></label>{first.length ? <div className="card"><h3><T ar="ما يخص عملي" en="My own work" /></h3><div className="row">{first.map(pick)}</div></div> : null}{[...new Set(rest.map((x) => x.group))].map((g) => <details key={g + !!q} className="card" open={!!q}><summary><b><T x={GROUPS[g]} /></b> <span className="count">{rest.filter((x) => x.group === g).length}</span></summary><div className="row">{rest.filter((x) => x.group === g).map(pick)}</div></details>)}{xs.length ? null : <p className="small muted"><T ar="لا معاملة بهذا الاسم. جرّب كلمة أخرى." en="No request by that name. Try another word." /></p>}</div>
    <div className="stack"><div className="card green"><h2><T x={y.name} /></h2><LawTag ids={BY_TYPE[y.id]} /><p className="small"><T ar={`صاحب الخدمة: ${ownerName(y.id).ar}`} en={`Service owner: ${ownerName(y.id).en}`} /></p><label className="field"><T ar="المطلوب باختصار" en="What is needed" /><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {y.money ? <><MoneyPick type={y.id} w={w} set={setW} amount={amount} setAmount={setAmount} /><label className="field"><T ar="المورد" en="Supplier" /><input value={vendor} onChange={(e) => setVendor(e.target.value)} /></label></> : null}
      {ask ? <label className="field"><T ar="المنشأة" en="Facility" /><select value={site} onChange={(e) => setSite(e.target.value)}><option value="">—</option>{sitesOf(s).map((z) => <option key={z.id} value={z.id}>{t(z.name)}</option>)}</select></label> : null}<Fields fs={startFields(s, y.id)} data={data} set={setData} around={aroundOf(s, undefined, NOW)} why={odd} setWhy={setOdd} />{y.id === 'leave' && me ? <p className="small"><T ar={`الرصيد: ${leaveLeft(s, me.id, NOW)} من ${LEAVE_YEAR} (رقم توضيحي، ويحدده القانون)`} en={`Balance: ${leaveLeft(s, me.id, NOW)} of ${LEAVE_YEAR} (an example; the law sets it)`} /></p> : null}
      {me && /^[bp]:/.test(me.place) ? null : <PlacePick v={fac} set={setFac} />}<Btn kind="fill" ar="ابدأ المعاملة" en="Start" disabled={!fac} go={() => d({ t: 'txStart', type: y.id, p: { ...(y.money ? w : {}), title: title || (s.buys.find((b) => b.id === w.buy && y.money)?.name.ar ?? ''), amount: amount ? +amount : undefined, vendor, fac, ...(odd.trim() ? { unusual: odd.trim() } : {}), unit: me && !own ? me.place : undefined, ...(ask && site ? { on: `site:${site}` } : data.prac ? { on: `prac:${data.prac}` } : {}), ...(Object.keys(data).length ? { data } : {}) } })} /></div>
      <ServiceCard id={y.id} />
      <div className="card"><h3><T ar="الطريق" en="The route" /></h3>{y.steps.map((x, i) => <p key={i} className="small">{i + 1}. <T ar={`${ROLES[x.role].ar}: ${stepName(y.id, i, x.verb).ar} · ${x.days ? `خلال ${count(x.days, 'day', true).ar}` : 'اليوم نفسه'}${x.over ? ` (فوق ${egp(x.over)} ج)` : ''}${x.coi ? ' · إقرار تعارض مصالح' : ''}`} en={`${ROLES[x.role].en}: ${stepName(y.id, i, x.verb).en} · ${x.days ? `within ${count(x.days, 'day').en}` : 'same day'}${x.over ? ` (above {cur} ${egp(x.over)})` : ''}${x.coi ? ' · conflict declaration' : ''}`} /></p>)}</div></div></div>
}

function WhoOwns() {
  const { s } = useApp(), open = s.tx.filter((x) => holder(x)), by = [...new Set(open.map((x) => holder(x)!))].map((r) => ({ r, xs: open.filter((x) => holder(x) === r) })).sort((a, b) => b.xs.length - a.xs.length)
  return <><p className="muted"><T ar="المعاملات المفتوحة لدى كل جهة." en="Open requests at each body." /></p><div className="grid wide">{by.map(({ r, xs }) => <div key={r} className="card"><div className="row between"><h3><T x={ROLES[r]} /></h3><span className="num">{xs.length}</span></div><Seat r={r} />{xs.map((x) => <Row key={x.id} x={x} />)}</div>)}</div></>
}
function Structure() {
  const { s } = useApp(), [q, setQ] = useState(''), [at, setAt] = useState<number | null>(94), hit = (n: number) => { const x = nodeOf(n).name; return !q || x.ar.includes(q) || x.en.toLowerCase().includes(q.toLowerCase()) }, kids = (n: number | null) => NODES.filter((x) => x.parent === n), own = (n: number) => typesOf(s).filter((x) => OWNER[x.id] === n), x = at ? nodeOf(at) : null
  const path = (n: number): L[] => { const y = nodeOf(n); return [...(y.parent ? path(y.parent) : []), y.name] }
  const Line = ({ n }: { n: number }) => <button type="button" className="node-btn" aria-pressed={at === n} onClick={() => setAt(n)}><span><T x={nodeOf(n).name} /></span>{own(n).length ? <span className="count">{own(n).length}</span> : null}</button>
  return <><div className="card"><h2><T ar="الهيكل المعتمد ل{ministry.a} الصحة والسكان" en="{Ministry}'s approved structure" /></h2><label className="field"><T ar="ابحث عن إدارة" en="Find a department" /><input value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
    <div className="cols side"><div className="stack">{x ? <div className="card green sticky"><p className="small">{path(x.n).slice(0, -1).map((y) => <span key={y.ar}><T x={y} /><To /></span>)}</p><h2><T x={x.name} /></h2><Pill x={LEVELS[x.level]} />
      {SHIFT[x.n] ? <><p className="small"><b><T ar="مع المنصة:" en="With the platform:" /></b> <T x={SHIFT[x.n]} /></p></> : null}
      {own(x.n).length ? <><b className="small"><T ar="مسئولة عن:" en="Answers for:" /></b>{own(x.n).map((y) => <div key={y.id} className="line small"><T x={y.name} /><N>{s.tx.filter((z) => z.type === y.id && holder(z)).length}</N></div>)}</> : <p className="small"><T ar="لم تُحدد خدماتها بعد." en="Its services are not listed yet." /></p>}</div> : null}</div>
      <div className="stack">{q ? <div className="card">{NODES.filter((y) => hit(y.n)).map((y) => <Line key={y.n} n={y.n} />)}{NODES.some((y) => hit(y.n)) ? null : none}</div> : kids(null).map((y) => <details key={y.n} className="card"><summary><b><T x={y.name} /></b></summary><Line n={y.n} />{kids(y.n).map((z) => <div key={z.n} className="branch"><Line n={z.n} />{kids(z.n).length ? <div className="branch">{kids(z.n).map((w) => <Line key={w.n} n={w.n} />)}</div> : null}</div>)}</details>)}</div></div></>
}
export function Hub() {
  const { s, d } = useApp(), x = s.tx.find((y) => y.id === s.sel), c = capNow(s), mine = s.tx.filter((y) => (c ? isMine(c, y) : holder(y) === s.role)), asked = c ? s.tx.filter((y) => y.owner === c.id && !mine.includes(y)) : [], other = s.tx.filter((y) => !mine.includes(y) && !asked.includes(y) && (!c || nearMe(c, y)) && (c?.kind !== 'minister' && c?.kind !== 'aide' || (reaches(y, NOW) && !['leave', 'change'].includes(y.type)))), wide = !c || c.lead || ['aide', 'office', 'auditor', 'structure'].includes(c.kind)
  return <>
    <Tabs<HubTab> at={s.tab} go={(tab) => d({ t: 'hub', tab })} xs={[['mine', l('معاملاتي', 'My work'), mine.length], ['new', l('معاملة جديدة', 'New request')], ...((wide ? [['reports', l('التقارير', 'Reports')], ['orders', l('التوجيهات', 'Directives')], ['who', l('من المسئول؟', 'Who is responsible?')], ['org', l('الهيكل المعتمد', 'Approved structure')]] : []) as [HubTab, L][])]} />
    {['mine', 'new'].includes(s.tab) ? <><ActingCard />{c ? null : <p className="small"><b><T x={ROLES[s.role]} /></b> <Seat r={s.role} /></p>}</> : null}
    {s.tab === 'new' ? x ? <Detail x={x} /> : <><StopCard /><NewTx /></> : s.tab === 'reports' ? <><StopCard /><Reports /></> : s.tab === 'orders' ? <><StopCard /><Orders /></> : s.tab === 'who' && !x ? <WhoOwns /> : s.tab === 'org' ? <Structure /> : x ? <Detail x={x} /> : <><StopCard />
      {mine.length || !c || c.lead ? <div className="card"><h3>{c && !c.lead ? <T ar="تنتظر تنفيذك" en="Waiting for you to do" /> : <T ar="تنتظر قرارك" en="Waiting for your decision" />}</h3>{mine.length ? mine.map((y) => <Row key={y.id} x={y} />) : none}</div> : null}
      {c ? <div className="card"><h3><T ar="طلباتي" en="My own requests" /></h3>{asked.length ? asked.map((y) => <Row key={y.id} x={y} />) : none}</div> : null}
      {other.length ? <div className="card"><h3>{c ? <T ar="للمتابعة" en="To follow" /> : <T ar="باقي المعاملات" en="Everything else" />}</h3>{other.slice(0, 15).map((y) => <Row key={y.id} x={y} />)}</div> : null}<Ideas /></>}
  </>
}

// ---- Workforce ----
const FIT: Record<Fit, [string, L]> = { short: ['red', l('عجز', 'Shortage')], ok: ['green', l('مناسب', 'Adequate')], extra: ['blue', l('زيادة', 'Surplus')], none: ['gray', l('غير مطلوب', 'Not needed')] }
function Exception({ id }: { id: string }) {
  const { d } = useApp(), [to, setTo] = useState('del'), [why, setWhy] = useState('')
  return <details><summary className="small"><T ar="اقتراح استثناء" en="Propose an exception" /></summary><div className="stack"><Pick x={l('إلى', 'To')} v={to} set={setTo} opts={FACILITIES.map((f) => [f.id, f.name])} /><label className="field"><T ar="السبب (يُنشر)" en="Reason (published)" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="sm" ar="اقترح" en="Propose" go={() => d({ t: 'wfMove', id, to, why })} /></div></details>
}
export function Staff() {
  const { s, d } = useApp(), t = useT(), w = s.wf, specs = Object.keys(SPECS), due = rightsDue(s.rights), cells = FACILITIES.flatMap((f) => specs.map((k) => ({ f, k, n: need(f, k), h: w.have[f.id][k] }))), gap = cells.reduce((n, x) => n + Math.max(0, x.n - x.h), 0), as = (role: Role, a: () => void) => { d({ t: 'hub', role }); a() }, plan = moves(w.have), firsts = w.placed.filter((x) => x.wish === 1).length
  return <>
    <p className="muted"><T ar="الاحتياج محسوب من حجم العمل." en="Need is based on workload." /></p><StopCard />
    <div className="grid"><Kpi x={l('وظائف ناقصة', 'Posts short')} v={gap} tone="red" /><Kpi x={l('أماكن فيها زيادة', 'Places with surplus')} v={cells.filter((x) => fit(x.h, x.n) === 'extra').length} /><Kpi x={l('متقدمون للتكليف', 'Candidates')} v={CANDIDATES.length} /><Kpi x={l('حصلوا على رغبتهم الأولى', 'Got first choice')} v={w.placed.length ? firsts : '-'} tone="green" /></div>
    <div className="card"><h2><T ar="العجز والزيادة في كل منشأة" en="Shortage and surplus by facility" /></h2><div className="scroll" role="region" tabIndex={0} aria-label="table · جدول"><table><thead><tr><th><T ar="المنشأة" en="Facility" /></th>{specs.map((k) => <th key={k}><T x={SPECS[k].name} /></th>)}</tr></thead><tbody>{FACILITIES.map((f) => <tr key={f.id}><td><b><T x={f.name} /></b><br /><span className="small muted"><T x={f.gov} /></span></td>{specs.map((k) => { const n = need(f, k), h = w.have[f.id][k], v = fit(h, n); return <td key={k}>{v === 'none' ? '-' : <span className={`pill ${FIT[v][0]}`}><N>{h}/{n}</N><br />{t(FIT[v][1])}</span>}</td> })}</tr>)}</tbody></table></div><p className="small muted"><T ar="الرقم: الموجود / المطلوب" en="Figures: available / needed" /></p></div>
    <div className="card" data-focus><h2><T ar="حركة التكليف بقاعدة معلنة" en="Placement by a published rule" /></h2><p className="small"><T ar="صاحب الدرجة الأعلى يختار أولًا من أماكن العجز." en="The highest score chooses first among places with a shortage." /></p>
      <div className="row">{w.status === 'open' ? <Btn kind="fill" ar="شغّل التوزيع (شئون التكليف)" en="Run placement (assignment affairs)" go={() => as('takleef', () => d({ t: 'wfRun' }))} /> : null}{w.status === 'proposed' ? <><Btn kind="sm red" ar="جرّب: شئون التكليف تعتمد لنفسها" en="Try: assignment affairs approves itself" go={() => as('takleef', () => d({ t: 'wfApprove' }))} /><Btn kind="sm fill" ar="اعتماد رئيس {sector.a} تنمية المهن الطبية" en="Approve as head of medical professions" go={() => as('profs', () => d({ t: 'wfApprove' }))} /></> : null}{w.status === 'approved' ? <Pill tone="green" x={l('اعتُمدت ونُشرت بأسبابها', 'Approved and published with reasons')} /> : null}</div>
      {w.placed.map((r) => { const c = CANDIDATES.find((y) => y.id === r.id)!; return <details key={r.id} className="line-d"><summary className="small"><b><N>{r.id}</N></b> · {t(SPECS[c.spec].name)} · <N>{c.score}</N><To />{r.to ? <><b>{t(facility(r.to).name)}</b> {r.wish ? t(l(`(رغبة ${r.wish})`, `(choice ${r.wish})`)) : ''}</> : c.special ? <Pill tone="yellow" x={l('لجنة معلنة', 'Declared committee')} /> : <Pill tone="yellow" x={l('لم يُحدد له مكان بعد', 'Not placed yet')} />}</summary>{r.why.map((y, i) => <p key={i} className="small muted"><T x={y} /></p>)}{r.offer ? <p className="small"><T ar={`معروض عليه (دون إلزام): ${facility(r.offer).name.ar}`} en={`Offered, not forced: ${facility(r.offer).name.en}`} /></p> : null}{w.status === 'proposed' ? <Exception id={r.id} /> : null}</details> })}
      {w.status === 'approved' ? <p className="small"><T ar="غير راضٍ؟ يذهب التظلم إلى جهة غير التي وزّعت:" en="Not satisfied? An appeal goes to a different body:" /> <Btn kind="sm" ar="قدّم تظلمًا" en="Appeal" go={() => { d({ t: 'hub', role: 'emp', tab: 'new' }); d({ t: 'txStart', type: 'grievance', p: { title: t(l('تظلم من نتيجة التكليف', 'Appeal a placement')) } }); d({ t: 'nav', to: 'hub' }) }} /></p> : null}</div>
    <div className="cols two"><div className="card"><h2><T ar="سد العجز من الزيادة" en="Cover shortages from surplus" /></h2>{plan.length ? plan.map((m, i) => <div key={i} className="line small"><span><T x={SPECS[m.spec].name} />: <T x={facility(m.from).name} /><To /><b><T x={facility(m.to).name} /></b></span><b><N>{m.n}</N></b></div>) : none}<p className="small muted"><T ar="اقتراحات للنقاش، والنقل بقرار وبموافقة القانون." en="Suggestions to discuss. A transfer needs a decision within the law." /></p></div>
      <div className="card"><h2><T ar="مستحقات لم تُصرف" en="Entitlements due" /></h2>{due.length ? <>{due.map((x) => <div key={x.id} className="line small"><span><b><T x={x.who.name} /></b><br /><T x={x.what} /> · <span className="muted"><T x={x.proof} /></span></span></div>)}<Btn kind="sm fill" ar={`اصرفها كلها (${due.length})`} en={`Give them all (${due.length})`} go={() => as('pay', () => d({ t: 'rightsPay' }))} /></> : <p><Icon n="yes" size={18} /> <T ar={`صُرفت كل المستحقات (رُوجع ${count(EMPLOYEES.length, 'file').ar})`} en={`All entitlements paid (${EMPLOYEES.length} files checked)`} /></p>}</div></div>
  </>
}

// ---- Controls ----
const KIND: Record<Control['kind'], [string, L]> = { prevent: ['green', l('يمنع', 'Prevents')], detect: ['yellow', l('يكشف', 'Detects')], correct: ['blue', l('يصحّح', 'Corrects')] }
export function Controls() {
  const { s, d } = useApp(), [got, setGot] = useState<Record<string, L | null>>({}), t = useT(), [area, setArea] = useState<'all' | 'care' | 'admin' | 'risks'>('all'), [q, setQ] = useState(''), tried = Object.keys(got).length, ok = Object.values(got).filter(Boolean).length
  const run = async (id: string) => { const r = await PROBES[id].run(); setGot((g) => ({ ...g, [id]: r })); d({ t: 'ctlTest', id, ok: !!r }); d({ t: 'tested' }) }
  return <><h2 className="h1"><T ar="اختبر الضوابط" en="Test the controls" /></h2><p className="muted"><T ar="اختر مخالفة، وشاهد كيف تُمنع." en="Choose a violation and see it blocked." /></p><p className="small muted"><T ar="محاولات محددة داخل النموذج، ولا تغني عن مراجعة أمنية مستقلة." en="Set attempts in the demo, not an independent security review." /></p>
    <div className={`card ${tried && ok === tried ? 'green' : ''}`} role="status"><div className="row between"><h2>{tried ? <T ar={`أُوقف أو كُشف ${ok} من ${count(tried, 'attempt', true).ar}`} en={`${ok} of ${tried} attempts stopped or caught`} /> : <T ar={`يعمل الآن ${count(CONTROLS.length, 'control').ar}`} en={`${count(CONTROLS.length, 'control').en} working`} />}</h2><Btn kind="fill" ar="جرّب الكل" en="Try them all" go={() => CONTROLS.forEach((c) => void run(c.id))} /></div></div>
    <div className="row">{([['all', l('الكل', 'All')], ['care', l('علاجية', 'Care')], ['admin', l('إدارية ومالية', 'Administrative')], ['risks', l('سجل المخاطر', 'Risk register')]] as ['all' | 'care' | 'admin' | 'risks', L][]).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={area === k} go={() => setArea(k)} />)}<Btn kind="sm" ar="السجل المختوم" en="The sealed log" go={() => d({ t: 'nav', to: 'log' })} /></div>
    {area === 'risks' ? <RiskRegister /> : null}
    <label className="field"><T ar="ابحث عن ضابط" en="Find a control" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    <div className="stack">{CONTROLS.filter((c) => (area === 'all' || c.area === area || c.area === 'both') && (!q.trim() || [c.name, c.risk].some((x) => x.ar.includes(q.trim()) || x.en.toLowerCase().includes(q.trim().toLowerCase())))).map((c) => <details key={c.id} className={`card ${got[c.id] ? 'green' : c.id in got ? 'red' : ''}`}><summary><b><T x={c.name} /></b> <Pill tone={KIND[c.kind][0]} x={KIND[c.kind][1]} />{c.id in got ? <span className="small"> · {got[c.id] ? <T ar="مُنعت" en="Stopped" /> : <T ar="فشل" en="Failed" />}</span> : null}</summary><LawTag ids={BY_CONTROL[c.id]} /><p className="small"><T ar="الخطر:" en="Risk:" /> <T x={c.risk} /></p><p className="small muted"><T ar="يشغّله:" en="Run by:" /> <T x={c.owner} /><br /><T ar="يتابعه:" en="Followed by:" /> <T x={dep(FOLLOWS_RISK)} /><br /><T ar="يختبره:" en="Tested by:" /> <T x={dep(AUDIT)} /></p>
      <Btn kind="sm" x={l(`جرّب: ${PROBES[c.id].try.ar}`, `Try: ${PROBES[c.id].try.en}`)} go={() => void run(c.id)} />{c.id in got ? <p className="small"><b>{got[c.id] ? <><Icon n="stop" size={16} /> <T x={got[c.id]!} /></> : <T ar="فشل الضابط" en="The control failed" />}</b></p> : null}</details>)}</div>
    <div className="card"><h3><T ar="محاولات أُوقفت أثناء تجربتك" en="Stopped while you were using the app" /></h3>{s.blocked.length ? s.blocked.slice(-6).reverse().map((b, i) => <div key={i} className="line small"><span>{t(CONTROLS.find((c) => c.id === b.control)!.name)} · {t(b.who)}</span><N>{day(b.ts)}</N></div>) : none}</div></>
}

// ---- Every viewpoint on the same data ----
export function Views() {
  const { s, d } = useApp(), w = s.wf, open = s.tx.filter((x) => holder(x)), done = s.tx.filter((x) => x.status === 'done'), gap = FACILITIES.reduce((n, f) => n + Object.keys(SPECS).reduce((m, k) => m + Math.max(0, need(f, k) - w.have[f.id][k]), 0), 0)
  const overdue = s.patients.filter((p) => s.charts[p.id]).reduce((n, p) => n + dueList(chartOf(s, p.id), p, NOW).filter((x) => x.state === 'late').length, 0), trips = done.reduce((n, x) => n + typeOf(x.type).cuts.filter((c) => ['trip', 'queue', 'carry', 'stamp'].includes(c)).length, 0), docs = Object.values(s.charts).reduce((n, c) => n + c.docs.length, 0), spent = s.tx.filter((x) => x.status !== 'refused').reduce((n, x) => n + (x.amount ?? 0), 0), held = claimsIn(s, WAITING).length
  const V: [L, [L, string | number][], Screen, (() => void)?][] = [
    [l('المريض', 'The patient'), [[l('خدمات متاحة', 'Services'), Object.keys(ITEMS).length + typesOf(s).filter((x) => x.side === 'patient').length], [l('فحوصات حان موعدها', 'Checks now due'), overdue], [l('وثائق صدرت من الملف', 'Documents from records'), docs]], 'me'],
    [l('مقدم الخدمة', 'The provider'), [[l('طلبات مفتوحة', 'Open orders'), Object.values(s.charts).reduce((n, c) => n + c.orders.filter((o) => o.status === 'new' || o.status === 'accepted').length, 0)], [l('تنبيهات حمراء', 'Red alerts'), s.alerts.filter((a) => a.level === 'red' && !a.closed).length]], 'hospital'],
    [l('{ministry}', '{Ministry}'), [[l('معاملات مفتوحة', 'Open requests'), open.length], [l('فات موعدها', 'Overdue'), open.filter((x) => isLateTx(x, NOW)).length], [l('خطوات ومشاوير أُلغيت', 'Trips and steps removed'), trips]], 'hub', () => d({ t: 'hub', tab: 'who' })],
    [l('المالية', 'Finance'), [[l('المتاح في البنود', 'Left on the lines'), egp(total(s, 'left'))], [l('مرتبط به', 'Committed'), egp(spent)]], 'hub', () => d({ t: 'hub', role: 'budget', tab: 'mine' })],
    [dep(U.staff), [[l('وظائف ناقصة', 'Posts short'), gap], [l('حقوق مستحقة لم تصل', 'Entitlements not delivered'), rightsDue(s.rights).length]], 'staff'],
    [l('التأمين الصحي', 'Health insurance'), [[l('مطالبات', 'Claims'), s.claims.length], [l('تنتظر قرارًا', 'Waiting for a decision'), held]], 'claims'],
    [dep(U.audit), [[l('ضوابط', 'Controls'), CONTROLS.length], [l('محاولات أُوقفت', 'Attempts stopped'), s.blocked.length], [l('ملفات فحص', 'Cases'), s.cases.length]], 'controls'],
    [l('المجتمع', 'The public'), [[l('مشتريات منشورة بأسبابها', 'Purchases published with reasons'), s.tx.filter((x) => x.amount).length], [l('توجيهات تأكد تنفيذها', 'Directives confirmed'), s.orders.reduce((n, o) => n + o.rows.filter((x) => x.st === 'ok').length, 0)]], 'ministry'],
  ]
  return <>
    <div className="grid wide">{V.map(([n, ks, to, pre]) => <button type="button" key={to + n.en} className="card pick" onClick={() => { pre?.(); d({ t: 'nav', to }) }}><h2><T x={n} /></h2>{ks.map(([k, v]) => <span key={k.en} className="line small"><T x={k} /><b><N>{v}</N></b></span>)}</button>)}</div>
    <div className="card"><h2><Icon n="bell" size={20} /> <T ar="تذكير كل من حان موعد فحصه" en="Remind everyone whose check is due" /></h2><div className="row"><Btn kind="sm fill" ar="شغّل تذكيرات اليوم" en="Run today's reminders" go={() => d({ t: 'remind' })} /><Btn kind="sm" ar="اعرض الرسائل" en="See the messages" go={() => d({ t: 'nav', to: 'sms' })} /></div><p className="small muted"><T ar="المواعيد أمثلة، ويلزم اعتمادها من لجنة طبية." en="The intervals are examples and need a medical committee's approval." /></p></div></>
}
