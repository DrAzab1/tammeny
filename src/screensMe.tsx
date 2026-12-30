import { say } from './profile/sample/say'
import { Icon, type IconName } from './Icon'
import { useState } from 'react'
import { DOCS, docStatus, dueList, priceOf, requestType, selfRequest, stillValid } from './care'
import { GROUPS, typeOf, typesOf } from './catalog'
import { count } from './count'
import { acting, mayOpen, relatives, SOS, WHOM, type Need, type Rel, type SosOp, type Whom as WhomId } from './family'
import { holder, type Tx } from './flow'
import { activeMeds, isOpenOrder, ITEMS } from './hospital'
import { nameOf } from './kit'
import { usual } from './near'
import { fit } from './fit'
import { personOf } from './person'
import { nearest, placeless } from './places'
import { chartOf, type MeTab } from './platform'
import { l, type L } from './rules'
import { MyRefs, MyRx } from './screensCare2'
import { CitizenCard, ComplaintPick, Solved, useComplaint } from './screensCard'
import { isQuiet, isUrgent, modeAt } from './modes'
import { nextOf } from './next'
import { seenTx, txName } from './screensNext'
import { AidNow, NearestEr } from './screensUrgent'
import { NearPick, WhereToGo } from './screensNear'
import { RecordView, StopCard, Tabs, TX_ST } from './screensHospital'
import { Where } from './screensPlace'
import { clock, Btn, day, N, NOW, Pill, RealHelp, T, useApp, useT, NoReal } from './ui'

const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
const KIN: Record<Rel, L> = { child: l('ابن أو ابنة', 'Son or daughter'), spouse: l('زوج أو زوجة', 'Spouse'), parent: l('والد أو والدة', 'Parent'), other: l('من الأسرة', 'Relative') }

