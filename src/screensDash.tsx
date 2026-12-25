import { opens } from './access'
import { capNow } from './accounts'
import { NowBoard } from './screensNow'
import type { Table } from './brief'
import { causeOf, CLEAR, codeOf, devicesOf, DOORS_OF, figureId, groupName, ITEMS_OF, lateFix, PERIODS, scopeOf, shareOf, UP, viewOf, type Dash, type Dev, type Door, type Look, type Row, type View } from './dash'
import { Icon } from './Icon'
import { rightsOf } from './powers'
import { districtName, facOf, govName } from './places'
import { l, type L } from './rules'
import { save } from './screensBrief'
import { Pick } from './screensHospital'
import { Btn, day, N, NOW, Pill, T, useApp } from './ui'
import { count } from './count'

const fmt = (n: number) => n.toLocaleString('en')
const LOOK: Record<Door, Record<Look, L>> = {
  dev: { all: l('الكل', 'All'), ok: l('يعمل', 'Working'), bad: l('لا يعمل', 'Not working'), late: l('تأخر إصلاحه', 'Repair is late') },
  staff: { all: l('الكل', 'All'), ok: l('مشغولة', 'Filled'), bad: l('شاغرة', 'Vacant'), late: l('متأخرة', 'Late') },
  perf: { all: l('الكل', 'All'), ok: l('في الحدود', 'Within limits'), bad: l('يحتاج إلى متابعة', 'Needs follow-up'), late: l('متأخر', 'Late') },
}
/** Two states in one bar, on one scale for the whole list. */
function Tone({ x, max, look }: { x: Row; max: number; look: Look }) {
  const w = (n: number) => ({ inlineSize: `${(100 * n) / max}%` })
  return <span className="two-tone" aria-hidden="true">{look === 'all' || look === 'ok' ? x.total - x.bad ? <i style={w(x.total - x.bad)} /> : null : null}{look === 'ok' ? null : look === 'late' ? x.late ? <i className="bad" style={w(x.late)} /> : null : x.bad ? <i className="bad" style={w(x.bad)} /> : null}</span>
}
const was = (x: Pick<Row, 'was' | 'total'>) => (x.was === null || !x.total ? null : Math.round((100 * x.was) / x.total))
function Line({ x, max, q, go }: { x: Row; max: number; q: Dash; go?: () => void }) {
  const old = was(x), now = shareOf(x)
  if (x.none) return <div className="dash-row"><span className="top"><b><T x={x.name} /></b><span className="muted"><T ar="لم ترد بيانات" en="No data received" /></span></span></div>
  const body = <><span className="top"><b><T x={x.name} /></b><span className="pct"><N>{fmt(x.v)}</N> · <N>{now}%</N></span></span><span className="stack" style={{ gap: 4 }}><Tone x={x} max={max} look={q.look} /><span className="small muted"><N>{fmt(x.bad)}</N> <T ar="من" en="of" /> <N>{fmt(x.total)}</N>{old === null ? null : <> · <T ar={`قبل ${count(q.days, 'day').ar}: ${old}%`} en={`${count(q.days, 'day').en} ago: ${old}%`} />{old === now ? null : <> · <T x={now > old ? l('زاد', 'Higher') : l('قلّ', 'Lower')} /></>}</>}</span></span></>
  return go ? <button type="button" className="dash-row" onClick={go}>{body}</button> : <div className="dash-row">{body}</div>
}
/** The real record of one device: its fault, its repair request, and what happened before. */
function Device({ x }: { x: Dev }) {
  const { s, d } = useApp(), c = capNow(s), f = x.fault, late = f && lateFix(f, NOW), mine = !!c && ['exec', 'stock'].includes(c.kind) && c.place === `f:${x.place}`
  return <details className={`card ${late ? 'edge-red' : ''}`} open={!!f} data-see={codeOf(x.place, x.kind, x.n)}><summary><b className="ltr">{codeOf(x.place, x.kind, x.n)}</b> {f ? <Pill tone={late ? 'danger' : 'red'} x={late ? l('تأخر إصلاحه', 'Repair is late') : l('لا يعمل', 'Not working')} /> : <Pill tone="green" x={l('يعمل', 'Working')} />}</summary>
    {f ? <div><div className="line"><T ar="متوقف منذ" en="Stopped since" /><b><N>{day(f.off)}</N> · <T x={count(Math.max(1, Math.round((NOW - f.off) / 86_400_000)), 'day')} /></b></div><div className="line"><T ar="السبب" en="Cause" /><b><T x={causeOf(f)} /></b></div>
      <div className="line"><T ar="طلب الإصلاح" en="Repair request" /><b>{f.asked ? <N>{day(f.asked)}</N> : <T ar="لا يوجد" en="None" />}</b></div>{f.due ? <div className="line"><T ar="الموعد المحدد" en="Promised date" /><b className={late ? 'danger' : ''}><N>{day(f.due)}</N></b></div> : null}
      {mine ? <div className="row">{f.asked ? null : <Btn kind="sm" ar="اطلب الإصلاح" en="Ask for the repair" go={() => d({ t: 'devAsk', id: f.id })} />}<Btn kind="sm fill" ar="عاد إلى العمل" en="It is working again" go={() => d({ t: 'devBack', id: f.id })} /></div> : null}</div> : null}
    {x.past.map((p) => <p key={p.id} className="small muted"><T ar="عطل سابق:" en="Earlier fault:" /> <T x={causeOf(p)} /> · <N>{day(p.off)} – {day(p.back!)}</N></p>)}{!f && !x.past.length ? <p className="muted"><T ar="لا أعطال مسجلة" en="No faults recorded" /></p> : null}</details>
}
function tableOf(q: Dash & { door: Door }, v: View, name: L): Table {
  const k = ITEMS_OF[q.door].find((x) => x.id === q.item), door = DOORS_OF.find((x) => x.id === q.door)!, n = (x: number): L => l(String(x), String(x)), none = l('لم ترد بيانات', 'No data received'), old = v.rows.some((x) => x.was !== null)
  return { id: `dashboard-${q.door}`, name, heads: [l('البيان', 'Name'), l('الإجمالي', 'Total'), k?.ok ?? door.ok, k?.bad ?? door.bad, l('النسبة %', 'Share %'), ...(old ? [l(`قبل ${q.days} يومًا %`, `${q.days} days ago %`)] : [])], rows: v.rows.map((x) => (x.none ? [x.name, none, none, none, none, ...(old ? [none] : [])] : [x.name, n(x.total), n(x.total - x.bad), n(x.bad), n(shareOf(x)), ...(old ? [n(was(x) ?? 0)] : [])])) }
}
export function Dashboard() {
  const { s, d } = useApp(), c = capNow(s), q = s.dash, set = (p: Partial<Dash>) => d({ t: 'dash', ...p })
  if (!scopeOf(s, c).length) return <p className="card muted"><T ar="لا توجد منشآت في نطاق هذه الوظيفة" en="No facilities fall under this post" /></p>
  const doors = <div className="doors no-print">{DOORS_OF.map((x) => <button type="button" key={x.id} className="btn with" aria-pressed={q.door === x.id} onClick={() => set({ door: x.id, ...(q.door === x.id ? {} : { dept: null, item: null, look: 'all' }), ...(q.door === x.id ? { item: null, ...UP } : {}) })}><Icon n={x.i} size={24} /><T x={x.name} /></button>)}</div>
  if (!q.door) return <>{c && opens(c, 'now') ? <NowBoard /> : null}<p className="muted"><T ar="اختر بابًا، ثم اضغط على أي رقم لتصل إلى مصدره" en="Choose a door, then press any figure to reach its source" /></p>
    <div className="grid wide">{DOORS_OF.map((x) => { const v = viewOf(s, c, { ...q, door: x.id }, NOW), worst = v.rows.find((r) => !r.none), go = () => set({ door: x.id, ...CLEAR, ...UP })
      return <button type="button" key={x.id} className="card door-card" onClick={go}><span className="row"><Icon n={x.i} size={28} /><b><T x={x.name} /></b></span>{x.id === 'perf' || !v.sum.total ? null : <><span className="num big">{fmt(v.sum.total)}</span><span><T x={x.unit} /> · <b><N>{shareOf(v.sum)}%</N></b> <T x={x.bad} /></span></>}{worst && v.sum.bad ? <span className="muted"><T ar="الأعلى نسبة:" en="Highest share:" /> <T x={worst.name} /> <b><N>{shareOf(worst)}%</N></b></span> : null}</button> })}</div></>
  const Q = { ...q, door: q.door }, v = viewOf(s, c, Q, NOW), door = DOORS_OF.find((x) => x.id === q.door)!, item = ITEMS_OF[q.door].find((x) => x.id === q.item), good = item?.ok ?? door.ok, bad = item?.bad ?? door.bad, mixed = q.door === 'perf' && !item, max = Math.max(1, ...v.rows.map((x) => x.v)), what = item?.name ?? (q.dept ? groupName(q.dept) : door.name), old = was(v.sum)
  const steps: [L, Partial<Dash>][] = [[door.name, { item: null, dept: null, ...UP }], ...(item ? [[item.name, { ...UP }] as [L, Partial<Dash>]] : []), ...(v.at.gov ? [[govName(v.at.gov), { dist: null, fac: null }] as [L, Partial<Dash>]] : []), ...(v.at.dist ? [[districtName(v.at.dist), { fac: null }] as [L, Partial<Dash>]] : []), ...(v.at.fac ? [[facOf(s, v.at.fac)!.name, {}] as [L, Partial<Dash>]] : [])]
  const open = (x: Row) => set(v.level === 'item' ? { item: x.id } : v.level === 'gov' ? { gov: x.id } : v.level === 'dist' ? { gov: v.at.gov, dist: x.id } : { gov: v.at.gov, dist: v.at.dist, fac: x.id })
  const heads: Record<View['level'], L> = { item: l('حسب النوع', 'By item'), gov: l('حسب {governorate}', 'By {governorate}'), dist: l('حسب الإدارة الصحية', 'By health district'), fac: l('حسب المنشأة', 'By facility'), end: l('السجلات', 'Records') }, tab = tableOf(Q, v, what)
  // Patients, readings and villages are not one count: each indicator keeps its own scale, and no total is drawn.
  const rows = (xs: Row[]) => xs.map((x) => <Line key={x.id} x={x} max={mixed ? Math.max(1, x.total) : max} q={q} go={() => open(x)} />), changed = q.dept || q.item || q.look !== 'all' || q.days !== 30, issue = !!c && c.kind !== 'aide' && c.kind !== 'auditor' && rightsOf(c.id).order
  const devs = v.level === 'end' && q.door === 'dev' && q.item ? devicesOf(s, v.at.fac!, q.item, q.look, NOW) : []
  return <>{doors}
    <nav className="path no-print" aria-label={s.lang === 'en' ? 'Path' : 'المسار'}>{steps.map(([n, p], i) => <span key={i}>{i ? <span aria-hidden="true">› </span> : null}{i === steps.length - 1 ? <b aria-current="page"><T x={n} /></b> : <button type="button" className="link-btn" onClick={() => set(p)}><T x={n} /></button>}</span>)}</nav>
    <div className="dash-f no-print" role="group" aria-label={s.lang === 'en' ? 'Filters' : 'التصفية'}>
      {q.door === 'dev' ? <Pick x={l('الفترة', 'Period')} v={String(q.days)} set={(x) => set({ days: +x })} opts={PERIODS.map((n) => [String(n), l(`مقارنة بما قبل ${n} يومًا`, `Compared with ${n} days ago`)])} /> : null}
      {v.depts.length > 1 || q.dept ? <Pick x={l('القسم', 'Department')} v={q.dept ?? ''} set={(x) => set({ dept: x || null, ...(x && item && item.group !== x ? { item: null } : {}) })} opts={[['', l('كل الأقسام', 'All departments')], ...v.depts.map((x) => [x, groupName(x)] as [string, L])]} /> : null}
      <Pick x={l('النوع', 'Item')} v={q.item ?? ''} set={(x) => set({ item: x || null })} opts={[['', l('الكل', 'All')], ...(item && !v.items.includes(item) ? [item] : []).concat(v.items).map((x) => [x.id, x.name] as [string, L])]} />
      <Pick x={l('الحالة', 'State')} v={q.look} set={(x) => set({ look: x as Look })} opts={v.looks.map((x) => [x, LOOK[Q.door][x]])} />
      <Btn kind="sm" ar="امسح التصفية" en="Clear filters" disabled={!changed} go={() => set(CLEAR)} /></div>
    <section className="card brief" data-focus><div className="row between"><div><h2><T x={what} /></h2>{mixed ? <p className="muted"><T ar="اختر مؤشرًا لترى أماكنه" en="Choose an indicator to see its places" /></p> : <p className="num big">{fmt(v.sum.v)}</p>}</div><span className="row no-print">{issue && v.sum.bad && !mixed ? <Btn kind="fill" ar="أصدر قرارًا" en="Issue a decision" go={() => { d({ t: 'net', tab: 'orders', sel: `new:${figureId(Q, v.at)}` }); d({ t: 'nav', to: 'between' }) }} /> : null}</span></div>
      <p className="key"><span><i /><T x={good} />{mixed ? null : <> <b><N>{fmt(v.sum.total - v.sum.bad)}</N></b></>}</span><span><i className="bad" /><T x={bad} />{mixed ? null : <> <b><N>{fmt(v.sum.bad)}</N></b> · <b><N>{shareOf(v.sum)}%</N></b></>}</span>{v.sum.late ? <span><Pill tone="danger" x={l(`تأخر إصلاح ${v.sum.late}`, `${v.sum.late} repairs late`)} /></span> : null}</p>
      {old === null ? null : <p><T ar={`قبل ${count(q.days, 'day').ar}: ${old}%، والآن ${shareOf(v.sum)}%`} en={`${count(q.days, 'day').en} ago: ${old}%, now ${shareOf(v.sum)}%`} /></p>}
      <p className="small muted">{v.latest ? <><T ar="بيانات" en="Data of" /> <N>{day(v.latest)}</N> · </> : null}{v.of === 1 ? v.sent ? <T ar="المنشأة أرسلت بياناتها" en="The facility has reported" /> : <T ar="لم ترد بيانات" en="No data received" /> : <T ar={`أرسلت ${v.sent} من ${count(v.of, 'facility').ar}`} en={`${v.sent} of ${count(v.of, 'facility').en} reported`} />}</p>
      {v.rows.length ? <><div className="row between"><h3><T x={heads[v.level]} /></h3><div className="row no-print"><Btn kind="sm" ar="الأعلى نسبة" en="Highest share" pressed={q.sort === 'share'} go={() => set({ sort: 'share' })} /><Btn kind="sm" ar="الأكبر عددًا" en="Largest count" pressed={q.sort === 'n'} go={() => set({ sort: 'n' })} /></div></div>
        {q.table ? <div className="scroll" tabIndex={0}><table><thead><tr>{tab.heads.map((h) => <th key={h.en} scope="col"><T x={h} /></th>)}</tr></thead><tbody>{tab.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}><T x={x} /></td>)}</tr>)}</tbody></table></div>
          : v.level === 'item' && q.door === 'dev' && !q.dept ? [...new Set(v.rows.map((x) => x.group!))].map((g) => <div key={g} className="dash-rows"><h4><button type="button" className="link-btn" onClick={() => set({ dept: g })}><T x={groupName(g)} /></button></h4>{rows(v.rows.filter((x) => x.group === g))}</div>)
          : <div className="dash-rows">{rows(v.rows)}</div>}
        <div className="row no-print"><Btn kind="sm" x={q.table ? l('اعرضه رسمًا', 'Show as bars') : l('اعرضه جدولًا', 'Show as a table')} pressed={q.table} go={() => set({ table: !q.table })} /><Btn kind="sm" ar="اطبع" en="Print" go={() => window.print()} /><Btn kind="sm" ar="نزّل الجدول" en="Download the table" go={() => save(tab, s.lang === 'en' ? 'en' : 'ar')} /></div></>
        : v.level === 'end' ? v.sent ? null : <p className="card muted"><T ar="لم ترد بيانات" en="No data received" /></p> : <p className="muted"><T ar="لا توجد سجلات بهذه التصفية" en="No records under these filters" /></p>}</section>
    {devs.length ? <section className="stack"><h2><T x={heads.end} /></h2><div className="grid wide">{devs.map((x) => <Device key={x.n} x={x} />)}</div></section> : null}
    {v.level === 'end' && q.door !== 'dev' ? <div className="row no-print"><Btn kind="sm" x={q.door === 'staff' ? l('افتح العجز والتكليف', 'Open shortage and placement') : l('افتح الخريطة الصحية', 'Open the health map')} go={() => d({ t: 'nav', to: q.door === 'staff' ? 'staff' : 'healthmap' })} /></div> : null}
    {q.door === 'perf' ? <div className="row no-print"><Btn kind="sm" ar="مؤشرات زمن الخدمة" en="Service time indicators" go={() => d({ t: 'nav', to: 'kpis' })} /></div> : null}</>
}
