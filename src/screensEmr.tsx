import { bodyOf } from './fit'
import { useState, type ReactNode } from 'react'
import { kept } from './citizen'
import { isMine, nearMe } from './duty'
import { holder, stepName } from './flow'
import { SPECIALTIES } from './profile/main/work'
import { workOf as planOf } from './work'
import { capNow, colleague, face, fileNo } from './accounts'
import { groupOfAge, NOT_ADVICE, ORDER_SETS, TRIAGE } from './clinical'
import { count } from './count'
import { needsReason } from './dx'
import { clinOf, erNext, lookalikes, patientOf, sideOf, STEPS, unitLists, workOf, type Bed, type EmrTab, type EmrView, dangers } from './emr'
import { access, DEPTS, isOpenOrder, ITEMS, warnings, COVERAGE } from './hospital'
import { DAY } from './kit'
import { nameOfPerson, titleOf } from './people'
import { chartOf } from './platform'
import { l, type L } from './rules'
import { DxPick } from './screensCare2'
import { ConsLists, ConsNew, ConsOf, consCount, Mark } from './screensClinical'
import { TabBody } from './screensEmrTabs'
import { Glass, Hospital, StopCard, Tabs, Who } from './screensHospital'
import type { State } from './state'
import { Btn, clock, day, N, NOW, Pill, T, useApp, useT } from './ui'

/** A table on a computer. On a phone each row becomes a small block with its labels. */
export function Tbl({ head, rows }: { head: L[]; rows: { k: string; c: ReactNode[]; tone?: string }[] }) {
  const t = useT()
  return <table className="tbl"><thead><tr>{head.map((h, i) => <th key={i}><T x={h} /></th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.k} className={r.tone ?? ''}>{r.c.map((c, i) => <td key={i} data-l={t(head[i])}>{c}</td>)}</tr>)}</tbody></table>
}
const mins = (n: number): L => (n < 60 ? count(Math.max(1, n), 'minute') : n < 2880 ? count(Math.floor(n / 60), 'hour') : count(Math.floor(n / 1440), 'day'))
/** The place in words: the unit is a building, not a doctor. */
export const deptName = (k: string): L => (k === 'unit' ? l('الوحدة الصحية', 'Health unit') : DEPTS[k].name)
export const ago = (ts: number): L => mins(Math.max(0, Math.floor((NOW - ts) / 60_000)))
export const ageOf = (s: State, pid: string): L => { const p = patientOf(s, pid), b = clinOf(s, pid).prog.born; return pid.startsWith('u') ? l('السن غير معروف', 'Age unknown') : b ? (NOW - b < 60 * DAY ? count(Math.max(1, Math.round((NOW - b) / DAY)), 'day') : count(Math.round((NOW - b) / 2_627_000_000), 'month')) : count(p?.age ?? 0, 'year') }
/** Opens one patient. The entry is logged by the engine. */
export function Open({ pid, tab }: { pid: string; tab?: EmrTab }) { const { s, d } = useApp(), n = patientOf(s, pid)!.name; return <button type="button" className="link-btn" onClick={() => d({ t: 'emr', pid, tab })}><T x={n} /></button> }

