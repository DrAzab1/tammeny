import { useState, type ReactNode } from 'react'
import { opens } from './access'
import { capNow, fileNo, type Cap } from './accounts'
import { TYPES } from './catalog'
import { ROLES } from './flow'
import { holder, isLateTx, VERBS, type Tx } from './flow'
import { count } from './count'
import { DAY } from './kit'
import { boxNo, leadOf, nameOfPerson, peopleAt, placeName, titleOf, unitAbove } from './people'
import { govName, affiliationAt } from './places'
import { bodyOwner } from './platform'
import { postById } from './posts'
import { BODY_DEFS, BODY_POSTS, ROOTS, type BodyDef } from './profile/main/bodies'
import { deskOfRole } from './profile/main/bodywork'
import { say } from './profile/sample/say'
import { typeOf } from './catalog'
import { l, type L } from './rules'
import { bodyOf } from './relations'
import { LeaderFront } from './lazyAnswers'
import { StopCard, Tabs } from './screensHospital'
import type { State } from './state'
import { Btn, day, N, NOW, Pill, T, useApp } from './ui'

type Part = 'front' | 'units' | 'staff' | 'sites' | 'work' | 'decided' | 'reports' | 'links'
const PARTS: [Part, L][] = [['front', l('الواجهة', 'Front page')], ['units', l('الهيكل', 'Structure')], ['staff', l('العاملون', 'Staff')], ['sites', l('المنشآت', 'Facilities')], ['work', l('الأعمال', 'Work')], ['decided', l('القرارات', 'Decisions')], ['reports', l('التقارير', 'Reports')], ['links', l('العلاقات', 'Relations')]]
/** What only the body's own people open: names of staff, its requests and its decisions. */
const INSIDE: Part[] = ['staff', 'work', 'decided']
const bodyAt = (r: string | null) => deskOfRole(r)?.at
/** A decision is looked at again after half a year, to see whether it worked. */
const REVIEW = 182 * DAY

/** Every request that passes through one body, sorted by where it stands now. */
export function workOf(s: State, id: string) {
  const own = s.tx.filter((x) => x.steps.some((y) => bodyAt(y.role) === id || (id === 'uhia' && y.role === 'insurer')))
  const here = (x: Tx) => { const h = holder(x); return bodyAt(h) === id || (id === 'uhia' && h === 'insurer') }
  const into = own.filter(here), out = own.filter((x) => holder(x) && !here(x) && x.trail.some((e) => bodyAt(e.role) === id)), done = own.filter((x) => x.status === 'done')
  return { into, out, done, late: into.filter((x) => isLateTx(x, NOW)), decide: into.filter((x) => ['decide', 'approve'].includes(x.steps[x.at].verb)) }
}
export function Bodies() {
  const { s, d } = useApp(), c = capNow(s), mine = c?.place.startsWith('b:') ? c.place.slice(2) : null, asked = s.net.body.startsWith('b-') ? s.net.body.slice(2) : null, [pick, setPick] = useState(asked ?? mine ?? ''), b = BODY_DEFS.find((x) => x.id === pick)
  if (!b) return <div className="stack">{(['pres', 'cab', 'top', 'edu', 'free'] as const).map((r) => <section key={r} className="stack"><h2><T x={ROOTS[r]} /></h2><div className="grid wide">{BODY_DEFS.filter((x) => x.over === r).map((x) => <button type="button" key={x.id} className="card pick menu" onClick={() => { setPick(x.id); d({ t: 'net', body: `b-${x.id}` }) }}><span><b><T x={x.name} /></b><span className="small muted"><T x={x.line} /></span></span></button>)}</div></section>)}</div>
  return <Body key={b.id} b={b} c={c} own={mine === b.id} all={() => setPick('')} />
}
const Line = ({ k, children }: { k: L; children: ReactNode }) => <div className="line small"><T x={k} /><b>{children}</b></div>
const none = <p className="small muted"><T ar="لا يوجد." en="None." /></p>

