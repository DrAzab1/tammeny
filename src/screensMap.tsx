import { useState } from 'react'
import { areaName, costPer, pct, tooFew, type AreaRec } from './areas'
import { bodyName, districtName, facsByBody, govName } from './places'
import type { State } from './state'
import { count } from './count'
import { l, type L } from './rules'
import { Btn, N, Pill, T, useApp, useT } from './ui'

// The health map: one map, five layers, each computed from the area records.
// Every area and every number is invented. No real governorate ever carries a made-up indicator.
/** Twelve areas on a honeycomb: seven in the first sample governorate and five in the second. */
const SPOTS: [number, number][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2], [3, 0], [3, 1], [2, 2], [3, 2], [4, 1]]
const spot = (id: string): [number, number] => { const [c, r] = SPOTS[+id.slice(1) - 1]; return [58 + c * 66 + (r % 2 ? 33 : 0), 60 + r * 58] }
const hex = ([x, y]: [number, number], r = 36) => [0, 1, 2, 3, 4, 5].map((i) => { const w = (Math.PI / 3) * i - Math.PI / 2; return `${(x + r * Math.cos(w)).toFixed(1)},${(y + r * Math.sin(w)).toFixed(1)}` }).join(' ')

type LayerId = 'prevent' | 'treat' | 'train' | 'epi' | 'money'
/** `of` gives the figure of one area, or null when nothing was recorded. An area is marked from `flag` up. */
interface Layer { id: LayerId; tab: L; color: string; title: L; metric: L; of: (s: State, x: AreaRec) => number | null; unit: '%' | 'egp'; flag: number; rule: L; source: L; idea: L; decides: L; parts: (x: AreaRec) => [L, number][] }
const LAYERS: Layer[] = [
  { id: 'prevent', tab: l('وقائية', 'Prevention'), color: '#237544', title: l('الخريطة الوقائية', 'Prevention map'), metric: l('بالغون لم يُفحصوا', 'Adults never screened'), unit: '%', flag: 32,
    of: (_, x) => pct(x.adults - x.screened, x.adults), rule: l('البالغون دون فحص ÷ كل البالغين', 'Adults with no screening ÷ all adults'), source: l('سجل الفحص في الوحدات', 'Screening records at the units'), idea: l('ترتيب الأسر حسب احتمال الإصابة', 'Ranking families by likely risk'), decides: l('أين نرسل المسح والرائدات أولًا', 'Where to send screening and visitors first'),
    parts: (x) => [[l('البالغون', 'Adults'), x.adults], [l('تم فحصهم', 'Screened'), x.screened]] },
  { id: 'treat', tab: l('علاجية', 'Treatment'), color: '#0c6e5e', title: l('الخريطة العلاجية', 'Treatment map'), metric: l('ضغط غير منضبط', 'BP not on target'), unit: '%', flag: 45,
    of: (_, x) => pct(x.seen - x.ok, x.seen), rule: l('غير المنضبطين ÷ من تمت زيارتهم', 'Not on target ÷ patients visited'), source: l('آخر قراءة موثقة لكل مريض', 'Each patient’s last verified reading'), idea: l('اقتراح السبب: دواء أو جرعة أو متابعة', 'Suggesting the cause: medicine, dose or follow-up'), decides: l('أين نراجع العلاج ونوفر الدواء', 'Where to review treatment and supply medicine'),
    parts: (x) => [[l('تمت زيارتهم', 'Visited'), x.seen], [l('ضغطهم منضبط', 'On target'), x.ok]] },
  { id: 'train', tab: l('أولوية التدريب', 'Training priority'), color: '#2b6cb0', title: l('أولوية التدريب', 'Training priority'), metric: l('قراءات أُعيدت', 'Repeated readings'), unit: '%', flag: 12,
    of: (_, x) => pct(x.rep, x.reads), rule: l('القراءات المعادة ÷ كل القراءات', 'Repeated readings ÷ all readings'), source: l('سجل القراءات المنزلية', 'Home reading records'), idea: l('اختيار موضوع التدريب لكل رائدة', 'Choosing a training topic for each visitor'), decides: l('أين نبدأ التدريب', 'Where training starts'),
    parts: (x) => [[l('القراءات', 'Readings'), x.reads], [l('أُعيدت', 'Repeated'), x.rep]] },
  { id: 'epi', tab: l('وبائية', 'Epidemics'), color: '#c5302b', title: l('الخريطة الوبائية', 'Epidemic map'), metric: l('بلاغات الحمى مقارنة بالمعتاد', 'Fever reports against the usual'), unit: '%', flag: 200,
    of: (_, x) => pct(x.fever, x.usual), rule: l('بلاغات الأسبوع ÷ المعتاد. العلامة عند الضعف.', 'This week’s reports ÷ the usual. Marked at double.'), source: l('الأعراض المسجلة في الزيارات', 'Symptoms recorded at visits'), idea: l('رصد التجمعات قبل وصولها إلى الضعف', 'Finding clusters before they double'), decides: l('أين يتحرك فريق الترصد', 'Where the surveillance team goes'),
    parts: (x) => [[l('هذا الأسبوع', 'This week'), x.fever], [l('المعتاد', 'Usual'), x.usual]] },
  { id: 'money', tab: l('مالية', 'Finance'), color: '#8a5d0a', title: l('الخريطة المالية', 'Finance map'), metric: l('تكلفة المريض المنضبط {money.by}', 'Pounds per patient on target'), unit: 'egp', flag: 1300,
    of: costPer, rule: l('المنصرف على الزيارات ÷ المنضبطين', 'Spent on visits ÷ patients on target'), source: l('بند الزيارات المنزلية في الخطة', 'The home visit line in the plan'), idea: l('تقدير احتياج العام القادم', 'Estimating next year’s need'), decides: l('أين يحقق المبلغ نتيجة أكبر', 'Where money achieves more'),
    parts: (x) => [[l('ضغطهم منضبط', 'On target'), x.ok]] },
]

