import { useState } from 'react'
import { bodyName, facsByBody, govName } from './places'
import { count } from './count'
import { l, type L } from './rules'
import { Btn, N, Pill, T, useApp, useT } from './ui'

// The health map: one map, four layers, built from aggregated and anonymised data.
// Every area and every number is invented. No real governorate ever carries a made-up indicator.
interface Area { id: string; gov: string; name: L; at: [number, number] }
/** Twelve areas on a honeycomb: seven in the first sample governorate and five in the second. */
const SPOTS: [number, number, 'dma' | 'dmb'][] = [[0, 0, 'dma'], [1, 0, 'dma'], [2, 0, 'dma'], [0, 1, 'dma'], [1, 1, 'dma'], [2, 1, 'dma'], [1, 2, 'dma'], [3, 0, 'dmb'], [3, 1, 'dmb'], [2, 2, 'dmb'], [3, 2, 'dmb'], [4, 1, 'dmb']]
export const AREAS: Area[] = SPOTS.map(([c, r, gov], i) => ({ id: `q${i + 1}`, gov, name: l(`المنطقة ${i + 1}`, `Area ${i + 1}`), at: [58 + c * 66 + (r % 2 ? 33 : 0), 60 + r * 58] }))
export const hex = ([x, y]: [number, number], r = 36) => [0, 1, 2, 3, 4, 5].map((i) => { const w = (Math.PI / 3) * i - Math.PI / 2; return `${(x + r * Math.cos(w)).toFixed(1)},${(y + r * Math.sin(w)).toFixed(1)}` }).join(' ')

