import { useState } from 'react'
import { capNow, placeOfBody } from './accounts'
import { leadOf, titleOf } from './people'
import { count } from './count'
import { decisions, dueReview, ended, measureOf, measures, pausedAt, progress, REVIEW_IN, stopped, value, VERDICTS, type Decision, type DraftCard, type Verdict } from './decide'
import { typeOf } from './catalog'
import { amountsOf, openLines } from './money'
import { facOf, gives } from './places'
import { bodyOf, type Order } from './relations'
import { l, type L } from './rules'
import { say } from './profile/sample/say'
import { Pick } from './screensHospital'
import { Btn, day, N, NOW, Pill, T, useApp } from './ui'

const egp = (n: number) => count(n, 'pound'), whole = (x: string) => x.replace(/[^\d]/g, '')
export type Form = Omit<DraftCard, 'opts' | 'target' | 'post'> & { opts: { name: string; cost: string }[]; target: string; post: string }
export const blank = (ind: string, line: string): Form => ({ problem: '', ind, opts: [{ name: '', cost: '' }, { name: '', cost: '' }], pick: 0, why: '', post: '', line, target: '', days: 30 })
export const filled = (f: Form, to: string[]): DraftCard => ({ ...f, post: to.includes(f.post) ? f.post : to[0] ?? '', opts: f.opts.map((x) => ({ name: x.name, cost: x.cost === '' ? NaN : +x.cost })), target: f.target === '' ? NaN : +f.target })