export function HealthMap() {
  const { s, d } = useApp(), t = useT(), [ago, setAgo] = useState(0), [lid, setLid] = useState<LayerId>('prevent'), [sel, setSel] = useState<string | null>(null)
  const L = LAYERS.find((x) => x.id === lid)!, g = s.areas.find((x) => x.id === sel), show = (v: number | null) => (v === null ? '—' : L.unit === '%' ? `${v}%` : v.toLocaleString('en')), at = (x: AreaRec) => (tooFew(x) ? null : L.of(s, x))
  const seen = s.areas.map((x) => ({ x, v: at(x) })), max = Math.max(...seen.map((y) => y.v ?? 0), 1), ranked = seen.filter((y) => y.v !== null).sort((a, b) => b.v! - a.v!).slice(0, 5), v = g ? at(g) : null
  const byBody = Object.entries(facsByBody(s.facs, g?.gov ?? '', Date.now() - ago * 86_400_000))
  return <>
    <div className="card note small"><T ar="مناطق وبيانات توضيحية مجمّعة، دون أسماء." en="Illustrative areas and aggregated data, with no names." /></div>
    <div className="layer-tabs" role="tablist">{LAYERS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x.id === lid} style={{ ['--c' as string]: x.color }} onClick={() => { setLid(x.id); setSel(null) }}><T x={x.tab} /></button>)}</div>
    <h2 style={{ color: L.color }}><T x={L.title} /></h2>
    <div className="cols two">
      <div className="card map-card">
        <svg viewBox="14 14 384 210" role="group" aria-label={t(L.metric)} style={{ direction: 'ltr' }}>
          {seen.map(({ x, v }) => {
            const [cx, cy] = spot(x.id), on = sel === x.id, strong = v !== null && v >= L.flag, ink = strong ? '#fff' : '#11241f'
            return <g key={x.id} className="gov" onClick={() => setSel(x.id)} role="button" tabIndex={0} aria-label={`${x.id.slice(1)} ${show(v)} · ${t(areaName(x.id))}${tooFew(x) ? ` · ${t(l('مخفية', 'hidden'))}` : ''}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSel(x.id) }}>
              <polygon points={hex([cx, cy])} fill={v === null ? '#dfe6e3' : L.color} fillOpacity={v === null ? 1 : strong ? 0.92 : 0.08 + (0.24 * v) / max} stroke={on ? '#11241f' : x.gov === 'dma' ? '#7f978f' : '#b08d4a'} strokeWidth={on ? 3 : 1.5} />
              <text x={cx} y={cy - 4} textAnchor="middle" fontSize="12" fill={ink}>{x.id.slice(1)}</text>
              <text x={cx} y={cy + 15} textAnchor="middle" fontSize="15" fontWeight="700" fill={ink}>{show(v)}</text>
            </g>
          })}
        </svg>
        <p className="small"><b><T x={L.metric} /></b> · <span className="muted"><T ar="اضغط على أي منطقة لترى التفاصيل." en="Tap any area for details." /></span></p>
        {g ? tooFew(g) ? <p className="pill yellow"><T x={areaName(g.id)} />: <T ar="مخفية، فالعدد قليل وقد يكشف هوية الأشخاص" en="hidden: too few people, they could be identified" /></p>
          : <div className={`card ${v !== null && v >= L.flag ? 'yellow' : ''}`} data-focus><div className="row between"><h3><T x={areaName(g.id)} /></h3><b><N>{show(v)}</N></b></div><p className="small muted"><T x={districtName(g.dist)} /></p>{v === null ? <p className="small"><T ar="لا توجد بيانات بعد" en="No data yet" /></p> : L.parts(g).map(([n, y]) => <div key={n.en} className="line small"><T x={n} /><b><N>{y.toLocaleString('en')}</N></b></div>)}</div> : null}
        {g ? <div className="card"><div className="row between"><h3><T ar={`منشآت ${govName(g.gov).ar} حسب جهة التبعية`} en={`${govName(g.gov).en}: facilities by affiliation`} /></h3><div className="row">{([[0, l('اليوم', 'Today')], [365, l('قبل عام', 'A year ago')]] as [number, L][]).map(([n, x]) => <Btn key={n} kind="sm" x={x} pressed={ago === n} go={() => setAgo(n)} />)}</div></div>
          {byBody.length ? byBody.map(([b, n]) => <div key={b} className="line small"><T x={bodyName(s, b)} /><T x={count(n, 'facility')} /></div>) : <p className="small muted"><T ar="لا توجد منشآت توضيحية هنا بعد" en="No sample facilities here yet" /></p>}</div> : null}
      </div>
      <div className="stack">
        <div className="card map-facts">
          <div><b style={{ color: L.color }}><T ar="القاعدة" en="Rule" /></b><span><T x={L.rule} /></span></div>
          <div><b style={{ color: L.color }}><T ar="المصدر" en="Source" /></b><span><T x={L.source} /></span></div>
          <div><b style={{ color: L.color }}><T ar="القرار" en="Decides" /></b><span><T x={L.decides} /></span></div>
          <div><b style={{ color: L.color }}><T ar="فكرة لاحقة" en="Later idea" /></b><span><T x={L.idea} /> <Pill tone="yellow" x={l('مقترح، ويحتاج إلى اختبار', 'Proposed, needs testing')} /></span></div>
        </div>
        <div className="card"><h3><T ar="الأعلى في هذه الطبقة" en="Highest in this layer" /></h3>
          {ranked.map(({ x, v }) => <button key={x.id} type="button" className="line rank" onClick={() => setSel(x.id)}><span><T x={areaName(x.id)} /></span><b className="ltr">{show(v)}</b></button>)}
          <Btn kind="sm fill" ar="أولويات التدخل والخطابات" en="Priorities and letters" go={() => d({ t: 'nav', to: 'ministry' })} /> <Pill tone="yellow" x={l('بيانات توضيحية', 'Illustrative data')} />
        </div>
      </div>
    </div>
  </>
}
