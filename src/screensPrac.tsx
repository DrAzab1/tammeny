import { useState } from 'react'
import { capNow } from './accounts'
import { DAY } from './kit'
import { dueSoon, handed, leftDays, LIC, licence, mayWork, needsPoints, pointsDue, pointsOf, pracName, pracOfAcct, pracsFor, rotaOf, worksAt, type Prac } from './practice'
import { parse, placeName } from './people'
import { PRAC_RULES } from './profile/main/practice'
import { l } from './rules'
import { StopCard, Tabs } from './screensHospital'
import { found } from './search'
import { Btn, day, N, NOW, Pill, T, useApp } from './ui'

const Lic = ({ p }: { p: Prac }) => { const x = licence(p, NOW); return <Pill tone={LIC[x][0]} x={LIC[x][1]} /> }
type Tab = 'list' | 'rota' | 'soon' | 'rules'
export function Pracs() {
  const { s, d } = useApp(), c = capNow(s), all = pracsFor(s, c), me = c ? pracOfAcct(s, c.id) : undefined, [tab, setTab] = useState<Tab>('list'), [q, setQ] = useState(''), at = all.find((p) => p.id === s.pracAt) ?? (all.length === 1 ? all[0] : undefined), place = c && /^[fp]:/.test(c.place) && ['hhead', 'hdep', 'uhead', 'matron', 'pvmgr', 'owner'].includes(parse(c.id).post.id) ? c.place.slice(2) : null, soon = dueSoon(s, c, NOW)
  if (at) return <One p={at} back={all.length > 1} mine={at === me} />
  if (!all.length) return <p className="card muted"><T ar="لا يوجد ملف ممارس لحسابك." en="Your account has no practitioner file." /></p>
  return <div className="stack"><StopCard /><Tabs<Tab> at={tab} go={setTab} xs={[['list', l('الممارسون', 'Practitioners')], ...(place ? [['rota', l('النوبات', 'Shifts')] as [Tab, ReturnType<typeof l>]] : []), ['soon', l('ينتهي قريبًا', 'Ends soon'), soon.length], ['rules', l('القواعد', 'Rules')]]} />
    {tab === 'rota' && place ? <Shifts place={place} /> : tab === 'rules' ? <div className="card">{PRAC_RULES.map((x) => <div key={x.name.en} className="line small"><T x={x.name} /><span className="muted"><T x={x.src} /></span></div>)}</div> : <>
      {tab === 'list' ? <label className="field"><T ar="ابحث بالاسم أو الرقم أو التخصص" en="Search by name, number or specialty" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label> : null}
      <div className="card">{(tab === 'soon' ? soon : all.filter((p) => found(q, pracName(p), p.spec, l(p.id, p.id)))).map((p) => <button type="button" key={p.id} className="node-btn" onClick={() => d({ t: 'prac', id: p.id })}><span><b><T x={pracName(p)} /></b><br /><span className="small muted"><T x={p.spec} />{tab === 'soon' && p.until ? <> · <N>{day(p.until)}</N></> : null}</span></span><Lic p={p} /></button>)}</div></>}
  </div>
}
function Shifts({ place }: { place: string }) {
  const { s, d } = useApp(), xs = rotaOf(s, place), staff = s.pracs.filter((p) => p.works.includes(place)), [who, setWho] = useState(staff[0]?.id ?? ''), [n, setN] = useState(5), [why, setWhy] = useState(''), base = new Date(NOW).setHours(0, 0, 0, 0)
  return <><div className="card"><h3><T ar="نوبات الأسبوع" en="This week’s shifts" /></h3>{xs.length ? xs.map(({ x, p, on, cover }) => <div key={x.id} className="line small"><span><N>{day(x.day)}</N> · <b><T x={on ? pracName(p) : cover ? pracName(cover) : l('شاغرة', 'Vacant')} /></b>{on ? null : <><br /><span className="muted"><T ar="بدلًا من" en="Instead of" /> <T x={pracName(p)} /></span></>}</span>{x.why ? <Pill tone="yellow" x={l('طوارئ', 'Emergency')} /> : on ? null : <Lic p={p} />}</div>) : <p className="small muted"><T ar="لا نوبات مسجلة." en="No shifts recorded." /></p>}</div>
    <div className="card"><h3><T ar="أضف نوبة" en="Add a shift" /></h3><label className="field"><T ar="الممارس" en="Practitioner" /><select value={who} onChange={(e) => setWho(e.target.value)}>{staff.map((p) => <option key={p.id} value={p.id}>{pracName(p)[s.lang === 'en' ? 'en' : 'ar']}</option>)}</select></label><label className="field"><T ar="اليوم" en="Day" /><select value={n} onChange={(e) => setN(+e.target.value)}>{[1, 2, 3, 4, 5, 6, 7].map((k) => <option key={k} value={k}>{day(base + k * DAY)}</option>)}</select></label><label className="field"><T ar="سبب الطوارئ، إن وُجد" en="Emergency reason, if any" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="fill" ar="أضف" en="Add" go={() => d({ t: 'rotaSet', prac: who, place, day: base + n * DAY, why })} /></div></>
}
function One({ p, back, mine }: { p: Prac; back: boolean; mine: boolean }) {
  const { s, d } = useApp(), c = capNow(s), pts = pointsOf(p, NOW), st = licence(p, NOW), [why, setWhy] = useState(''), train = c?.place === 'b:council' || c?.place === 'b:synd', gone = handed(s, p, NOW)
  return <div className="stack">{back ? <div className="row"><Btn kind="sm" ar="كل الممارسين" en="All practitioners" go={() => d({ t: 'prac', id: null })} /></div> : null}<StopCard />
    <div className="card" data-focus><h2><T x={pracName(p)} /></h2><p className="small muted"><T x={p.spec} /> · <N>{p.id}</N></p><p><Lic p={p} />{p.until ? <span className="small"> <T ar="حتى" en="until" /> <N>{day(p.until)}</N>{st === 'soon' ? <> · <T x={l(`باقي ${leftDays(p, NOW)} يومًا`, `${leftDays(p, NOW)} days left`)} /></> : null}</span> : null}</p>
      {mine && !mayWork(p, NOW) ? <><label className="field"><T ar="سبب العمل في حالة طوارئ" en="Reason for working in an emergency" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn kind="sm" ar="سجّل السبب" en="Record the reason" go={() => d({ t: 'pracWhy', why })} /></> : null}
      {mine ? <Btn kind="sm fill" ar="اطلب التجديد" en="Ask for renewal" go={() => { d({ t: 'txStart', type: 'renewprac', p: { title: `تجديد القيد ${p.id}` } }); d({ t: 'hub', tab: 'mine', sel: null }); d({ t: 'nav', to: 'hub' }) }} /> : null}</div>
    <div className="card"><div className="line small"><T ar="السجل المركزي" en="Central register" /><N>{p.reg ? day(p.reg) : '—'}</N></div><div className="line small"><T ar="جدول النقابة" en="Syndicate roll" /><N>{p.roll ? day(p.roll) : '—'}</N></div>{p.reg !== p.roll ? <p className="small"><Pill tone="red" x={l('السجلان مختلفان', 'The two registers differ')} /></p> : null}<div className="line small"><T ar="اختبار المجلس" en="Council exam" /><T x={p.exam ? l('اجتازه', 'Passed') : l('لا نتيجة', 'No result')} /></div><div className="line small"><T ar="شهادة الصندوق" en="Fund certificate" /><N>{p.fund ? day(p.fund) : '—'}</N></div>
      {needsPoints(p) ? <><div className="line small"><T ar="نقاط التطوير" en="Development points" /><N>{`${pts} / ${pointsDue(NOW)}`}</N></div><progress max={pointsDue(NOW)} value={Math.min(pts, pointsDue(NOW))} aria-label="points" /></> : null}</div>
    {train ? null : <div className="card"><h3><T ar="أماكن العمل" en="Places of work" /></h3>{worksAt(s, p).map((x) => <p key={x.en} className="small"><T x={x} /></p>)}</div>}
    {gone.length && !train ? <div className="card yellow"><h3><T ar="مرضاه الآن" en="Patients now" /></h3>{gone.map((x) => <p key={x.place} className="small"><T x={placeName(x.place)} /> · <T x={x.to ? l(`انتقلوا إلى ${pracName(x.to).ar}`, `Moved to ${pracName(x.to).en}`) : l('ينتظرون تكليف زميل', 'Waiting for a colleague')} /></p>)}</div> : null}
  </div>
}
/** For everybody: is this practitioner licensed? A suspension shows its state only, never its reason. */
export function FindPrac() {
  const { s } = useApp(), [q, setQ] = useState(''), xs = q.trim().length > 1 ? s.pracs.filter((p) => found(q, pracName(p), p.spec)).slice(0, 8) : []
  return <div className="stack"><label className="field"><T ar="اسم الممارس أو تخصصه" en="Practitioner’s name or specialty" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>{xs.map((p) => <div key={p.id} className="card"><b><T x={pracName(p)} /></b><p className="small muted"><T x={p.spec} /></p><p><Pill tone={mayWork(p, NOW) ? 'green' : 'red'} x={mayWork(p, NOW) ? l('مرخص', 'Licensed') : l('غير مرخص حاليًا', 'Not licensed now')} />{mayWork(p, NOW) && p.until ? <span className="small"> <T ar="حتى" en="until" /> <N>{day(p.until)}</N></span> : null}</p></div>)}{q.trim().length > 1 && !xs.length ? <p className="small muted"><T ar="لا يوجد ممارس بهذا الاسم." en="No practitioner by that name." /></p> : null}</div>
}
