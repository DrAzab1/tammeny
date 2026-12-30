import { rvBlock, rvOf } from './review'
import { RvStatus } from './screensClinical'
import { Icon } from './Icon'
import { RefTrail, Trail } from './screensLinks'
import { say } from './profile/sample/say'
import { useState } from 'react'
import { SAMPLE_STEPS, slotsFor, specsOpen, type Ref, type Sample, type SampleStep } from './care2'
import { priceOf } from './care'
import { facClaims } from './claims'
import { count } from './count'
import { billGaps, billLine, checks, preOf, preState, REFUSALS, resendBy, type Bill, type BillField, type Refusal } from './cover'
import { dxName, knownDx } from './dx'
import { mayOpen } from './family'
import { holder, type Tx } from './flow'
import { ITEMS } from './hospital'
import { nameOf } from './kit'
import { dxFor, fits } from './person'
import { facOf } from './places'
import { chartOf } from './platform'
import { l, type L } from './rules'
import { allRx, altOf, inStock, pharmsWith, rxOf, rxWarnings, whereTo, type Rx } from './rx'
import { Pick, StopCard, Tabs, Who } from './screensHospital'
import { Btn, clock, day, N, NOW, Pill, T, To, useApp, useT } from './ui'

const None = ({ x }: { x: L }) => <div className="card center muted"><T x={x} /></div>
const people = (s: ReturnType<typeof useApp>['s']): [string, L][] => s.patients.filter((p) => s.charts[p.id] && !p.id.startsWith('u') && !p.died).map((p) => [p.id, p.name])

/** Diagnosis by name. The code behind it is stored and never shown. */
export function DxPick({ v, set, pid, at }: { v: string; set: (code: string) => void; /** The person it is for, and the specialty that will read it. */ pid?: string; at?: string }) {
  const { s } = useApp(), t = useT(), [q, setQ] = useState(''), name = dxName(v), odd = v && pid ? fits(s, pid, { dx: v, at }, NOW) : null
  if (name) return <div className="field"><T ar="التشخيص" en="Diagnosis" /><div className="row between card" style={{ padding: '6px 12px' }}><b><T x={name} /></b><Btn kind="sm" ar="غيّره" en="Change" go={() => set('')} /></div>{odd && odd.v !== 'ok' ? <span className="small warn"><T x={odd.why!} /></span> : null}</div>
  const xs = dxFor(s, pid, at, q, NOW).slice(0, 6)
  return <div className="stack"><label className="field"><T ar="التشخيص" en="Diagnosis" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('ابحث بالاسم، مثلًا: ضغط', 'Search by name, e.g. pressure'))} /></label>
    <div className="row">{xs.length ? xs.map((x) => <Btn key={x.code} kind="sm" x={x.name} go={() => { set(x.code); setQ('') }} />) : <p className="small muted"><T ar="لا يوجد تشخيص بهذا الاسم. جرّب كلمة أخرى." en="No diagnosis by that name. Try another word." /></p>}</div></div>
}
const Why = ({ v, set }: { v: string; set: (v: string) => void }) => <label className="field"><T ar="السبب الطبي" en="Medical reason" /><input value={v} onChange={(e) => set(e.target.value)} /></label>