/** Always on top of the record: who this is, and what could hurt them. */
export function PatientBar({ pid }: { pid: string }) {
  const { s, d } = useApp(), t = useT(), [real, setReal] = useState('p2'), p = patientOf(s, pid)!, c = chartOf(s, pid), k = clinOf(s, pid), same = lookalikes(s, pid), bed = s.beds.find((b) => b.pid === pid), known = s.patients.filter((x) => s.charts[x.id] && !x.id.startsWith('u')), g = groupOfAge(p)
  return <>
    <section className="pbar" data-focus>
      <span className="ph" aria-hidden="true">{pid.startsWith('u') ? '؟' : t(p.name).trim()[0]}</span>
      <div className="pmain"><h2 className="h1"><T x={p.name} /><Mark pid={pid} /></h2><p><T x={ageOf(s, pid)} /> · {p.sex === 'unknown' ? <T ar="النوع غير مؤكد" en="Sex not confirmed" /> : p.sex === 'f' ? <T ar="أنثى" en="Female" /> : <T ar="ذكر" en="Male" />} · <N>{fileNo(pid)}</N></p></div>
      <div className="pfacts">
        {c.allergies.length ? <Pill tone="danger" x={l(`حساسية: ${c.allergies.map((a) => a.name.ar).join('، ')}`, `Allergy: ${c.allergies.map((a) => a.name.en).join(', ')}`)} /> : <Pill tone="gray" x={pid.startsWith('u') ? l('الحساسية غير معروفة', 'Allergies unknown') : l('لا حساسية مسجلة', 'No recorded allergies')} />}
        {(() => { const x = dangers(s, pid); return <>{x.fall ? <Pill tone="yellow" x={l('خطر سقوط', 'Fall risk')} /> : null}{x.food ? <Pill tone="yellow" x={l('خطر تغذية', 'Nutrition risk')} /> : null}{x.high.length ? <Pill tone="danger" x={l(`دواء عالي الخطورة: ${x.high.map((y) => y.ar).join('، ')}`, `High-risk medicine: ${x.high.map((y) => y.en).join(', ')}`)} /> : null}<span><T ar="كرياتينين" en="Creatinine" /> <b><N>{x.cr}</N></b></span></> })()}
        {k.iso ? <Pill tone="danger" x={l(`عزل: ${k.iso.ar}`, `Isolation: ${k.iso.en}`)} /> : null}{p.pregnant ? <Pill tone="yellow" x={k.prog.week ? l(`حامل، أسبوع ${k.prog.week.n}`, `Pregnant, week ${k.prog.week.n}`) : l('حامل', 'Pregnant')} /> : null}
        <span><T ar="الفصيلة" en="Blood" /> <b><N>{c.blood}</N></b></span><span><T ar="الوزن" en="Weight" /> <b>{k.weight ? <N>{k.weight} kg</N> : '—'}</b></span>
        <span><b><T x={c.at ? deptName(c.at) : l('ليس في زيارة', 'No open visit')} /></b>{bed ? <> · <T ar={`سرير ${bed.n}`} en={`Bed ${bed.n}`} /></> : null}</span>{k.dr ? <span><T x={nameOfPerson(k.dr)} /></span> : null}
        {c.problems.slice(0, g === 'adult' ? 3 : 2).map((x) => <span key={x.en} className="muted"><T x={x} /></span>)}
      </div>
    </section>
    {same.length ? <div className="card yellow"><b><T ar="انتبه: يوجد مريض باسم مشابه" en="Take care: another patient has a similar name" /></b>{same.map((x) => <p key={x.id}><T x={x.name} /> · <T x={ageOf(s, x.id)} /> · <N>{fileNo(x.id)}</N></p>)}</div> : null}
    {pid.startsWith('u') ? <details className="card"><summary><b><T ar="هل عُرفت هويته؟" en="Identity found?" /></b></summary><div className="stack"><Who x={l('الملف الأصلي', 'Their real record')} v={real} set={setReal} opts={known.map((x) => [x.id, x.name])} /><Btn kind="sm" ar="ادمج الملفين" en="Join the records" go={() => d({ t: 'merge', real })} /></div></details> : null}
  </>
}

