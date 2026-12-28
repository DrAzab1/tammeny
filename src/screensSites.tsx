import { useState } from 'react'
import { capNow, type Cap } from './accounts'
import { count } from './count'
import { accAt, codeOf, dealAt, dueBy, fundAt, isPriv, lastVisit, licAt, mgrAt, openViols, publicOf, regAt, schedule, siteOf, sitesOf, ST, violTx, type Mark, type Now, type OptKey, type Site, type SiteVisit, type Viol } from './facility'
import { holder, ROLES } from './flow'
import { DAY } from './kit'
import { found } from './search'
import { nameOfPerson, parse } from './people'
import { govName, SAMPLE_GOVS } from './places'
import { itemsFor, PERIODS } from './profile/main/facility'
import type { SiteKind } from './profile/sample/sites'
import { l, type L } from './rules'
import { StopCard, Tabs } from './screensHospital'
import { FindPrac } from './screensPrac'
import { FindPack } from './screensTrack'
import type { State } from './state'
import { Btn, day, N, NOW, Pill, T, useApp, useT } from './ui'

export const KINDS: Record<SiteKind, L> = { clinic: l('عيادة خاصة', 'Private clinic'), special: l('عيادة تخصصية', 'Specialised clinic'), center: l('مركز تخصصي', 'Specialised centre'), hospital: l('مستشفى خاص', 'Private hospital'), rest: l('دار نقاهة', 'Recovery home'), lab: l('معمل تحاليل', 'Laboratory'), rad: l('مركز أشعة', 'Imaging centre'), pharmacy: l('صيدلية', 'Pharmacy') }
const kindOf = (x: Site): L => (x.kind ? KINDS[x.kind] : l('منشأة حكومية', 'Public facility'))
const none = <p className="small muted"><T ar="لا يوجد." en="None." /></p>
/** The facilities one account sees: its own place, its own field, or its own area. */
export function inView(s: State, c: Cap | null, x: Site): boolean {
  if (!c) return false
  const [k, id] = c.place.split(':')
  if (k === 'p' || k === 'f') return x.id === id
  if (k === 'gov') return x.gov === id
  if (k === 'ds') return s.facs.some((f) => f.id === x.id && f.district === id)
  if (k !== 'b') return true
  return id === 'acc' || id === 'synd' || id === 'liab' ? true : id === 'uhia' ? dealAt(s, x.id, NOW).st !== 'none' : id === 'drug' ? x.kind === 'pharmacy' : x.body === id
}
const Tag = ({ n, x }: { n: L; x: Now }) => <div className="card"><T x={n} /><p><Pill tone={ST[x.st][0]} x={ST[x.st][1]} /></p>{x.ev ? <p className="small muted">{x.ev.no ? <><N>{x.ev.no}</N> · </> : null}<T ar="من" en="From" /> <N>{day(x.ev.ts)}</N>{x.ev.to ? <> · <T ar="حتى" en="until" /> <N>{day(x.ev.to)}</N></> : null}</p> : null}</div>