// ---- Insurance before the service, and the claim after it ----
function Before() {
  const { s, d } = useApp(), [pid, setPid] = useState('p3'), [item, setItem] = useState('mri'), known = knownDx(chartOf(s, pid)), [dx, setDx] = useState(known), [why, setWhy] = useState('')
  const xs = checks(s, pid, item, NOW), ok = xs.every((x) => x.ok || x.id === 'plan'), pre = xs.find((x) => x.id === 'pre'), st = preState(preOf(s, pid, item)), tx = preOf(s, pid, item), off = !xs[0].ok, asked = s.tx.some((x) => x.type === 'enrol' && x.pid === pid && holder(x))
  const list = Object.entries(ITEMS).filter(([, x]) => ['lab', 'img', 'op'].includes(x.kind)).map(([k, x]) => [k, x.name] as [string, L])
  return <div className="cols two"><div className="card"><Who v={pid} set={(v) => { setPid(v); setDx(knownDx(chartOf(s, v))) }} opts={people(s)} /><Pick x={l('الخدمة', 'Service')} v={item} set={setItem} opts={list} /></div>
    <div className="stack"><div className="card" data-focus>{xs.map((x, i) => <div key={x.id} className="line"><span className="row" style={{ flexWrap: 'nowrap' }}><span className={`badge-n ${x.ok ? 'ok' : 'red'}`} aria-hidden="true">{x.ok ? '✓' : '✗'}</span><span><b>{i + 1}. <T x={x.name} /></b><br /><span className="small"><T x={x.say} /></span></span></span></div>)}
      {st === 'open' && tx && pre ? <p className="small muted"><T ar="الرد قبل" en="Answer by" /> <N>{day(tx.due)}</N></p> : null}</div>
      {off ? asked ? <Pill tone="blue" x={l('طلب الاشتراك مفتوح', 'Application under way')} /> : <Btn kind="fill" ar="سجّل طلب اشتراك" en="Start an application" go={() => d({ t: 'txStart', type: 'enrol', p: { title: nameOf(s, pid).ar, pid } })} /> : null}
      {pre && (st === 'none' || st === 'refused') ? <div className="card"><h3><T ar="طلب موافقة مسبقة" en="Ask for pre-authorization" /></h3><DxPick v={dx} set={setDx} pid={pid} /><Why v={why} set={setWhy} /><Btn kind="fill" ar="أرسل الطلب إلى التأمين" en="Send to the insurer" go={() => { d({ t: 'preAsk', pid, item, dx, why }); setWhy('') }} /></div> : null}
      {ok ? <Btn kind="fill" ar="ابدأ الخدمة" en="Start the service" go={() => { d({ t: 'hosp', pid, tab: 'ask' }); d({ t: 'nav', to: 'hospital' }) }} /> : null}</div></div>
}

