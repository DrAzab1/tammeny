import { useEffect, useState } from 'react'
import { capNow } from './accounts'
import { judge, NOT_ADVICE, SIGNS, type Sign } from './clinical'
import { CRITICAL_TIME } from './config'
import { askedBy, askedOf, conDoctors, conLate, conMine, conSt, CONSULTS, CON_ST, conWho, summaryOf, URGENCY, type Cons, type Urgency } from './consult'
import { dxName, knownDx } from './dx'
import { critOf, patientOf } from './emr'
import { activeMeds, COVERAGE, DEPTS, isOpenOrder, ITEMS, type Order } from './hospital'
import { Icon } from './Icon'
import { nameOf } from './kit'
import { make, nameOfPerson, parse, titleOf } from './people'
import { chartOf } from './platform'
import { rvLate, rvOf, rvRows, rvWarnings, RV_ST, type RvLine, type RvRow } from './review'
import { l, type L } from './rules'
import { Pick, StopCard } from './screensHospital'
import { Btn, clock, day, N, NOW, Pill, T, useApp, useT } from './ui'
import type { State } from './state'

const At = ({ at }: { at: number }) => <N>{day(at)} {clock(at)}</N>
const Area = ({ x, v, set }: { x: L; v: string; set: (v: string) => void }) => <label className="field"><T x={x} /><textarea rows={2} value={v} onChange={(e) => set(e.target.value)} /></label>

// ---- Vital signs ----
const JUDGE = { ok: ['green', 'done', l('طبيعي', 'Normal')], out: ['yellow', 'no', l('خارج الحدود', 'Out of range')], crit: ['danger', 'stop', l('قيمة حرجة', 'Critical value')] } as const
/** One sign. It is judged when the field is left or after a short pause, never on a number that is still being typed. */
export function SignField({ pid, k, v, set }: { pid: string; k: Sign; v: string; set: (v: string) => void }) {
  const { s } = useApp(), [seen, setSeen] = useState(v), st = seen === v ? judge(patientOf(s, pid), k, seen) : null, j = st && JUDGE[st]
  useEffect(() => { const i = setTimeout(() => setSeen(v), CRITICAL_TIME.settle); return () => clearTimeout(i) }, [v])
  return <div className="sign-f"><label className="field"><span><T x={SIGNS[k].name} /> <N>{SIGNS[k].unit}</N></span><input inputMode="decimal" value={v} aria-invalid={st === 'crit' || undefined} onBlur={() => setSeen(v)} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))} /></label>
    <span role="status" className="sign-s">{j ? <span className={`pill ${j[0]}`}><Icon n={j[1]} size={16} /> <T x={j[2]} /><span className="sr">: <T x={SIGNS[k].name} /></span></span> : null}</span></div>
}
/** Beside the name until a doctor has seen it. */
export const Mark = ({ pid }: { pid: string }) => { const { s } = useApp(); return critOf(s, pid) ? <> <span className="pill danger"><Icon n="stop" size={14} /> <T ar="قيمة حرجة" en="Critical value" /></span></> : null }
/** The critical value in the record: check it, then who was told and when they saw it. */
export function CritCard({ pid, again }: { pid: string; again?: () => void }) {
  const { s, d } = useApp(), kind = capNow(s)?.kind, c = critOf(s, pid) ?? s.crits.find((x) => x.pid === pid && x.st === 'seen' && NOW - x.seenAt! < 12 * 3_600_000)
  if (!c) return null
  if (c.st === 'seen') return <div className="card"><p><Icon n="done" size={18} /> <b><T ar="اطّلع الطبيب" en="Seen by the doctor" /></b> · <T x={nameOfPerson(c.seenBy!)} /> · <N>{clock(c.seenAt!)}</N></p><p className="muted"><T x={c.x} /></p></div>
  return <div className="card red" data-focus><h3><Icon n="stop" size={20} /> <T ar="قيمة حرجة" en="Critical value" />: <T x={c.x} /></h3>
    {c.st === 'check' ? <div className="row">{['doctor', 'nurse'].includes(kind ?? '') ? <>{again ? <Btn kind="sm" ar="أعد القياس" en="Measure again" go={again} /> : null}<Btn kind="sm red" ar="القيمة مؤكدة" en="Value confirmed" go={() => d({ t: 'critSure', id: c.id })} /></> : null}</div>
      : <><p><T ar="أُبلغ الطبيب" en="Doctor notified" /> · <T x={nameOfPerson(c.to)} /> · <N>{clock(c.sent!)}</N>{c.sure ? null : <> · <T ar="لم تُؤكد بعد" en="Not confirmed yet" /></>}</p>{c.up ? <p><T ar="صُعّدت إلى:" en="Moved up to:" /> <T x={titleOf(c.up)} /></p> : null}{kind === 'doctor' ? <div className="row"><Btn kind="sm red" ar="اطلعت عليها" en="Seen" go={() => d({ t: 'critSeen', id: c.id })} /></div> : null}</>}</div>
}

