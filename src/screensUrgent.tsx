import { useState, type ReactNode } from 'react'
import { typeOf } from './catalog'
import { nearestEr } from './near'
import { isQuiet } from './modes'
import { ARTICLES, ART_NOTE } from './profile/main/doors'
import { AID_FOR } from './profile/main/modes'
import { REAL_HELP } from './profile/real'
import { l, type L } from './rules'
import { StopCard } from './screensHospital'
import { NextCard } from './screensNext'
import { nextCalls, spanName } from './next'
import type { Tx } from './flow'
import { Btn, NOW, Pill, RealHelp, T, useApp } from './ui'

const CallNow = () => <section className="card red"><RealHelp /><a className="btn red fill sos-btn" href={`tel:${REAL_HELP.phone}`}><T ar="اتصل الآن" en="Call now" /></a></section>
/** The closest emergency department. It is open at every hour. */
export function NearestEr() {
  const { s } = useApp(), x = nearestEr(s, s.me, NOW)
  return x ? <section className="card near" data-er><h3><T ar="أقرب طوارئ" en="Nearest emergency" /></h3><span className="row between"><b><T x={x.fac.name} /></b><b><T ar={`${x.km} كم`} en={`${x.km} km`} /></b></span><span className="row small"><Pill tone="green" x={l('مفتوحة 24 ساعة', 'Open 24 hours')} /><span className="muted"><T ar="مثال" en="Example" /></span></span></section> : null
}
export function AidNow({ of }: { of: string }) {
  const xs = ARTICLES.filter((x) => AID_FOR[of]?.includes(x.id))
  return xs.length ? <section className="card"><h3><T ar="ماذا تفعل الآن؟" en="What to do now" /></h3>{xs.map((x) => <div key={x.id}><b><T x={x.name} /></b><ol>{x.lines.map((y) => <li key={y.en}><T x={y} /></li>)}</ol></div>)}<p className="small muted"><T x={ART_NOTE} /></p></section> : null
}
const SAY: Record<string, L> = {
  m109: l('لا تنتظر الرد هنا. اتصل بالإسعاف الآن، وخذ العبوة معك.', 'Do not wait here. Call the ambulance now, and take the pack.'),
  m110: l('اذهب الآن، ولا تؤجل.', 'Go now. Do not put it off.'),
}
/** The demo request comes last, after what a person in danger needs. */
function Send({ type, extra, children }: { type: string; extra?: { call?: number; reach?: Tx['reach'] }; children?: ReactNode }) {
  const { s, d } = useApp(), pid = isQuiet(type) ? s.user : s.me, mine = s.tx.filter((x) => x.type === type && x.pid === pid)
  return <><StopCard />{mine.map((x) => <NextCard key={x.id} x={x} />)}{mine.some((x) => x.status === 'open') ? null : <section className="card">{children}<Btn ar="أرسل طلبًا تجريبيًا" en="Send a demo request" go={() => d({ t: 'txStart', type, p: { title: typeOf(type).name.ar, pid, ...extra } })} /><p className="small muted"><T ar="محاكاة، ولا يصل الطلب إلى أحد." en="Simulated. The request reaches no one." /></p></section>}</>
}
const REACH: [NonNullable<Tx['reach']>, L][] = [['call', l('مكالمة', 'A call')], ['text', l('رسالة', 'A message')], ['meet', l('مقابلة في المستشفى', 'Meeting at the hospital')]]
/** Hiding leaves the account at once, so the next person sees only the first page. */
export const HidePage = () => { const { d } = useApp(); return <div className="hide-page"><Btn kind="red fill" ar="إخفاء الصفحة" en="Hide this page" go={() => d({ t: 'signOut' })} /></div> }
function Safe({ type }: { type: string }) {
  const [safe, setSafe] = useState<boolean | null>(null), [reach, setReach] = useState<NonNullable<Tx['reach']>>('call'), spans = nextCalls(NOW), [at, setAt] = useState(spans[0])
  return <><HidePage /><section className="card"><h3><T ar="هل أنت في أمان الآن؟" en="Are you safe right now?" /></h3><div className="row"><Btn ar="نعم" en="Yes" pressed={safe === true} go={() => setSafe(true)} /><Btn kind="red" ar="لا" en="No" pressed={safe === false} go={() => setSafe(false)} /></div></section>
    {safe === false ? <><CallNow /><NearestEr /></> : null}
    {safe ? <><Send type={type} extra={{ reach, call: at }}><h3><T ar="كيف نتواصل معك بأمان؟" en="How can we reach you safely?" /></h3><div className="row">{REACH.map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={reach === k} go={() => setReach(k)} />)}</div><div className="row">{spans.map((x) => <Btn key={x} kind="sm" x={spanName(x, NOW)} pressed={at === x} go={() => setAt(x)} />)}</div></Send><RealHelp /><NearestEr /></> : null}</>
}
/** An urgent service never starts with a form and never shows a closed place. */
export function Urgent({ type }: { type: string }) {
  const [near, setNear] = useState(false)
  if (isQuiet(type)) return <Safe type={type} />
  const say = SAY[type] ? <p><b><T x={SAY[type]} /></b></p> : null
  if (type === 'm110') return <>{say}{near ? <NearestEr /> : <Btn kind="fill red" ar="اعرض أقرب مكان" en="Show the nearest place" go={() => setNear(true)} />}<CallNow /><AidNow of={type} /><Send type={type} /></>
  return <>{say}<CallNow /><NearestEr /><AidNow of={type} /><Send type={type} /></>
}