const BILL: Partial<Record<Bill['status'], [string, L]>> = { draft: ['yellow', l('لم تُرسل', 'Not sent')], sent: ['blue', l('عند التأمين', 'With the insurer')], pay: ['green', l('دُفعت', 'Paid')], back: ['red', l('عادت للتصحيح', 'Returned to fix')] }
const FIX: Record<BillField, L> = { pre: l('اربط الموافقة', 'Link the approval'), dx: l('اختر التشخيص', 'Pick the diagnosis'), why: l('اكتب السبب', 'Write the reason'), face: l('وثّق الهوية', 'Verify identity'), gps: l('أكّد المنشأة', 'Confirm the facility'), time: l('أكّد الوقت', 'Confirm the time'), device: l('سجّل الجهاز', 'Record the device') }
function BillCard({ b }: { b: Bill }) {
  const { s, d } = useApp(), [open, setOpen] = useState<BillField | null>(null), [v, setV] = useState(''), gaps = billGaps(s, b), mine = b.status === 'draft' || b.status === 'back', back = b.status === 'back' && b.refusal ? REFUSALS[b.refusal] : null
  const tap = (f: BillField) => { if (f === 'dx' || f === 'why') { setOpen(f); setV('') } else d({ t: 'billFix', id: b.id, field: f }) }
  const save = (x: string) => { d({ t: 'billFix', id: b.id, field: open!, v: x }); if (x.trim()) setOpen(null) }
  return <div className={`card ${b.status === 'back' ? 'edge-red' : ''}`} data-bill={b.id}><div className="row between"><h3><T x={billLine(s, b)} /></h3><Pill tone={BILL[b.status]![0]} x={BILL[b.status]![1]} /></div>
    <p className="small muted"><N>{b.id}</N> · <T ar={`${b.amount} ج`} en={`{cur} ${b.amount}`} /> · <N>{day(b.ts)}</N>{dxName(b.dx) ? <> · <T x={dxName(b.dx)!} /></> : null}</p>
    {back ? <div className="card red"><b><T x={back.name} /></b>{b.note ? <span>{b.note}</span> : null}<span className="small"><T x={resendBy(b, NOW)} /></span><div className="row"><Btn kind="sm" x={FIX[back.fix]} go={() => tap(back.fix)} /></div></div> : null}
    {mine ? gaps.map((g) => <div key={g.field} className="line small"><span>✗ <T x={g.msg} /></span><Btn kind="sm" x={FIX[g.field]} go={() => tap(g.field)} /></div>) : null}
    {open === 'dx' ? <DxPick v="" set={save} /> : open === 'why' ? <><Why v={v} set={setV} /><Btn kind="sm" ar="احفظ" en="Save" go={() => save(v)} /></> : null}
    {mine ? <Btn kind="fill" x={b.status === 'back' ? l('أعد الإرسال', 'Send again') : l('أرسل المطالبة', 'Send the claim')} go={() => d({ t: 'billSend', id: b.id })} /> : null}</div>
}
function PreCard({ x }: { x: Tx }) {
  const { s, d } = useApp(), [note, setNote] = useState('')
  return <div className="card"><h3><T x={ITEMS[x.item!].name} /> · <T x={nameOf(s, x.pid!)} /></h3><p className="small"><T x={x.trail.at(-1)!.what} /></p><p className="small muted"><T ar="القرار قبل" en="Decide by" /> <N>{day(x.due)}</N></p>
    <label className="field"><T ar="السبب عند الرفض" en="Reason, if refusing" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
    <div className="row"><Btn kind="sm fill" ar="وافق" en="Approve" go={() => d({ t: 'preRule', id: x.id, ok: true })} /><Btn kind="sm red" ar="ارفض" en="Refuse" go={() => d({ t: 'preRule', id: x.id, ok: false, note })} /></div></div>
}
function BillRule({ b }: { b: Bill }) {
  const { s, d } = useApp(), [why, setWhy] = useState(''), [note, setNote] = useState('')
  return <div className="card"><div className="row between"><h3><T x={billLine(s, b)} /></h3><b><T ar={`${b.amount} ج`} en={`{cur} ${b.amount}`} /></b></div><p className="small">{dxName(b.dx) ? <T x={dxName(b.dx)!} /> : null} · <T x={say(b.why)} /></p>
    <Pick x={l('سبب الإعادة', 'Reason to return')} v={why} set={setWhy} opts={[['', l('اختر', 'Choose')], ...Object.entries(REFUSALS).map(([k, x]) => [k, x.name] as [string, L])]} />
    {why ? <label className="field"><T ar="ملاحظة (اختياري)" en="Note (optional)" /><input value={note} onChange={(e) => setNote(e.target.value)} /></label> : null}
    <div className="row"><Btn kind="sm fill" ar="اقبل وادفع" en="Accept and pay" go={() => d({ t: 'billRule', id: b.id, ok: true })} /><Btn kind="sm red" ar="أعدها للتصحيح" en="Return to fix" go={() => d({ t: 'billRule', id: b.id, ok: false, why: (why || undefined) as Refusal | undefined, note })} /></div></div>
}
type CoverTab = 'before' | 'bills' | 'ins'
export function CoverScreen() {
  const { s, d } = useApp(), ins = s.role === 'insurer', [tab, setTab] = useState<CoverTab>('before'), at = ins ? 'ins' : tab === 'ins' ? 'before' : tab
  const pre = s.tx.filter((x) => x.type === 'approval' && x.item && holder(x) === 'insurer'), sent = facClaims(s).filter((b) => b.status === 'sent'), fix = facClaims(s).filter((b) => b.status === 'draft' || b.status === 'back')
  const xs = ([['before', l('قبل الخدمة', 'Before the service')], ['bills', l('المطالبات', 'Claims'), fix.length], ['ins', l('قرار التأمين', 'Insurer’s decision'), pre.length + sent.length]] as [CoverTab, L, number?][]).filter(([k]) => !s.job || (s.job === 'insurer') === (k === 'ins'))
  return <><Tabs<CoverTab> at={at} go={(k) => { setTab(k); d({ t: 'hub', role: k === 'ins' ? 'insurer' : 'hospital' }) }} xs={xs} /><StopCard />
    {at === 'before' ? <Before /> : at === 'bills' ? <div className="grid wide">{[...fix, ...facClaims(s).filter((b) => !fix.includes(b))].map((b) => <BillCard key={b.id} b={b} />)}</div>
      : pre.length + sent.length ? <><h2><T ar="موافقات مسبقة" en="Pre-authorizations" /></h2>{pre.length ? <div className="grid wide">{pre.map((x) => <PreCard key={x.id} x={x} />)}</div> : <None x={l('لا توجد طلبات الآن', 'No requests now')} />}<h2><T ar="مطالبات وصلت" en="Claims received" /></h2><div className="grid wide">{sent.map((b) => <BillRule key={b.id} b={b} />)}</div></> : <None x={l('لا يوجد ما ينتظر قرارًا', 'Nothing is waiting for a decision')} />}</>
}