// ---- Review by the clinical pharmacist ----
const LINE: Record<RvLine['k'], L> = { ask: l('سؤال الصيدلي', 'The pharmacist asks'), answer: l('رد الطبيب', 'The doctor answers'), ok: l('موافقة', 'Approved'), no: l('رفض', 'Refused'), urgent: l('عاجل: السبب', 'Urgent: the reason') }
/** The status and the conversation, the same for doctor, nurse and pharmacy. */
export function RvStatus({ pid, o }: { pid: string; o: Order }) {
  const { s, d } = useApp(), [text, setText] = useState(''), r = rvOf(s, pid, o, NOW), doc = capNow(s)?.kind === 'doctor' && (s.dept === o.from || chartOf(s, pid).at === s.dept)
  if (!r) return null
  return <div className="stack rv"><div className="row"><Pill tone={RV_ST[r.st][0]} x={RV_ST[r.st][1]} />{r.urgent ? <Pill tone="danger" x={l('عاجل، ويُراجع بعد الإعطاء', 'Urgent, reviewed afterwards')} /> : null}{rvLate(r, NOW) ? <Pill tone="danger" x={l('تأخرت المراجعة', 'Review is late')} /> : null}</div>
    {r.lines.map((x, i) => <p key={i} className="small"><b><T x={LINE[x.k]} /></b>{x.text ? <>: <bdi>{x.text}</bdi></> : null} · <T x={nameOfPerson(x.by)} /> · <N>{clock(x.at)}</N></p>)}
    {doc && (r.st === 'ask' || (r.st === 'wait' && !r.urgent && isOpenOrder(o))) ? <><label className="field">{r.st === 'ask' ? <T ar="ردك على الصيدلي" en="Your answer to the pharmacist" /> : <T ar="إن كان عاجلًا، اكتب السبب" en="If urgent, write the reason" />}<input value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="row">{r.st === 'ask' ? <Btn kind="sm fill" ar="أرسل الرد" en="Send the answer" go={() => { d({ t: 'rvAnswer', pid, id: o.id, text }); setText('') }} /> : <Btn kind="sm" ar="اصرفه قبل المراجعة" en="Dispense before review" go={() => { d({ t: 'rvUrgent', pid, id: o.id, text }); setText('') }} />}</div></> : null}</div>
}
function RvCard({ x }: { x: RvRow }) {
  const { s, d } = useApp(), [text, setText] = useState(''), c = chartOf(s, x.pid), p = patientOf(s, x.pid), warn = rvWarnings(s, x.pid, x.o, NOW), dx = dxName(x.o.dx || knownDx(c)), op = (o: 'ok' | 'ask' | 'no') => { d({ t: 'rvOp', pid: x.pid, id: x.o.id, op: o, text }); if (text || o === 'ok') setText('') }
  const fact = (n: L, v: L, hot = false) => <div className="line"><T x={n} /><b className={hot ? 'danger' : ''}><T x={v} /></b></div>, join = (xs: L[]): L => (xs.length ? l(xs.map((y) => y.ar).join('، '), xs.map((y) => y.en).join(', ')) : l('لا يوجد', 'None'))
  return <section className={`card ${rvLate(x.r, NOW) ? 'edge-red' : ''}`} data-focus><div className="row between"><h2><T x={ITEMS[x.o.item].name} /> · <T x={ITEMS[x.o.item].dose!} /></h2><span className="muted"><T ar="قبل" en="Before" /> <At at={x.r.due} /></span></div><p><b><T x={nameOf(s, x.pid)} /></b> · <T x={DEPTS[x.o.from].name} /></p>
    <RvStatus pid={x.pid} o={x.o} />
    <div>{fact(l('التشخيص', 'Diagnosis'), dx ?? join(c.problems))}{fact(l('الحساسية', 'Allergies'), join(c.allergies.map((y) => y.name)), !!c.allergies.length)}{fact(l('وظائف الكلى: الكرياتينين', 'Kidney function: creatinine'), l(String(c.creatinine), String(c.creatinine)), c.creatinine > 1.3)}{fact(l('الحمل', 'Pregnancy'), p?.pregnant ? l('حامل', 'Pregnant') : l('لا', 'No'), !!p?.pregnant)}{fact(l('الأدوية الحالية', 'Current medicines'), join(activeMeds(c).map((m) => m.name)))}</div>
    {warn.length ? warn.map((w, i) => <div key={i} className={`card small ${w.hard ? 'red' : 'yellow'}`}><T x={w.msg} /></div>) : <p className="muted"><T ar="لا توجد تنبيهات آلية" en="No automatic warnings" /></p>}<p className="muted"><T x={COVERAGE()} /></p>
    {x.r.st === 'wait' ? <><Area x={l('سؤال مع تعديل مقترح، أو سبب الرفض', 'A question with a suggested change, or the reason to refuse')} v={text} set={setText} /><div className="row"><Btn kind="fill" ar="أوافق" en="Approve" go={() => op('ok')} /><Btn kind="sm" ar="اسأل الطبيب" en="Ask the doctor" go={() => op('ask')} /><Btn kind="sm red" ar="أرفض بسبب" en="Refuse with a reason" go={() => op('no')} /></div></> : null}</section>
}
export function ReviewScreen() {
  const { s, d } = useApp(), rows = rvRows(s, NOW), wait = rows.filter((x) => x.r.st === 'wait'), rest = rows.filter((x) => x.r.st !== 'wait'), me = capNow(s), head = !!me && !me.pid && parse(me.id).post.id === 'hpharm'
  return <><StopCard />{head ? <section className="card"><h2><T ar="ما الذي يُراجع خارج الأقسام؟" en="What is reviewed outside the wards?" /></h2><div className="row"><Btn kind="sm" ar="الأدوية الخطرة وما عليه تنبيه" en="Risky medicines and those with a warning" pressed={!s.rvAll} go={() => d({ t: 'rvSet', all: false })} /><Btn kind="sm" ar="كل الروشتات" en="Every prescription" pressed={s.rvAll} go={() => d({ t: 'rvSet', all: true })} /></div></section> : null}
    <h2><T ar={`تنتظر المراجعة (${wait.length})`} en={`Waiting for review (${wait.length})`} /></h2>
    {wait.length ? wait.map((x) => <RvCard key={x.pid + x.o.id} x={x} />) : <p className="card muted"><T ar="لا توجد روشتات تنتظر المراجعة" en="No prescriptions waiting for review" /></p>}
    {rest.length ? <section className="card"><h2><T ar="روجعت أو لدى الطبيب" en="Reviewed, or with the doctor" /></h2>{rest.map((x) => <div key={x.pid + x.o.id} className="line"><span><b><T x={ITEMS[x.o.item].name} /></b> · <T x={nameOf(s, x.pid)} /></span><Pill tone={RV_ST[x.r.st][0]} x={RV_ST[x.r.st][1]} /></div>)}</section> : null}<p className="muted"><T x={NOT_ADVICE} /></p></>
}

