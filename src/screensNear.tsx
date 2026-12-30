import { useState } from 'react'
import { typeOf } from './catalog'
import { relatives, WHOM, type Whom } from './family'
import type { TxType } from './flow'
import { dayName, hourName } from './next'
import { Icon } from './Icon'
import { awayOf, FIND, near, STAYS, WHY, type AwayWhy, type Near } from './near'
import { count } from './count'
import { DISTRICTS, districtName, facOf, govName, govOfDistrict, SAMPLE_GOVS, typeName } from './places'
import { l } from './rules'
import { CitizenCard } from './screensCard'
import { NextCard } from './screensNext'
import { Pick } from './screensHospital'
import { PlacePick } from './screensPlace'
import { Btn, day, N, NOW, Pill, T, useApp, useT } from './ui'

const DAY = 86_400_000
/** At the registered address, or somewhere else for a while. The registered unit does not change. */
export function WhereNow() {
  const { s, d } = useApp(), x = awayOf(s, NOW), home = facOf(s, s.patients.find((p) => p.id === s.me)?.fac), [edit, setEdit] = useState(false), [gov, setGov] = useState(x ? govOfDistrict(x.district) : 'dmb'), [district, setDistrict] = useState(x?.district ?? 'b2'), [why, setWhy] = useState<AwayWhy>(x?.why ?? 'holiday'), [stay, setStay] = useState('14')
  return <section className="card"><h2><Icon n="pin" size={22} /> <T ar="أين أنت الآن؟" en="Where are you now?" /></h2>
    <div className="row"><Btn kind="sm" ar="في عنواني المسجل" en="At my registered address" pressed={!x && !edit} go={() => { setEdit(false); if (x) d({ t: 'away', to: null }) }} /><Btn kind="sm" ar="في مكان آخر" en="Somewhere else" pressed={!!x || edit} go={() => setEdit(true)} /></div>
    {home ? <p className="small"><T ar="الملف مسجل في:" en="Registered at:" /> <b><T x={home.name} /></b></p> : null}
    {x && !edit ? <p><b><T x={govName(govOfDistrict(x.district))} /> · <T x={districtName(x.district)} /></b><br /><span className="small"><T x={WHY[x.why]} /> · <T ar="حتى" en="Until" /> <N>{day(x.until)}</N></span></p> : null}
    {edit ? <><div className="grid wide">
      <Pick x={l('{governorate}', '{Governorate}')} v={gov} set={(g) => { setGov(g); setDistrict(DISTRICTS.find((y) => y.gov === g)!.id) }} opts={SAMPLE_GOVS.map((g) => [g.id, g.name])} />
      <Pick x={l('المنطقة', 'Area')} v={district} set={setDistrict} opts={DISTRICTS.filter((y) => y.gov === gov).map((y) => [y.id, y.name])} />
      <Pick x={l('السبب', 'Reason')} v={why} set={(v) => setWhy(v as AwayWhy)} opts={(Object.keys(WHY) as AwayWhy[]).map((k) => [k, WHY[k]])} />
      <Pick x={l('مدة الإقامة', 'Length of stay')} v={stay} set={setStay} opts={STAYS.map((n) => [String(n), count(n, 'day')])} /></div>
      {stay === '90' ? <p className="small"><T ar="للإقامة الأطول، اطلب نقل ملفك من الوحدة الأقرب." en="For a longer stay, ask the nearest unit to move your registration." /></p> : null}
      <div className="row"><Btn kind="sm fill" ar="احفظ مكاني" en="Save my place" go={() => { d({ t: 'away', to: { district, why, until: NOW + +stay * DAY } }); setEdit(false) }} /><Btn kind="sm" ar="إلغاء" en="Cancel" go={() => setEdit(false)} /></div></> : null}
  </section>
}
function Place({ x, on, go }: { x: Near; on: boolean; go: () => void }) {
  const { s } = useApp()
  return <button type="button" className={`card pick near ${on ? 'green' : ''}`} aria-pressed={on} onClick={go}><span className="row between"><b><T x={x.fac.name} /></b><b><T ar={`${x.km} كم`} en={`${x.km} km`} /></b></span>
    <span className="small muted"><T x={typeName(s, x.fac.type)} /> · <T x={districtName(x.fac.district)} /></span>
    <span className="row small"><Pill tone={x.open ? 'green' : 'gray'} x={x.open ? l('مفتوح الآن', 'Open now') : x.opens ? l(`تفتح ${dayName(x.opens, NOW).ar} ${hourName(x.opens).ar}`, `Opens ${dayName(x.opens, NOW).en.toLowerCase()} at ${hourName(x.opens).en}`) : l('مغلق مؤقتًا', 'Closed for a while')} /><T ar={`من ${x.hours[0]} صباحًا إلى ${x.hours[1] - 12} ${x.hours[1] < 16 ? 'ظهرًا' : 'مساءً'}`} en={`${x.hours[0]} am to ${x.hours[1] - 12} pm`} />{x.own ? <Pill x={l('وحدتك المسجلة', 'Your registered unit')} /> : null}</span></button>
}
/** The closest places that give a service. The full list stays one tap away. */
export function NearPick({ type, v, set }: { type: TxType; v: string; set: (id: string) => void }) {
  const { s } = useApp(), xs = near(s, s.me, type, NOW).slice(0, 3)
  return <div className="stack"><h3><T ar="أقرب الأماكن" en="Nearest places" /></h3>{xs.map((x) => <Place key={x.fac.id} x={x} on={v === x.fac.id} go={() => set(x.fac.id)} />)}
    {xs.length ? <p className="small muted"><T ar="المسافات والمواعيد أمثلة. العيادات مغلقة يوم {restday}." en="Distances and hours are examples. Clinics close on {restday}." /></p> : <p className="small"><T ar="لا يوجد مكان قريب يقدم الخدمة الآن" en="No nearby place gives this service now" /></p>}
    <details><summary className="small"><b><T ar="اختر مكانًا آخر" en="Choose another place" /></b></summary><PlacePick key={v} v={v} set={set} type={type} /></details></div>
}
/** "Where do I go?": the place, the service, and the closest facility, on one page. */
export function WhereToGo() {
  const { s, d } = useApp(), t = useT(), [at, setAt] = useState<number | null>(null), [fac, setFac] = useState(''), [sent, setSent] = useState(-1), last = sent >= 0 && s.tx.length > sent && !s.stop ? s.tx[0] : null, f = at === null ? null : FIND[at], p = s.patients.find((x) => x.id === s.me)!, type = f && typeOf(f.type), kids = relatives(s, s.user, 'child').some((x) => (s.patients.find((y) => y.id === x.pid)?.age ?? 99) < 18), adult = !!f?.child && p.age >= 18
  const first = (i: number) => near(s, s.me, typeOf(FIND[i].type), NOW)[0]?.fac.id ?? '', who = (['self', 'child', 'spouse', 'parent'] as Whom[]).filter((k) => k === 'self' || relatives(s, s.user, k as 'child').length)
  return <><WhereNow />
    {last && at === null ? <section className="card green" role="status" data-focus><h2><Icon n="yes" size={22} /> <T ar="وصل طلبك إلى المنشأة" en="The facility has your request" /></h2><p><b><T x={typeOf(last.type).name} /></b> · <T x={facOf(s, last.fac)!.name} /></p><NextCard x={last} /><div><Btn kind="sm" ar="تابع طلباتي" en="Follow my requests" go={() => d({ t: 'me', tab: 'home' })} /></div></section> : null}
    <section className="card"><h2><T ar="ماذا تحتاج؟" en="What do you need?" /></h2>
      {who.length > 1 ? <div className="row">{who.map((k) => <Btn key={k} kind="sm" x={WHOM[k].name} pressed={(s.whom ?? 'self') === k} go={() => d({ t: 'whom', whom: k })} />)}</div> : null}
      <div className="row">{FIND.map((x, i) => x.type === 'pregnancy' && !p.pregnant ? null : <Btn key={x.type} kind="sm" x={x.name} pressed={at === i} go={() => { setAt(i); setFac(first(i)) }} />)}</div>
      <div className="row"><Btn kind="sm" ar="كل الخدمات" en="All services" go={() => d({ t: 'me', tab: 'services' })} /></div></section>
    {f && type ? adult ? <div className="card yellow"><p>{kids ? <T ar="اختر ابنك أو ابنتك أولًا." en="Choose your child first." /> : <T ar="لا يوجد طفل في ملف أسرتك. أضِفه من الوحدة." en="No child is on your family file. Your unit can add one." />}</p></div>
      : <section className="card" data-focus><h2><T x={f.name} /></h2><CitizenCard id={type.id} /><NearPick key={`${at}${s.away[s.user]?.district ?? ''}`} type={type} v={fac} set={setFac} />{fac ? <Btn kind="fill" x={l(`احجز في ${facOf(s, fac)!.name.ar}`, `Book at ${facOf(s, fac)!.name.en}`)} go={() => { d({ t: 'txStart', type: f.type, p: { title: t(f.name), pid: s.me, fac } }); setAt(null); setSent(s.tx.length) }} /> : null}</section> : null}
  </>
}