// ---- Prescriptions ----
const RX_ST = (x: Rx): [string, L] => (x.o.status === 'accepted' ? ['blue', l('جُهّز، ولم يُصرف', 'Prepared, not dispensed')] : x.o.status === 'done' ? ['green', l('صُرف', 'Dispensed')] : x.o.status === 'rejected' ? ['red', l('أُعيد للطبيب', 'Back with the doctor')] : x.info.short ? ['red', l('غير متوفر', 'Out of stock')] : ['yellow', l('ينتظر الصرف', 'To dispense')])
function RxCard({ x }: { x: Rx }) {
  const { s, d } = useApp(), it = ITEMS[x.o.item], open = x.o.status === 'new' || x.o.status === 'accepted', st = RX_ST(x), held = open ? rvBlock(s, x.pid, x.o, NOW) : null, prep = !!rvOf(s, x.pid, x.o, NOW) && x.o.status === 'new', warn = open ? rxWarnings(s, x, NOW) : [], alt = altOf(x.o.item), near = pharmsWith(s, x.pharm, x.o.item).filter((f) => f.id !== x.pharm).slice(0, 2)
  return <div data-film={open ? `rx.${x.pid}` : undefined} className={`card ${x.info.short && open ? 'edge-red' : ''}`}><div className="row between"><h3><T x={it.name} /></h3><Pill tone={st[0]} x={st[1]} /></div><p><b><T x={nameOf(s, x.pid)} /></b> · <T x={it.dose!} /></p>
    <p className="small muted">{dxName(x.o.dx) ? <><T x={dxName(x.o.dx)!} /> · </> : null}<N>{day(x.o.ts)}</N> · <T x={whereTo(s, x)} /></p>
    {warn.map((w, i) => <div key={i} className={`card ${w.hard ? 'red' : 'yellow'} small`}><T x={w.msg} /></div>)}
    {x.info.same && alt ? <p className="small"><Pill tone="blue" x={l('بديل معتمد', 'Approved alternative')} /></p> : null}
    <RvStatus pid={x.pid} o={x.o} />
    {!open || held ? null : prep ? <div className="row"><Btn kind="fill" ar="جهّز الدواء" en="Prepare" go={() => d({ t: 'rxMake', pid: x.pid, id: x.o.id })} /></div> : x.info.short ? <>{alt ? <Btn kind="fill" ar="اصرف البديل المعتمد" en="Dispense the alternative" go={() => { d({ t: 'rxAlt', pid: x.pid, id: x.o.id }); d({ t: 'rxGive', pid: x.pid, id: x.o.id }) }} /> : null}{near.map((f) => <Btn key={f.id} kind="sm" x={l(`حوّلها إلى ${f.name.ar}`, `Move it to ${f.name.en}`)} go={() => d({ t: 'rxTo', pid: x.pid, id: x.o.id, pharm: f.id })} />)}</>
      : <div className="row"><Btn kind="fill" x={x.info.home ? l('اصرف وأرسل للمنزل', 'Dispense and deliver') : l('اصرف الدواء', 'Dispense')} go={() => d({ t: 'rxGive', pid: x.pid, id: x.o.id })} /><span className="small muted"><T ar="المتاح:" en="In stock:" /> <N>{inStock(s, x.pharm, x.o.item)}</N></span></div>}</div>
}
export function RxScreen() {
  const { s, d } = useApp(), all = allRx(s), [at, setAt] = useState('all'), shown = all.filter((x) => at === 'all' || x.pharm === at), open = shown.filter((x) => x.o.status === 'new' || x.o.status === 'accepted'), done = shown.filter((x) => !open.includes(x)), facs = [...new Set(all.map((x) => x.pharm))]
  return <><StopCard /><div className="card"><Pick x={l('الصيدلية', 'Pharmacy')} v={at} set={setAt} opts={[['all', l('كل الصيدليات', 'All pharmacies')], ...facs.map((f) => [f, facOf(s, f)!.name] as [string, L])]} />{!s.job || s.job === 'doctor' ? <div className="row"><Btn kind="sm" ar="اكتب روشتة" en="Write a prescription" go={() => { d({ t: 'hosp', tab: 'ask' }); d({ t: 'nav', to: 'hospital' }) }} /></div> : null}</div>
    {open.length ? <div className="grid wide" data-focus>{open.map((x) => <RxCard key={x.pid + x.o.id} x={x} />)}</div> : <None x={l('لا توجد روشتات تنتظر الصرف', 'No prescriptions waiting')} />}
    {done.length ? <details className="card"><summary><b><T ar={`روشتات صُرفت (${done.length})`} en={`Dispensed (${done.length})`} /></b></summary>{done.map((x) => <div key={x.pid + x.o.id} className="line small"><span><b><T x={ITEMS[x.o.item].name} /></b> · <T x={nameOf(s, x.pid)} /></span><N>{day(x.o.ts)}</N></div>)}</details> : null}</>
}
/** The patient's own view: what, how to take it, and where to get it. */
export function MyRx() {
  const { s, d } = useApp(), xs = mayOpen(s, s.user, s.me) ? rxOf(s, s.me) : []
  return xs.length ? <>{xs.map((x) => { const open = x.o.status === 'new' || x.o.status === 'accepted'; return <div key={x.o.id} className="line"><span><b><T x={ITEMS[x.o.item].name} /></b><br /><span className="small"><T x={ITEMS[x.o.item].dose!} /></span><br /><span className="small muted">{open ? <><Icon n="pin" size={16} /> <T x={whereTo(s, x)} /></> : <N>{day(x.o.ts)}</N>}</span></span><span className="row"><Pill tone={open ? 'yellow' : 'green'} x={open ? l('جاهزة للصرف', 'Ready to collect') : l('صُرفت', 'Dispensed')} />{open ? <Btn kind="sm" x={x.info.home ? l('سأستلمها بنفسي', 'I will collect it') : l('وصّلها للمنزل', 'Deliver to my home')} go={() => d({ t: 'rxHome', pid: s.me, id: x.o.id, on: !x.info.home })} /> : null}</span></div> })}</> : null
}