// ---- Consultations ----
const urgencies = Object.entries(URGENCY) as [Urgency, L][]
export function ConsNew({ pid, close }: { pid: string; close: () => void }) {
  const { s, d } = useApp(), t = useT(), me = capNow(s)!, senior = ['consult'].includes(parse(me.id).post.id), others = Object.keys(CONSULTS).filter((k) => k !== s.dept), same = !!CONSULTS[s.dept] && !senior && DEPTS[s.dept].site === 'hosp', [kind, setKind] = useState<'same' | 'other' | null>(null), [dept, setDept] = useState(others.includes('cardio') ? 'cardio' : others[0]), [q, setQ] = useState(''), [sum, setSum] = useState(() => summaryOf(s, pid, s.lang === 'en')), [urg, setUrg] = useState<Urgency>('today')
  return <section className="card" data-focus><div className="row between"><h2><T ar="استشارة" en="Consultation" /></h2><Btn kind="sm" ar="إغلاق" en="Close" go={close} /></div>
    <div className="row">{same ? <Btn kind="sm" ar="رأي استشاري في نفس التخصص" en="Consultant opinion, same specialty" pressed={kind === 'same'} go={() => setKind('same')} /> : null}<Btn kind="sm" ar="استشارة تخصص آخر" en="Another specialty" pressed={kind === 'other'} go={() => setKind('other')} /></div>
    {kind ? <>{kind === 'other' ? <Pick x={l('القسم', 'Department')} v={dept} set={setDept} opts={others.map((k) => [k, DEPTS[k].name])} /> : <p><T ar="إلى:" en="To:" /> <b><T x={nameOfPerson(make('consult', me.place, s.dept))} /></b></p>}
      <Area x={l('سؤال الاستشارة', 'The question')} v={q} set={setQ} /><Area x={l('ملخص الحالة، ويمكنك تعديله', 'Summary of the case, which you can edit')} v={sum} set={setSum} />
      <div className="stack"><b><T ar="متى تحتاج إلى الرد؟" en="When do you need the answer?" /></b><div className="row" role="group" aria-label={t(l('متى تحتاج إلى الرد؟', 'When do you need the answer?'))}>{urgencies.map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={urg === k} go={() => setUrg(k)} />)}</div></div>
      <Btn kind="fill" ar="أرسل الاستشارة" en="Send the consultation" go={() => { d({ t: 'conNew', kind, dept, q, sum, urg }); if (q.trim()) close() }} /></> : null}</section>
}
function Answer({ c }: { c: Cons }) {
  const { d } = useApp(), [op, setOp] = useState(''), [adv, setAdv] = useState(['', '']), [keep, setKeep] = useState(false)
  return <><Area x={l('الرأي', 'Opinion')} v={op} set={setOp} />{adv.map((v, i) => <label key={i} className="field"><T ar={`التوصية ${i + 1}`} en={`Recommendation ${i + 1}`} /><input value={v} onChange={(e) => setAdv(adv.map((y, j) => (j === i ? e.target.value : y)))} /></label>)}<Btn kind="sm" ar="أضف توصية" en="Add a recommendation" go={() => setAdv([...adv, ''])} />
    <label className="check"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><T ar="سأستمر في متابعة المريض" en="I will keep following the patient" /></label><Btn kind="fill" ar="وقّع الرأي وأرسله" en="Sign and send" go={() => d({ t: 'conAnswer', id: c.id, op, adv, keep })} /></>
}
export function ConsCard({ c, open }: { c: Cons; open?: boolean }) {
  const { s, d } = useApp(), me = capNow(s)!.id, st = conSt(c), mine = conMine(c, me), boss = me === make('ward', parse(c.by).place, c.dept), docs = conDoctors(c), [to, setTo] = useState(docs[0]), [why, setWhy] = useState<Record<number, string>>({}), treat = s.dept === c.from && capNow(s)!.kind === 'doctor' && me !== c.ans?.by
  return <section className={`card ${conLate(c, NOW) ? 'edge-red' : ''}`}><div className="row between"><h3><T x={DEPTS[c.dept].name} /> · <T x={nameOf(s, c.pid)} /></h3><span className="row">{conLate(c, NOW) ? <Pill tone="danger" x={l('متأخرة', 'Late')} /> : null}<Pill tone={CON_ST[st][0]} x={CON_ST[st][1]} /></span></div>
    <p><b><bdi>{c.q}</bdi></b></p>{c.sum ? <p className="muted"><bdi>{c.sum}</bdi></p> : null}
    <p className="small"><T ar="من" en="From" /> <T x={nameOfPerson(c.by)} /> · <T ar="إلى" en="To" /> <T x={conWho(c)} /> · <T x={URGENCY[c.urg]} /> · <T ar="قبل" en="Before" /> <At at={c.due} /></p>
    {open ? null : <div><button type="button" className="link-btn" onClick={() => d({ t: 'emr', pid: c.pid, tab: 'sum', view: 'file' })}><T ar="افتح الملف" en="Open the record" /></button></div>}
    {mine && st === 'sent' ? <div className="row"><Btn kind="fill" ar="أقبل الاستشارة" en="Accept" go={() => d({ t: 'conTake', id: c.id })} />{boss && c.kind === 'other' ? <><Pick x={l('أسندها إلى', 'Assign it to')} v={to} set={setTo} opts={docs.map((x) => [x, l(`${titleOf(x).ar} · ${nameOfPerson(x).ar}`, `${titleOf(x).en} · ${nameOfPerson(x).en}`)])} /><Btn kind="sm" ar="أسند" en="Assign" go={() => d({ t: 'conTake', id: c.id, to })} /></> : null}</div> : null}
    {mine && st === 'accepted' ? <Answer c={c} /> : null}
    {c.ans ? <><p><b><T ar="الرأي" en="Opinion" />:</b> <bdi>{c.ans.op}</bdi></p>{c.ans.adv.map((x, i) => { const m = c.did[i]; return <div key={i} className="stack adv"><p><bdi>{x}</bdi></p>{m ? <p className="small"><Pill tone={m.ok ? 'green' : 'gray'} x={m.ok ? l('نُفذت', 'Followed') : l('لم تُنفذ', 'Not followed')} />{m.why ? <> <bdi>{m.why}</bdi></> : null} · <T x={nameOfPerson(m.by)} /></p> : treat ? <><label className="field"><T ar="السبب إن لم تُنفذ" en="Reason, if not followed" /><input value={why[i] ?? ''} onChange={(e) => setWhy({ ...why, [i]: e.target.value })} /></label><div className="row"><Btn kind="sm fill" ar="نُفذت" en="Followed" go={() => d({ t: 'conDid', id: c.id, i, ok: true, why: '' })} /><Btn kind="sm" ar="لم تُنفذ" en="Not followed" go={() => d({ t: 'conDid', id: c.id, i, ok: false, why: why[i] ?? '' })} /></div></> : null}</div> })}
      <p className="small muted"><T x={nameOfPerson(c.ans.by)} /> · <At at={c.ans.at} />{c.ans.keep ? <> · <T ar="يتابع المريض" en="Follows the patient" /></> : null}</p></> : null}</section>
}
/** The consultations of one patient, inside the record. */
export const ConsOf = ({ pid }: { pid: string }) => { const { s } = useApp(), xs = s.cons.filter((c) => c.pid === pid && !c.end); return xs.length ? <>{xs.map((c) => <ConsCard key={c.id} c={c} open />)}</> : null }
export function ConsLists() {
  const { s } = useApp(), me = capNow(s)!.id, list = (n: L, xs: Cons[]) => <section className="stack"><h2><T x={n} /> (<N>{xs.filter((c) => !c.end).length}</N>)</h2>{xs.length ? xs.map((c) => <ConsCard key={c.id} c={c} />) : <p className="card muted"><T ar="لا يوجد" en="None" /></p>}</section>
  return <>{list(l('استشارات مطلوبة مني', 'Requested from me'), askedOf(s, me))}{list(l('استشارات طلبتها', 'Requested by me'), askedBy(s, me))}</>
}
export const consCount = (s: State) => { const me = capNow(s)?.id; return me ? askedOf(s, me).filter((c) => !c.ans).length : 0 }