function Work() {
  const { s, d } = useApp(), jobs = workOf(s, NOW), here = s.patients.filter((p) => s.charts[p.id]?.at === s.dept), care = DEPTS[s.dept].kind === 'care'
  return <div className="cols main">
    <section className="card"><h2><T ar={`مهامي الآن (${jobs.length})`} en={`My tasks now (${jobs.length})`} /></h2>
      {jobs.length ? jobs.map((j, i) => <button type="button" key={i} className={`task ${j.tone}`} onClick={() => d({ t: 'emr', pid: j.pid, tab: j.tab, ...(j.view ? { view: j.view } : {}) })}><span><b><T x={j.x} /></b><br /><T x={patientOf(s, j.pid)!.name} /></span>{j.due ? <span><N>{clock(j.due)}</N></span> : null}</button>) : <p className="muted"><T ar="لا توجد مهام الآن" en="No tasks right now" /></p>}</section>
    {care ? <section className="card"><h2><T ar={`مرضى القسم (${here.length})`} en={`Patients here (${here.length})`} /></h2>
      {here.map((p) => <div key={p.id} className="line"><span><Open pid={p.id} /><Mark pid={p.id} /><br /><span className="muted"><T x={clinOf(s, p.id).why} /></span></span><T x={ageOf(s, p.id)} /></div>)}
      {here.length ? null : <p className="muted"><T ar="لا يوجد مرضى هنا الآن" en="No patients here now" /></p>}
      <FindPatient /></section> : <section className="card"><FindPatient /></section>}
  </div>
}
function FindPatient() {
  const { s, d } = useApp(), known = s.patients.filter((p) => s.charts[p.id]), [v, setV] = useState(known.some((p) => p.id === s.hospPid) ? s.hospPid : known[0].id)
  return <div className="stack"><Who x={l('افتح ملف مريض', 'Open a patient’s record')} v={v} set={setV} opts={known.map((p) => [p.id, p.name])} /><Btn kind="sm" ar="افتح الملف" en="Open the record" go={() => d({ t: 'emr', pid: v })} /></div>
}

function ErBoard() {
  const { s, d } = useApp(), xs = s.patients.filter((p) => s.charts[p.id]?.at === 'er').sort((a, b) => (clinOf(s, a.id).triage ?? 0) - (clinOf(s, b.id).triage ?? 0)), here = s.dept === 'er'
  return <section className="card"><div className="row between"><h2><T ar="لوحة الطوارئ" en="Emergency board" /></h2>{here ? <Btn kind="sm" ar="وصل مريض مجهول الهوية" en="Unidentified patient arrived" go={() => d({ t: 'unknown' })} /> : null}</div>
    {xs.length ? <Tbl head={[l('التصنيف', 'Triage'), l('المريض', 'Patient'), l('الشكوى', 'Complaint'), l('الوصول', 'Arrival'), l('الانتظار', 'Waiting'), l('الطبيب', 'Doctor'), l('الخطوة التالية', 'Next step')]} rows={xs.map((p) => { const k = clinOf(s, p.id), tr = k.triage ? TRIAGE[k.triage] : null, over = tr && !k.notes.some((n) => n.at >= k.since) && NOW - k.since > tr.min * 60_000; return { k: p.id, c: [tr ? <Pill tone={tr.tone} x={l(`${k.triage} · ${tr.name.ar}`, `${k.triage} · ${tr.name.en}`)} /> : <Pill tone="yellow" x={l('لم يُصنف', 'Not triaged')} />, here ? <Open pid={p.id} /> : <N>{fileNo(p.id)}</N>, <T x={k.why} />, <N>{clock(k.since)}</N>, <b className={over ? 'danger' : ''}><T x={ago(k.since)} /></b>, k.dr ? <T x={nameOfPerson(k.dr)} /> : '—', <T x={erNext(s, p.id)} />] } })} /> : <p className="muted"><T ar="لا توجد حالات في الطوارئ الآن" en="No emergency cases now" /></p>}</section>
}

