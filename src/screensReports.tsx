import { useState } from 'react'
import { capNow, type Cap } from './accounts'
import { nodeOf } from './org'
import { titleOf } from './people'
import { AGES, COVERS, DEPTS4, DOSE_NAME, GROUP_NAME, measureOf, MEASURES, type Group, type Measure } from './profile/main/measures'
import { answer, changes, fields, fromKey, hasWhy, keyOf, LAST, linkOf, monthName, near, newQuery, partName, placesFor, scopeOf, show, total, understand, type Answer, type By, type Query, type Vs } from './report'
import { doers, EVERY, mySaved, passes, placed, sumOf, UNREAD, type Every } from './reports'
import { l, type L } from './rules'
import { StopCard } from './screensHospital'
import { csvOf, saveFile, xlsx } from './sheet'
import type { State } from './state'
import { Btn, day, N, NOW, Pill, Rows, T, useApp, useT } from './ui'

const BYS: [By, L][] = [['place', l('المكان', 'Place')], ['month', l('الشهر', 'Month')], ['age', l('العمر', 'Age')], ['sex', l('النوع', 'Sex')], ['dep', l('القسم', 'Department')], ['cover', l('التغطية', 'Cover')], ['why', l('السبب', 'Reason')]]
const VS: [Vs, L][] = [['before', l('الفترة السابقة', 'Period before')], ['target', l('المستهدف', 'Target')], ['peers', l('أماكن مشابهة', 'Similar places')]]
const SPANS: [string, L, number, number][] = [['1', l('هذا الشهر', 'This month'), LAST, LAST], ['p', l('الشهر الماضي', 'Last month'), LAST - 1, LAST - 1], ['3', l('آخر 3 أشهر', 'Last 3 months'), LAST - 2, LAST], ['12', l('آخر 12 شهرًا', 'Last 12 months'), LAST - 11, LAST], ['24', l('كل السجل', 'All records'), 0, LAST]]
const kindName = (m: Measure): L => (m.unit === 'p' ? l('ما نسبة', 'What share') : ['min', 'day', 'hour'].includes(m.unit) ? l('ما زمن', 'How long') : m.unit === 'k' ? l('كم لكل 1,000', 'How many per 1,000') : l('ما متوسط', 'What average'))
const Pick = <K extends string>({ x, v, xs, set }: { x: L; v: K; xs: [K, L][]; set: (k: K) => void }) => { const t = useT(); return <label className="field"><T x={x} /><select value={v} onChange={(e) => set(e.target.value as K)}>{xs.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label> }
const placeName = (s: State, id: string) => placesFor(s, 'all').find((p) => p.id === id)?.name ?? l(id, id)
const spanName = (q: Query): L => (q.from === q.to ? monthName(q.to) : l(`${monthName(q.from).ar} إلى ${monthName(q.to).ar}`, `${monthName(q.from).en} to ${monthName(q.to).en}`))
const whom = (q: Query): L[] => [q.ill === 'htn' ? l('مرضى الضغط', 'People with high blood pressure') : q.ill === 'dm' ? l('مرضى السكر', 'People with diabetes') : null, q.age !== undefined ? AGES[q.age] : null, q.sex ? partName({} as State, 'sex', q.sex) : null, q.cover ? COVERS[q.cover] : null, q.dep ? DEPTS4[q.dep] : null].filter((x): x is L => !!x)
export const asText = (s: State, q: Query): L => { const m = measureOf(q.m), p = placeName(s, q.at), w = whom(q), t = spanName(q); return l([m.name.ar, ...w.map((x) => x.ar), p.ar, t.ar].join(' · '), [m.name.en, ...w.map((x) => x.en), p.en, t.en].join(' · ')) }

/** The line over time, the usual band around it, and the target. Press a month to read it. */
function Line({ a }: { a: Answer }) {
  const t = useT(), pts = a.trend.filter((p) => p.v !== null) as { m: number; v: number }[], [at, set] = useState<number | null>(null)
  if (pts.length < 3) return null
  const top = Math.max(...pts.map((p) => p.v), a.hi, a.m.target) * 1.08, low = Math.max(0, Math.min(...pts.map((p) => p.v), a.lo, a.m.target) * 0.9), W = 640, H = 190, x = (m: number) => 14 + (m * (W - 28)) / Math.max(1, a.trend.length - 1), y = (v: number) => H - 12 - ((v - low) / (top - low || 1)) * (H - 28), sel = pts.find((p) => p.m === at) ?? pts.find((p) => p.m === a.q.to) ?? pts.at(-1)!
  return <figure className="rline"><figcaption className="small"><b><T x={monthName(sel.m)} /></b>: <T x={show(a.m, sel.v)} />{a.hi ? <span className="muted"> · <T ar="المعتاد" en="Usual" /> <N>{a.lo}–{a.hi}</N></span> : null} <span className="muted">· <T ar="المستهدف" en="Target" /> <T x={show(a.m, a.m.target)} /></span></figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${t(a.m.name)}: ${pts.slice(-6).map((p) => p.v).join(', ')}`} style={{ direction: 'ltr' }}>
      {a.hi ? <rect x={x(0)} width={x(a.trend.length - 1) - x(0)} y={y(a.hi)} height={Math.max(2, y(a.lo) - y(a.hi))} fill="#d5ece6" /> : null}
      <line x1={x(0)} x2={x(a.trend.length - 1)} y1={y(a.m.target)} y2={y(a.m.target)} stroke="#566761" strokeDasharray="5 5" />
      <polyline points={pts.map((p) => `${x(p.m)},${y(p.v)}`).join(' ')} fill="none" stroke="#0c6e5e" strokeWidth="2" strokeLinejoin="round" />
      {pts.map((p) => <g key={p.m}><circle cx={x(p.m)} cy={y(p.v)} r={p.m === sel.m ? 6 : 3} fill={p.m === a.q.to && a.odd ? '#c5302b' : '#0c6e5e'} stroke="#fff" strokeWidth="2" /><rect x={x(p.m) - 13} width="26" y="0" height={H} fill="transparent" onPointerEnter={() => set(p.m)} onClick={() => set(p.m)}><title>{`${t(monthName(p.m))}: ${t(show(a.m, p.v))}`}</title></rect></g>)}
    </svg><div className="row between small muted" style={{ direction: 'ltr' }}><T x={monthName(0)} /><T x={monthName(a.trend.length - 1)} /></div></figure>
}
const valueOf = (a: Answer): L => (a.none ? l('لا بيانات بعد', 'No data yet') : a.small ? l('أقل من 10', 'Fewer than 10') : a.q.as === 'count' && ['p', 'k'].includes(a.m.unit) ? near(a.f.k) : show(a.m, a.f.v))
/** The parts of an answer: bars that can be compared, and the same figures as a table. */
function Parts({ a, go }: { a: Answer; go?: (id: string) => void }) {
  const t = useT(), why = a.q.by === 'why', many = a.q.as === 'count' && ['p', 'k'].includes(a.m.unit) && !why, size = (p: (typeof a.parts)[number]) => (p.f ? (many ? p.f.k : p.f.v ?? -1) : -1), unit = (v: number): L => (why ? l(`${v}%`, `${v}%`) : show(a.m, v)), xs = a.q.by === 'month' ? a.parts : [...a.parts].sort((x, y) => size(y) - size(x)), max = Math.max(1, ...xs.map(size)), seen = xs.filter((p) => p.f)
  if (a.small || a.none || !xs.length) return null
  return <><div className="bars" role="table" aria-label={t(l('تقسيم الرقم', 'The figure by part'))}>{a.q.by !== 'month' && (seen.length > 1 || xs.length > 1) ? xs.map((p) => <div key={p.id} role="row" className="bar-row"><span role="cell" className="bar-x">{go && p.f ? <button type="button" className="link" onClick={() => go(p.id)}><T x={p.name} /></button> : <T x={p.name} />}</span><span role="cell" className="bar-track">{p.f?.v ? <span className="bar-fill" style={{ inlineSize: `${(Math.max(0, size(p)) / max) * 100}%` }} /> : null}</span><b role="cell" className="bar-v">{p.f && p.f.v !== null ? many ? <><T x={near(p.f.k)} /> <span className="small muted"><T x={unit(p.f.v)} /></span></> : <T x={unit(p.f.v)} /> : <span className="small muted">{p.none ? <T ar="لا بيانات" en="No data" /> : <T ar="أقل من 10" en="Under 10" />}</span>}</b></div>) : null}</div>
    <details className="small"><summary><T ar="الأرقام في جدول" en="The figures as a table" /></summary><Rows heads={[BYS.find(([k]) => k === a.q.by)![1], l('الرقم', 'Figure'), l('محسوب من', 'Counted from')]} rows={a.parts.map((p) => [p.name, p.f && p.f.v !== null ? (many ? near(p.f.k) : unit(p.f.v)) : p.none ? l('لا بيانات', 'No data') : l('أقل من 10', 'Fewer than 10'), p.f ? total(p.f) : l('مخفي', 'Hidden')])} /></details></>
}
export function Definition({ m }: { m: Measure }) {
  const row = (ar: string, en: string, x: L) => <div className="line small"><T ar={ar} en={en} /><b><T x={x} /></b></div>
  return <div className="card soft">{row('السؤال', 'Question', m.ask)}{row('نعدّ', 'We count', m.num)}{row('من بين', 'Out of', m.den)}{row('لا يدخل', 'Left out', m.not)}{row('المصدر', 'Source', m.src)}{row('المستهدف', 'Target', show(m, m.target))}{row('الأفضل', 'Better when', m.up ? l('أعلى', 'Higher') : l('أقل', 'Lower'))}{row('يُقرأ معه', 'Read beside it', m.pair)}{row('عند الخروج عن الحد', 'Outside the limit', m.act)}{row('المالك', 'Owner', nodeOf(m.owner)?.name ?? l(`إدارة ${m.owner}`, `Department ${m.owner}`))}{row('الفترة', 'Period', l('شهر ميلادي', 'A calendar month'))}{row('نسخة التعريف', 'Definition version', l(`${m.v}`, `${m.v}`))}</div>
}

function Reply({ q, set }: { q: Query; set: (q: Query) => void }) {
  const { s, d } = useApp(), t = useT(), c = capNow(s), a = answer(s, q), [open, setOpen] = useState<'' | 'how' | 'task' | 'save' | 'file' | 'send'>(''), [text, setText] = useState(''), xs = doers(q.at, q.m), [to, setTo] = useState(xs[0]), [done, setDone] = useState(false)
  const versus = q.vs === 'target' ? a.m.target : q.vs === 'peers' ? a.peers : a.before, lead = !!c?.lead || c?.kind === 'aide', lack = a.grey || a.none, name = asText(s, q), act = (k: typeof open) => { setOpen(open === k ? '' : k); setText(''); setDone(false) }
  const meta = (): string[][] => { const lang = s.lang === 'en' ? 'en' : 'ar', y = (x: L) => t(x), g = (ar: string, en: string) => (lang === 'en' ? en : ar); return [[g('السؤال', 'Question'), y(name)], [g('الرقم', 'Figure'), y(valueOf(a))], [g('نعدّ', 'We count'), y(a.m.num)], [g('من بين', 'Out of'), y(a.m.den)], [g('محسوب من', 'Counted from'), y(total(a.f))], [g('تاريخ السحب', 'Taken on'), day(NOW)], [g('نسخة البيانات', 'Data version'), `${y(monthName(q.to))} · ${a.m.v}`], [g('الوظيفة', 'Post'), c ? y(titleOf(c.id)) : ''], [g('رقم التحقق', 'Check number'), sumOf(`${keyOf(q)}|${a.f.n}|${a.f.k}|${a.f.v}`)], [g('تنبيه', 'Note'), g('بيانات توضيحية مختلقة', 'Invented sample data')], [], [y(BYS.find(([k]) => k === q.by)![1]), g('الرقم', 'Figure'), g('محسوب من', 'Counted from')], ...a.parts.map((p) => [y(p.name), p.f && p.f.v !== null ? (q.by === 'why' ? `${p.f.v}%` : y(show(a.m, p.f.v))) : p.none ? g('لا بيانات', 'No data') : g('أقل من 10', 'Fewer than 10'), p.f ? y(total(p.f)) : ''])] }
  const take = (kind: 'csv' | 'xls' | 'pdf') => { d({ t: 'rpFile', q, kind, why: text }); if (text.trim().length < 5) return; const f = `tammeny-demo-${q.m}-${q.at}`; if (kind === 'csv') saveFile(`${f}.csv`, csvOf(meta()), 'text/csv;charset=utf-8'); else if (kind === 'xls') saveFile(`${f}.xlsx`, xlsx(meta(), s.lang !== 'en'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); else setTimeout(() => window.print(), 50) }
  const link = `${location.origin}${location.pathname}?page=reports&ask=${encodeURIComponent(linkOf(q))}`
  return <section className={`card a4 reply ${a.grey ? 'grey' : ''}`} data-focus>
    <div><p className="small muted"><T x={name} /></p><p className="kpi-big"><T x={valueOf(a)} /></p>
      {a.none || a.small ? null : <p><T ar={`${near(a.f.k).ar} من ${total(a.f).ar}`} en={`${near(a.f.k).en} of ${total(a.f).en}`} />{['min', 'day', 'hour', 'avg', 'pt'].includes(a.m.unit) ? null : <span className="small muted"> · <T x={a.m.num} /> · <T ar="من" en="out of" /> <T x={a.m.den} /></span>}</p>}</div>
    <div className="row">{a.none ? null : a.grey ? <Pill tone="gray" x={l(`ينقص ${a.f.gaps}% من السجلات`, `${a.f.gaps}% of records are incomplete`)} /> : <Pill tone={a.quality >= 90 ? 'green' : 'yellow'} x={l(`جودة البيانات ${a.quality}%`, `Data quality ${a.quality}%`)} />}
      {a.odd ? <Pill tone="yellow" x={l('تغير غير معتاد', 'Unusual change')} /> : a.hi && !a.none ? <Usual a={a} /> : null}
      {a.range ? <Pill tone="yellow" x={l(`عدد قليل: بين ${a.range[0]}% و${a.range[1]}%`, `Small number: between ${a.range[0]}% and ${a.range[1]}%`)} /> : null}</div>
    {a.none ? <p><T ar="لا سجلات هنا. قد يكون المكان لا يسجل، وليس بلا مشكلات." en="No records here. The place may simply not be recording." /></p> : a.small ? <p><T ar="المجموعة صغيرة، فلا يظهر رقمها حماية لأصحابها." en="The group is small, so its figure is hidden to protect people." /></p> : <>
      {versus === null ? null : <p><T x={VS.find(([k]) => k === q.vs)![1]} />: <b><T x={show(a.m, versus)} /></b>{q.vs === 'before' ? <span className="small muted"> · <T ar="حدث بعده، ولا يعني أنه بسببه" en="It came after, which does not mean because of it" /></span> : null}</p>}
      {a.slow ? <p className="small"><T ar="أبطأ 10%:" en="Slowest 10%:" /> <T x={show(a.m, a.slow)} /> <T ar="أو أكثر" en="or more" /></p> : null}
      {q.m === '17.1' ? <p className="small"><T ar="ومعه من لم يسجل شيئًا:" en="Beside it, those who recorded nothing:" /> <b><T x={near(a.f.n * 2)} /></b></p> : null}
      <Line a={a} /><Parts a={a} go={q.by === 'place' && q.at !== a.parts[0]?.id ? (id) => set({ ...q, at: id, by: 'dep' }) : q.by === 'dep' ? (id) => set({ ...q, dep: id, by: hasWhy(q.m) ? 'why' : 'age' }) : undefined} /></>}
    <div className="row no-print"><Btn kind="sm" ar="كيف حُسب؟" en="How was it counted?" pressed={open === 'how'} go={() => act('how')} />
      {hasWhy(q.m) && q.by !== 'why' ? <Btn kind="sm" ar="لماذا؟" en="Why?" go={() => set({ ...q, by: 'why' })} /> : null}
      <Btn kind="sm" ar="من هم؟" en="Who are they?" go={() => { d({ t: 'rpNames', q }); set({ ...q, by: 'age' }) }} />
      {lead ? <Btn kind="sm fill" x={lack ? l('اطلب استكمال البيانات', 'Ask to complete the data') : l('أصدر تكليفًا', 'Give a task')} pressed={open === 'task'} go={() => act('task')} /> : null}
      <Btn kind="sm" ar="احفظ" en="Save" pressed={open === 'save'} go={() => act('save')} /><Btn kind="sm" ar="نزّل" en="Download" pressed={open === 'file'} go={() => act('file')} />
      {lead ? <Btn kind="sm" ar="اعتمده للنشر" en="Approve to publish" pressed={open === 'send'} go={() => act('send')} /> : null}<Btn kind="sm" x={done ? l('نُسخ الرابط', 'Link copied') : l('انسخ الرابط', 'Copy the link')} go={() => { void navigator.clipboard?.writeText(link); setDone(true) }} /></div>
    {open === 'how' ? <Definition m={a.m} /> : null}
    {open === 'task' ? <div className="stack no-print"><Pick x={l('إلى', 'To')} v={to} xs={xs.map((x) => [x, titleOf(x)])} set={setTo} /><label className="field"><T ar="المطلوب" en="What is needed" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div><Btn kind="fill" ar="أرسل التكليف" en="Send the task" disabled={!text.trim()} go={() => { d({ t: 'rpTask', q, to, what: text, ...(lack ? { fix: true } : {}) }); setOpen('') }} /></div></div> : null}
    {open === 'save' || open === 'send' ? <div className="stack no-print"><label className="field"><T ar="اسم التقرير" en="Report name" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div><Btn kind="fill" x={open === 'save' ? l('احفظ', 'Save') : l('جمّد الرقم وأرسله للمراجعة', 'Freeze it and send for checking')} disabled={!text.trim()} go={() => { d({ t: open === 'save' ? 'rpSave' : 'rpSend', q, name: text } as never); setOpen('') }} /></div></div> : null}
    {open === 'file' ? <div className="stack no-print"><label className="field"><T ar="سبب التنزيل" en="Why you need the file" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><div className="row"><Btn ar="CSV" en="CSV" disabled={text.trim().length < 5} go={() => take('csv')} /><Btn ar="Excel" en="Excel" disabled={text.trim().length < 5} go={() => take('xls')} /><Btn ar="PDF للطباعة" en="PDF to print" disabled={text.trim().length < 5} go={() => take('pdf')} /></div></div> : null}
    <StopCard />
  </section>
}

function Ask({ c, first }: { c: Cap | null; first: Query | null }) {
  const { s, d } = useApp(), t = useT(), scope = c ? scopeOf(c) : 'all', places = placesFor(s, scope), [q, setQ] = useState<Query>(first ?? { ...newQuery('16', places[0]?.id ?? 'all') }), [out, setOut] = useState<Query | null>(first), [text, setText] = useState(''), [pick, setPick] = useState<string[]>([]), [lost, setLost] = useState(false)
  const run = (x: Query) => { setQ(x); setPick([]); d({ t: 'rpAsk', q: x }); setOut(x) }
  const read = () => { const h = understand(s, text, scope); setLost(!h); if (!h) return; setQ(h.q); setOut(null); setPick(h.pick.length > 1 ? h.pick : []) }
  const blocked = !!s.stop && !!out && !s.rep.asks.some((x) => x.key === keyOf(out) && x.by === (c?.id ?? 'demo')), sp = SPANS.find((x) => x[2] === q.from && x[3] === q.to)?.[0] ?? '1', ages: [string, L][] = [['', l('كل الأعمار', 'All ages')], ...AGES.map((x, i): [string, L] => [`${i}`, x])]
  if (!places.length) return <p className="card"><T ar="لا يوجد مكان في نطاقك. افتح التقارير الجاهزة." en="No place is in your scope. Open the ready reports." /></p>
  return <>
    <form className="card" onSubmit={(e) => { e.preventDefault(); read() }}><label className="field"><T ar="اكتب سؤالك" en="Write your question" /><input value={text} onChange={(e) => setText(e.target.value)} placeholder={t(l('كم مريض ضغط فوّت جرعته الشهر الماضي؟', 'How many missed a dose last month?'))} /></label><div className="row"><Btn kind="fill" ar="افهم السؤال" en="Read the question" disabled={text.trim().length < 3} go={read} />{[l('كم مريضًا فوّت جرعته؟', 'How many missed a dose?'), l('كم مريضًا اشتكى؟', 'How many complained?')].map((x) => <Btn key={x.en} kind="sm" x={x} go={() => { const h = understand(s, x.ar, scope)!; setText(t(x)); setLost(false); setQ(h.q); setOut(null); setPick(h.pick.length > 1 ? h.pick : []) }} />)}</div>
      {lost ? <p><T ar="لم نجد مؤشرًا بهذه الكلمات. اختر من القائمة." en="No measure matches these words. Choose from the list." /></p> : null}</form>
    {pick.length ? <section className="card" data-focus><h2><T ar="أيها تقصد؟" en="Which do you mean?" /></h2>{pick.map((id) => <button type="button" key={id} className="task" onClick={() => run({ ...q, m: id, by: id === '16' ? 'dep' : q.by })}><span><b><T x={DOSE_NAME[id]?.[0] ?? measureOf(id).name} /></b><br /><span className="small"><T x={DOSE_NAME[id]?.[1] ?? measureOf(id).ask} /></span></span></button>)}</section> : null}
    <details className="card" open={!pick.length && !out}><summary><b><T ar="السؤال بالاختيار" en="Build the question" /></b></summary>
      <div className="cols two"><label className="field"><T ar="المؤشر" en="Measure" /><select value={q.m} onChange={(e) => setQ({ ...q, m: e.target.value })}>{(Object.keys(GROUP_NAME) as Group[]).map((g) => <optgroup key={g} label={t(GROUP_NAME[g])}>{MEASURES.filter((m) => m.group === g).map((m) => <option key={m.id} value={m.id}>{t(m.name)}</option>)}</optgroup>)}</select></label>
        <Pick x={l('السؤال', 'Question')} v={q.as} xs={[['value', kindName(measureOf(q.m))], ['count', l('كم عدد', 'How many')]]} set={(as) => setQ({ ...q, as })} />
        <Pick x={l('المكان', 'Place')} v={q.at} xs={places.map((p) => [p.id, p.name])} set={(at) => setQ({ ...q, at })} />
        <Pick x={l('الفترة', 'Period')} v={sp} xs={SPANS.map((x) => [x[0], x[1]])} set={(k) => { const x = SPANS.find((y) => y[0] === k)!; setQ({ ...q, from: x[2], to: x[3] }) }} />
        <Pick x={l('العمر', 'Age')} v={q.age === undefined ? '' : `${q.age}`} xs={ages} set={(v) => setQ({ ...q, age: v === '' ? undefined : +v })} />
        <Pick x={l('النوع', 'Sex')} v={q.sex ?? ''} xs={[['', l('الجميع', 'Everyone')], ['m', l('ذكور', 'Men and boys')], ['f', l('إناث', 'Women and girls')]]} set={(v) => setQ({ ...q, sex: (v || undefined) as Query['sex'] })} />
        <Pick x={l('المرض', 'Condition')} v={q.ill ?? ''} xs={[['', l('الكل', 'All')], ['htn', l('ضغط', 'High blood pressure')], ['dm', l('سكر', 'Diabetes')]]} set={(v) => setQ({ ...q, ill: (v || undefined) as Query['ill'] })} />
        <Pick x={l('التغطية', 'Cover')} v={q.cover ?? ''} xs={[['', l('الكل', 'All')], ...Object.entries(COVERS)]} set={(v) => setQ({ ...q, cover: v || undefined })} />
        <Pick x={l('مقسمًا حسب', 'Split by')} v={q.by} xs={BYS.filter(([k]) => k !== 'why' || hasWhy(q.m))} set={(by) => setQ({ ...q, by })} />
        <Pick x={l('مقارنة بـ', 'Compared with')} v={q.vs} xs={VS} set={(vs) => setQ({ ...q, vs })} /></div>
      <div><Btn kind="fill" ar="اعرض الإجابة" en="Show the answer" go={() => run({ ...q, by: q.by === 'why' && !hasWhy(q.m) ? 'place' : q.by })} /></div></details>
    {out && !blocked ? <Reply key={keyOf(out)} q={out} set={run} /> : blocked ? <StopCard /> : null}
  </>
}
function Mine({ c }: { c: Cap }) {
  const { s, d } = useApp(), xs = mySaved(s, c), [open, setOpen] = useState<string | null>(null), off = s.rep.official.filter((x) => x.by === c.id), [why, setWhy] = useState('')
  return <><Tasks c={c} />
    <h2><T ar="تقارير محفوظة" en="Saved reports" /></h2>{xs.length ? xs.map((x) => { const a = answer(s, x.q), own = x.by === c.id; return <div key={x.id} className="card"><div className="row between"><b><T x={l(x.name, x.id === 'sv1' ? 'Left before being seen, at the hospital' : x.id === 'sv2' ? 'Diabetes on target' : x.name)} /></b><b><T x={valueOf(a)} /></b></div>
      {passes(s, x) ? <Pill tone="red" x={l('تجاوز الحد الذي وضعته', 'Past the limit you set')} /> : null}
      {own && x.unread >= UNREAD ? <div className="task yellow"><span className="grow"><T ar="لم يُفتح آخر 3 مرات. هل نوقفه؟" en="Not opened the last 3 times. Stop it?" /></span><Btn kind="sm" ar="أوقفه" en="Stop it" go={() => d({ t: 'rpSet', id: x.id, drop: true })} /><Btn kind="sm" ar="أبقه" en="Keep it" go={() => d({ t: 'rpSet', id: x.id, keep: true })} /></div> : null}
      <div className="row"><Btn kind="sm fill" ar="افتح" en="Open" pressed={open === x.id} go={() => { setOpen(open === x.id ? null : x.id); d({ t: 'rpRead', id: x.id }) }} />{own ? <>{(Object.keys(EVERY) as Every[]).map((k) => <Btn key={k} kind="sm" x={EVERY[k]} pressed={x.every === k} go={() => d({ t: 'rpSet', id: x.id, every: x.every === k ? null : k })} />)}<Btn kind="sm" ar="نبّهني عند تجاوز المستهدف" en="Tell me past the target" pressed={x.limit !== undefined} go={() => d({ t: 'rpSet', id: x.id, limit: x.limit === undefined ? a.m.target : null })} />{x.q.at === 'mal' && !x.to.length ? <Btn kind="sm" ar="شاركه مع مدير الأطباء" en="Share with the medical director" go={() => d({ t: 'rpSet', id: x.id, to: 'meddir@f:mal' })} /> : null}</> : <Pill x={l('شاركه معك زميل', 'Shared with you')} />}</div>
      {open === x.id ? <><Line a={a} /><Parts a={a} /></> : null}</div> }) : <p className="card small muted"><T ar="لا تقارير بعد. اسأل ثم احفظ." en="No reports yet. Ask, then save." /></p>}
    {off.length ? <h2><T ar="أرقام معتمدة" en="Approved figures" /></h2> : null}{off.map((x) => { const st = placed(x, s), last = !off.some((y) => y.name === x.name && y.ver > x.ver); return <div key={x.id} className="card"><div className="row between"><b>{x.name} · <T ar={`نسخة ${x.ver}`} en={`Version ${x.ver}`} /></b><b><T x={show(measureOf(x.q.m), x.v)} /></b></div><Pill tone={st === 'out' ? 'green' : st === 'back' ? 'red' : 'yellow'} x={st === 'out' ? l('معتمد للنشر', 'Approved to publish') : st === 'back' ? l('لم يُعتمد', 'Not approved') : l('قيد المراجعة', 'Being checked')} />{x.old ? <p className="small"><T ar="كان" en="Was" /> <T x={show(measureOf(x.q.m), x.old.v)} /> · {x.old.why}</p> : null}
      {last && st === 'out' ? <><div className="row"><Btn kind="sm" ar="عدّل الرقم" en="Change the figure" go={() => d({ t: 'rpEdit', id: x.id })} /></div><label className="field"><T ar="ما تغيّر ولماذا" en="What changed and why" /><input value={why} onChange={(e) => setWhy(e.target.value)} /></label><div><Btn kind="sm fill" ar="أصدر نسخة جديدة" en="Issue a new version" disabled={why.trim().length < 5} go={() => { d({ t: 'rpFix', id: x.id, why }); setWhy('') }} /></div></> : null}</div> })}
    <StopCard /></>
}
export function Tasks({ c }: { c: Cap }) {
  const { s, d } = useApp(), xs = s.rep.tasks.filter((x) => x.by === c.id || x.to === c.id), [text, setText] = useState('')
  if (!xs.length) return null
  return <section className="card"><h2><T ar="تكليفات من رقم" en="Tasks from a figure" /></h2>{xs.map((x) => { const m = measureOf(x.m), better = x.now !== undefined && x.was !== null && (m.up ? x.now > x.was : x.now < x.was); return <div key={x.id} className="task"><span className="grow"><b>{x.what}</b><br /><span className="small"><T x={m.name} />: <T x={show(m, x.was)} />{x.now !== undefined ? <> → <b><T x={show(m, x.now)} /></b> <Pill tone={better ? 'green' : 'yellow'} x={better ? l('تحسن', 'Better') : l('لم يتحسن', 'Not better')} /></> : null} · <T x={x.to === c.id ? titleOf(x.by) : titleOf(x.to)} /> · <N>{day(x.due)}</N></span>{x.reply ? <><br /><span className="small">{x.reply}</span></> : null}</span>
    {x.st === 'open' && x.to === c.id ? <span className="stack"><label className="field"><T ar="ما تم" en="What was done" /><input value={text} onChange={(e) => setText(e.target.value)} /></label><Btn kind="sm fill" ar="نفّذته" en="Done" disabled={!text.trim()} go={() => { d({ t: 'rpDone', id: x.id, reply: text }); setText('') }} /></span> : x.st === 'done' && x.by === c.id ? <Btn kind="sm fill" ar="بعد شهر: قِس مرة أخرى" en="A month later: measure again" go={() => d({ t: 'rpAgain', id: x.id })} /> : <Pill x={x.st === 'open' ? l('جارٍ', 'In progress') : x.st === 'done' ? l('ينتظر القياس', 'Waiting to be measured') : l('قيس مرة أخرى', 'Measured again')} />}</div> })}</section>
}

// ---- The library ----
interface Lib { id: string; name: L; every: L; for: (c: Cap) => boolean; ms: string[] }
const top = (c: Cap) => scopeOf(c) === 'all', reg = (c: Cap) => top(c) || /^(gov|ds):/.test(c.place), fac = (c: Cap) => scopeOf(c) !== 'none'
export const LIBRARY: Lib[] = [
  { id: 'ward', name: l('رئيس القسم', 'Head of a department'), every: l('كل نوبة', 'Every shift'), for: fac, ms: ['16', '27', '18', '8'] },
  { id: 'place', name: l('مدير المستشفى أو الوحدة', 'Head of a hospital or unit'), every: l('كل يوم، وملخص أسبوعي', 'Every day, with a weekly summary'), for: fac, ms: ['9', '22', '48', '29', '23', '38'] },
  { id: 'gov', name: l('{directorate} والإدارة الصحية', '{Directorate} and district'), every: l('كل أسبوع وشهر', 'Every week and month'), for: reg, ms: ['1', '33', '39', '13', '50'] },
  { id: 'dept', name: l('الإدارة العامة', 'General department'), every: l('كل شهر', 'Every month'), for: top, ms: ['own'] },
  { id: 'sector', name: l('رئيس {sector}', 'Head of a {sector}'), every: l('كل شهر', 'Every month'), for: top, ms: ['1', '15', '40', '46', '50'] },
  { id: 'minister', name: l('{leader}', '{Leader}'), every: l('كل أسبوع', 'Every week'), for: (c) => ['minister', 'aide'].includes(c.kind), ms: ['1', '5', '34', '16', '22', '29', '50', '46'] },
  { id: 'house', name: l('مجلس الوزراء والبرلمان', 'Cabinet and parliament'), every: l('عند الطلب', 'On request'), for: top, ms: ['official'] },
  { id: 'body', name: l('الهيئات', 'Bodies'), every: l('حسب الاتفاق', 'By agreement'), for: (c) => c.kind === 'body' || top(c), ms: ['22', '45', '14', '26'] },
  { id: 'governor', name: l('{governor}', '{Governor}'), every: l('كل شهر', 'Every month'), for: (c) => c.place.startsWith('gov:') || top(c), ms: ['37', '36', '42', '33'] },
  { id: 'people', name: l('الناس', 'The public'), every: l('كل شهر', 'Every month'), for: () => true, ms: ['9', '30', '46', '22'] },
]
/** Usual is not the same as good: a steady figure can still be far from its target. */
const met = (m: Measure, v: number | null) => v !== null && (m.up ? v >= m.target : v <= m.target)
const Usual = ({ a }: { a: Answer }) => <><Pill tone="gray" x={l('ضمن المعتاد', 'Within the usual range')} /> {met(a.m, a.f.v) ? <Pill tone="green" x={l('حقق المستهدف', 'On target')} /> : <Pill tone="red" x={l('لم يحقق المستهدف', 'Off target')} />}</>
/** One line of a leader's page: what changed, whether it is real, where, and what to do. */
export function Finding({ q, go }: { q: Query; go?: (q: Query) => void }) {
  const { s } = useApp(), a = answer(s, q), low = [...a.parts].filter((p) => p.f?.v != null).sort((x, y) => (a.m.up ? x.f!.v! - y.f!.v! : y.f!.v! - x.f!.v!))[0]
  return <div className="task"><span className="grow"><b><T x={a.m.name} />: <T x={valueOf(a)} /></b> {a.none ? null : a.grey ? <Pill tone="gray" x={l('بيانات ناقصة', 'Incomplete data')} /> : a.odd ? <Pill tone="yellow" x={l('تغير غير معتاد', 'Unusual change')} /> : <Usual a={a} />}<br /><span className="small"><T ar="المستهدف" en="Target" /> <T x={show(a.m, a.m.target)} />{a.before !== null ? <> · <T ar="قبله" en="Before" /> <T x={show(a.m, a.before)} /></> : null}{low && a.parts.length > 1 ? <> · <T ar="الأبعد عن الهدف:" en="Furthest from target:" /> <T x={low.name} /></> : null}<br /><T x={a.m.act} /></span></span>{go ? <Btn kind="sm" ar="افتح" en="Open" go={() => go(q)} /> : null}</div>
}
function Ready({ c, go }: { c: Cap | null; go: (q: Query) => void }) {
  const { s } = useApp(), xs = LIBRARY.filter((x) => (c ? x.for(c) : true)), [at, set] = useState(xs.find((x) => c && ({ minister: 'minister', aide: 'minister', upper: 'sector', body: 'body' } as Record<string, string>)[c.kind] === x.id)?.id ?? xs[xs.length > 1 ? 1 : 0].id), x = xs.find((y) => y.id === at) ?? xs[0], where = c ? placesFor(s, scopeOf(c))[0]?.id ?? 'all' : 'all', place = x.id === 'people' || x.id === 'body' ? 'all' : where, n = c?.place.startsWith('n') ? +c.place.slice(1) : 0, own = MEASURES.filter((m) => m.owner === n), odd = x.id === 'minister' ? changes(s).slice(0, 3) : [], off = s.rep.official.filter((y) => placed(y, s) === 'out')
  return <><div className="row">{xs.map((y) => <Btn key={y.id} kind="sm" x={y.name} pressed={y.id === x.id} go={() => set(y.id)} />)}</div>
    <section className="card a4"><div className="row between"><h2><T x={x.name} /></h2><span className="small muted"><T x={x.every} /> · <N>{day(NOW)}</N></span></div><p className="small muted"><T x={placeName(s, place)} /> · <T ar="بيانات توضيحية" en="Illustrative data" /></p>
      {x.ms[0] === 'official' ? off.length ? off.map((y) => <div key={y.id} className="line"><span><b>{y.name}</b><br /><span className="small"><T x={measureOf(y.q.m).num} /> · <T ar={`نسخة ${y.ver}`} en={`Version ${y.ver}`} /> · <T x={measureOf(y.q.m).src} /></span></span><b><T x={show(measureOf(y.q.m), y.v)} /></b></div>) : <p><T ar="لا رقم معتمد بعد. اسأل، ثم اعتمده للنشر." en="No approved figure yet. Ask, then approve it to publish." /></p>
        : x.ms[0] === 'own' && !own.length ? <p><T ar="لا مؤشرات مسندة إلى إدارتك في القاموس." en="No measures in the dictionary belong to your department." /></p>
          : (x.ms[0] === 'own' ? own.map((m) => m.id) : x.ms).map((m) => <Finding key={m} q={{ ...newQuery(m, place) }} go={x.id === 'people' && !c ? undefined : go} />)}
      {odd.length ? <><h3><T ar="تغيرات غير معتادة" en="Unusual changes" /></h3>{odd.map((o) => <Finding key={`${o.a.m.id}${o.g.id}`} q={{ ...newQuery(o.a.m.id, o.g.id) }} go={go} />)}</> : null}
      <div className="no-print"><Btn kind="sm" ar="اطبع في صفحة واحدة" en="Print on one page" go={() => window.print()} /></div></section></>
}
function Dictionary({ go }: { go: (m: string) => void }) {
  const t = useT(), [q, setQ] = useState(''), [at, set] = useState<string | null>(null), k = q.trim().toLowerCase()
  return <><label className="field"><T ar="ابحث في المؤشرات" en="Search the measures" /><input value={q} onChange={(e) => setQ(e.target.value)} /></label>
    {(Object.keys(GROUP_NAME) as Group[]).map((g) => { const xs = MEASURES.filter((m) => m.group === g && (!k || `${m.name.ar} ${m.name.en} ${m.ask.ar} ${m.ask.en}`.toLowerCase().includes(k))); return xs.length ? <section key={g} className="card"><h2><T x={GROUP_NAME[g]} /> <span className="small muted"><N>{xs.length}</N></span></h2>{xs.map((m) => <div key={m.id}><button type="button" className="task" aria-expanded={at === m.id} onClick={() => set(at === m.id ? null : m.id)}><span><b><T x={m.name} /></b><br /><span className="small"><T x={m.ask} /></span></span><span className="small"><T x={show(m, m.target)} /></span></button>{at === m.id ? <><Definition m={m} /><Btn kind="sm fill" ar="اعرض الرقم" en="Show the figure" go={() => go(m.id)} /></> : null}</div>)}</section> : null })}<span className="sr">{t(l('نهاية القائمة', 'End of the list'))}</span></>
}
function Quality({ c }: { c: Cap | null }) {
  const { s, d } = useApp(), scope = c ? scopeOf(c) : 'all', ids = placesFor(s, scope).map((p) => p.id), xs = fields().filter((x) => ids.includes(x.place)).sort((a, b) => a.ok - b.ok).slice(0, 10), asked = (m: string, at: string) => s.rep.tasks.some((t) => t.m === m && t.at === at)
  const col = (v: number) => <b className={v < 80 ? 'danger' : ''}><N>{v}%</N></b>
  return <section className="card"><h2><T ar="أسوأ 10 حقول" en="The ten weakest fields" /></h2><p className="small muted"><T ar="درجة التقرير هي أضعف حقل دخل فيه." en="A report scores as its weakest field." /></p>{xs.map((x) => <details key={x.id} className="line-d"><summary><b><T x={x.name} /></b> · <T x={placeName(s, x.place)} /> · {col(x.ok)}</summary>
    {([[l('مكتمل', 'Complete'), x.full], [l('صحيح', 'Correct'), x.right], [l('متسق', 'Consistent'), x.same], [l('في وقته', 'On time'), x.prompt], [l('غير مكرر', 'Not repeated'), x.once]] as [L, number][]).map(([n, v]) => <div key={n.en} className="line small"><T x={n} />{col(v)}</div>)}
    <div className="line small"><T ar="يصححه" en="Corrected by" /><b><T x={x.owner} /></b></div>
    {c?.lead ? asked(x.m[0], x.place) ? <Pill tone="green" x={l('طُلب الاستكمال', 'Completion requested')} /> : <Btn kind="sm fill" ar="اطلب استكماله" en="Ask to complete it" go={() => d({ t: 'rpTask', q: newQuery(x.m[0], x.place), to: doers(x.place, x.m[0])[0], what: `استكمال حقل ${x.name.ar}`, fix: true })} /> : null}</details>)}<StopCard /></section>
}
function Files({ c }: { c: Cap | null }) {
  const { s } = useApp(), xs = s.rep.files.filter((x) => !c || x.by === c.id || c.kind === 'auditor')
  return <section className="card"><h2><T ar="من نزّل ماذا ولماذا" en="Who downloaded what, and why" /></h2>{xs.length ? xs.map((x) => { const q = fromKey(x.key); return <div key={x.id} className="line small"><span><b>{q ? <T x={asText(s, q)} /> : null}</b><br /><T x={titleOf(x.by)} /> · {x.why}</span><span className="ltr">{x.kind.toUpperCase()} · {x.sum} · {day(x.ts)}</span></div> }) : <p className="small muted"><T ar="لا تنزيلات بعد" en="No downloads yet" /></p>}<p className="small muted"><T ar="الملفات مجمعة فقط. لا تنزيل لأسماء المرضى." en="Files hold totals only. Patient names cannot be downloaded." /></p></section>
}

const TABS: [string, L][] = [['ask', l('اسأل', 'Ask')], ['mine', l('تقاريري', 'My reports')], ['ready', l('تقارير جاهزة', 'Ready reports')], ['dict', l('المؤشرات', 'Measures')], ['quality', l('جودة البيانات', 'Data quality')], ['files', l('التنزيل والسجل', 'Downloads')]]
/** In a story, each new question is shown as it is asked. */
export function Reports() { const { s } = useApp(); return <Page key={s.story ? s.rep.asks.at(-1)?.link ?? '' : ''} /> }
function Page() {
  const { s } = useApp(), c = capNow(s), none = !!c && scopeOf(c) === 'none', shared = fromKey(new URLSearchParams(location.search).get('ask') ?? ''), told = s.rep.asks.filter((x) => x.by === (c?.id ?? 'demo')).at(-1), story = s.story && told ? fromKey(told.link) : null
  const [tab, setTab] = useState(none ? 'ready' : 'ask'), [first, setFirst] = useState<Query | null>(story ?? shared), [k, setK] = useState(0), open = (q: Query) => { setFirst(q); setK(k + 1); setTab('ask') }
  const xs = TABS.filter(([id]) => !none || ['ready', 'dict'].includes(id))
  return <><div className="row" role="group">{xs.map(([id, n]) => <Btn key={id} kind="sm" x={n} pressed={tab === id} go={() => setTab(id)} />)}</div>
    {tab === 'ask' ? <Ask key={k} c={c} first={first} /> : tab === 'mine' ? c ? <Mine c={c} /> : null : tab === 'ready' ? <Ready c={c} go={open} /> : tab === 'dict' ? <Dictionary go={(m) => open(newQuery(m, c ? placesFor(s, scopeOf(c))[0]?.id : 'all'))} /> : tab === 'quality' ? <Quality c={c} /> : <Files c={c} />}</>
}
/** On a manager's desk: the first two figures of their own scope, and any task that came from a figure. */
export function ReportFront({ c }: { c: Cap }) {
  const { s, d } = useApp(), at = placesFor(s, scopeOf(c))[0]?.id, ms = at === undefined ? [] : LIBRARY.find((x) => x.id === (scopeOf(c) === 'all' ? 'sector' : at.startsWith('d') && at.length === 3 ? 'gov' : 'place'))!.ms.filter((m) => !answer(s, newQuery(m, at)).none).slice(0, 2), n = c.place.startsWith('n') ? MEASURES.filter((m) => m.owner === +c.place.slice(1)).slice(0, 2).map((m) => m.id) : []
  return <><Tasks c={c} />{at && c.lead ? <section className="card"><h2><T ar="أرقامي" en="My figures" /></h2>{(n.length ? n : ms).map((m) => <Finding key={m} q={newQuery(m, at)} />)}<div><Btn kind="sm" ar="التقارير والإحصائيات" en="Reports and statistics" go={() => d({ t: 'nav', to: 'reports' })} /></div></section> : null}</>
}

