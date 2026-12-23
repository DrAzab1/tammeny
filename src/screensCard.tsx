import { useState } from 'react'
import { BY_TYPE } from './legal'
import { cardDays, cardOf, FROM, hearDays, ownerOf, postName, stepsOf, WAYS } from './cards'
import { count } from './count'
import { ROLES, type Tx } from './flow'
import { dep } from './org'
import { gives, isSample } from './places'
import { typeOf, typesOf } from './catalog'
import { l, type L } from './rules'
import { Pick } from './screensHospital'
import { LawTag } from './screensLegal'
import { Btn, Pill, T, useApp, useT } from './ui'

const DUE = l('يُحدَّد', 'To be set')
const within = (n: number): L => (n ? l(`خلال ${count(n, 'day', true).ar}`, `Within ${count(n, 'day').en}`) : l('في اليوم نفسه', 'The same day'))
const Line = ({ k, children }: { k: L; children: React.ReactNode }) => <div className="line small"><b><T x={k} /></b><span>{children}</span></div>
const List = ({ xs }: { xs: L[] }) => <>{xs.map((x, i) => <span key={x.en}>{i ? ' · ' : ''}<T x={x} /></span>)}</>

/** What a person needs to know before asking, and nothing else. */
export function CitizenCard({ id }: { id: string }) {
  const { s } = useApp(), c = cardOf(id)
  if (!c) return null
  return <div className="svc-card" data-card={id}><Line k={l('ما ستحصل عليه', 'What you receive')}><T x={c.result} /></Line>
    <Line k={l('المطلوب', 'What is needed')}>{c.needs.map((x) => <span key={x.what.en} className="need"><T x={x.what} /> <span className="muted">(<T x={FROM[x.from]} />)</span></span>)}</Line>
    <Line k={l('الرسوم', 'Fee')}>{c.fee === null ? <T x={DUE} /> : c.fee ? <T x={count(c.fee, 'pound')} /> : <T ar="دون رسوم" en="Free" />}</Line>
    <Line k={l('المدة', 'Time')}><T x={within(cardDays(stepsOf(s, id)))} /></Line>
    <Line k={l('كيف تطلبها', 'How to ask')}><List xs={c.ask.map((x) => WAYS[x])} /></Line>
    <Line k={l('كيف تشكو', 'How to complain')}><T ar={`${dep(c.hears).ar}، والرد ${within(hearDays(s)).ar}`} en={`${dep(c.hears).en}. Answer ${within(hearDays(s)).en.toLowerCase()}`} /></Line></div>
}
/** The whole card, for the people who run the service. An incomplete one says who has to complete it. */
export function ServiceCard({ id }: { id: string }) {
  const { s } = useApp(), c = cardOf(id), steps = stepsOf(s, id)
  if (!c) return <div className="card" data-card={id}><div className="row between"><h3><T ar="بطاقة الخدمة" en="Service card" /></h3><Pill tone="yellow" x={l('البطاقة قيد الاستكمال', 'Card being completed')} /></div>{ownerOf(id) ? <p className="small"><T ar="المسئول:" en="Responsible:" /> <b><T x={postName(ownerOf(id))} /></b></p> : null}</div>
  const act = typeof c.paid === 'string' ? s.acts.find((a) => a.id === c.paid)?.name : c.paid
  return <div className="card svc-card"><div className="row between"><h3><T ar="بطاقة الخدمة" en="Service card" /></h3>{BY_TYPE[id] ? <LawTag ids={BY_TYPE[id]} /> : <Pill tone="yellow" x={l('يحتاج إلى سند', 'Needs a legal basis')} />}</div>
    <Line k={l('المسئول عنها', 'Answers for it')}><b><T x={postName(c.posts[0])} /></b></Line>
    <Line k={l('من يحق له', 'Who may ask')}><T x={c.who} /></Line>
    <CitizenCard id={id} />
    <Line k={l('جهات تساعد', 'Bodies that help')}><List xs={[...new Set(steps.map((x) => x.role))].map((r) => ROLES[r])} /></Line>
    {c.informed.length ? <Line k={l('جهات تُبلَّغ', 'Bodies informed')}><List xs={c.informed.map(dep)} /></Line> : null}
    <Line k={l('عند توقف النظام', 'When systems stop')}><T x={c.down} /></Line>
    <Line k={l('مؤشر الوقت', 'Time indicator')}><T x={c.time} /></Line>
    <Line k={l('مؤشر الجودة', 'Quality indicator')}><T x={c.quality} /></Line>
    <Line k={l('تُموَّل من', 'Paid from')}><T x={act ?? DUE} /></Line></div>
}
/** A complaint starts from the facility and the service. Only sample facilities are listed. */
export function ComplaintPick({ fac, about, set }: { fac: string; about: string; set: (fac: string, about: string) => void }) {
  const { s } = useApp(), at = s.facs.filter((f) => isSample(f.gov)), f = at.find((x) => x.id === fac), xs = typesOf(s).filter((x) => x.side === 'patient' && x.group !== 'voice' && f && gives(f, x))
  return <div className="grid wide"><Pick x={l('المنشأة', 'Facility')} v={fac} set={(v) => set(v, '')} opts={[['', l('اختر', 'Choose')], ...at.map((x) => [x.id, x.name] as [string, L])]} />
    <Pick x={l('الخدمة', 'Service')} v={about} set={(v) => set(fac, v)} opts={[['', l('اختر', 'Choose')], ...xs.map((x) => [x.id, x.name] as [string, L])]} /></div>
}
/** After the answer, the person who complained has the last word. */
export function Solved({ x }: { x: Tx }) {
  const { d } = useApp()
  if (x.type !== 'complaint' || x.status !== 'done') return null
  if (x.solved) return <Pill tone="green" x={l('قلت إنها حُلّت', 'You said it was solved')} />
  return <span className="row"><b><T ar="هل حُلّت المشكلة؟" en="Was it solved?" /></b><Btn kind="sm fill" ar="نعم" en="Yes" go={() => d({ t: 'cmpSay', id: x.id, ok: true })} /><Btn kind="sm" ar="لا" en="No" go={() => d({ t: 'cmpSay', id: x.id, ok: false })} /></span>
}
export const About = ({ x }: { x: Tx }) => (x.about ? <p className="small"><T ar="الخدمة:" en="Service:" /> <b><T x={typeOf(x.about).name} /></b></p> : null)
export function useComplaint() { const t = useT(), [fac, setFac] = useState(''), [about, setAbout] = useState(''); return { fac, about, set: (f: string, a: string) => { setFac(f); setAbout(a) }, title: about ? t(l(`شكوى: ${typeOf(about).name.ar}`, `Complaint: ${typeOf(about).name.en}`)) : '' } }