const BED: Record<Bed['st'], [string, L]> = { free: ['green', l('فارغ', 'Free')], busy: ['blue', l('مشغول', 'Occupied')], clean: ['yellow', l('تنظيف', 'Cleaning')] }
function BedBoard() {
  const { s, d } = useApp(), t = useT(), c = capNow(s)!, [sel, setSel] = useState<string | null>(null), [who, setWho] = useState(''), bed = s.beds.find((b) => b.id === sel), wards = [...new Set(s.beds.map((b) => b.dept))], wait = s.patients.filter((p) => { const at = s.charts[p.id]?.at; return at && DEPTS[at].site === 'hosp' && DEPTS[at].kind === 'care' }), pick = wait.some((p) => p.id === who) ? who : wait[0]?.id ?? '', mine = (b: Bed) => b.dept === s.dept || c.kind === 'desk'
  return <>
    {bed ? <section className="card" data-focus><h2><T ar={`${DEPTS[bed.dept].name.ar} · سرير ${bed.n}`} en={`${DEPTS[bed.dept].name.en} · Bed ${bed.n}`} /></h2>
      {bed.st === 'free' ? <><Who v={pick} set={setWho} opts={wait.map((p) => [p.id, p.name])} /><Btn kind="fill" ar="سكّن أو انقل إلى هنا" en="Admit or move here" go={() => { d({ t: 'bedMove', pid: pick, bed: bed.id }); setSel(null) }} /></>
        : bed.st === 'clean' ? <Btn kind="fill" ar="السرير جاهز" en="The bed is ready" go={() => { d({ t: 'bedReady', bed: bed.id }); setSel(null) }} />
          : <><p>{mine(bed) ? <Open pid={bed.pid!} /> : <N>{fileNo(bed.pid!)}</N>}</p><div className="row"><T ar="الخروج المتوقع:" en="Expected discharge:" />{[0, 1, 2, 3].map((n) => <Btn key={n} kind="sm" x={n ? l(`بعد ${count(n, 'day', true).ar}`, `In ${count(n, 'day').en}`) : l('اليوم', 'Today')} go={() => d({ t: 'bedOut', bed: bed.id, days: n })} />)}</div>{s.dept === bed.dept && c.kind === 'doctor' ? <Btn kind="sm" ar="ابدأ الخروج" en="Start discharge" go={() => d({ t: 'emr', pid: bed.pid, tab: 'end' })} /> : null}</>}
      <Btn kind="sm" ar="إغلاق" en="Close" go={() => setSel(null)} /></section> : null}
    {wards.map((w) => { const xs = s.beds.filter((b) => b.dept === w), n = (st: Bed['st']) => xs.filter((b) => b.st === st).length; return <section key={w} className="card"><div className="row between"><h2><T x={DEPTS[w].name} /></h2><p><T ar={`مشغول ${n('busy')} · فارغ ${n('free')} · تنظيف ${n('clean')}`} en={`Occupied ${n('busy')} · free ${n('free')} · cleaning ${n('clean')}`} /></p></div>
      <div className="beds">{xs.map((b) => <button type="button" key={b.id} className={`bed ${b.st}`} aria-pressed={sel === b.id} onClick={() => setSel(b.id)}><span className="row between"><b><N>{b.n}</N></b><T x={BED[b.st][1]} /></span>{b.pid ? <span>{mine(b) ? <>{t(patientOf(s, b.pid)!.name)}<Mark pid={b.pid} /></> : <N>{fileNo(b.pid)}</N>}</span> : null}{b.iso ? <span className="muted"><T ar="عزل" en="Isolation" /></span> : null}{b.out ? <span className="muted"><T ar="خروج" en="Leaves" /> <N>{day(b.out)}</N></span> : null}</button>)}</div></section> })}
  </>
}

