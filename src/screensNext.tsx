import { useState } from 'react'
import { typeOf } from './catalog'
import { holder, stepName, type Tx } from './flow'
import { say } from './profile/sample/say'
import { workOf, written } from './work'
import { Icon } from './Icon'
import { modeNow, isQuiet, isUrgent } from './modes'
import { nextCalls, nextOf, spanName } from './next'
import { MODES } from './profile/main/modes'
import { l, type L } from './rules'
import type { Mode } from './profile/main/modes'
import type { State } from './state'
import { seesSecret } from './family'
import { TxSlots } from './screensSlots'
import { Btn, N, NOW, Pill, T, useApp } from './ui'

/** A picture and a word together, never a colour alone. */
export const Badge = ({ w }: { w: Mode[] }) => <span className="badges">{w.map((m, i) => <span key={m} className={`badge ${m}`}>{i ? <span className="then"><T ar="ثم" en="then" /></span> : null}<Icon n={MODES[m].i} size={16} /><T x={MODES[m].name} /></span>)}</span>
export const txName = (x: Tx): L => (isQuiet(x.type) ? l('طلب سري', 'Confidential request') : typeOf(x.type).name)
/** Requests this viewer may see by name: a confidential one belongs to its owner alone. */
export const seenTx = (s: State) => s.tx.filter((x) => x.pid === s.me && (s.user === s.me || (!isQuiet(x.type) && (!typeOf(x.type).secret || seesSecret(s, s.user, s.me)))))
/** What is still going on, on top of the citizen's page until it ends. */
export function LiveCards() {
  const { s } = useApp(), xs = seenTx(s).filter((x) => x.by === 'citizen' && holder(x))
  return xs.length ? <><NextCard x={xs[0]} />{xs.length > 1 ? <details className="card"><summary><b><T ar="طلبات أخرى جارية" en="Other open requests" /></b> <span className="muted small">(<N>{xs.length - 1}</N>)</span></summary>{xs.slice(1).map((x) => <NextCard key={x.id} x={x} />)}</details> : null}</> : null
}
/** Every step of the request and what was recorded in it, one press away. */
function Steps({ x }: { x: Tx }) {
  const w = workOf(x.type), rows = written(x), title = say(x.title)
  return <details><summary className="small"><b><T ar="تفاصيل الطلب" en="Request details" /></b></summary>{title.ar === typeOf(x.type).name.ar ? null : <p><T x={title} /></p>}<ol className="steps-line small">{x.steps.map((y, i) => <li key={i} className={x.status === 'done' || i < x.at ? 'ok' : i === x.at ? 'now' : ''}><T x={w?.at[i]?.name ?? stepName(x.type, i, y.verb)} /></li>)}</ol>{rows.map((r, i) => <div key={i} className="line small"><T x={r.name} /><b><T x={r.opt ?? say(r.value)} /></b></div>)}</details>
}
/** After sending: what happened, what comes next, when, where, and what the person does. */
export function NextCard({ x }: { x: Tx }) {
  const { s, d } = useApp(), n = nextOf(s, x, NOW), [open, setOpen] = useState<'' | 'when' | 'off'>(''), row = (a: L, b: L, big = false) => <div className={`line ${big ? '' : 'small'}`}><span className="muted"><T x={a} /></span><b><T x={b} /></b></div>, live = !!holder(x), told = x.escalated, appt = s.appts.find((a) => a.tx === x.id && a.st === 'on')
  return <section className={`card next-step ${n.kind === 'no' ? 'red' : 'green'}`} data-film="next" data-next={n.kind}><div className="row between"><h3><T x={txName(x)} /></h3>{live ? <Badge w={[isUrgent(x.type) ? 'urgent' : modeNow(x)]} /> : null}</div>
    <p className="small"><Icon n="yes" size={16} /> <T x={n.did} /></p>
    {row(l('الخطوة التالية', 'Next step'), n.step, true)}{row(l('متى', 'When'), n.when, true)}{row(l('أين', 'Where'), n.where)}{row(l('ما عليك', 'What you do'), n.you)}
    {n.kind === 'choose' ? <TxSlots x={x} /> : null}
    {live && x.by === 'citizen' ? <div className="row">{n.kind === 'call' ? <Btn kind="sm" ar="غيّر الوقت" en="Change the time" pressed={open === 'when'} go={() => setOpen(open === 'when' ? '' : 'when')} /> : appt ? <Btn kind="sm" ar="غيّر الوقت" en="Change the time" pressed={open === 'when'} go={() => setOpen(open === 'when' ? '' : 'when')} /> : null}
      {['call', 'answer', 'home', 'after', 'ward'].includes(n.kind) ? told ? <Pill tone="yellow" x={l('وصل تنبيهك إلى الرئيس المباشر', 'The direct manager has your alert')} /> : <Btn kind="sm" x={n.kind === 'call' ? l('لم يتصل بي أحد', 'Nobody called me') : l('لم يصلني رد', 'No answer reached me')} go={() => d({ t: 'txNudge', id: x.id })} /> : null}
      <Btn kind="sm red" ar="ألغِ الطلب" en="Cancel the request" pressed={open === 'off'} go={() => setOpen(open === 'off' ? '' : 'off')} /></div> : null}
    {open === 'when' ? appt ? <TxSlots x={x} move={appt.id} done={() => setOpen('')} /> : <div className="row">{nextCalls(NOW).map((c) => <Btn key={c} kind="sm" x={spanName(c, NOW)} pressed={x.call === c} go={() => { d({ t: 'txWhen', id: x.id, at: c }); setOpen('') }} />)}</div> : null}
    {open === 'off' ? <div className="row"><T ar="إلغاء الطلب نهائيًا؟" en="Cancel this request for good?" /><Btn kind="sm red fill" ar="نعم، ألغِه" en="Yes, cancel it" go={() => d({ t: 'txOff', id: x.id })} /></div> : null}
    {isQuiet(x.type) ? null : <Steps x={x} />}
    <p className="small muted"><N>{x.no}</N></p></section>
}
