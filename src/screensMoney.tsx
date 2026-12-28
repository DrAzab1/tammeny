import { useState } from 'react'
import { Stops } from './screensDecide'
import { opens } from './access'
import { capNow } from './accounts'
import { count } from './count'
import { holder } from './flow'
import { ITEMS } from './hospital'
import { amounts, buyLeft, carried, chain, costOf, DUE_L, goodName, openLines, stockOf, STRIP, type Asset, type Batch, type Move, type NodeK, type Wanted } from './money'
import { facOf } from './places'
import { SOURCES } from './plan'
import { l, type L } from './rules'
import { say } from './profile/sample/say'
import { Pick, StopCard, Tabs } from './screensHospital'
import type { State } from './state'
import { Btn, day, Kpi, N, NOW, Pill, T, To, useApp } from './ui'
import { UN } from './profile/main/units'

const none = <p className="small muted"><T ar="لا توجد بيانات بعد" en="No data yet" /></p>
const digits = (v: string) => v.replace(/\D/g, ''), DAY = 86_400_000
export const lineName = (s: State, id: string): L => { const y = s.lines.find((x) => x.id === id)!, a = s.acts.find((x) => x.id === y.act)!; return l(`${a.name.ar} · ${y.chapter.ar} · ${SOURCES[y.source].ar}`, `${a.name.en} · ${y.chapter.en} · ${SOURCES[y.source].en}`) }
/** Approved, not yet received, committed, paid and left. The same figures wherever a line is shown, and they add up. */
export function FourAmounts({ id }: { id: string }) {
  const { s } = useApp(), y = s.lines.find((x) => x.id === id)!, m = amounts(s, y, s.tx), row = (x: L, v: number, b = false) => <div className="line small"><T x={x} />{b ? <b><N>{v.toLocaleString('en')}</N></b> : <N>{v.toLocaleString('en')}</N>}</div>
  return <div>{row(l('المعتمد', 'Approved'), m.approved)}{m.due ? row(DUE_L, m.due) : null}{row(l('المرتبط به', 'Committed'), m.committed)}{row(l('المدفوع', 'Paid'), m.paid)}{row(l('المتاح {money.by}', 'Left, in {pounds}'), m.left, true)}{m.waiting ? row(l('طلبات لم تُعتمد', 'Requests not yet approved'), m.waiting) : null}</div>
}

// ---- What a request for money must say ----
const OUT = 'out'
export function MoneyPick({ type, w, set, amount, setAmount }: { type: string; w: Wanted; set: (w: Wanted) => void; amount: string; setAmount: (x: string) => void }) {
  const { s } = useApp(), buying = type === 'purchase', lines = openLines(s).filter((y) => amounts(s, y, s.tx).left > 0), line = w.line ?? '', items = s.buys.filter((b) => b.line === line), b = items.find((x) => x.id === w.buy), meds = Object.entries(ITEMS).filter(([, x]) => x.kind === 'med' && x.to === 'pharm')
  const qty = (v: string) => { set({ ...w, qty: +digits(v) || undefined }); if (b && +digits(v)) setAmount(String(b.price * +digits(v))) }
  return <><Pick x={l('النشاط والبند', 'Activity and line')} v={line} set={(v) => set({ line: v, buy: buying ? s.buys.find((x) => x.line === v)?.id : undefined })} opts={[['', l('اختر البند', 'Choose a line')], ...lines.map((y) => [y.id, lineName(s, y.id)] as [string, L])]} />
    {line ? <FourAmounts id={line} /> : null}
    {buying && line ? <><Pick x={l('الصنف في خطة الشراء', 'Item in the purchase plan')} v={w.buy ?? OUT} set={(v) => set({ ...w, buy: v === OUT ? undefined : v, qty: undefined })} opts={[...items.map((x) => [x.id, x.name] as [string, L]), [OUT, l('صنف خارج الخطة', 'An item outside the plan')]]} />
      {b ? <p className="small muted"><T ar={`المتبقي في الخطة ${buyLeft(b, s.tx).toLocaleString('en')} · سعر الوحدة ${count(b.price, 'pound').ar}`} en={`${buyLeft(b, s.tx).toLocaleString('en')} left in the plan · unit price ${count(b.price, 'pound').en}`} /></p> : <><Pick x={l('النوع', 'Kind')} v={w.kind ?? 'asset'} set={(v) => set({ ...w, kind: v as 'stock', item: v === 'stock' ? meds[0][0] : undefined })} opts={[['asset', l('جهاز', 'Device')], ['stock', l('دواء', 'Medicine')]]} />{w.kind === 'stock' ? <Pick x={l('الدواء', 'Medicine')} v={w.item ?? ''} set={(v) => set({ ...w, item: v })} opts={meds.map(([k, x]) => [k, x.name])} /> : null}<label className="field"><T ar="سبب الشراء خارج الخطة" en="Why it is bought outside the plan" /><input value={w.why ?? ''} onChange={(e) => set({ ...w, why: e.target.value })} /></label></>}
      <label className="field"><T ar="الكمية" en="Quantity" /><input inputMode="numeric" value={w.qty ?? ''} onChange={(e) => qty(e.target.value)} /></label></> : null}
    <label className="field"><T ar="المبلغ {money.by}" en="Amount in {pounds}" /><input inputMode="numeric" value={amount} onChange={(e) => setAmount(digits(e.target.value))} /></label></>
}