function Queue() {
  const { s, d } = useApp(), xs = s.line.filter((q) => !q.done), over = s.line.length - xs.length
  return <section className="card"><h2><T ar={`دور اليوم (${xs.length})`} en={`Today’s queue (${xs.length})`} /></h2>
    <Tbl head={[l('المريض', 'Patient'), l('السبب', 'Reason'), l('الخطوة الآن', 'Step now'), l('ينتظر منذ', 'Waiting'), l('الخطوات السابقة', 'Earlier steps'), l('التالي', 'Next')]} rows={xs.map((q) => ({ k: q.pid, c: [<Open pid={q.pid} />, <T x={q.why} />, <Pill tone="blue" x={STEPS[q.at]} />, <b><T x={ago(q.ts.at(-1)!)} /></b>, q.at ? <span>{q.ts.slice(1).map((x, i) => <span key={i} className="step-t"><T x={STEPS[i]} /> <T x={mins(Math.round((x - q.ts[i]) / 60_000))} /></span>)}</span> : '—', <Btn kind="sm" x={q.at === STEPS.length - 1 ? l('أنهِ الزيارة', 'Finish') : l(`إلى ${STEPS[q.at + 1].ar}`, `To ${STEPS[q.at + 1].en}`)} go={() => d({ t: 'lineNext', pid: q.pid })} />] }))} />
    {over ? <p className="muted"><T ar={`انتهت زيارات اليوم: ${over}`} en={`Finished today: ${over}`} /></p> : null}<FindPatient /></section>
}
function Lists() {
  const { s, d } = useApp(), u = unitLists(s, NOW), xs: [keyof typeof u, L, EmrTab][] = [['vacc', l('تطعيمات مستحقة', 'Vaccines due'), 'prog'], ['preg', l('حوامل دون زيارة حديثة', 'Pregnancies without a recent visit'), 'prog'], ['chronic', l('مرضى مزمنون لم يُتابعوا', 'Chronic patients not seen'), 'prog'], ['refs', l('إحالات لم تصل', 'Referrals that did not arrive'), 'visits'], ['ups', l('متابعة بعد الخروج', 'After discharge'), 'visits']]
  return <div className="cols two">{xs.map(([k, n, tab]) => <section key={k} className="card"><h2><T x={n} /> (<N>{u[k].length}</N>)</h2>{u[k].length ? u[k].map((x, i) => <div key={i} className="line"><span><Open pid={x.pid} tab={tab} /><br /><span className="muted"><T x={x.x} />{x.at ? <> · <N>{day(x.at)}</N></> : null}</span></span>{k === 'ups' ? <Btn kind="sm" ar="تمت المتابعة" en="Done" go={() => { const id = s.ups.filter((y) => !y.done)[i]?.id; if (id) d({ t: 'upDone', id }) }} /> : null}</div>) : <p className="muted"><T ar="لا يوجد" en="None" /></p>}</section>)}</div>
}