type LayerId = 'prevent' | 'treat' | 'train' | 'epi' | 'money'
interface Layer { id: LayerId; tab: L; color: string; title: L; metric: L; shows: L; data: L; ai: L; decides: L; hot: Record<string, [number, L]>; hidden: string }
const LAYERS: Layer[] = [
  { id: 'prevent', tab: l('وقائية', 'Prevention'), color: '#237544', title: l('الخريطة الوقائية', 'Prevention map'), metric: l('خطر ارتفاع الضغط حسب المنطقة', 'Rising BP risk by area'),
    shows: l('مناطق يرتفع فيها الضغط والسكر، وبالغون لم يُفحصوا', 'Areas where BP and sugar are rising, and adults never screened'), data: l('اتجاه القراءات، والعمر، والوزن، والفحوص الفائتة', 'Reading trends, age, weight, missed screenings'),
    ai: l('درجات خطورة تتنبأ بمن قد يخرج عن السيطرة العام القادم', 'Risk scores that aim to predict who will lose control next year'), decides: l('أين نرسل المسح والتوعية والرائدات أولًا', 'Where to send screening, salt-reduction and visitors first'),
    hot: { mny: [88, l('متوسط الضغط يرتفع، و31% من البالغين لم يُفحصوا', 'BP is creeping up; 31% of adults never screened')], q7: [82, l('ارتفاع في السكر الصائم لدى من هم فوق الأربعين', 'Fasting sugar rising in people over forty')] }, hidden: 'q12' },
  { id: 'treat', tab: l('علاجية', 'Treatment'), color: '#0c6e5e', title: l('الخريطة العلاجية', 'Treatment map'), metric: l('ضغط غير منضبط بعد 6 أشهر من المتابعة', 'BP uncontrolled after 6 months of follow-up'),
    shows: l('مرضى لم ينضبط ضغطهم أو سكرهم بعد 6 أشهر', 'Patients whose BP or sugar is uncontrolled after 6 months'), data: l('القراءات الموثّقة، والأدوية المصروفة، والالتزام بالعلاج', 'Verified readings, medicines dispensed, adherence'),
    ai: l('يبحث عن السبب: نقص دواء، أو جرعة، أو انقطاع متابعة', 'Looks for the cause: missing medicine, dose or follow-up'), decides: l('أين نراجع البروتوكول، ونوفّر الدواء، ونكثّف المتابعة', 'Where to review the protocol, supply medicines and step up follow-up'),
    hot: { mny: [64, l('نقص شرائط في وحدتين، وانقطاع عن المتابعة', 'Strips short in two units, and patients dropping out')], q9: [58, l('الجرعات لا تُعدَّل بعد القراءات المرتفعة', 'Doses not adjusted after high readings')] }, hidden: 'q12' },
  { id: 'train', tab: l('أولوية التدريب', 'Training priority'), color: '#2b6cb0', title: l('أولوية التدريب', 'Training priority'), metric: l('أولوية التدريب حسب المنطقة', 'Training priority by area'),
    shows: l('وحدات تكثر فيها القراءات المعادة، أو تقل زياراتها', 'Units with many repeated readings or too few visits'), data: l('أختام القراءات، ومواعيد الزيارات، وأخطاء الإدخال', 'Reading stamps, visit timing, entry errors'),
    ai: l('يرتّب الوحدات حسب حاجتها إلى التدريب', 'Ranks units by their training need'), decides: l('أين نبدأ التدريب وبأي موضوع', 'Where training starts, and on what'),
    hot: { bns: [79, l('قراءات معادة كثيرة لدى الرائدات الجدد', 'Many repeated readings by new visitors')], q9: [72, l('زيارات أقل من المخطط في 4 قرى', 'Fewer visits than planned in 4 villages')] }, hidden: 'q3' },
  { id: 'epi', tab: l('وبائية', 'Epidemics'), color: '#c5302b', title: l('الخريطة الوبائية', 'Epidemic map'), metric: l('تجمع حمى غير معتاد هذا الأسبوع', 'Unusual fever cluster this week'),
    shows: l('تجمعات غير معتادة من الأعراض، أبكر من التقارير الروتينية', 'Unusual clusters of symptoms, earlier than routine reports'), data: l('الأعراض المسجّلة في الزيارات، والتحاليل، والبلاغات', 'Symptoms recorded at visits, laboratory results, reports'),
    ai: l('يلتقط إشارة التفشي مبكرًا ويقارنها بالمعتاد لكل أسبوع', 'Spots the outbreak signal early, against what is normal for the week'), decides: l('أين يتحرك فريق الترصد، وما التحاليل المطلوبة', 'Where the surveillance team goes, and which tests are needed'),
    hot: { shg: [91, l('حالات حمى أعلى من المعتاد بثلاثة أضعاف في مركزين', 'Fever three times above normal in two districts')] }, hidden: 'q8' },
  { id: 'money', tab: l('مالية', 'Finance'), color: '#8a5d0a', title: l('الخريطة المالية', 'Finance map'), metric: l('تكلفة المريض المنضبط', 'Cost per controlled patient'),
    shows: l('تكلفة المريض والمريض المنضبط، والمطالبات الموقوفة، وإشارات التلاعب', 'Cost per patient and per controlled patient, held claims and fraud flags'), data: l('المطالبات بالأختام الأربعة، والموازنة، وتكلفة الأجهزة والطاقم', 'Claims with four stamps, budget, kit and staff costs'),
    ai: l('يكشف أنماط التلاعب، ويتنبأ باحتياج ميزانية العام القادم', 'Detects fraud patterns and forecasts next year’s budget need'), decides: l('نقل الميزانية حيث تحقق أعلى انضباط، وتوجيه المراجعة', 'Move budget to where it buys the most control; target audits'),
    hot: { ast: [86, l('تكلفة أعلى مع انضباط أقل، ومطالبات موقوفة', 'Higher cost with lower control, and held claims')], q6: [77, l('دفعات قراءات مشبوهة لدى رائدتين', 'Suspicious reading batches from two visitors')] }, hidden: 'q12' },
]
/** A steady pseudo value per area and layer, so the map looks the same on every visit. */
const base = (g: string, k: string) => { let h = 7; for (const c of g + k) h = (h * 31 + c.charCodeAt(0)) % 997; return 22 + (h % 38) }

