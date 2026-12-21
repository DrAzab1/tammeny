import { useState } from 'react'
import { nodeOf } from './org'
import { l, type L } from './rules'
import type { Screen } from './state'
import { deskOf } from './suggest'
import { Btn, day, N, Pill, T, useApp } from './ui'

const BASE: [string, L][] = [['🪪', l('هوية واحدة للمريض', 'One patient identity')], ['🗃️', l('نموذج بيانات واحد', 'One data model')], ['🔌', l('معيار تبادل واحد', 'One exchange standard')], ['🔏', l('سجل مختوم واحد', 'One sealed log')], ['⚖️', l('قواعد حوكمة واحدة', 'One set of governance rules')]]
const PARTS: [string, L, Screen][] = [['🏡', l('المتابعة المنزلية', 'Home follow-up'), 'doctor'], ['🏥', l('المستشفى والوحدة', 'Hospital and unit'), 'hospital'], ['💊', l('الروشتات', 'Prescriptions'), 'rx'], ['🔁', l('الإحالات', 'Referrals'), 'refer'], ['🧪', l('العينات', 'Samples'), 'samples'], ['🧾', l('المطالبات', 'Claims'), 'cover'], ['✉️', l('المخاطبات', 'Correspondence'), 'letters'], ['👥', l('القوى العاملة', 'Workforce'), 'hr'], ['📦', l('الإمداد', 'Supply'), 'svc-supply']]
/** One foundation, with the modules plugged into it. */
export function Built() {
  const { d } = useApp()
  return <div className="built card"><div className="mods">{PARTS.map(([i, n, to]) => <button type="button" key={n.en} onClick={() => d({ t: 'nav', to })}><span aria-hidden="true">{i}</span><b><T x={n} /></b></button>)}</div>
    <div className="base"><h2><T ar="الأساس المشترك" en="Shared foundation" /></h2><div>{BASE.map(([i, n]) => <span key={n.en}><span aria-hidden="true">{i}</span><b><T x={n} /></b></span>)}</div></div>
    <div className="old"><span aria-hidden="true">🖥️</span><b><T ar="الأنظمة القائمة" en="Existing systems" /></b><span className="small"><T ar="تتصل بمعيار التبادل نفسه" en="Connect through the same standard" /></span></div></div>
}

/** On staff screens: a suggestion goes to the department that owns this work. */
export function Suggest() {
  const { s, d } = useApp(), [open, setOpen] = useState(false), [text, setText] = useState(''), to = deskOf(s)
  if (!to || s.story) return null
  return open ? <div className="card no-print"><h3><T ar="اقتراح إلى:" en="Suggestion to:" /> <T x={nodeOf(to).name} /></h3><label className="field"><T ar="اقتراحك" en="Your suggestion" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div className="row"><Btn kind="sm fill" ar="أرسل" en="Send" disabled={!text.trim()} go={() => { d({ t: 'idea', text }); setText(''); setOpen(false) }} /><Btn kind="sm" ar="إلغاء" en="Cancel" go={() => setOpen(false)} /></div></div>
    : <div className="no-print"><Btn kind="sm" ar="💡 اقترح تحسينًا" en="💡 Suggest an improvement" go={() => setOpen(true)} /></div>
}
function Idea({ id }: { id: string }) {
  const { s, d } = useApp(), x = s.ideas.find((y) => y.id === id)!, [text, setText] = useState('')
  return <div className="tree-row"><div className="row between"><b>{x.text}</b><Pill tone={x.reply ? 'green' : 'yellow'} x={x.reply ? l('تم الرد', 'Answered') : l(`الرد قبل ${day(x.due)}`, `Answer by ${day(x.due)}`)} /></div><span className="small muted"><T x={nodeOf(x.to).name} />{x.on.en === nodeOf(x.to).name.en ? null : <> · <T x={x.on} /></>} · <N>{day(x.ts)}</N></span>
    {x.reply ? <p className="small">↳ {x.reply}</p> : <div className="row"><input className="grow" aria-label="reply" placeholder={s.lang === 'en' ? 'Answer' : 'الرد'} value={text} onChange={(e) => setText(e.target.value)} /><Btn kind="sm" ar="رد" en="Answer" go={() => d({ t: 'ideaReply', id, text })} /></div>}</div>
}
/** The department's inbox of suggestions. */
export function Ideas() {
  const { s } = useApp()
  return s.ideas.length ? <div className="card"><h3>💡 <T ar="اقتراحات التحسين" en="Improvement suggestions" /></h3>{s.ideas.map((x) => <Idea key={x.id} id={x.id} />)}</div> : null
}