type Tab = 'list' | 'plan' | 'rules'
export function Sites() {
  const { s, d } = useApp(), c = capNow(s), all = sitesOf(s).filter((x) => inView(s, c, x)), at = s.siteAt ? all.find((x) => x.id === s.siteAt) : all.length === 1 ? all[0] : undefined, [tab, setTab] = useState<Tab>('list'), [q, setQ] = useState(''), [only, setOnly] = useState<'' | 'end' | 'viol' | 'late'>(''), field = c && ['inspector', 'pcare'].includes(parse(c.id).post.id), lead = c?.kind === 'minister'
  if (at) return <One key={at.id} x={at} back={all.length > 1} />
  const late = new Set(schedule(s, null, NOW).filter((x) => x.due < NOW).map((x) => x.id)), st = (x: (typeof all)[number]) => (isPriv(x.id) ? licAt(s, x.id, NOW) : accAt(s, x.id, NOW)), ends = (x: (typeof all)[number]) => { const y = st(x); return y.st === 'expired' || y.st === 'stopped' || ('ev' in y && !!y.ev?.to && y.ev.to < NOW + 90 * DAY) }, is = (x: (typeof all)[number]) => !only || (only === 'viol' ? openViols(s, x.id).length > 0 : only === 'late' ? late.has(x.id) : ends(x))
  const xs = all.filter((x) => is(x) && found(q, x.name, kindOf(x), govName(x.gov)))
  return <div className="stack"><StopCard />
    {field || lead ? <Tabs<Tab> at={tab} go={setTab} xs={[['list', l('المنشآت', 'Facilities')], ['plan', l('جدول المرور', 'Visit plan')], ['rules', l('المدد والإعدادات', 'Periods and settings')]]} /> : null}
    {tab === 'plan' ? <Plan gov={c?.place.startsWith('gov:') ? c.place.slice(4) : null} may={!!field} /> : tab === 'rules' ? <Rules may={lead} /> : <>
      <label className="field"><T ar="ابحث باسم المنشأة أو نوعها" en="Search by name or kind" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="row">{([['', l('الكل', 'All')], ['end', l('ينتهي أو انتهى', 'Ending or ended')], ['viol', l('مخالف', 'With a violation')], ['late', l('لم يُزر في موعده', 'Visit overdue')]] as ['' | 'end' | 'viol' | 'late', L][]).map(([k, n]) => <Btn key={k} kind="sm" x={n} pressed={only === k} go={() => setOnly(k)} />)}</div>
      <div className="card">{xs.length ? xs.map((x) => <button type="button" key={x.id} className="node-btn" onClick={() => d({ t: 'site', id: x.id })}><span><b><T x={x.name} /></b><br /><span className="small muted"><T x={kindOf(x)} /> · <T x={govName(x.gov)} /></span></span><span className="row">{openViols(s, x.id).length ? <Pill tone="red" x={l('مخالفة', 'Violation')} /> : null}<Pill tone={ST[isPriv(x.id) ? licAt(s, x.id, NOW).st : accAt(s, x.id, NOW).st][0]} x={isPriv(x.id) ? l(`الترخيص: ${ST[licAt(s, x.id, NOW).st][1].ar}`, `Licence: ${ST[licAt(s, x.id, NOW).st][1].en}`) : l(`الاعتماد: ${ST[accAt(s, x.id, NOW).st][1].ar}`, `Accreditation: ${ST[accAt(s, x.id, NOW).st][1].en}`)} /></span></button>) : none}</div></>}
  </div>
}
function Plan({ gov, may }: { gov: string | null; may: boolean }) {
  const { s, d } = useApp(), xs = schedule(s, gov, NOW)
  return <div className="card"><h3><T ar="الأولوية حسب الخطورة" en="Ordered by risk" /></h3><p className="small muted"><T ar="المخالفات المفتوحة، ثم مدة آخر زيارة، ثم نوع المنشأة" en="Open violations, then time since the last visit, then kind" /></p>
    {xs.map((x) => <div key={x.id} className="line small"><span><b><T x={siteOf(s, x.id)!.name} /></b><br /><span className="muted"><T ar="آخر موعد" en="Latest date" /> <N>{day(x.due)}</N>{x.at ? <> · <T ar="محدد في" en="planned for" /> <N>{day(x.at)}</N></> : null}</span></span><span className="row">{x.due < NOW ? <Pill tone="red" x={l('فات الموعد', 'Overdue')} /> : null}{may ? <Btn kind="sm" ar="غدًا" en="Tomorrow" go={() => d({ t: 'visitPlan', site: x.id, at: NOW + DAY })} /> : null}</span></div>)}</div>
}
const OPTS: [OptKey, L][] = [['renew', l('المخالفة المفتوحة توقف التجديد', 'An open violation stops the renewal')], ['tele', l('الاستشارة عن بعد متاحة', 'Remote consultation is open')], ['deliver', l('توصيل الدواء متاح', 'Home delivery is open')]]
function Rules({ may }: { may: boolean }) {
  const { s, d } = useApp()
  return <><div className="card"><h3><T ar="المدد" en="Periods" /></h3>{PERIODS.map((x) => <div key={x.name.en} className="line small"><span><T x={x.name} />{x.days ? <> · <T x={count(x.days, 'day')} /></> : null}</span><span className="muted"><T x={x.src} /></span></div>)}</div>
    <div className="card"><h3><T ar="إعدادات صاحب القرار" en="Decision maker’s settings" /></h3>{OPTS.map(([k, n]) => <div key={k} className="line small"><T x={n} /><span className="row"><Pill tone={s.siteOpts[k] ? 'green' : 'gray'} x={s.siteOpts[k] ? l('مفتوح', 'Open') : l('مغلق', 'Closed')} />{may ? <Btn kind="sm" ar={s.siteOpts[k] ? 'أغلق' : 'افتح'} en={s.siteOpts[k] ? 'Close' : 'Open'} go={() => d({ t: 'siteOpt', k, on: !s.siteOpts[k] })} /> : null}</span></div>)}</div></>
}