// ---- Where did the money go? ----
type Start = 'line' | 'tx' | 'item' | 'asset'
function Move() {
  const { s, d } = useApp(), xs = openLines(s).filter((y) => !y.deal), [from, setFrom] = useState(xs[0].id), [to, setTo] = useState(xs[1].id), [n, setN] = useState(''), [why, setWhy] = useState(''), opts = xs.map((y) => [y.id, lineName(s, y.id)] as [string, L])
  return <details className="card"><summary><b><T ar="نقل مبلغ بين بندين" en="Move money between two lines" /></b></summary><div className="stack"><Pick x={l('من', 'From')} v={from} set={setFrom} opts={opts} /><Pick x={l('إلى', 'To')} v={to} set={setTo} opts={opts} /><label className="field"><T ar="المبلغ {money.by}" en="Amount in {pounds}" /><input inputMode="numeric" value={n} onChange={(e) => setN(digits(e.target.value))} /></label><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><Btn ar="انقل المبلغ" en="Move it" disabled={!n} go={() => { d({ t: 'lineMove', from, to, amount: +n, why }); setN('') }} /></div></details>
}
export function MoneyScreen() {
  const { s, d } = useApp(), c = capNow(s), at = s.mo ?? { k: 'line' as NodeK, id: 'ln17' }, [tab, setTab] = useState<Start>(at.k === 'act' ? 'line' : at.k), links = chain(s, at.k, at.id)
  const buys = s.tx.filter((x) => x.line && x.status !== 'refused'), items = [...new Set([...s.buys.flatMap((b) => b.item ?? []), ...s.ledger.map((b) => b.item)])].filter((k) => !k.endsWith('+'))
  const opts: Record<Start, [string, L][]> = { line: s.lines.map((y) => [y.id, lineName(s, y.id)]), tx: buys.map((x) => [x.id, l(`${x.no} · ${x.goods?.name.ar ?? say(x.title).ar}`, `${x.no} · ${x.goods?.name.en ?? say(x.title).en}`)]), item: items.map((k) => [k, goodName(k)]), asset: s.assets.map((x) => [x.id, x.name]) }
  const acts = [...new Set(links.find((x) => x.id === 'act')!.rows.map((x) => x.id!))], shifts = s.shifts.filter((x) => at.k !== 'line' || x.from === at.id || x.to === at.id), miss = links.filter((x) => x.miss).length, go = (k: NodeK, id: string) => { d({ t: 'mo', k, id }); if (k !== 'act') setTab(k) }
  return <><h2 className="h1"><T ar="أين ذهب المال؟" en="Where did the money go?" /></h2><StopCard />
    <Tabs<Start> at={tab} go={(k) => { setTab(k); if (opts[k][0]) d({ t: 'mo', k, id: opts[k][0][0] }) }} xs={[['line', l('البنود', 'Lines')], ['tx', l('المشتريات', 'Purchases')], ['item', l('الأصناف', 'Items')], ['asset', l('الأجهزة', 'Devices')]]} />
    <div className="cols side"><div className="stack"><div className="card"><Pick x={l('ابدأ من', 'Start from')} v={at.k === tab ? at.id : ''} set={(id) => go(tab, id)} opts={at.k === tab ? opts[tab] : [['', l('اختر', 'Choose')], ...opts[tab]]} />{at.k === 'line' ? <FourAmounts key={at.id} id={at.id} /> : null}</div>
      <div className="card"><h3><T ar="تكلفة الخدمة الواحدة" en="Cost per service" /></h3>{acts.map((id) => { const k = costOf(s, id), a = s.acts.find((x) => x.id === id)!; return <div key={id} className="line small"><T x={a.name} />{k ? <b><T x={count(k.each, 'pound')} /></b> : <span className="muted"><T ar="لا توجد بيانات بعد" en="No data yet" /></span>}</div> })}{acts.length ? null : none}</div>
      {c?.body === UN.budget ? <Move /> : null}
      {shifts.length ? <div className="card"><h3><T ar="ما نُقل بين البنود" en="Moved between lines" /></h3>{shifts.map((x) => <div key={x.id} className="small"><p><b><T x={count(x.amount, 'pound')} /></b> · <N>{day(x.ts)}</N> · {x.why}</p><p className="muted"><T x={lineName(s, x.from)} /><To /><T x={lineName(s, x.to)} /></p></div>)}</div> : null}</div>
      <div className="card" data-focus><div className="row between"><h2><T ar="من الهدف إلى المؤشر" en="From goal to indicator" /></h2>{miss ? <Pill tone="yellow" x={l(`حلقات ناقصة: ${miss}`, `Missing links: ${miss}`)} /> : <Pill tone="green" x={l('السلسلة مكتملة', 'The chain is complete')} />}</div>
        <ol className="walk">{links.map((x) => <li key={x.id} className={x.miss ? 'miss' : 'on'}><b><T x={x.name} /></b>{x.rows.slice(0, 5).map((r, i) => <div key={i} className="small">{r.k && r.id && !(r.k === at.k && r.id === at.id) ? <button type="button" className="link-btn" onClick={() => go(r.k!, r.id!)}><T x={r.name.ar === r.name.en ? say(r.name.ar) : r.name} /></button> : <T x={r.name.ar === r.name.en ? say(r.name.ar) : r.name} />}{r.sub ? <span className="muted"> · <T x={r.sub} /></span> : null}</div>)}{x.rows.length > 5 ? <span className="small muted"><T ar={`و${x.rows.length - 5} غيرها`} en={`and ${x.rows.length - 5} more`} /></span> : null}
          {x.miss ? <div className="small"><Pill tone="red" x={l('حلقة ناقصة', 'Missing link')} /> {x.note ? <><T x={x.note} />. </> : null}<T ar="المسئول:" en="Responsible:" /> <T x={x.miss} /></div> : null}</li>)}</ol></div></div></>
}