/** The fields that turn a directive into a decision. */
export function DecisionForm({ f, set, to }: { f: Form; set: (f: Form) => void; to: string[] }) {
  const { s } = useApp(), all = measures(s), m = measureOf(s, f.ind) ?? all[0], ms = all.some((x) => x.id === m.id) ? all : [m, ...all], opt = (i: number, p: Partial<Form['opts'][0]>) => set({ ...f, opts: f.opts.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  return <div className="stack"><label className="field"><T ar="المشكلة" en="The problem" /><input value={f.problem} onChange={(e) => set({ ...f, problem: e.target.value })} /></label>
    <div className="grid wide"><Pick x={l('المؤشر', 'Indicator')} v={m.id} set={(ind) => set({ ...f, ind })} opts={ms.map((x) => [x.id, x.name])} /><label className="field"><T ar={`المستهدف (الآن ${value(m, m.now(s, NOW))})`} en={`Target (now ${value(m, m.now(s, NOW))})`} /><input inputMode="numeric" value={f.target} onChange={(e) => set({ ...f, target: whole(e.target.value) })} /></label></div>
    <b className="small"><T ar="البدائل وتكلفة كل منها" en="Options, each with its cost" /></b>{f.opts.map((x, i) => <div key={i} className="opt"><label className="check"><input type="radio" name="opt" checked={f.pick === i} onChange={() => set({ ...f, pick: i })} /><T ar={`البديل ${i + 1}`} en={`Option ${i + 1}`} /></label><input aria-label={`option ${i + 1}`} value={x.name} onChange={(e) => opt(i, { name: e.target.value })} /><input inputMode="numeric" aria-label={`cost ${i + 1}`} placeholder={s.lang === 'en' ? 'Pounds' : l('{money.a}', '').ar} value={x.cost} onChange={(e) => opt(i, { cost: whole(e.target.value) })} /></div>)}
    <label className="field"><T ar="سبب الاختيار" en="Why this one" /><input value={f.why} onChange={(e) => set({ ...f, why: e.target.value })} /></label>
    <div className="grid wide"><Pick x={l('المسئول عن النتيجة', 'Who answers for the result')} v={to.includes(f.post) ? f.post : to[0] ?? ''} set={(post) => set({ ...f, post })} opts={to.length ? to.map((b) => [b, bodyOf(s, b).name]) : [['', l('اختر الجهات أولًا', 'Choose the bodies first')]]} /><Pick x={l('البند', 'Budget line')} v={f.line} set={(line) => set({ ...f, line })} opts={openLines(s).map((y) => { const n = s.acts.find((a) => a.id === y.act)!.name, z = egp(amountsOf(s, y.id).left); return [y.id, l(`${n.ar} · المتاح ${z.ar}`, `${n.en} · ${z.en} left`)] })} />
      <Pick x={l('موعد المراجعة', 'Review in')} v={String(f.days)} set={(n) => set({ ...f, days: +n })} opts={REVIEW_IN.map((n) => [String(n), count(n, 'day')])} /></div></div>
}
const Line = ({ k, children }: { k: L; children: React.ReactNode }) => <div className="line small"><b><T x={k} /></b><span>{children}</span></div>
export function DecisionCard({ o }: { o: Order & { card: Decision } }) {
  const { s, d } = useApp(), c = o.card, m = measureOf(s, c.ind)!, p = progress(s, c, NOW), due = dueReview(c, NOW), [v, setV] = useState<Verdict | null>(null), [why, setWhy] = useState(''), [target, setTarget] = useState(''), line = s.lines.find((y) => y.id === c.line)!
  return <div className="card svc-card"><div className="row between"><h2><T ar="بطاقة القرار" en="Decision card" /></h2>{p.met ? <Pill tone="green" x={l('تحقق المستهدف', 'Target reached')} /> : p.moved ? <Pill tone="blue" x={l('المؤشر يتحرك', 'The indicator is moving')} /> : <Pill tone="yellow" x={l('المؤشر لم يتحرك', 'The indicator has not moved')} />}</div>
    <Line k={l('المشكلة', 'The problem')}><T x={say(c.problem)} /></Line>
    <Line k={l('المؤشر', 'Indicator')}><T x={m.name} /></Line>
    <div className="signs"><span><small><T ar="عند القرار" en="At the decision" /></small><b><N>{value(m, c.was)}</N></b></span><span><small><T ar="الآن" en="Now" /></small><b><N>{value(m, p.at)}</N></b></span><span><small><T ar="المستهدف" en="Target" /></small><b><N>{value(m, c.target)}</N></b></span></div>
    {c.opts.map((x, i) => <Line key={i} k={i === c.pick ? l('البديل المختار', 'Chosen option') : l('بديل آخر', 'Other option')}><T x={say(x.name)} /> · <T x={egp(x.cost)} /></Line>)}
    <Line k={l('السبب', 'Reason')}><T x={say(c.why)} /></Line>
    <Line k={l('المسئول عن النتيجة', 'Who answers for the result')}><T x={titleOf(leadOf(placeOfBody(c.post) ?? 'top'))} /> · <T x={bodyOf(s, c.post).name} /></Line>
    <Line k={l('البند', 'Budget line')}><Btn kind="sm" x={s.acts.find((a) => a.id === line.act)!.name} go={() => { d({ t: 'mo', k: 'line', id: c.line }); d({ t: 'nav', to: 'money' }) }} /></Line>
    {ended(c) ? null : <Line k={l('موعد المراجعة', 'Review date')}><N>{day(c.review)}</N>{due ? <> <Pill tone="red" x={l('حان موعدها', 'Due now')} /></> : null}</Line>}
    {c.judged.map((j) => <Line key={j.ts} k={l(`نتيجة المراجعة: ${VERDICTS[j.say].ar}`, `Review result: ${VERDICTS[j.say].en}`)}><T x={m.name} /> <N>{value(m, j.at)}</N> · <T x={say(j.why)} /></Line>)}
    {due ? <div className="stack"><b><T ar="القرار بعد المراجعة" en="After the review" /></b><div className="row">{(Object.keys(VERDICTS) as Verdict[]).map((k) => <Btn key={k} kind="sm" x={VERDICTS[k]} pressed={v === k} go={() => setV(k)} />)}</div>
      {v ? <>{v === 'amend' ? <label className="field"><T ar="المستهدف الجديد" en="New target" /><input inputMode="numeric" value={target} onChange={(e) => setTarget(whole(e.target.value))} /></label> : null}<label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><div><Btn kind="fill" ar="سجّل النتيجة" en="Record the result" go={() => d({ t: 'ordJudge', id: o.id, as: o.from, say: v, why, target: target ? +target : undefined })} /></div></> : null}</div>
      : ended(c) ? null : <div><Btn kind="sm" ar="محاكاة: حلّ موعد المراجعة" en="Simulate: the review date" go={() => d({ t: 'ordDue', id: o.id })} /></div>}</div>
}
export const isDecision = (o: Order): o is Order & { card: Decision } => !!o.card
export const reviewsDue = (s: Parameters<typeof decisions>[0]) => decisions(s).filter((o) => dueReview(o.card, NOW)).length

const STOPPABLE = ['dental', 'childvacc', 'clinic', 'labtest', 'scan', 'refill', 'pregnancy']
/** Services a facility has stopped. Its head stops one and brings it back; the nearest-place search follows. */
export function Stops({ at }: { at: string }) {
  const { s, d } = useApp(), c = capNow(s), f = facOf(s, at), xs = stopped(s).filter((x) => x.fac === at), can = c?.kind === 'exec' && c.place === `f:${at}`, opts = f ? STOPPABLE.filter((t) => gives(f, typeOf(t)) && !pausedAt(s, at, t)) : [], [t, setT] = useState(''), [why, setWhy] = useState(''), type = opts.includes(t) ? t : opts[0]
  if (!xs.length && !can) return null
  return <div className="card"><h2><T ar="خدمات متوقفة" en="Services stopped" /></h2>{xs.length ? xs.map((x) => <div key={x.id} className="line small wrap-row"><span><b><T x={typeOf(x.type).name} /></b> · <T x={say(x.why)} /><br /><span className="muted"><T ar="منذ" en="Since" /> <N>{day(x.ts)}</N></span></span>{can ? <Btn kind="sm" ar="عادت الخدمة" en="It is back" go={() => d({ t: 'svcBack', id: x.id })} /> : null}</div>) : <p className="small muted"><T ar="لا يوجد" en="None" /></p>}
    {can && type ? <details><summary className="small"><b><T ar="أوقف خدمة مؤقتًا" en="Stop a service for now" /></b></summary><div className="stack"><Pick x={l('الخدمة', 'Service')} v={type} set={setT} opts={opts.map((k) => [k, typeOf(k).name])} /><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><div><Btn kind="sm red" ar="أوقف الخدمة" en="Stop the service" go={() => { d({ t: 'svcStop', fac: at, type, why }); setWhy('') }} /></div></div></details> : null}</div>
}