/** Ready groups of orders. Every check still runs on each order. */
export function OrderSets({ pid }: { pid: string }) {
  const { s, d } = useApp(), c = chartOf(s, pid), body = bodyOf(patientOf(s, pid), NOW), [id, setId] = useState(''), sets = ORDER_SETS.filter((x) => x.at.includes(s.dept)), set = sets.find((x) => x.id === id), [off, setOff] = useState<string[]>([]), [why, setWhy] = useState(''), [dx, setDx] = useState(''), items = set?.items.filter((x) => !off.includes(x)) ?? []
  const soft = (x: string) => warnings(x, c, body, NOW).filter((w) => !w.hard), hard = (x: string) => warnings(x, c, body, NOW).filter((w) => w.hard)
  if (!sets.length) return null
  return <section className="card"><h2><T ar="مجموعات طلبات جاهزة" en="Ready order sets" /></h2><div className="row">{sets.map((x) => <Btn key={x.id} kind="sm" x={x.name} pressed={id === x.id} go={() => { setId(id === x.id ? '' : x.id); setOff(x.items.filter((y) => hard(y).length)); setDx(x.dx); setWhy('') }} />)}</div>
    {set ? <>{set.items.map((x) => <label key={x} className="check"><input type="checkbox" checked={!off.includes(x)} disabled={!!hard(x).length} onChange={() => setOff(off.includes(x) ? off.filter((y) => y !== x) : [...off, x])} /><span><b><T x={ITEMS[x].name} /></b> {ITEMS[x].dose ? <T x={ITEMS[x].dose!} /> : null}{[...hard(x), ...soft(x)].map((w, i) => <span key={i} className={`warn ${w.hard ? 'danger' : ''}`}><T x={w.msg} /></span>)}</span></label>)}
      {items.some(needsReason) ? <DxPick v={dx} set={setDx} pid={pid} /> : null}{items.some((x) => needsReason(x) || soft(x).length) ? <label className="field"><T ar="السبب الطبي" en="Medical reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label> : null}
      <p className="muted"><T x={COVERAGE()} /></p><p className="muted"><T x={NOT_ADVICE} /></p><Btn kind="fill" ar={`اطلب ${items.length}`} en={`Order ${items.length}`} go={() => d({ t: 'orderSet', items: items.map((y) => ({ id: y, why })), dx, why })} /></> : null}</section>
}

const TABS: [EmrTab, L][] = [['sum', l('الملخص', 'Summary')], ['orders', l('الطلبات', 'Orders')], ['vit', l('العلامات الحيوية', 'Vital signs')], ['meds', l('الأدوية', 'Medicines')], ['labs', l('التحاليل', 'Lab results')], ['imgs', l('الأشعة', 'Imaging')], ['notes', l('الملاحظات', 'Notes')], ['conds', l('المشكلات والتشخيصات', 'Problems and diagnoses')], ['visits', l('الزيارات', 'Visits')], ['ops', l('العمليات', 'Operations')], ['nurse', l('التمريض', 'Nursing')], ['prog', l('البرامج', 'Programmes')], ['family', l('الأسرة', 'Family')], ['docs', l('المستندات', 'Documents')], ['end', l('الخروج', 'Discharge')]]
/** Five groups instead of a long row, and the group each role starts from. */
const FIVE: { id: string; name: L; tabs: EmrTab[] }[] = [{ id: 'now', name: l('الآن', 'Now'), tabs: ['sum', 'vit', 'nurse'] }, { id: 'req', name: l('الطلبات والنتائج', 'Orders and results'), tabs: ['orders', 'labs', 'imgs', 'ops'] }, { id: 'med', name: l('الأدوية', 'Medicines'), tabs: ['meds'] }, { id: 'plan', name: l('الملاحظات والخطة', 'Notes and plan'), tabs: ['notes', 'conds', 'prog', 'end'] }, { id: 'old', name: l('التاريخ والوثائق', 'History and documents'), tabs: ['visits', 'family', 'docs'] }]
/** What the whole team is doing for this patient: a line for each specialty, with who holds it and when it is due. */
function Shared({ pid }: { pid: string }) {
  const { s, d } = useApp(), c = capNow(s), xs = s.tx.filter((x) => x.pid === pid && !!planOf(x.type)?.in), k = kept(s, pid, NOW)
  return <><section className="card"><h2><T ar="الخطة المشتركة" en="Shared plan" /></h2>{xs.length ? xs.map((x) => { const y = planOf(x.type)!, h = holder(x); return <div key={x.id} className="line small"><span><b><T x={SPECIALTIES[y.in!]} /></b> · <T x={y.name} /></span><span className="row">{h ? <span><T x={stepName(x.type, x.at, x.steps[x.at].verb)} /> · <N>{day(x.due)}</N></span> : <Pill tone="green" x={l('تم الهدف', 'Goal reached')} />}{c && (isMine(c, x) || nearMe(c, x)) ? <Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', tab: 'mine', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /> : null}</span></div> }) : <p className="small muted"><T ar="لا خطة لتخصص آخر الآن" en="No other specialty has a plan now" /></p>}{k.all ? <p className="small"><T ar={`جرعات المنزل في 7 أيام: ${k.took} من ${k.all}`} en={`Home doses in 7 days: ${k.took} of ${k.all}`} /></p> : null}</section></>
}
/** From the first complaint to the last follow-up, wherever it happened. */
function TimeLine({ pid }: { pid: string }) {
  const { s } = useApp(), [all, setAll] = useState(false), xs = [...chartOf(s, pid).entries].filter((e) => !e.secret).sort((a, b) => b.ts - a.ts)
  return <section className="card"><h2><T ar="الخط الزمني" en="Timeline" /></h2>{xs.slice(0, all ? undefined : 10).map((e, i) => <div key={i} className="line small"><T x={e.text} /><span><T x={deptName(e.dept)} /> · <N>{day(e.ts)}</N></span></div>)}{xs.length > 10 && !all ? <Btn kind="sm" ar="المزيد" en="More" go={() => setAll(true)} /> : null}</section>
}
function Record() {
  const { s, d } = useApp(), [ask, setAsk] = useState(false), doc = capNow(s)?.kind === 'doctor', pid = s.hospPid, c = chartOf(s, pid), right = access(c, s.dept), unit = sideOf(s) === 'unit', care = DEPTS[s.dept].kind === 'care', here = s.patients.filter((p) => s.charts[p.id]?.at === s.dept), open = c.orders.filter((o) => isOpenOrder(o)).length
  const tabs = TABS.filter(([k]) => (unit ? !['ops', 'nurse'].includes(k) : !['prog', 'family'].includes(k) || !!clinOf(s, pid).prog.week || !!clinOf(s, pid).prog.born) && (k !== 'end' || care)), at = tabs.some(([k]) => k === s.emr.tab) ? s.emr.tab : 'sum', five = FIVE.find((f) => f.tabs.includes(at))!, inner = tabs.filter(([k]) => five.tabs.includes(k)), e = s.ends.find((x) => x.pid === pid && x.dept === s.dept && x.until > NOW)
  if (right === 'limited') return <><section className="card"><h2 className="h1"><T x={patientOf(s, pid)!.name} /></h2><p><T ar={`عدد الخدمات: ${c.orders.length} · ${c.at ? 'زيارة مفتوحة' : 'لا توجد زيارة'}`} en={`Services: ${c.orders.length} · ${c.at ? 'visit open' : 'no open visit'}`} /></p><p className="muted"><T ar="بيانات إدارية فقط. لا يظهر لك المحتوى الطبي." en="Administrative data only. Medical content is hidden from you." /></p></section></>
  if (right === 'none') return <><section className="card"><h2 className="h1"><T x={patientOf(s, pid)!.name} /></h2></section><Glass /></>
  return <div className="emr">
    {care && here.length > 1 ? <nav className="card plist" aria-label={s.lang === 'en' ? 'Patients' : 'المرضى'}><h2><T ar="مرضى القسم" en="Patients here" /></h2>{here.map((p) => <button type="button" key={p.id} aria-pressed={p.id === pid} className="task" onClick={() => d({ t: 'emr', pid: p.id, tab: at })}><T x={p.name} /><Mark pid={p.id} /></button>)}</nav> : null}
    <div className="stack"><PatientBar pid={pid} />{e ? <div className="card yellow"><p><b><T ar="فتح طارئ مؤقت حتى" en="Emergency access until" /> <N>{clock(e.until)}</N></b> · <T ar="سيُراجع خلال 48 ساعة" en="Reviewed within 48 hours" /></p></div> : null}
      {doc && c.at === s.dept && c.at !== 'dental' ? ask ? <ConsNew key={pid} pid={pid} close={() => setAsk(false)} /> : <div className="row"><Btn kind="sm fill" ar="استشارة" en="Consultation" go={() => setAsk(true)} /></div> : null}{at === 'sum' && doc ? <ConsOf pid={pid} /> : null}
      <div className="strip" role="region" aria-label={s.lang === 'en' ? 'Record sections' : 'أقسام الملف'}><Tabs<string> at={five.id} go={(id) => d({ t: 'emr', tab: FIVE.find((f) => f.id === id)!.tabs.find((k) => tabs.some(([y]) => y === k)) ?? 'sum' })} xs={FIVE.map((f) => [f.id, f.name, f.id === 'req' ? open : 0])} />{inner.length > 1 ? <Tabs<EmrTab> at={at} go={(tab) => d({ t: 'emr', tab })} xs={inner.map(([k, n]) => [k, n])} /> : null}</div><StopCard />{five.id === 'plan' ? <Shared pid={pid} /> : null}<TabBody key={`${pid}-${at}`} pid={pid} tab={at} />{five.id === 'old' ? <TimeLine pid={pid} /> : null}</div>
  </div>
}

export function Emr() {
  const { s, d } = useApp(), c = capNow(s)
  // Older stories were written for the simple screen. A story that opens a record section shows the full one.
  if (!c || c.pid || (s.story && s.emr.view === 'work')) return <Hospital />
  const unit = sideOf(s) === 'unit', { view } = s.emr, xs: [EmrView, L, number?][] = [['work', l('عملي اليوم', 'My work today')], ...((c.kind === 'doctor' && c.dept !== 'dental' ? [['cons', l('الاستشارات', 'Consultations'), consCount(s)]] : []) as [EmrView, L, number?][]), ...((c.dept === 'dental' ? [] : unit ? [['queue', l('دور اليوم', 'Today’s queue')], ['lists', l('قوائم المتابعة', 'Follow-up lists')]] : ['doctor', 'nurse', 'desk'].includes(c.kind) ? [['er', l('الطوارئ', 'Emergency')], ['beds', l('الأسرّة', 'Beds')]] : []) as [EmrView, L][]), ['file', l('الملف المفتوح', 'Open record')]], at = xs.some(([k]) => k === view) ? view : 'work'
  return <><p className="muted"><T x={face(s, c.id).unit} /> · <b><T x={deptName(s.dept)} /></b> · <T ar="بيانات توضيحية" en="Illustrative data" /></p>
    <Tabs<EmrView> at={at} go={(v) => d({ t: 'emr', view: v })} xs={xs} />{at === 'file' ? <Record /> : <><StopCard />{at === 'er' ? <ErBoard /> : at === 'beds' ? <BedBoard /> : at === 'queue' ? <Queue /> : at === 'lists' ? <Lists /> : at === 'cons' ? <ConsLists /> : <Work />}</>}</>
}

/** The privacy officer's screen. It shows file numbers and reasons, never names or medical content. */
export function Openings() {
  const { s, d } = useApp(), c = capNow(s), [note, setNote] = useState<Record<string, string>>({}), mine = s.ends.filter((e) => e.to === c?.id), rest = s.ends.filter((e) => e.to !== c?.id), ST: Record<string, [string, L]> = { open: ['yellow', l('تنتظر المراجعة', 'Awaiting review')], ok: ['green', l('مبرر', 'Justified')], bad: ['red', l('غير مبرر، للتحقيق', 'Not justified, investigated')] }
  return <><StopCard /><section className="card"><h2><T ar="كيف تتم المراجعة؟" en="How does the review work?" /></h2><p><T ar="كل فتح طارئ يُراجع خلال 48 ساعة، ويصل المريض بالنتيجة." en="Reviewed within 48 hours, and the patient is told." /></p><p><T ar="لا يراجعه من فتح الملف ولا مديره المباشر." en="Neither the person who opened it nor their manager reviews it." /></p></section>
    {mine.length ? mine.map((e) => <section key={e.id} className="card"><div className="row between"><h2><T ar="ملف" en="Record" /> <N>{fileNo(e.pid)}</N></h2><Pill tone={ST[e.st][0]} x={ST[e.st][1]} /></div><p><T x={titleOf(e.by)} /> · <T x={nameOfPerson(e.by)} /> · <N>{day(e.at)} {clock(e.at)}</N></p><p><b><T ar="السبب المكتوب:" en="Written reason:" /></b> {e.why}</p>
      {e.st === 'open' ? <><p className={e.due < NOW ? 'danger' : 'muted'}><T ar="المراجعة قبل" en="Review before" /> <N>{day(e.due)} {clock(e.due)}</N></p><label className="field"><T ar="نتيجة المراجعة" en="Outcome of the review" /><input value={note[e.id] ?? ''} onChange={(x) => setNote({ ...note, [e.id]: x.target.value })} /></label><div className="row"><Btn kind="fill" ar="مبرر" en="Justified" go={() => d({ t: 'endRule', id: e.id, ok: true, note: note[e.id] ?? '' })} /><Btn kind="red" ar="غير مبرر، إلى التحقيق" en="Not justified, investigate" go={() => d({ t: 'endRule', id: e.id, ok: false, note: note[e.id] ?? '' })} /></div></> : <p>{e.note}</p>}</section>) : <section className="card"><p className="muted"><T ar="لا توجد حالات تنتظر مراجعتك" en="Nothing is waiting for your review" /></p></section>}
    {rest.length ? <section className="card"><h2><T ar="حالات لدى مراجع آخر" en="With another reviewer" /></h2>{rest.map((e) => <div key={e.id} className="line"><N>{fileNo(e.pid)}</N><T x={titleOf(e.to)} /></div>)}</section> : null}</>
}
export const peers = (id: string): string[] => [1, 2, 3].map((k) => colleague(id, k)).filter((x) => x !== id)