// ---- The stock ledger ----
const STATE: Record<Asset['state'], [string, L]> = { ok: ['green', l('يعمل', 'Working')], repair: ['yellow', l('في الصيانة', 'In repair')], out: ['red', l('خارج الخدمة', 'Out of service')] }
const KIND: Record<Move['kind'], L> = { in: l('استلام', 'Received'), give: l('صرف لمريض', 'Dispensed'), use: l('استخدام', 'Used'), out: l('إعدام', 'Destroyed'), issue: l('تسليم لرائدة', 'Handed to a visitor'), ship: l('شحن إلى منشأة', 'Shipped out'), got: l('وصول شحنة', 'Shipment received') }
const LOW = 5, SOON = 90 * DAY
function Lot({ b, mine }: { b: Batch; mine: boolean }) {
  const { s, d } = useApp(), [n, setN] = useState(''), [why, setWhy] = useState(''), old = b.expiry <= NOW, tx = s.tx.find((x) => x.id === b.tx)
  return <details className="line-d"><summary className="small"><b><T x={goodName(b.item)} /></b> · <N>{b.qty.toLocaleString('en')}</N> {old ? <Pill tone="red" x={l('منتهي الصلاحية', 'Expired')} /> : b.qty < LOW ? <Pill tone="yellow" x={l('يقترب من النفاد', 'Running low')} /> : b.expiry < NOW + SOON ? <Pill tone="yellow" x={l('تنتهي صلاحيته قريبًا', 'Expires soon')} /> : null}</summary>
    <p className="small"><T ar="التشغيلة" en="Batch" /> <N>{b.no}</N> · <T ar="الصلاحية" en="Expiry" /> <N>{day(b.expiry)}</N> · {tx ? <><T ar="من" en="From" /> <N>{tx.no}</N></> : <T ar="رصيد سابق" en="Earlier stock" />}</p>
    {opens(capNow(s), 'money') ? <Btn kind="sm" ar="تتبّع المال" en="Follow the money" go={() => { d({ t: 'mo', k: 'item', id: b.item.replace('+', '') }); d({ t: 'nav', to: 'money' }) }} /> : null}
    {mine ? <div className="stack"><div className="grid"><label className="field"><T ar="الكمية" en="Quantity" /><input inputMode="numeric" value={n} onChange={(e) => setN(digits(e.target.value))} /></label><label className="field"><T ar="السبب" en="Reason" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label></div><Btn kind="sm" x={old ? l('سجّل الإعدام', 'Record destruction') : l('سجّل الاستخدام', 'Record use')} disabled={!n} go={() => { d({ t: 'stockUse', id: b.id, qty: +n, why }); setN('') }} /></div> : null}</details>
}
export function StockScreen() {
  const { s, d } = useApp(), c = capNow(s), own = c?.place.startsWith('f:') ? c.place.slice(2) : null, places = s.facs.filter((f) => s.ledger.some((b) => b.place === f.id) || s.assets.some((x) => x.place === f.id)), [at, setAt] = useState(own ?? 'mal'), [q, setQ] = useState(''), [all, setAll] = useState(false)
  const lots = s.ledger.filter((b) => b.place === at && !b.who && b.qty > 0), rank = (b: Batch) => (b.expiry <= NOW ? 0 : b.qty < LOW ? 1 : b.expiry < NOW + SOON ? 2 : 3), hit = lots.filter((b) => { const g = goodName(b.item); return !q || g.ar.includes(q) || g.en.toLowerCase().includes(q.toLowerCase()) }).sort((a, b) => rank(a) - rank(b) || a.expiry - b.expiry)
  const items = [...new Set(s.ledger.filter((b) => !b.who && b.place === at).map((b) => b.item))], moves = s.moves.filter((m) => m.place === at).slice(-8).reverse(), devices = s.assets.filter((x) => x.place === at), asks = carried(s).filter((b) => b.place === at && b.ordered), mine = !!c && ['stock', 'pharm'].includes(c.kind) && own === at, due = s.tx.filter((x) => x.goods && x.fac === at && x.status === 'open' && holder(x) === 'store')
  const missing = Object.keys(ITEMS).filter((k) => ITEMS[k].kind === 'med' && ITEMS[k].to === 'pharm' && !stockOf(s, at, k, NOW)), name = facOf(s, at)!.name
  return <><h2 className="h1"><T ar="رصيد المخازن والأجهزة" en="Stock and devices" /></h2><StopCard />
    {own ? <p className="muted"><T x={name} /></p> : <Pick x={l('المنشأة', 'Facility')} v={at} set={setAt} opts={places.map((f) => [f.id, f.name])} />}
    <div className="grid"><Kpi x={l('أصناف مسجلة', 'Items on record')} v={items.length} /><Kpi x={l('أصناف نفدت', 'Items run out')} v={missing.length} tone={missing.length ? 'red' : ''} /><Kpi x={l('تنتهي خلال 90 يومًا', 'Expiring in 90 days')} v={lots.filter((b) => b.expiry > NOW && b.expiry < NOW + SOON).length} tone="yellow" /><Kpi x={l('منتهية الصلاحية', 'Expired')} v={lots.filter((b) => b.expiry <= NOW).length} tone="red" /></div>
    {opens(c, 'track') ? <div className="row"><Btn kind="sm" ar="العبوات والشحنات والأجهزة" en="Packs, shipments and devices" go={() => d({ t: 'nav', to: 'track' })} /></div> : null}
    {missing.length ? <div className="card yellow"><b><T ar="نفد:" en="Run out:" /></b> <T x={l(missing.map((k) => ITEMS[k].name.ar).join('، '), missing.map((k) => ITEMS[k].name.en).join(', '))} /></div> : null}
    <div className="cols main"><div className="card" data-focus><h2><T ar="الأصناف" en="Items" /></h2><label className="field"><T ar="ابحث عن صنف" en="Find an item" /><input value={q} onChange={(e) => setQ(e.target.value)} /></label>{hit.length ? (all || q ? hit : hit.slice(0, Math.max(5, Math.min(10, hit.filter((b) => rank(b) < 3).length)))).map((b) => <Lot key={b.id} b={b} mine={mine} />) : none}{hit.length > 5 && !all && !q ? <Btn kind="sm" ar={`اعرض الكل (${hit.length})`} en={`Show all (${hit.length})`} go={() => setAll(true)} /> : null}</div>
      <div className="stack">{asks.length ? <div className="card"><h3><T ar="طلبات الرائدات" en="Visitors’ requests" /></h3>{asks.map((b) => <div key={b.id} className="line small"><span><T x={b.who!} /> · <T x={goodName(STRIP)} /></span>{mine ? <Btn kind="sm" ar="سلّم 100" en="Hand over 100" go={() => d({ t: 'stripSend', id: b.id })} /> : <Pill tone="yellow" x={l('ينتظر التسليم', 'Waiting')} />}</div>)}</div> : null}
        <Stops at={at} />
        {due.length ? <div className="card"><h3><T ar="مشتريات تنتظر الاستلام" en="Purchases to receive" /></h3>{due.map((x) => <div key={x.id} className="line small"><span><T x={x.goods!.name} /> · <N>{x.no}</N></span><Btn kind="sm" ar="افتح" en="Open" go={() => { d({ t: 'hub', sel: x.id }); d({ t: 'nav', to: 'hub' }) }} /></div>)}</div> : null}
        <div className="card"><h2><T ar="الأجهزة" en="Devices" /></h2>{devices.length ? devices.map((x) => <div key={x.id} className="stack"><div className="line small"><span><b><T x={x.name} /></b> · <N>{x.qty}</N><br /><span className="muted"><T x={x.keeper} /></span></span><Pill tone={STATE[x.state][0]} x={STATE[x.state][1]} /></div>{own === at && c && ['stock', 'exec'].includes(c.kind) ? <div className="row">{(Object.keys(STATE) as Asset['state'][]).filter((k) => k !== x.state).map((k) => <Btn key={k} kind="sm" x={STATE[k][1]} go={() => d({ t: 'assetSet', id: x.id, state: k })} />)}</div> : null}</div>) : none}</div>
        <div className="card"><h2><T ar="آخر الحركات" en="Latest movements" /></h2>{moves.length ? moves.map((m) => <div key={m.id} className="line small"><span><T x={KIND[m.kind]} /> · <T x={m.item ? goodName(m.item) : (s.assets.find((x) => x.id === m.batch)?.name ?? l('جهاز', 'Device'))} /> · <N>{m.qty}</N>{m.why ? ` · ${m.why}` : ''}</span><N>{day(m.ts)}</N></div>) : none}</div></div></div></>
}