type View = 'state' | 'visit' | 'viols' | 'past'
function One({ x, back }: { x: Site; back: boolean }) {
  const { s, d } = useApp(), c = capNow(s), v = lastVisit(s, x.id), acc = accAt(s, x.id, NOW), due = dueBy(s, x.id), viols = s.viols.filter((y) => y.site === x.id), [tab, setTab] = useState<View>('state'), [form, setForm] = useState(false), may = !!c && ['inspector', 'pcare'].includes(parse(c.id).post.id) && isPriv(x.id), mgr = mgrAt(s, x.id, NOW)
  if (form) return <Inspect x={x} done={() => setForm(false)} />
  const ev = s.siteEvs.filter((e) => e.site === x.id).sort((a, b) => b.ts - a.ts)
  return <div className="stack">{back ? <div className="row"><Btn kind="sm" ar="كل المنشآت" en="All facilities" go={() => d({ t: 'site', id: null })} /></div> : null}
    <div className="card" data-focus><h2><T x={x.name} /></h2><p className="small muted"><T x={kindOf(x)} /> · <T x={govName(x.gov)} />{x.beds ? <> · <T x={l(`${x.beds} سريرًا`, `${x.beds} beds`)} /></> : null}</p>{may ? <Btn kind="fill" ar="سجّل مرورًا" en="Record a visit" go={() => setForm(true)} /> : null}</div><StopCard />
    <Tabs<View> at={tab} go={setTab} xs={[['state', l('الحالة', 'Status')], ['visit', l('آخر مرور', 'Last visit')], ['viols', l('المخالفات', 'Violations'), openViols(s, x.id).length], ['past', l('السجل', 'History')]]} />
    {tab === 'state' ? <><div className="grid wide"><Tag n={l('الترخيص', 'Licence')} x={licAt(s, x.id, NOW)} /><Tag n={l('الاعتماد', 'Accreditation')} x={acc} /><Tag n={l('التسجيل للعمل بالنظام', 'Registration in the system')} x={regAt(s, x.id, NOW)} /><Tag n={l('التعاقد مع التأمين', 'Insurance contract')} x={dealAt(s, x.id, NOW)} />{isPriv(x.id) ? <Tag n={l('شهادة الصندوق', 'Fund certificate')} x={fundAt(s, x.id, NOW)} /> : null}
        <div className="card"><T ar="آخر مرور" en="Last visit" /><p><b><N>{v ? day(v.ts) : '—'}</N></b></p>{due && isPriv(x.id) ? <p className="small muted"><T ar="القادم قبل" en="Next before" /> <N>{day(due)}</N></p> : null}</div></div>
      {dealAt(s, x.id, NOW).st === 'valid' && !['valid', 'prelim'].includes(acc.st) ? <div className="card yellow"><b><T ar="انتهى الاعتماد والتعاقد قائم" en="Accreditation expired while the contract stands" /></b><p className="small"><T ar="علاج المرضى الموجودين يستمر، ولا مرضى جدد حتى التجديد." en="Current patients continue. No new patients until renewal." /></p></div> : null}
      {mgr?.ref ? <p className="small"><T ar="المدير المسئول مسجل منذ" en="Responsible manager recorded since" /> <N>{day(mgr.ts)}</N></p> : null}</>
    : tab === 'visit' ? (v ? <Report v={v} x={x} /> : none)
    : tab === 'viols' ? (viols.length ? viols.map((y) => <ViolCard key={y.id} v={y} may={may} own={c?.place === `p:${x.id}`} />) : none)
    : <div className="card">{ev.map((e) => <div key={e.id} className="line small"><span><b><T x={WHAT[e.k]} /></b>{e.note ? <> · <T x={e.note} /></> : null}<br /><span className="muted"><N>{day(e.ts)}</N>{e.to ? <> · <T ar="حتى" en="until" /> <N>{day(e.to)}</N></> : null}</span></span><N>{e.k === 'acc' ? codeOf(e) : e.no ?? ''}</N></div>)}</div>}
  </div>
}
const WHAT = { lic: l('ترخيص', 'Licence'), licStop: l('وقف الترخيص', 'Licence suspended'), licEnd: l('إلغاء الترخيص', 'Licence cancelled'), service: l('تعديل الترخيص', 'Licence amended'), mgr: l('المدير المسئول', 'Responsible manager'), price: l('الأسعار', 'Prices'), fund: l('شهادة الصندوق', 'Fund certificate'), reg: l('تسجيل', 'Registration'), acc: l('اعتماد', 'Accreditation'), accStop: l('وقف الاعتماد', 'Accreditation suspended'), deal: l('تعاقد', 'Contract'), dealEnd: l('إنهاء التعاقد', 'Contract ended') }
const Report = ({ v, x }: { v: SiteVisit; x: Site }) => <div className="card"><h3><T ar="تقرير المرور" en="Visit report" /></h3><p className="small muted"><N>{day(v.ts)}</N> · <T x={nameOfPerson(v.by)} /> · {v.sign ? <T ar="وقّعه مدير المنشأة" en="Signed by the facility manager" /> : <T ar="لم يوقّعه المدير" en="Not signed by the manager" />}{v.sent ? null : <> · <Pill tone="yellow" x={l('ينتظر الإنترنت', 'Waiting for the network')} /></>}</p>{v.marks.map((m) => <div key={m.item} className="line small"><T x={itemsFor(x.kind).find((i) => i.id === m.item)?.name ?? l(m.item, m.item)} /><span className="row"><Pill tone={m.ok ? 'green' : 'red'} x={m.ok ? l('مطابق', 'Met') : l('غير مطابق', 'Not met')} />{m.proof ? <span className="muted"><T ar="بدليل" en="Evidence" /></span> : null}</span></div>)}</div>
function ViolCard({ v, may, own }: { v: Viol; may: boolean; own: boolean }) {
  const { s, d } = useApp(), [proof, setProof] = useState(''), t = violTx(s, v), h = t && holder(t), x = siteOf(s, v.site)
  return <div className="card"><h3><T x={itemsFor(x?.kind).find((i) => i.id === v.item)!.name} /></h3><p className="small"><Pill tone={v.end ? 'green' : 'red'} x={v.end ? l('أُغلقت', 'Closed') : l('مفتوحة', 'Open')} /> <N>{day(v.ts)}</N>{!v.end && t && h ? <> · <T ar="الآن لدى:" en="Now with:" /> <T x={ROLES[h]} /> · <T ar="المهلة حتى" en="Deadline" /> <N>{day(t.due)}</N></> : null}</p>
    {!v.told && !v.end ? may ? <><label className="field"><T ar="إثبات التبليغ (رقم الخطاب أو اسم المستلم)" en="Proof of notice (letter number or receiver)" /><input value={proof} onChange={(e) => setProof(e.target.value)} /></label><Btn kind="sm fill" ar="سجّل التبليغ" en="Record the notice" go={() => d({ t: 'violTold', id: v.id, proof })} /></> : <p className="small muted"><T ar="لا تبدأ المهلة قبل إثبات التبليغ" en="The deadline starts after proof of notice" /></p> : null}
    {t && h && (own || may) ? <Btn kind="sm" ar="افتح المعاملة" en="Open the request" go={() => { d({ t: 'hub', tab: 'mine', sel: t.id }); d({ t: 'nav', to: 'hub' }) }} /> : null}
    {may && v.end && !v.pub ? <Btn kind="sm" ar="انشرها للناس" en="Publish it" go={() => d({ t: 'violPub', id: v.id })} /> : null}</div>
}
/** The visit on the phone. It works with no network: the report waits on the device. */
function Inspect({ x, done }: { x: Site; done: () => void }) {
  const { s, d } = useApp(), t = useT(), items = itemsFor(x.kind), [marks, setMarks] = useState<Record<string, Mark>>({}), [sign, setSign] = useState(''), [coi, setCoi] = useState<'none' | 'conflict'>(), set = (id: string, p: Partial<Mark>) => setMarks((m) => ({ ...m, [id]: { ...{ item: id, ok: true }, ...m[id], ...p } })), ready = items.filter((i) => marks[i.id]?.proof).length, n = s.siteVisits.length
  const [sent, setSent] = useState(n)
  if (n > sent) { setSent(n); done() }
  return <div className="stack"><div className="row"><Btn kind="sm" ar="رجوع إلى المنشأة" en="Back to the facility" go={done} /></div><StopCard />
    <div className="card"><h2><T x={x.name} /></h2><p className="small muted"><T x={govName(x.gov)} /> · <N>{new Date(NOW).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</N></p><div className="row"><Pill tone={s.sim.online ? 'green' : 'yellow'} x={s.sim.online ? l('متصل', 'Online') : l('دون إنترنت', 'Offline')} /><Btn kind="sm" ar={s.sim.online ? 'جرّب دون إنترنت' : 'أعد الاتصال'} en={s.sim.online ? 'Try it offline' : 'Go back online'} go={() => d({ t: 'sim', patch: { online: !s.sim.online } })} /></div></div>
    {items.map((i) => { const m = marks[i.id]; return <div key={i.id} className="card"><b><T x={i.name} /></b><div className="row"><Btn kind="sm" ar="مطابق" en="Met" pressed={m?.ok === true} go={() => set(i.id, { ok: true })} /><Btn kind="sm red" ar="غير مطابق" en="Not met" pressed={m?.ok === false} go={() => set(i.id, { ok: false })} /></div>
      {m ? <div className="row small"><label className="btn sm"><T ar="صورة" en="Photo" /><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) set(i.id, { proof: f.name }) }} /></label><Btn kind="sm" ar="صورة تجريبية" en="Sample photo" go={() => set(i.id, { proof: 'صورة توضيحية' })} />{m.proof ? <Pill tone="green" x={l('أُرفق الدليل', 'Evidence added')} /> : null}</div> : null}</div> })}
    <div className="card"><b className="small"><T ar="هل لك صلة بأي طرف؟" en="Any link to a party here?" /></b><div className="row"><Btn kind="sm" ar="لا يوجد تعارض مصالح" en="No conflict" pressed={coi === 'none'} go={() => setCoi('none')} /><Btn kind="sm" ar="لي صلة، أتنحّى" en="I have one, I step aside" pressed={coi === 'conflict'} go={() => setCoi('conflict')} /></div>
      <label className="field"><T ar="توقيع مدير المنشأة" en="Facility manager’s signature" /><input value={sign} placeholder={t(l('الاسم، أو اتركه فارغًا إن رفض', 'Name, or leave empty if refused'))} onChange={(e) => setSign(e.target.value)} /></label>
      <p className="small muted"><T ar={`اكتمل ${ready} من ${items.length}`} en={`${ready} of ${items.length} complete`} /></p>
      <Btn kind="fill full" ar="احفظ التقرير" en="Save the report" go={() => d({ t: 'siteVisit', site: x.id, marks: Object.values(marks), sign: sign || null, coi })} /></div></div>
}