export function HealthMap() {
  const { s, d } = useApp(), t = useT(), [ago, setAgo] = useState(0), [lid, setLid] = useState<LayerId>('prevent'), [sel, setSel] = useState<string | null>(null)
  const L = LAYERS.find((x) => x.id === lid)!, val = (g: string) => L.hot[g]?.[0] ?? base(g, lid)
  const g = sel ? AREAS.find((x) => x.id === sel) : undefined, ranked = AREAS.filter((x) => x.id !== L.hidden).sort((a, b) => val(b.id) - val(a.id)).slice(0, 5)
  const byBody = Object.entries(facsByBody(s.facs, g?.gov ?? '', Date.now() - ago * 86_400_000))
  return <>
    <div className="card note small"><T ar="مناطق وبيانات توضيحية مجمّعة، دون أسماء." en="Illustrative areas and aggregated data, with no names." /></div>
    <div className="layer-tabs" role="tablist">{LAYERS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x.id === lid} style={{ ['--c' as string]: x.color }} onClick={() => { setLid(x.id); setSel(null) }}><T x={x.tab} /></button>)}</div>
    <h2 style={{ color: L.color }}><T x={L.title} /></h2>
    <div className="cols two">
      <div className="card map-card">
        <svg viewBox="14 14 384 210" role="img" aria-label={t(L.metric)} style={{ direction: 'ltr' }}>
          {AREAS.map((x) => {
            const hid = x.id === L.hidden, v = val(x.id), on = sel === x.id, strong = v > 60
            return <g key={x.id} className="gov" onClick={() => setSel(x.id)} role="button" tabIndex={0} aria-label={`${t(x.name)}: ${hid ? t(l('مخفية', 'hidden')) : v}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSel(x.id) }}>
              <polygon points={hex(x.at)} fill={hid ? '#dfe6e3' : L.color} fillOpacity={hid ? 1 : strong ? 0.92 : 0.1 + v / 300} stroke={on ? '#11241f' : x.gov === 'dma' ? '#7f978f' : '#b08d4a'} strokeWidth={on ? 3 : 1.5} />
              <text x={x.at[0]} y={x.at[1] - 4} textAnchor="middle" fontSize="12" fill={strong && !hid ? '#fff' : '#11241f'}>{x.id.slice(1)}</text>
              <text x={x.at[0]} y={x.at[1] + 15} textAnchor="middle" fontSize="16" fontWeight="700" fill={strong && !hid ? '#fff' : '#11241f'}>{hid ? '—' : v}</text>
            </g>
          })}
        </svg>
        <p className="small"><b><T x={L.metric} /></b> · <span className="muted"><T ar="اضغط على أي منطقة لترى التفاصيل." en="Tap any area for details." /></span></p>
        {g ? <div className="card"><div className="row between"><h3><T ar={`منشآت ${govName(g.gov).ar} حسب جهة التبعية`} en={`${govName(g.gov).en}: facilities by affiliation`} /></h3><div className="row">{([[0, l('اليوم', 'Today')], [365, l('قبل عام', 'A year ago')]] as [number, L][]).map(([n, x]) => <Btn key={n} kind="sm" x={x} pressed={ago === n} go={() => setAgo(n)} />)}</div></div>
          {byBody.length ? byBody.map(([b, n]) => <div key={b} className="line small"><T x={bodyName(s, b)} /><T x={count(n, 'facility')} /></div>) : <p className="small muted"><T ar="لا توجد منشآت توضيحية هنا بعد" en="No sample facilities here yet" /></p>}</div> : null}
        {g ? g.id === L.hidden ? <p className="pill yellow"><T x={g.name} />: <T ar="مخفية، فالعدد قليل وقد يكشف هوية الأشخاص" en="hidden: too few people, they could be identified" /></p>
          : <div className={`card ${L.hot[g.id] ? 'yellow' : ''}`}><b><T x={g.name} /> · <N>{val(g.id)}</N></b>{L.hot[g.id] ? <p className="small"><T x={L.hot[g.id][1]} /></p> : <p className="small muted"><T ar="في المعدل المعتاد" en="Within the usual range" /></p>}</div> : null}
      </div>
      <div className="stack">
        <div className="card map-facts">
          <div><b style={{ color: L.color }}><T ar="تُظهر" en="Shows" /></b><span><T x={L.shows} /></span></div>
          <div><b style={{ color: L.color }}><T ar="البيانات" en="Data" /></b><span><T x={L.data} /></span></div>
          <div><b style={{ color: L.color }}><T ar="يضيف الذكاء الاصطناعي" en="AI adds" /></b><span><T x={L.ai} /></span></div>
          <div><b style={{ color: L.color }}><T ar="القرار" en="Decides" /></b><span><T x={L.decides} /></span></div>
        </div>
        <div className="card"><h3><T ar="الأعلى في هذه الطبقة" en="Highest in this layer" /></h3>
          {ranked.map((x) => <button key={x.id} type="button" className="line rank" onClick={() => setSel(x.id)}><span><T x={x.name} /></span><b className="ltr">{val(x.id)}</b></button>)}
          <p className="small muted"><T ar="الذكاء الاصطناعي يقترح، والقرار لصاحب الصلاحية." en="AI suggests; the person with authority decides." /></p>
          <Btn kind="sm fill" ar="أولويات التدخل والخطابات" en="Priorities and letters" go={() => d({ t: 'nav', to: 'ministry' })} /> <Pill tone="yellow" x={l('بيانات توضيحية', 'Illustrative data')} />
        </div>
      </div>
    </div>
  </>
}