// The person's own side: services, documents and reminders from one record.
function MyRequest({ x }: { x: Tx }) {
  const { s, d } = useApp(), [tone, n] = TX_ST[x.status], h = holder(x)
  return <div className="line small"><span><b><T x={txName(x)} /></b>{isQuiet(x.type) || say(x.title).ar === typeOf(x.type).name.ar ? null : <> · <T x={say(x.title)} /></>}<br /><span className="muted"><N>{x.no}</N>{h ? <> · <T x={nextOf(s, x, NOW).step} /> · <T x={nextOf(s, x, NOW).when} /></> : <> · <T x={x.trail.at(-1)!.what} /></>}</span><Where fac={x.fac} ts={x.ts} body={x.body} /></span>
    <span className="row"><Pill tone={tone} x={n} /><Solved x={x} />{h ? <Btn kind="sm" ar="اعرضه من جهة الموظف" en="See the staff side" go={() => { d({ t: 'hub', role: h, tab: 'mine', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /> : null}</span></div>
}
function MyHome() {
  const { s, d } = useApp(), t = useT(), p = s.patients.find((x) => x.id === s.me)!, c = chartOf(s, p.id), due = dueList(c, p, NOW).filter((x) => x.state !== 'ok'), planned = c.orders.filter((o) => isOpenOrder(o) && o.due), mine = s.tx.filter((x) => x.pid === p.id), asked = (item: string) => mine.some((x) => x.item === item && holder(x))
  if (!mayOpen(s, s.user, s.me)) return <><Shut /><MyRequests /></>
  return <>
    {due.length ? <div className="card yellow"><h2><Icon n="bell" size={20} /> <T ar="مواعيد فحوصاتك" en="Your check dates" /></h2><p className="small"><T ar="تذكّرك المنصة تلقائيًا بمواعيد فحوصك." en="The platform reminds you of your check-ups automatically." /></p>{due.map((x) => <div key={x.rule.id} className="line small"><span><b><T x={ITEMS[x.item].name} /></b><br /><T x={x.rule.why} />{x.last ? <> · <T ar="آخر مرة" en="Last" /> <N>{day(x.last)}</N></> : null}</span><span className="row"><Pill tone={x.state === 'late' ? 'red' : 'yellow'} x={x.state === 'late' ? l('حان موعده', 'Due now') : l('اقترب موعده', 'Soon')} />{asked(x.item) ? <Pill tone="blue" x={l('طُلب', 'Requested')} /> : <Btn kind="sm fill" ar="احجز" en="Book" go={() => d({ t: 'txStart', type: requestType(x.item), p: { title: t(ITEMS[x.item].name), pid: p.id, item: x.item } })} />}</span></div>)}</div> : null}
    {planned.length ? <div className="card yellow"><h2><T ar="تحاليل طلبها طبيبك" en="Tests your doctor ordered" /></h2>{planned.map((o) => <div key={o.id} className="line small"><b><T x={ITEMS[o.item].name} /></b><N>{day(o.notBefore ?? o.ts)} – {day(o.due!)}</N></div>)}</div> : null}
    <h2><T ar="وثائقك تصدر من ملفك" en="Your documents come from your record" /></h2>
    <div className="grid wide">{DOCS.map((doc) => { const st = docStatus(c, doc, NOW), got = c.docs.find((x) => x.id === doc.id), waiting = st.missing.filter((m) => asked(m.item))
      // Shown to those it is for. The premarital certificate is planned ahead, so it shows before the first test.
      if (!doc.fits(p, c) || (!st.rows.some((x) => x.ok) && doc.id !== 'marriage')) return null
      return <div key={doc.id} data-focus={got ? true : undefined} className={`card ${got ? 'green' : ''}`}><h3><T x={doc.name} /></h3>
        {got ? <><p><T x={doc.says} /></p><p className="small"><T ar="رمز التحقق" en="Verification code" /> <b><N>{got.code}</N></b> · <N>{day(got.ts)}</N></p>{s.story ? null : <Btn kind="sm" ar="تحقق من الوثيقة كما تفعل أي جهة" en="Check it as any receiver would" go={() => d({ t: 'nav', to: 'checkdoc' })} />}<p className="small"><T ar="عيّنة توضيحية، وليست وثيقة رسمية" en="Sample only, not an official document" /></p></> : <>
          <p className="small">{st.rows.map((x) => <span key={x.item} style={{ display: 'block' }}><Icon n={x.ok ? 'yes' : 'no'} size={18} /> <T x={ITEMS[x.item].name} />{x.ok ? <span className="muted"> · <N>{day(x.ts)}</N></span> : null}</span>)}</p>
          {st.ready ? <Btn kind="fill" ar="أصدرها الآن" en="Issue it now" go={() => d({ t: 'docIssue', pid: p.id, doc: doc.id })} /> : waiting.length === st.missing.length ? <Pill tone="blue" x={l('طُلب الناقص، وستصدر فور اكتماله', 'Missing items requested. Ready once they are done')} /> : <Btn ar={`اطلب الناقص فقط (${st.missing.length})`} en={`Request only what is missing (${st.missing.length})`} go={() => d({ t: 'docMissing', pid: p.id, doc: doc.id })} />}</>}</div> })}</div>
    {c.docs.some((x) => x.name) ? <div className="grid wide">{c.docs.filter((x) => x.name).map((x) => <div key={x.id} className="card green"><h3><T x={x.name!} /></h3><p className="small"><T ar="رمز التحقق" en="Verification code" /> <b><N>{x.code}</N></b> · <N>{day(x.ts)}</N></p><p className="small"><T ar="عيّنة توضيحية، وليست وثيقة رسمية" en="Sample only, not an official document" /></p></div>)}</div> : null}
    <MyRequests />
  </>
}
const Shut = () => <div className="card note small"><T ar="يمكنك الحجز له. فتح ملفه يحتاج إلى موافقته." en="You can book for them. Opening their file needs their consent." /></div>
function MyRequests() {
  const { s } = useApp(), mine = seenTx(s)
  return <div className="card"><h2><T ar="طلباتي" en="My requests" /></h2>{mine.length ? mine.slice(0, 10).map((x) => <MyRequest key={x.id} x={x} />) : none}</div>
}
/** What a patient looks for, under the same five headings every time. The groups are those of the service list. */
const AREAS: { i: IconName; name: L; of: Record<Need, string[]> }[] = [
  { i: 'heart', name: l('صحتي', 'My health'), of: { prevent: ['prevent', 'family'], treat: ['test', 'support'] } },
  { i: 'dates', name: l('المواعيد والإحالات', 'Appointments and referrals'), of: { prevent: [], treat: ['visit'] } },
  { i: 'rx', name: l('الأدوية', 'Medicines'), of: { prevent: [], treat: ['med'] } },
  { i: 'papers', name: l('الوثائق والشهادات', 'Documents and certificates'), of: { prevent: ['paper'], treat: ['paper'] } },
  { i: 'voice', name: l('الطلبات والشكاوى', 'Requests and complaints'), of: { prevent: ['money', 'voice'], treat: ['money', 'voice'] } },
]
function DueNow() {
  const { s, d } = useApp(), t = useT(), p = s.patients.find((x) => x.id === s.me)!, c = chartOf(s, s.me), due = dueList(c, p, NOW).filter((x) => x.state !== 'ok'), asked = (item: string) => s.tx.some((x) => x.pid === s.me && x.item === item && holder(x))
  return <>{due.map((x) => <div key={x.rule.id} className="line small"><b><T x={ITEMS[x.item].name} /></b>{asked(x.item) ? <Pill tone="blue" x={l('طُلب', 'Requested')} /> : <Btn kind="sm fill" ar="احجز" en="Book" go={() => d({ t: 'txStart', type: requestType(x.item), p: { title: t(ITEMS[x.item].name), pid: s.me, item: x.item } })} />}</div>)}</>
}
function Whom() {
  const { d } = useApp()
  return <><h2 className="h1"><T ar="لمن الخدمة؟" en="Who is it for?" /></h2><div className="grid big choice">{(Object.keys(WHOM) as WhomId[]).map((k) => <button type="button" key={k} className={`card pick menu ${k === 'street' ? 'red' : ''}`} onClick={() => d({ t: 'whom', whom: k })}><Icon n={WHOM[k].i} size={34} /><b><T x={WHOM[k].name} /></b></button>)}</div></>
}
function Sos() {
  const { s, d } = useApp(), done = (op: SosOp) => s.sos.some((x) => x.op === op && x.ts > NOW - 60_000)
  return <div className="card red" data-focus><h2 className="h1"><Icon n="sos" size={30} /> <T ar="طوارئ" en="Emergency" /></h2><RealHelp /><NearestEr /><AidNow of="sos" /><div className="grid wide choice">{(Object.keys(SOS) as SosOp[]).map((k) => <button type="button" key={k} className="btn red fill sos-btn" onClick={() => d({ t: 'sos', op: k })}><Icon n={SOS[k].i} size={26} /> <T x={SOS[k].name} /></button>)}</div>{(Object.keys(SOS) as SosOp[]).filter(done).map((k) => <p key={k}><b>✓ <T x={SOS[k].done} /></b></p>)}<p className="small"><T ar="الأزرار أعلاه محاكاة، ولا تصل إلى أحد." en="The buttons above are simulated and reach no one." /></p><Btn kind="sm" ar="رجوع" en="Back" go={() => d({ t: 'whom', whom: null })} /></div>
}
function Care() {
  const { d } = useApp()
  return <><h2 className="h1"><T ar="ما نوع الرعاية؟" en="What kind of care?" /></h2><div className="grid wide choice"><button type="button" className="card pick menu red" onClick={() => d({ t: 'whom', whom: 'street' })}><Icon n="sos" size={34} /><b><T ar="طوارئ" en="Emergency" /></b></button>{([['prevent', 'prevent', l('وقاية', 'Prevention')], ['treat', 'treat', l('علاج', 'Treatment')]] as [Need, IconName, L][]).map(([k, i, n]) => <button type="button" key={k} className="card pick menu" onClick={() => d({ t: 'need', need: k })}><Icon n={i} size={34} /><b><T x={n} /></b></button>)}</div></>
}
function MyServices() {
  const { s, d } = useApp(), t = useT(), [q, setQ] = useState(''), [pick, setPick] = useState<string | null>(null), [text, setText] = useState(''), [odd, setOdd] = useState(''), [amount, setAmount] = useState(''), c = chartOf(s, s.me), [fac, setFac] = useState(''), open = mayOpen(s, s.user, s.me), cmp = useComplaint(), isCmp = pick === 'complaint'
  const hit = (n: L) => !q.trim() || n.ar.includes(q.trim()) || n.en.toLowerCase().includes(q.trim().toLowerCase()), me = personOf(s, s.me, NOW), items = Object.entries(ITEMS).filter(([k, x]) => hit(x.name) && fit(me, { item: k }).v !== 'no'), types = typesOf(s).filter((x) => x.side === 'patient' && hit(x.name) && fit(me, { svc: x.id }).v !== 'no'), suit = pick ? fit(me, { svc: pick }) : null, total = Object.keys(ITEMS).length + typesOf(s).filter((x) => x.side === 'patient').length
  const start = () => { d({ t: 'txStart', type: pick!, p: { title: isCmp ? [cmp.title, text].filter(Boolean).join(': ') : text || t(typeOf(pick!).name), pid: s.me, unusual: odd.trim() || undefined, amount: amount ? +amount : undefined, ...(isCmp ? { fac: cmp.fac, about: cmp.about } : { fac: fac || undefined }) } }); setPick(null); setOdd(''); setText(''); setAmount('') }
  const choose = (x: ReturnType<typeof typeOf>) => { if (isUrgent(x.id)) { d({ t: 'door5', ask: x.id }); d({ t: 'nav', to: 'roles' }) } else { setPick(x.id); setFac((usual(s, s.me, x, NOW) ?? nearest(s.facs, s.patients.find((y) => y.id === s.me)?.fac, x))?.id ?? '') } }
  if (s.whom === 'street') return <Sos />
  if (!s.whom) return <Whom />
  if (!s.need) return <Care />
  return <>{open ? null : <Shut />}<div className="card"><h2><T ar={`${count(total, 'service').ar} في مكان واحد`} en={`${count(total, 'service').en} in one place`} /></h2><label className="field"><T ar="ماذا تحتاج؟" en="What do you need?" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: نظر، أشعة، تأمين', 'e.g. eye, scan, insurance'))} /></label></div>
    {pick ? <div className="card green" data-focus><h3><T x={typeOf(pick).name} /></h3><CitizenCard id={pick} />{isCmp ? <ComplaintPick {...cmp} /> : null}<label className="field"><T ar="تفاصيل (اختياري)" en="Details (optional)" /><input value={text} onChange={(e) => setText(e.target.value)} /></label>{typeOf(pick).money ? <label className="field"><T ar="المبلغ" en="Amount" /><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} /></label> : null}
      {suit?.v === 'ask' ? <label className="field"><b><T x={suit.why!} /></b><input value={odd} onChange={(e) => setOdd(e.target.value)} /></label> : null}
      {isCmp || placeless(typeOf(pick)) || modeAt(pick, 0) !== 'place' ? null : <NearPick key={pick} v={fac} set={setFac} type={typeOf(pick)} />}
      <div className="row"><Btn kind="fill" ar="أرسل الطلب" en="Send request" disabled={isCmp ? !cmp.about : !fac && !placeless(typeOf(pick))} go={start} /><Btn ar="إلغاء" en="Cancel" go={() => setPick(null)} /></div></div> : null}
    {q.trim() ? <>{[...new Set(types.map((x) => x.group))].map((g) => <details key={g} className="card" open={!!q}><summary><b><T x={GROUPS[g]} /></b> <span className="muted small">({types.filter((x) => x.group === g).length})</span></summary><div className="row">{types.filter((x) => x.group === g).map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={pick === x.id} go={() => choose(x)} />)}</div></details>)}
    {[...new Set(items.map(([, x]) => x.group))].map((g) => { const xs = items.filter(([, x]) => x.group === g); return <details key={g.en} className="card" open={!!q}><summary><b><T x={g} /></b> <span className="muted small">({xs.length})</span></summary>{xs.map(([id, x]) => { const ok = stillValid(c, id, NOW), open = s.tx.some((y) => y.pid === s.me && y.item === id && holder(y))
      return <div key={id} className="line small"><span><b><T x={x.name} /></b><br /><span className="muted">{ok ? <T ar="موجود في ملفك وسارٍ" en="On file and valid" /> : <T ar={`السعر المعلن (مثال): ${priceOf(id)} ج`} en={`Published price (sample): {cur} ${priceOf(id)}`} />}</span></span>
        {ok ? <Pill tone="green" x={l('سارٍ', 'Valid')} /> : open ? <Pill tone="blue" x={l('طُلب', 'Requested')} /> : selfRequest(id) ? <Btn kind="sm" ar="اطلب" en="Request" go={() => d({ t: 'txStart', type: requestType(id), p: { title: t(x.name), pid: s.me, item: id } })} /> : <Pill x={l('يطلبها الطبيب', 'Ordered by a doctor')} />}</div> })}</details> })}</> : AREAS.filter((a) => a.of[s.need!].length).map((a) => { const list = typesOf(s).filter((x) => x.side === 'patient' && a.of[s.need!].includes(x.group) && fit(me, { svc: x.id }).v === 'ok'); return <section key={a.name.en} className="card"><h2><Icon n={a.i} size={22} /> <T x={a.name} /></h2>
      {open && a.i === 'heart' ? s.need === 'prevent' ? <DueNow /> : <div className="row"><Btn kind="sm fill" ar="نتائجي وملفي" en="My results and record" go={() => d({ t: 'me', tab: 'record' })} /><Btn kind="sm" ar="قياس بجهاز الأسرة" en="Measure at home" go={() => d({ t: 'nav', to: 'family' })} /><Btn kind="sm" ar="تمارين العلاج الطبيعي" en="Physiotherapy exercises" go={() => d({ t: 'nav', to: 'physio' })} /><Btn kind="sm" ar="رسائلي" en="My messages" go={() => d({ t: 'nav', to: 'sms' })} /></div> : null}
      {a.i === 'dates' ? <MyRefs /> : a.i === 'rx' ? <MyRx /> : null}{a.i === 'papers' && open ? <div><Btn kind="sm fill" ar="وثائقي الجاهزة" en="My ready documents" go={() => d({ t: 'me', tab: 'home' })} /></div> : null}
      <div className="row">{list.map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={pick === x.id} go={() => choose(x)} />)}</div></section> })}
    {items.length + types.length ? null : <div className="card center muted"><T ar="لا توجد خدمة بهذا الاسم. أرسل اقتراحًا من (صوتك مسموع)." en="No service by that name. Send a suggestion under Your voice." /></div>}
  </>
}
function MyPrivacy() {
  const { s, d } = useApp(), t = useT(), [name, setName] = useState(''), c = chartOf(s, s.me), views = s.views.filter((v) => v.pid === s.me)
  const kin = relatives(s, s.me).filter((x) => (s.patients.find((p) => p.id === x.pid)?.age ?? 0) >= 18), own = s.user === s.me
  return <div className="cols two"><div className="card"><h3><T ar="من يتصرف نيابة عني؟" en="Who can act for me" /></h3><p className="small muted"><T ar="قيود الصحة النفسية تبقى محجوبة عنه، إلا إذا سمحت بها." en="Mental health entries stay hidden from them unless you share them." /></p>{kin.length ? kin.map((x) => { const on = !!s.agents[s.me]?.includes(x.pid); return <div key={x.pid} className="line small"><span><b><T x={nameOf(s, x.pid)} /></b><br /><span className="muted"><T x={KIN[x.rel]} /></span>{own && on ? <label className="check"><input type="checkbox" checked={!!s.shares[s.me]?.includes(x.pid)} onChange={(e) => d({ t: 'agent', pid: s.me, who: x.pid, on: e.target.checked, secret: true })} /><T ar="يرى القيود السرية أيضًا" en="May also see confidential entries" /></label> : null}</span>{own ? <Btn kind={on ? 'sm red' : 'sm fill'} x={on ? l('ألغِ السماح', 'Withdraw') : l('اسمح', 'Allow')} go={() => d({ t: 'agent', pid: s.me, who: x.pid, on: !on })} /> : <Pill tone={on ? 'green' : 'gray'} x={on ? l('مسموح', 'Allowed') : l('غير مسموح', 'Not allowed')} />}</div> }) : none}
      <details><summary className="small"><b><T ar="شخص من خارج الأسرة" en="Someone outside the family" /></b></summary><NoReal />{c.delegates.map((x) => <div key={x.ar} className="line small"><T x={x} /><Btn kind="sm red" ar="إلغاء" en="Remove" go={() => d({ t: 'delegate', pid: s.me, name: x.ar, on: false })} /></div>)}<label className="field"><T ar="الاسم" en="Name" /><input value={name} onChange={(e) => setName(e.target.value)} /></label><Btn kind="sm" ar="توكيل" en="Allow" disabled={!name.trim()} go={() => { d({ t: 'delegate', pid: s.me, name, on: true }); setName('') }} /></details></div>
    <div className="card"><h3><T ar="من فتح ملفي؟" en="Who opened my record?" /></h3>{views.length ? views.slice(-8).reverse().map((v, i) => <div key={i} className="line small"><span><b>{t(v.who)}</b>{v.as ? <> · {t(v.as)}</> : null}<br />{v.why ? <><T ar="السبب:" en="Reason:" /> {v.why}</> : <T ar="ضمن الرعاية" en="As part of care" />}</span><N>{day(v.ts)} {clock(v.ts)}</N></div>) : <p className="small muted"><T ar="لم يفتحه أحد في هذه التجربة" en="Nobody in this demo yet" /></p>}</div>
    <div className="card red"><h3><Icon n="card" size={20} /> <T ar="بطاقة الطوارئ" en="Emergency card" /></h3><p><T ar="فصيلة الدم" en="Blood group" />: <b><N>{c.blood}</N></b></p><p><T ar="حساسية" en="Allergies" />: {c.allergies.map((a) => t(a.name)).join('، ') || '-'}</p><p><T ar="أدوية" en="Medicines" />: {activeMeds(c).map((m) => t(m.name)).join('، ') || '-'}</p><p><T ar="أمراض" en="Conditions" />: {c.problems.map(t).join('، ') || '-'}</p></div></div>
}
export function Me() {
  const { s, d } = useApp(), p = s.patients.find((x) => x.id === s.me)!, picked = s.meTab === 'services' && s.whom && s.whom !== 'street', kids = s.whom && s.whom !== 'self' && s.whom !== 'street' ? relatives(s, s.user, s.whom) : []
  return <>
    {acting(s) ? null : <p className="small"><T ar="صاحب الملف:" en="Record of:" /> <b><T x={p.name} /></b></p>}
    {acting(s) ? <div className="card yellow"><b><T ar="أنت تتصرف نيابة عن:" en="You are acting for:" /> <T x={p.name} /></b>{kids.length > 1 ? <div className="row">{kids.map((x) => <Btn key={x.pid} kind="sm" x={nameOf(s, x.pid)} pressed={x.pid === s.me} go={() => d({ t: 'whom', whom: s.whom, pid: x.pid })} />)}</div> : null}</div> : null}
    <Tabs<MeTab> at={s.meTab} go={(tab) => d({ t: 'me', tab })} xs={[['where', l('أقرب مكان', 'Nearest place')], ['services', l('خدماتي', 'My services')], ['home', l('مواعيدي ووثائقي', 'Dates and documents')], ['record', l('ملفي', 'My record')], ['privacy', l('خصوصيتي', 'My privacy')]]} />
    {picked ? <div className="row"><Btn kind="sm" x={l(`${WHOM[s.whom!].name.ar} · غيّر`, `${WHOM[s.whom!].name.en} · change`)} go={() => d({ t: 'whom', whom: null })} />{s.need ? <Btn kind="sm" x={s.need === 'prevent' ? l('وقاية · غيّر', 'Prevention · change') : l('علاج · غيّر', 'Treatment · change')} go={() => d({ t: 'need', need: null })} /> : null}</div> : null}
    <StopCard />
    {s.meTab === 'where' ? <WhereToGo key={`${s.me}${s.away[s.user]?.district ?? ''}`} /> : s.meTab === 'services' ? <MyServices key={s.me + s.whom + s.need} /> : s.meTab === 'record' && mayOpen(s, s.user, s.me) ? <RecordView pid={s.me} viewer="self" /> : s.meTab === 'privacy' && mayOpen(s, s.user, s.me) ? <MyPrivacy /> : <MyHome />}
  </>
}
