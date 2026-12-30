import { useState } from 'react'
import { typeOf } from './catalog'
import { cardOf } from './cards'
import { daysFrom, slotsOf } from './citizen'
import { count } from './count'
import { startFields } from './fields'
import type { TxType } from './flow'
import { Icon } from './Icon'
import { modeAt, waysOf, isUrgent } from './modes'
import { near, type Near } from './near'
import { dayName, hourName, nextCalls, spanName, timeName, firstPost } from './next'
import { facOf, kindOfType, placeless } from './places'
import { fits as suits } from './person'
import { CALLS, ELSEWHERE, QUESTIONS } from './profile/main/modes'
import { l, type L } from './rules'
import { ComplaintPick } from './screensCard'
import { Fields } from './screensFields'
import { NearPick } from './screensNear'
import { Badge, NextCard } from './screensNext'
import { kindAt } from './screensSlots'
import { Urgent } from './screensUrgent'
import type { State } from './state'
import { Btn, N, NOW, T, useApp } from './ui'
import { aroundOf, kgOf, tryData, workOf } from './work'

/** The word on the button is what happens next. */
export const verbOf = (type: string): L => {
  const w = waysOf(type)
  return type === 'deliver' ? l('اطلب التوصيل', 'Ask for delivery') : w[0] === 'place' ? l('احجز موعدًا', 'Book an appointment') : w[0] === 'home' ? l('اطلب زيارة', 'Ask for a visit') : w[0] === 'ward' ? l('اطلب', 'Ask')
    : w[1] ? l('ابدأ بمكالمة', 'Start with a call') : CALLS.includes(type) ? l('اطلب مكالمة', 'Ask for a call') : QUESTIONS.includes(type) ? l('أرسل السؤال', 'Send the question') : l('قدّم الطلب', 'Send the request')
}
const opensAt = (x: Near): L => (x.open ? l('مفتوح الآن', 'Open now') : x.opens ? l(`تفتح ${dayName(x.opens, NOW).ar} ${hourName(x.opens).ar}`, `Opens ${dayName(x.opens, NOW).en.toLowerCase()} at ${hourName(x.opens).en}`) : l('مغلق مؤقتًا', 'Closed for a while'))
const she = (x: L) => /ة$/.test(x.ar.replace(/^ال/, '').split(' ')[0])
/** One line: who gives it, when and where. */
export function lineOf(s: State, y: TxType, fac: string | undefined, now: number): L {
  const m = modeAt(y.id, 0), { post: who, at: home } = firstPost(y, fac, s.me), f = facOf(s, home)?.name, at = ELSEWHERE[y.id] ?? facOf(s, fac)?.name, from = f ? l(` من ${f.ar}`, ` from ${f.en}`) : l('', ''), n0 = Math.max(1, y.steps[0].days), days = n0 === 1 ? 'يوم عمل' : count(n0, 'day', true).ar, daysEn = n0 === 1 ? 'one working day' : count(n0, 'day').en, t = she(who) ? 'ت' : 'ي'
  if (m === 'remote' || m === 'phone') return waysOf(y.id)[1] || CALLS.includes(y.id) ? l(`${t}تصل بك ${who.ar}${from.ar} خلال ${days}. أول وقت: ${spanName(nextCalls(now, 1)[0], now).ar}.`, `${who.en}${from.en} calls you within ${daysEn}. First time: ${spanName(nextCalls(now, 1)[0], now).en}.`) : l(`${t}رد عليك ${who.ar}${from.ar} خلال ${days}. لا تذهب إلى أي مكان.`, `${who.en}${from.en} answers within ${daysEn}. You go nowhere.`)
  if (m === 'home') { const p = s.patients.find((x) => x.id === s.me); return l(`${t}صل إليك ${who.ar}${from.ar} في منزلك المسجل: ${p?.place.ar ?? ''}.`, `${who.en}${from.en} comes to your registered home: ${p?.place.en ?? ''}.`) }
  if (m === 'ward') return l(`${t}صل إليك ${who.ar} في قسمك، عند سريرك.`, `${who.en} comes to your ward, at your bed.`)
  const n = near(s, s.me, y, now).find((x) => x.fac.id === fac)
  return n && !ELSEWHERE[y.id] ? l(`في ${n.fac.name.ar}، ${n.km} كم. ${opensAt(n).ar}.`, `At ${n.fac.name.en}, ${n.km} km. ${opensAt(n).en}.`) : l(`في ${at?.ar ?? who.ar}. ${t}قدمها ${who.ar}.`, `At ${at?.en ?? who.en}. Given by ${who.en}.`)
}
/** A service page: what it is, who gives it, when and where, the first field, and one button. */
export function CitizenAsk({ type }: { type: string }) {
  const { s, d } = useApp(), y = typeOf(type), w = workOf(type), m = modeAt(type, 0), pick = m === 'place' && !placeless(y) && !ELSEWHERE[type], tele = type === 'tele'
  const [title, setTitle] = useState(''), [odd, setOdd] = useState(''), [fac, setFac] = useState(near(s, s.me, y, NOW)[0]?.fac.id ?? ''), [about, setAbout] = useState(''), [data, setData] = useState<Record<string, string>>({}), [at, setAt] = useState<number>(), [day, setDay] = useState<number>()
  const suit = suits(s, s.me, { svc: type }, NOW), fs = startFields(s, type), mine = s.tx.filter((x) => x.type === type && x.pid === s.me), live = mine.filter((x) => ['open', 'returned'].includes(x.status)), card = cardOf(type), f = facOf(s, fac)
  const days = daysFrom(NOW), free = (k: number) => (f ? slotsOf(s, f.id, kindAt(f), k, NOW).filter((x) => x.free) : []), first = pick && f ? days.flatMap(free)[0]?.at : undefined, slot = at ?? first
  const send = () => {
    d({ t: 'txStart', type, p: { title: title.trim() || y.name.ar, fac: pick || type === 'complaint' || tele ? fac || undefined : undefined, pid: s.me, ...(odd.trim() ? { unusual: odd.trim() } : {}), ...(about ? { about } : {}), ...(Object.keys(data).length ? { data } : {}) } })
    if (pick && f && slot) d({ t: 'apBook', type: kindAt(f), fac: f.id, at: slot, tx: '@' })
    setTitle('')
  }
  const form = <section className="card">{live.length ? null : <><Badge w={waysOf(type)} /><p><b><T x={lineOf(s, y, fac, NOW)} /></b></p></>}
    {card ? <><p className="small"><T ar="أحضر معك:" en="Bring with you:" /> <b>{card.needs.map((x, i) => <span key={x.what.en}>{i ? ' · ' : ''}<T x={x.what} /></span>)}</b></p>{card.fee === null ? null : <p className="small"><T ar="التكلفة:" en="Cost:" /> <b>{card.fee ? <T x={count(card.fee, 'pound')} /> : <T ar="دون رسوم" en="Free" />}</b></p>}</> : null}
    {tele ? <div className="row"><Btn kind="sm" ar="طبيب الأسرة" en="Family doctor" pressed={!!f && kindOfType(f.type) !== 'hospital'} go={() => setFac(near(s, s.me, y, NOW).find((x) => kindOfType(x.fac.type) !== 'hospital')?.fac.id ?? fac)} /><Btn kind="sm" ar="استشاري في المستشفى" en="Hospital consultant" pressed={!!f && kindOfType(f.type) === 'hospital'} go={() => setFac(near(s, s.me, y, NOW).find((x) => kindOfType(x.fac.type) === 'hospital')?.fac.id ?? fac)} /></div> : null}
    <Fields fs={fs} data={data} set={setData} around={aroundOf(s, s.me, NOW)} why={odd} setWhy={suit.v === 'ask' ? undefined : setOdd} />
    {w?.first.length ? <div><Btn kind="sm" ar="املأ بمثال" en="Fill with an example" go={() => setData({ ...data, ...tryData(w.first, NOW, kgOf(s, s.me)) })} /></div> : null}
    <label className="field"><T ar="اكتب ما تحتاجه (اختياري)" en="What you need (optional)" /><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
    {suit.v !== 'ok' ? <div className="card yellow"><b><T x={suit.why!} /></b>{suit.v === 'ask' ? <label className="field"><T ar="السبب" en="Reason" /><input value={odd} onChange={(e) => setOdd(e.target.value)} /></label> : null}</div> : null}
    {type === 'complaint' ? <ComplaintPick fac={fac} about={about} set={(a, b) => { setFac(a); setAbout(b) }} /> : null}
    {pick ? <>{slot ? <p data-film="when"><Icon n="dates" size={18} /> <b><T x={timeName(slot, NOW)} /></b></p> : null}<details><summary className="small"><b><T ar="غيّر الوقت" en="Change the time" /></b></summary><div className="row">{days.map((k) => <Btn key={k} kind="sm" x={dayName(k, NOW)} pressed={(day ?? days[0]) === k} go={() => setDay(k)} />)}</div><div className="row">{free(day ?? days[0]).map((x) => <Btn key={x.at} kind="sm" x={hourName(x.at)} pressed={slot === x.at} go={() => setAt(x.at)} />)}</div></details></> : null}
    <button type="button" className="btn fill" data-film="send" onClick={send}><T x={verbOf(type)} /></button>
    {pick ? <details><summary className="small"><b><T ar="اختر مكانًا آخر" en="Choose another place" /></b></summary><NearPick type={y} v={fac} set={(id) => { setFac(id); setAt(undefined) }} /></details> : null}</section>
  if (isUrgent(type)) return <Urgent type={type} />
  return <>{live.map((x) => <NextCard key={x.id} x={x} />)}{live.length ? <details className="card"><summary><b><T ar="طلب جديد" en="New request" /></b></summary>{form}</details> : form}
    {mine.length > live.length ? <details className="card"><summary><b><T ar="طلبات سابقة" en="Earlier requests" /></b> <span className="muted small">(<N>{mine.length - live.length}</N>)</span></summary>{mine.filter((x) => !live.includes(x)).map((x) => <NextCard key={x.id} x={x} />)}</details> : null}</>
}
