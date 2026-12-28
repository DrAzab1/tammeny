import { fits } from './person'
import { Fields } from './screensFields'
import { opens } from './access'
import { recordsOf } from './shared'
import { lazy, Suspense, useState } from 'react'
import { capNow, face, type Cap } from './accounts'
import { typeOf } from './catalog'
import { isMine, nearMe } from './duty'
import { holder, isLateTx, type Tx } from './flow'
import { Icon } from './Icon'
import { meetsOf, tally, voters, type Meet } from './meets'
import { nodeOf } from './org'
import { nameOfPerson } from './people'
import { DESKS, SPECIALTIES } from './profile/main/work'
import { say } from './profile/sample/say'
import { l, type L } from './rules'
import { StopCard, Tabs, txState, Who } from './screensHospital'
import type { State } from './state'
import { Btn, day, Kpi, N, NOW, Pill, T, useApp, useT } from './ui'
import { DayAppts } from './screensCitizen'
import { pracName, pracOf } from './practice'
import { aroundOf, worksOf, workOf, written, type Work } from './work'

// The work screen of any post: what waits, the register it keeps, what it can start, its specialties and its committees.
const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
const typesFor = (c: Cap) => new Set(worksOf(c).all.map((w) => w.id))
/** The records that belong on this screen. A named patient shows only to those who treat them. */
export const registerOf = (s: State, c: Cap): Tx[] => { const own = typesFor(c); return s.tx.filter((x) => own.has(x.type) && (isMine(c, x) || nearMe(c, x) || x.owner === c.id || (!x.pid && !typeOf(x.type).secret))) }
/** A value as a reader says it: a choice by its name, and a practitioner by theirs. */
export const valueOf = (s: State, y: { value: string; opt?: L }): L => { const p = pracOf(s, y.value); return y.opt ?? (p ? pracName(p) : say(y.value)) }
function Line({ x }: { x: Tx }) {
  const { s, d } = useApp(), [tone, n] = txState(s, x), last = written(x).slice(-2), secret = typeOf(x.type).secret
  return <div className="line small"><span><b><T x={typeOf(x.type).name} /></b><br />{secret ? <T ar="سري" en="Confidential" /> : <T x={say(x.title)} />}{!secret && last.length ? <><br /><span className="muted">{last.map((y, i) => <span key={i}>{i ? ' · ' : ''}<T x={y.name} />: <T x={valueOf(s, y)} /></span>)}</span></> : null}</span>
    <span className="row">{isLateTx(x, NOW) ? <Pill tone="red" x={l('متأخر', 'Late')} /> : <Pill tone={tone} x={n} />}<N>{day(x.due)}</N><Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', tab: 'mine', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /></span></div>
}
/** The steps of a service in one line, so anyone can see who does what. */
const Path = ({ w }: { w: Work }) => <ol className="steps-line small">{w.at.map((x, i) => <li key={i}><T x={x.name} /></li>)}</ol>
function Start({ w }: { w: Work }) {
  const { s, d } = useApp(), t = useT(), [open, setOpen] = useState(false), [title, setTitle] = useState(''), [data, setData] = useState<Record<string, string>>({}), [odd, setOdd] = useState(''), [pid, setPid] = useState(w.pid ?? ''), suit = pid ? fits(s, pid, { svc: w.id }, NOW) : null, c = capNow(s)!, own = c.place.startsWith('f:') ? c.place.slice(2) : 'mal', mine = w.kind === 'care' ? s.patients.filter((p) => !!s.charts[p.id] && (s.charts[p.id].at === c.dept || p.id === w.pid)) : []
  return <div className="card"><h3><T x={w.name} /></h3><Path w={w} />
    {open ? <div className="stack"><label className="field"><T ar="المطلوب باختصار" en="What is needed" /><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t(w.sample)} /></label>
      {mine.length ? <Who v={pid} set={setPid} opts={mine.map((p) => [p.id, p.name])} /> : null}
      <Fields fs={w.first} data={data} set={setData} around={aroundOf(s, pid || undefined, NOW)} why={odd} setWhy={suit?.v === 'ask' ? undefined : setOdd} />{suit && suit.v !== 'ok' ? <div className="card yellow"><b><T x={suit.why!} /></b>{suit.v === 'ask' ? <label className="field"><T ar="السبب" en="Reason" /><input value={odd} onChange={(e) => setOdd(e.target.value)} /></label> : null}</div> : null}
      <div className="row"><Btn kind="sm fill" ar="ابدأ" en="Start" go={() => { d({ t: 'txStart', type: w.id, p: { title: title.trim() || w.sample.ar, fac: own, unit: c.place.startsWith('f:') ? undefined : c.place, ...(pid ? { pid } : {}), ...(odd.trim() ? { unusual: odd.trim() } : {}), ...(w.first.length ? { data } : {}) } }); setOpen(false) }} /><Btn kind="sm" ar="إلغاء" en="Cancel" go={() => setOpen(false)} /></div></div>
      : <div><Btn kind="sm" ar="طلب جديد" en="New request" go={() => setOpen(true)} /></div>}</div>
}
/** One specialty: each path, who is on it now, and how the last one ended. */
function Specialty({ xs, all }: { xs: Work[]; all: Tx[] }) {
  const { s } = useApp(), ks = [...new Set(xs.map((w) => w.in!))], [at, setAt] = useState(ks[0]), t = useT()
  return <>{ks.length > 1 ? <label className="field"><T ar="التخصص" en="Specialty" /><select value={at} onChange={(e) => setAt(e.target.value)}>{ks.map((k) => <option key={k} value={k}>{t(SPECIALTIES[k])}</option>)}</select></label> : <h2><T x={SPECIALTIES[at]} /></h2>}
    {xs.filter((w) => w.in === at).map((w) => { const on = all.filter((x) => x.type === w.id); return <div key={w.id} className="card"><h3><T x={w.name} /></h3>
      {on.length ? on.map((x) => { const p = s.patients.find((y) => y.id === x.pid), done = x.status === 'done'; return <div key={x.id} className="stack"><b className="small">{p ? <T x={p.name} /> : <T x={say(x.title)} />}</b><ol className="steps-line small">{w.at.map((y, i) => <li key={i} className={done || i < x.at ? 'ok' : i === x.at ? 'now' : ''}><T x={y.name} /></li>)}</ol><Line x={x} /></div> }) : <><Path w={w} />{none}</>}</div> })}</>
}
function Committee({ m }: { m: Meet }) {
  const { s, d } = useApp(), c = capNow(s)!, [what, setWhat] = useState(''), [title, setTitle] = useState(''), chair = m.members[0] === c.id, sits = m.members.includes(c.id)
  return <div className="card"><h3><T x={m.name} /></h3><p className="small muted"><T x={m.basis} /> · <T ar="تنتهي مدتها" en="Term ends" /> <N>{day(m.until)}</N> · <T ar="الاجتماع القادم" en="Next meeting" /> <N>{day(m.on)}</N></p>
    <details><summary className="small"><T ar="الأعضاء" en="Members" /></summary>{m.members.map((id, i) => <p key={id} className="small"><T x={nameOfPerson(id)} /> · <T x={face(s, id).title} />{i ? null : <> · <b><T ar="رئيس اللجنة" en="Chair" /></b></>}</p>)}</details>
    {m.items.map((x) => { const y = tally(x), mine = x.votes[c.id]; return <div key={x.id} className="stack item"><b><T x={x.title} /></b>
      <p className="small"><T ar={`موافق ${y.yes} · غير موافق ${y.no} · من ${voters(m, x).length}`} en={`For ${y.yes} · against ${y.no} · of ${voters(m, x).length}`} />{x.out.length ? <> · <T ar={`تنحّى ${x.out.length}`} en={`${x.out.length} stepped aside`} /></> : null}</p>
      {x.res ? <p className="small"><Pill tone={x.res.ok ? 'green' : 'red'} x={x.res.ok ? l('موافقة', 'Approved') : l('رفض', 'Refused')} /> <T ar="قرار رقم" en="Decision" /> <N>{x.res.no}</N></p>
        : sits ? <div className="row"><Btn kind="sm" ar="موافق" en="For" pressed={mine === 'yes'} go={() => d({ t: 'meetVote', id: m.id, item: x.id, v: 'yes' })} /><Btn kind="sm" ar="غير موافق" en="Against" pressed={mine === 'no'} go={() => d({ t: 'meetVote', id: m.id, item: x.id, v: 'no' })} /><Btn kind="sm" ar="لي صلة، أتنحّى" en="I have a link, I step aside" pressed={x.out.includes(c.id)} go={() => d({ t: 'meetOut', id: m.id, item: x.id })} /></div> : null}
      {!x.res && chair ? <><label className="field"><T ar="التكليف بعد القرار" en="Task after the decision" /><input value={what} onChange={(e) => setWhat(e.target.value)} /></label><div><Btn kind="sm fill" ar="أعلن القرار" en="Announce the decision" go={() => { d({ t: 'meetEnd', id: m.id, item: x.id, what }); setWhat('') }} /></div></> : null}
      {x.task ? <p className="small"><T ar="تكليف:" en="Task:" /> <T x={say(x.task.what)} /> · <T x={nameOfPerson(x.task.who)} /> · <N>{day(x.task.due)}</N> {x.task.done ? <Pill tone="green" x={l('تم', 'Done')} /> : x.task.who === c.id || chair ? <Btn kind="sm" ar="تم التنفيذ" en="Done" go={() => d({ t: 'meetDone', id: m.id, item: x.id })} /> : null}</p> : null}</div> })}
    {chair ? <div className="row"><label className="field grow"><T ar="بند جديد" en="New item" /><input value={title} onChange={(e) => setTitle(e.target.value)} /></label><Btn kind="sm" ar="أضف" en="Add" go={() => { d({ t: 'meetAdd', id: m.id, title }); setTitle('') }} /></div> : null}</div>
}
type Tab = 'now' | 'care' | 'record' | 'new' | 'meets' | 'ours'
const LateOurs = lazy(() => import('./screensOurs').then((m) => ({ default: m.OurNumbers })))
export function WorkScreen() {
  const { s } = useApp(), c = capNow(s), [tab, setTab] = useState<Tab | null>(null), [type, setType] = useState(''), t = useT()
  if (!c) return null
  const ws = worksOf(c), all = registerOf(s, c), wait = s.tx.filter((x) => isMine(c, x)), done = all.filter((x) => x.status === 'done'), late = all.filter((x) => isLateTx(x, NOW)), node = /^n\d+$/.test(c.place) ? +c.place.slice(1) : null, desk = node ? DESKS[node] : undefined, sits = meetsOf(s, c), care = ws.all.filter((w) => w.kind === 'care' && w.in)
  const onTime = done.length ? Math.round((done.filter((x) => (x.trail.at(-1)?.ts ?? x.ts) <= x.due).length / done.length) * 100) : null, at = tab ?? (wait.length ? 'now' : care.length ? 'care' : 'record')
  const tabs = ([['now', l('ينتظرني', 'Waiting for me'), wait.length], ...(care.length ? [['care', l('تخصصي', 'My specialty')]] : []), ['record', desk?.rec ?? l('السجل', 'Register'), all.length], ...(ws.start.length ? [['new', l('خدمة جديدة', 'New service')]] : []), ...(sits.length ? [['meets', l('اللجان', 'Committees'), sits.length]] : []), ...(node ? [['ours', l('أرقامنا', 'Our figures')]] : [])]) as [Tab, L, number?][]
  const kinds = [...new Set(all.map((x) => x.type))]
  return <><h2><T x={face(s, c.id).unit} /></h2>
    <div className="grid"><Kpi x={l('ينتظرني الآن', 'Waiting for me')} v={wait.length} /><Kpi x={l('متأخر', 'Late')} v={late.length} tone={late.length ? 'red' : 'green'} /><Kpi x={l('انتهى في موعده', 'Ended on time')} v={onTime === null ? '-' : `${onTime}%`} /></div>
    <Tabs<Tab> at={at} go={setTab} xs={tabs} /><StopCard />
    {at === 'now' && c.place.startsWith('f:') && ['desk', 'doctor', 'nurse'].includes(c.kind) ? <DayAppts fac={c.place.slice(2)} /> : null}
    {at === 'now' ? <div className="card">{wait.length ? [...wait].sort((a, b) => a.due - b.due).map((x) => <Line key={x.id} x={x} />) : none}</div> : null}
    {at === 'care' ? <Specialty xs={care} all={all} /> : null}
    {at === 'record' ? <>{kinds.length > 1 ? <label className="field"><T ar="الخدمة" en="Service" /><select value={type} onChange={(e) => setType(e.target.value)}><option value="">{t(l('كل الخدمات', 'All services'))}</option>{kinds.map((k) => <option key={k} value={k}>{t(typeOf(k).name)}</option>)}</select></label> : null}
      <div className="card">{all.length ? all.filter((x) => !type || x.type === type).slice(0, 40).map((x) => <Line key={x.id} x={x} />) : none}</div>
      {desk ? <p className="small"><b><T ar="تعمل مع:" en="Works with:" /></b> {desk.near.map((n, i) => <span key={n}>{i ? ' · ' : ''}<T x={nodeOf(n).name} /></span>)}</p> : null}</> : null}
    {at === 'new' ? <div className="grid wide">{ws.start.map((w) => <Start key={w.id} w={w} />)}</div> : null}
    {at === 'meets' ? sits.map((m) => <Committee key={m.id} m={m} />) : null}
    {at === 'ours' && node ? <Suspense fallback={null}><LateOurs n={node} /></Suspense> : null}</>
}
/** Records joined to this one: the one it came from, those that came from it, and the same patient’s work. Only those this account may open. */
export function Linked({ x }: { x: Tx }) {
  const { s, d } = useApp(), c = capNow(s), from = x.on?.startsWith('tx:') ? x.on.slice(3) : null
  const xs = s.tx.filter((y) => y.id !== x.id && (y.id === from || y.on === `tx:${x.id}` || (!!x.pid && y.pid === x.pid && !!workOf(y.type)) || (!!x.on && !from && y.on === x.on)) && (!c || isMine(c, y) || nearMe(c, y) || y.owner === c.id || (!!c.pid && y.pid === s.me))).slice(0, 6)
  // The same fact is written once: the request opens the record that holds it.
  const go = recordsOf(x).filter((y) => opens(c, y.to))
  return xs.length || go.length ? <div className="card"><h3><T ar="مرتبط بـ" en="Linked to" /></h3>{go.length ? <div className="row">{go.map((y) => <Btn key={y.name.en} kind="sm" x={y.name} go={() => { if (y.first) d(y.first); d({ t: 'nav', to: y.to }) }} />)}</div> : null}{xs.map((y) => <div key={y.id} className="line small"><span><Icon n="connect" size={16} /> <T x={typeOf(y.type).name} /> · <N>{y.no}</N></span><Btn kind="sm" ar="افتح" en="Open" go={() => d({ t: 'hub', sel: y.id })} />{holder(y) ? null : <Pill tone="green" x={l('انتهى', 'Ended')} />}</div>)}</div> : null
}