/** For everybody, with no sign-in: is this place licensed and accredited? */
export function Find() {
  const [who, setWho] = useState<'site' | 'prac' | 'pack'>('site')
  return <div className="stack"><p className="small"><Pill tone="yellow" x={l('أسماء توضيحية ببيانات مختلقة', 'Sample names with invented data')} /></p><Tabs<'site' | 'prac' | 'pack'> at={who} go={setWho} xs={[['site', l('المكان', 'Place')], ['prac', l('الطبيب أو الممارس', 'Doctor or practitioner')], ['pack', l('عبوة الدواء', 'Medicine pack')]]} />{who === 'site' ? <FindSite /> : who === 'prac' ? <FindPrac /> : <FindPack />}</div>
}
export function FindSite() {
  const { s } = useApp(), [q, setQ] = useState(''), [at, setAt] = useState<string | null>(null), xs = sitesOf(s).filter((x) => found(q, x.name, kindOf(x), govName(x.gov))), x = at ? siteOf(s, at) : undefined, p = at ? publicOf(s, at, NOW) : null
  return <div className="stack">
    {x && p ? <><div className="row"><Btn kind="sm" ar="بحث جديد" en="New search" go={() => setAt(null)} /></div><div className="card" data-focus><h2><T x={x.name} /></h2><p className="small muted"><T x={kindOf(x)} /> · <T x={govName(x.gov)} /></p></div>
      <div className="grid wide"><Tag n={l('هل المكان مرخص؟', 'Is it licensed?')} x={p.lic} /><Tag n={l('هل هو معتمد؟', 'Is it accredited?')} x={p.acc} /><div className="card"><T ar="آخر مرور" en="Last visit" /><p><b><N>{p.visit ? day(p.visit) : '—'}</N></b></p></div></div>
      {p.viols.length ? <div className="card"><h3><T ar="مخالفات نهائية" en="Final violations" /></h3>{p.viols.map((v) => <div key={v.id} className="line small"><T x={itemsFor(x.kind).find((i) => i.id === v.item)!.name} /><Pill tone="green" x={l('أُزيلت', 'Fixed')} /></div>)}</div> : null}</>
    : <><label className="field"><T ar="اسم المنشأة أو نوعها" en="Facility name or kind" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label><div className="card">{SAMPLE_GOVS.map((g) => { const ys = xs.filter((y) => y.gov === g.id); return ys.length ? <div key={g.id}><h3><T x={g.name} /></h3>{ys.map((y) => <button type="button" key={y.id} className="node-btn" onClick={() => setAt(y.id)}><span><T x={y.name} /></span><span className="small muted"><T x={kindOf(y)} /></span></button>)}</div> : null })}{xs.length ? null : none}</div></>}
  </div>
}