// ---- Referrals ----
const Slots = ({ spec, v, set }: { spec: string; v: string; set: (id: string) => void }) => {
  const { s } = useApp(), xs = slotsFor(s, spec, NOW)
  return <div className="stack">{xs.map((x, i) => <button type="button" key={x.id} className="card pick" aria-pressed={v === x.id} onClick={() => set(x.id)}><span className="row between"><b><T x={facOf(s, x.fac)!.name} /></b>{i ? null : <Pill tone="green" x={l('أقرب موعد', 'Earliest')} />}</span><span className="small"><N>{day(x.ts)} · {clock(x.ts)}</N> · <T x={count(x.left, 'place')} /></span></button>)}</div>
}
function NewRef() {
  const { s, d } = useApp(), specs = specsOpen(s, NOW), [pid, setPid] = useState('p1'), open = specs.filter((k) => fits(s, pid, { item: k }, NOW).v !== 'no'), [picked, setSpec] = useState(specs[0]), spec = open.includes(picked) ? picked : open[0], [slot, setSlot] = useState(''), [dx, setDx] = useState(knownDx(chartOf(s, 'p1'))), [why, setWhy] = useState(''), xs = slotsFor(s, spec, NOW), at = xs.some((x) => x.id === slot) ? slot : xs[0]?.id ?? ''
  return <div className="cols two"><div className="card"><Who v={pid} set={(v) => { setPid(v); setDx(knownDx(chartOf(s, v))) }} opts={people(s)} /><Pick x={l('التخصص', 'Specialty')} v={spec} set={setSpec} opts={open.map((k) => [k, ITEMS[k].name])} /><DxPick v={dx} set={setDx} pid={pid} at={spec} /><Why v={why} set={setWhy} /></div>
    <div className="stack"><h3><T ar="منشآت بها أماكن" en="Facilities with room" /></h3><Slots spec={spec} v={at} set={setSlot} /><Btn kind="fill" ar="احجز وأرسل الملف" en="Book and send the file" disabled={!at} go={() => { d({ t: 'refBook', pid, slot: at, dx, why }); setWhy('') }} /></div></div>
}
export const REF_ST: Record<Ref['status'], [string, L]> = { booked: ['blue', l('في انتظار المريض', 'Waiting for the patient')], arrived: ['green', l('وصل المريض', 'Patient seen')], missed: ['red', l('لم يصل · تواصل معه', 'Did not arrive · call them')] }
function RefCard({ r }: { r: Ref }) {
  const { s, d } = useApp(), [open, setOpen] = useState(false), [slot, setSlot] = useState(''), st = REF_ST[r.status], xs = slotsFor(s, r.spec, NOW)
  return <div className={`card ${r.status === 'missed' ? 'edge-red' : ''}`}><div className="row between"><h3><T x={nameOf(s, r.pid)} /></h3><Pill tone={st[0]} x={st[1]} /></div><p><T x={ITEMS[r.spec].name} /> · <T x={facOf(s, r.fac)!.name} /></p><p className="small muted"><N>{day(r.at)}{r.status === 'booked' ? ` · ${clock(r.at)}` : ''}</N> · {dxName(r.dx) ? <T x={dxName(r.dx)!} /> : null} · <T ar="من" en="From" /> <T x={r.by ?? facOf(s, r.from)!.name} /></p>{r.info ? <p className="small"><T x={r.info} /></p> : null}<RefTrail r={r} />
    {r.status === 'booked' ? <div className="row"><Btn kind="sm fill" ar="وصل المريض" en="Patient arrived" go={() => d({ t: 'refArrive', id: r.id })} /><Btn kind="sm" x={l('محاكاة: مرّ الموعد ولم يصل', 'Simulate: the slot passed, no arrival')} go={() => d({ t: 'refPass', id: r.id })} /></div> : null}
    {r.status === 'missed' ? open ? <><Slots spec={r.spec} v={slot || xs[0]?.id} set={setSlot} /><Btn kind="fill" ar="احجز الموعد الجديد" en="Book the new slot" disabled={!xs.length} go={() => { d({ t: 'refAgain', id: r.id, slot: slot || xs[0].id }); setOpen(false) }} /></> : <Btn kind="sm fill" ar="احجز موعدًا آخر" en="Book another slot" go={() => setOpen(true)} /> : null}</div>
}
export function ReferScreen() {
  const { s } = useApp(), [tab, setTab] = useState<'list' | 'new'>('list'), order = { missed: 0, booked: 1, arrived: 2 }, xs = [...s.refs].sort((a, b) => order[a.status] - order[b.status] || a.at - b.at)
  return <><Tabs at={tab} go={setTab} xs={[['list', l('المتابعة', 'Follow-up'), xs.filter((r) => r.status === 'missed').length], ['new', l('إحالة جديدة', 'New referral')]]} /><StopCard />
    {tab === 'new' ? <NewRef /> : <div className="grid wide" data-focus>{xs.map((r) => <RefCard key={r.id + r.status} r={r} />)}</div>}</>
}
export function MyRefs() {
  const { s } = useApp(), xs = mayOpen(s, s.user, s.me) ? s.refs.filter((r) => r.pid === s.me) : []
  return <>{xs.map((r) => <div key={r.id} className="line"><span><b><T x={ITEMS[r.spec].name} /></b><br /><span className="small muted"><T x={facOf(s, r.fac)!.name} /> · <N>{day(r.at)}</N></span></span><Pill tone={REF_ST[r.status][0]} x={r.status === 'booked' ? l('موعد محجوز', 'Booked') : r.status === 'missed' ? l('فاتك الموعد', 'Missed') : l('تم', 'Done')} /></div>)}</>
}