function Body({ b, c, own, all }: { b: BodyDef; c: Cap | null; own: boolean; all: () => void }) {
  const { s, d } = useApp(), [at, setAt] = useState<Part>('front'), w = workOf(s, b.id), place = `b:${b.id}`, up = unitAbove(place), late = w.late.length, recent = w.done.filter((x) => NOW - x.trail.at(-1)!.ts < 90 * DAY).length
  const sites = s.facs.filter((f) => affiliationAt(f, NOW).body === b.id)
  const Row = (x: Tx) => <div key={x.id} className="line small"><span><b><T x={typeOf(x.type).name} /></b> · {typeOf(x.type).secret ? <T ar="سري" en="Confidential" /> : <T x={say(x.title)} />}{x.pid && b.person === 'number' ? <> · <N>{fileNo(x.pid)}</N></> : null}<br /><span className="muted"><N>{x.no}</N>{holder(x) ? <> · <T x={ROLES[holder(x)!]} /> · <T x={VERBS[x.steps[x.at].verb]} /> · <T ar="آخر موعد" en="due" /> <N>{day(x.due)}</N></> : null}</span></span><span className="row">{isLateTx(x, NOW) && holder(x) ? <Pill tone="red" x={l('متأخر', 'Late')} /> : null}<Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', tab: 'mine', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /></span></div>
  return <div className="stack">
    <div className="row"><Btn kind="sm" ar="كل الجهات" en="All bodies" go={all} /></div>
    <div className="card" data-focus><h2><T x={b.name} /></h2><p><T x={b.line} /></p><p className="small muted">{up ? <><T ar="تتبع:" en="Reports to:" /> <T x={placeName(up)} /></> : <T ar="جهة مستقلة" en="Independent body" />}</p><p className="small"><Pill tone="yellow" x={l('نموذج توضيحي ببيانات مختلقة، وليس موقع الهيئة', 'A sample with invented data, not the body’s own site')} /></p></div>
    <Tabs<Part> at={at} go={setAt} xs={PARTS.filter(([k]) => own || !INSIDE.includes(k))} /><StopCard />{own ? (['liab', 'amb'] as const).filter((k) => opens(capNow(s), k)).map((k) => <div key={k} className="row"><Btn kind="sm" x={k === 'liab' ? l('الشكاوى والمنازعات', 'Complaints and disputes') : l('البلاغات والسيارات', 'Calls and cars')} go={() => d({ t: 'nav', to: k })} /></div>) : null}{own && opens(capNow(s), 'payer') ? <div className="row"><Btn kind="sm" ar="المستحقات ومن يدفع" en="Accounts and who pays" go={() => d({ t: 'nav', to: 'payer' })} /></div> : null}{own && opens(capNow(s), 'track') ? <div className="row"><Btn kind="sm" ar="تتبع الدواء والأجهزة" en="Medicine and device tracking" go={() => d({ t: 'nav', to: 'track' })} /></div> : null}
    {at === 'front' ? <>{own && c?.lead ? <LeaderFront key={c.id} c={c} /> : null}<div className="grid wide">{([[l('ينتظر الجهة', 'Waiting here'), w.into.length], [l('فات موعده', 'Past its date'), late], [l('انتهى في 90 يومًا', 'Finished in 90 days'), recent]] as [L, number][]).map(([n, v]) => <div key={n.en} className="card"><T x={n} /><p className="num"><N>{v}</N></p></div>)}</div>
      <div className="card"><h3><T ar="ينتظر قرارًا" en="Waiting for a decision" /></h3>{own ? (w.decide.length ? w.decide.slice(0, 6).map(Row) : none) : <p><T x={count(w.decide.length, 'request')} /></p>}</div>
      <div className="card"><h3><T ar="ما تراه الجهة" en="What the body sees" /></h3><p className="small"><T x={b.sees} /></p></div></>
    : at === 'units' ? <><div className="card"><Line k={l('الوظيفة الرئيسة', 'Leading post')}><T x={titleOf(leadOf(place))} /></Line><Line k={l('صندوق البريد', 'Mailbox')}><N>{boxNo(place)}</N></Line></div><div className="grid wide">{b.units.map(([u, n]) => { const xs = BODY_POSTS.filter((p) => p.at === b.id && p.unit === u); return <div key={u} className="card"><h3><T x={n} /></h3>{xs.map((p) => <div key={p.id} className="stack small"><b><T x={p.name} /></b><span className="muted"><T x={p.does} /></span>{p.limit ? <span><T ar="حد الاعتماد المقترح:" en="Proposed limit:" /> <N>{p.limit.toLocaleString('en')}</N></span> : null}</div>)}</div> })}</div></>
    : at === 'staff' ? <div className="card">{peopleAt(place).map((id) => <div key={id} className="line small"><span><b><T x={nameOfPerson(id)} /></b><br /><span className="muted"><T x={titleOf(id)} /></span></span><Pill tone={id === c?.id ? 'green' : 'gray'} x={id === c?.id ? l('حسابك', 'You') : postById(id.split('@')[0]).tier === 'staff' ? l('تنفيذ', 'Staff') : l('إشراف', 'Management')} /></div>)}</div>
    : at === 'sites' ? <div className="card">{sites.length ? sites.map((f) => <div key={f.id} className="line small"><T x={f.name} /><span className="muted"><T x={govName(f.gov)} /></span></div>) : <p className="small muted"><T ar="لا تدير منشآت علاجية في النموذج." en="It runs no treatment facilities in the prototype." /></p>}</div>
    : at === 'work' ? <><div className="card"><h3><T ar="وارد ينتظر الجهة" en="Waiting here" /></h3>{w.into.length ? w.into.map(Row) : none}</div><div className="card"><h3><T ar="صادر لدى جهة أخرى" en="Sent on, now with another body" /></h3>{w.out.length ? w.out.map(Row) : none}</div><Asks id={b.id} />
      <div className="card"><h3><T ar="الإجراءات التي تشارك فيها" en="Procedures it takes part in" /></h3><div className="row">{TYPES.filter((x) => x.steps.some((y) => bodyAt(y.role) === b.id || (b.id === 'uhia' && y.role === 'insurer'))).map((x) => <Pill key={x.id} tone={bodyOwner(x.id) === b.id ? 'green' : 'gray'} x={x.name} />)}</div></div></>
    : at === 'decided' ? <div className="card">{w.done.length ? w.done.map((x) => { const end = x.trail.at(-1)!.ts, due = end + REVIEW; return <div key={x.id} className="line small"><span><b><T x={typeOf(x.type).name} /></b> · <T x={say(x.title)} /><br /><span className="muted"><N>{x.no}</N> · <N>{day(end)}</N> · <T ar="مراجعة الأثر" en="Effect review" /> <N>{day(due)}</N></span></span><Pill tone={due < NOW ? 'red' : 'green'} x={due < NOW ? l('حان موعد المراجعة', 'Review is due') : l('سارٍ', 'In force')} /></div> }) : none}</div>
    : at === 'reports' ? <div className="card"><h3><T ar="ما تنشره" en="What it publishes" /></h3><p><T x={b.publishes} /></p></div>
    : <div className="card">{s.rels.filter((r) => (r.a === `b-${b.id}` || r.b === `b-${b.id}`) && (!r.to || r.to > NOW)).map((r) => <div key={r.id} className="line small"><T x={bodyOf(s, r.a === `b-${b.id}` ? r.b : r.a).name} /><span className="muted"><T x={count(r.days, 'day')} /></span></div>)}{others(b.id).map(([x, n]) => <div key={x} className="line small"><T x={AUTH(x)} /><span className="muted"><T x={count(n, 'service')} /></span></div>)}</div>}
  </div>
}
const AUTH = (id: string) => BODY_DEFS.find((x) => x.id === id)!.name
/** The bodies it shares procedures with, and how many. */
function others(id: string): [string, number][] {
  const n: Record<string, number> = {}
  for (const t of TYPES) { const at = new Set(t.steps.map((y) => bodyAt(y.role)).filter((x): x is string => !!x && x !== 'priv')); if (at.has(id)) for (const x of at) if (x !== id) n[x] = (n[x] ?? 0) + 1 }
  return Object.entries(n).sort((a, b) => b[1] - a[1])
}
/** Requests that a Ministry department sent to this body. */
function Asks({ id }: { id: string }) {
  const { s, d } = useApp(), me = `b-${id}`, xs = s.reqs.filter((r) => r.to === me && r.st !== 'done' && r.st !== 'refused'), [text, setText] = useState('')
  return xs.length ? <div className="card"><h3><T ar="طلبات من {ministry}" en="Requests from {ministry}" /></h3>{xs.map((r) => <div key={r.id} className="stack"><div className="line small"><span><b><T x={say(r.text)} /></b><br /><span className="muted"><N>{r.no}</N> · <T x={bodyOf(s, r.from).name} /></span></span></div>{r.hold === me ? <><label className="field"><T ar="الرد" en="Reply" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div className="row"><Btn kind="sm fill" ar="تم التنفيذ" en="Done" go={() => { d({ t: 'reqOp', id: r.id, op: 'done', as: me, text }); setText('') }} /></div></> : <p className="small muted"><T ar="الآن لدى:" en="Now with:" /> <T x={bodyOf(s, r.hold).name} /></p>}</div>)}</div> : null
}