// ---- Samples ----
const DO: Record<SampleStep, L> = { taken: l('خذ العينة', 'Take the sample'), sent: l('سجّل الإرسال', 'Record dispatch'), received: l('سجّل الاستلام', 'Record arrival'), result: l('سجّل النتيجة', 'Record the result') }
function SampleCard({ x }: { x: Sample }) {
  const { s, d } = useApp(), steps = Object.keys(SAMPLE_STEPS) as SampleStep[], has = (k: SampleStep) => x.steps.find((y) => y.k === k), next = steps.find((k) => !has(k) && k !== x.broken), over = x.status !== 'open'
  return <div data-see={x.id} className={`card ${x.broken && !over ? 'red' : ''} ${s.see === x.id ? 'seen' : ''}`}><div className="row between"><h3><T x={ITEMS[x.item].name} /></h3>{x.status === 'done' ? <Pill tone="green" x={l('النتيجة في الملف', 'Result on file')} /> : x.status === 'void' ? <Pill tone="gray" x={l('ملغاة', 'Cancelled')} /> : x.broken ? <Pill tone="red" x={l('سلسلة ناقصة', 'Broken chain')} /> : <Pill tone="blue" x={l('في الطريق', 'On its way')} />}</div>
    <p className="small"><N>{x.id}</N> · <T x={nameOf(s, x.pid)} /> · <T x={facOf(s, x.fac)!.name} /></p>
    <ol className="chain">{steps.map((k) => { const y = has(k); return <li key={k} className={y ? 'on' : x.broken === k ? 'cut' : ''}><i aria-hidden="true">{y ? '✓' : x.broken === k ? '✗' : ''}</i><T x={SAMPLE_STEPS[k]} />{y ? <N>{clock(y.ts)}</N> : null}</li> })}</ol>{x.order ? <Trail pid={x.pid} oid={x.order} /> : null}
    {over ? null : x.broken ? <><p className="small"><T ar={`خطوة «${SAMPLE_STEPS[x.broken].ar}» غير مسجلة. خذ عينة جديدة.`} en={`“${SAMPLE_STEPS[x.broken].en}” was not recorded. Take a new sample.`} /></p><Btn kind="red fill" ar="خذ عينة جديدة" en="Take a new sample" go={() => d({ t: 'smAgain', id: x.id })} /></>
      : <div className="row">{x.draft ? <span className="small"><T ar="تنتظر اعتماد طبيب التحاليل" en="Waiting for the laboratory doctor" /></span> : null}{next ? <Btn kind="sm fill" x={x.draft ? l('اعتمد النتيجة', 'Approve the result') : DO[next]} go={() => d({ t: 'smStep', id: x.id, k: next })} /> : null}{next === 'sent' ? <Btn kind="sm" ar="محاكاة: وصلت دون تسجيل الإرسال" en="Simulate: arrived with no dispatch" go={() => d({ t: 'smStep', id: x.id, k: 'received' })} /> : null}</div>}</div>
}
export function SamplesScreen() {
  const { s, d } = useApp(), tests = Object.entries(ITEMS).filter(([, x]) => x.kind === 'lab'), [pid, setPid] = useState('p1'), [item, setItem] = useState('kidney'), [tab, setTab] = useState<'list' | 'new'>('list'), fac = facOf(s, s.patients.find((p) => p.id === pid)?.fac)
  return <><Tabs at={tab} go={setTab} xs={[['list', l('عينات اليوم', 'Today’s samples'), s.samples.filter((x) => x.status === 'open' && !x.inside).length], ['new', l('عينة جديدة', 'New sample')]]} /><StopCard />
    {tab === 'new' ? <div className="card"><Who v={pid} set={setPid} opts={people(s)} /><Pick x={l('التحليل', 'Test')} v={item} set={setItem} opts={tests.map(([k, x]) => [k, x.name])} />{fac ? <p className="small muted"><T x={fac.name} /><To /><T x={SAMPLE_STEPS.received} /> · <T ar={`${priceOf(item)} ج (مثال)`} en={`{cur} ${priceOf(item)} (sample)`} /></p> : null}<Btn kind="fill" ar="خذ العينة" en="Take the sample" go={() => { d({ t: 'smTake', pid, item, fac: fac?.id ?? 'mal' }); setTab('list') }} /></div>
      : <div className="grid wide" data-focus>{s.samples.filter((x) => !x.inside).map((x) => <SampleCard key={x.id} x={x} />)}</div>}</>
}
