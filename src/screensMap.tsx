import { useState } from 'react'
import { bodyName, facsByBody, GOVS as NAMES } from './places'
import { count } from './count'
import { l, type L } from './rules'
import { Btn, N, Pill, T, useApp, useT } from './ui'

// The national health map: one map, four layers, built from aggregated and anonymised data.
// Every number here is illustrative. Positions are approximate governorate centres.
const P = (lon: number, lat: number): [number, number] => [Math.round((lon - 24.7) * 30), Math.round((31.8 - lat) * 33)]
const OUTLINE = [[25, 31.6], [27.2, 31.4], [29.9, 31.2], [30.9, 31.6], [31.8, 31.5], [32.3, 31.3], [34.2, 31.3], [34.9, 29.5], [34.25, 27.75], [32.55, 29.95], [32.7, 29.5], [33.6, 27.3], [35.5, 23.9], [36.9, 22], [25, 22]] as const
const NILE = [[32.9, 24.1], [32.64, 25.7], [32.7, 26.15], [31.7, 26.55], [31.18, 27.18], [30.75, 28.1], [31.1, 29.07], [31.25, 30.05]] as const
const DELTA = [[[31.25, 30.05], [30.4, 31.45]], [[31.25, 30.05], [31.8, 31.45]]] as const
const path = (xs: readonly (readonly [number, number])[], close = false) => xs.map(([a, b], i) => `${i ? 'L' : 'M'}${P(a, b).join(' ')}`).join('') + (close ? 'Z' : '')

interface Gov { id: string; name: L; at: [number, number] }
const AT: Record<string, [number, number]> = { alx: [29.9, 31.2], beh: [30.4, 30.75], kfs: [30.9, 31.15], ghr: [31.0, 30.8], dak: [31.45, 31.05], dam: [31.8, 31.4], pts: [32.3, 31.25], shr: [31.65, 30.6], qal: [31.2, 30.4], cai: [31.4, 30.05], giz: [30.9, 29.95], ism: [32.25, 30.6], suz: [32.5, 29.95], fay: [30.8, 29.3], bns: [31.1, 29.05], mny: [30.75, 28.1], ast: [31.2, 27.2], shg: [31.7, 26.55], qna: [32.7, 26.15], lxr: [32.6, 25.6], asw: [32.9, 24.1], red: [33.8, 26.9], nvl: [29.3, 25.4], mat: [27.2, 31.0], nsn: [33.8, 30.9], ssn: [33.9, 28.7], mnf: [30.8, 30.5] }
const GOVS: Gov[] = NAMES.map((g) => ({ ...g, at: P(...AT[g.id]) }))

type LayerId = 'prevent' | 'treat' | 'train' | 'epi' | 'money'
interface Layer { id: LayerId; tab: L; color: string; title: L; metric: L; shows: L; data: L; ai: L; decides: L; hot: Record<string, [number, L]>; hidden: string }
const LAYERS: Layer[] = [
  { id: 'prevent', tab: l('وقائية', 'Prevention'), color: '#2c8a50', title: l('الخريطة الوقائية تُظهر أين سيظهر المرض، فنتدخل قبله', 'The preventive map shows where disease is about to appear, so we act first'), metric: l('خطر ارتفاع الضغط حسب المحافظة', 'Rising BP risk by governorate'),
    shows: l('مناطق يرتفع فيها متوسط الضغط والسكر، وبالغون لم يُفحصوا أبدًا', 'Areas where average BP and sugar are creeping up, and adults never screened'), data: l('اتجاه القراءات، والعمر، والوزن، والفحوص الفائتة', 'Reading trends, age, weight, missed screenings'),
    ai: l('درجات خطورة تتنبأ بمن قد يخرج عن السيطرة العام القادم', 'Risk scores that aim to predict who will lose control next year'), decides: l('أين نرسل المسح والتوعية والرائدات أولًا', 'Where to send screening, salt-reduction and visitors first'),
    hot: { mny: [88, l('متوسط الضغط يرتفع، و31% من البالغين لم يُفحصوا', 'BP is creeping up; 31% of adults never screened')], ast: [82, l('ارتفاع في السكر الصائم لدى من هم فوق الأربعين', 'Fasting sugar rising in people over forty')] }, hidden: 'ssn' },
  { id: 'treat', tab: l('علاجية', 'Treatment'), color: '#0c6e5e', title: l('الخريطة العلاجية تُظهر أين ينجح العلاج وأين يتعثر', 'The treatment map shows where care works and where it falls short'), metric: l('ضغط غير منضبط بعد 6 أشهر من المتابعة', 'BP uncontrolled after 6 months of follow-up'),
    shows: l('نسبة المرضى الذين لم ينضبط ضغطهم أو سكرهم بعد 6 أشهر', 'The share of patients whose BP or sugar is still uncontrolled after 6 months'), data: l('القراءات الموثّقة، والأدوية المصروفة، والالتزام بالعلاج', 'Verified readings, medicines dispensed, adherence'),
    ai: l('يبحث عن سبب ضعف الانضباط: دواء ناقص، أو جرعة، أو انقطاع عن المتابعة', 'Looks for why control is poor: a missing medicine, a dose, or dropping out'), decides: l('أين نراجع البروتوكول، ونوفّر الدواء، ونكثّف المتابعة', 'Where to review the protocol, supply medicines and step up follow-up'),
    hot: { mny: [64, l('نقص شرائط في وحدتين، وانقطاع عن المتابعة', 'Strips short in two units, and patients dropping out')], qna: [58, l('الجرعات لا تُعدَّل بعد القراءات المرتفعة', 'Doses not adjusted after high readings')] }, hidden: 'red' },
  { id: 'train', tab: l('أولوية التدريب', 'Training priority'), color: '#2b6cb0', title: l('الخريطة نفسها تُظهر أين يحتاج الطاقم إلى التدريب أولًا', 'The same map shows where staff need training first'), metric: l('أولوية التدريب حسب المحافظة', 'Training priority by governorate'),
    shows: l('وحدات تكثر فيها القراءات المعادة أو غير الموثّقة، أو زيارات أقل من المخطط', 'Units with many repeated or unverified readings, or fewer visits than planned'), data: l('أختام القراءات، ومواعيد الزيارات، وأخطاء الإدخال', 'Reading stamps, visit timing, entry errors'),
    ai: l('يرتّب الوحدات حسب حاجتها إلى التدريب', 'Ranks units by their training need'), decides: l('أين نبدأ التدريب وبأي موضوع', 'Where training starts, and on what'),
    hot: { bns: [79, l('قراءات معادة كثيرة لدى الرائدات الجدد', 'Many repeated readings by new visitors')], qna: [72, l('زيارات أقل من المخطط في 4 قرى', 'Fewer visits than planned in 4 villages')] }, hidden: 'nvl' },
  { id: 'epi', tab: l('وبائية', 'Epidemics'), color: '#c5302b', title: l('الخريطة الوبائية تعطي إنذارًا مبكرًا عندما يبدأ شيء غير معتاد', 'The epidemic map raises an early signal when something unusual starts'), metric: l('تجمع حمى غير معتاد هذا الأسبوع', 'Unusual fever cluster this week'),
    shows: l('تجمعات غير معتادة من الأعراض، أبكر من التقارير الروتينية', 'Unusual clusters of symptoms, earlier than routine reports'), data: l('الأعراض المسجّلة في الزيارات، والتحاليل، والبلاغات', 'Symptoms recorded at visits, laboratory results, reports'),
    ai: l('يلتقط إشارة التفشي مبكرًا ويقارنها بالمعتاد لكل أسبوع', 'Spots the outbreak signal early, against what is normal for the week'), decides: l('أين يتحرك فريق الترصد، وما التحاليل المطلوبة', 'Where the surveillance team goes, and which tests are needed'),
    hot: { shg: [91, l('حالات حمى أعلى من المعتاد بثلاثة أضعاف في مركزين', 'Fever three times above normal in two districts')] }, hidden: 'mat' },
  { id: 'money', tab: l('مالية', 'Finance'), color: '#a87412', title: l('الخريطة المالية تُظهر أين يحقق كل جنيه أكبر قدر من الصحة، وأين يتسرب المال', 'The financial map shows where each pound buys the most health, and where money leaks'), metric: l('تكلفة المريض المنضبط', 'Cost per controlled patient'),
    shows: l('تكلفة المريض والمريض المنضبط، والمطالبات الموقوفة، وإشارات التلاعب', 'Cost per patient and per controlled patient, held claims and fraud flags'), data: l('المطالبات بالأختام الأربعة، والموازنة، وتكلفة الأجهزة والطاقم', 'Claims with four stamps, budget, kit and staff costs'),
    ai: l('يكشف أنماط التلاعب، ويتنبأ باحتياج ميزانية العام القادم', 'Detects fraud patterns and forecasts next year’s budget need'), decides: l('نقل الميزانية حيث تحقق أعلى انضباط، وتوجيه المراجعة', 'Move budget to where it buys the most control; target audits'),
    hot: { ast: [86, l('تكلفة أعلى مع انضباط أقل، ومطالبات موقوفة', 'Higher cost with lower control, and held claims')], bns: [77, l('دفعات قراءات مشبوهة لدى رائدتين', 'Suspicious reading batches from two visitors')] }, hidden: 'ssn' },
]
/** A steady pseudo value per governorate and layer, so the map looks the same on every visit. */
const base = (g: string, k: string) => { let h = 7; for (const c of g + k) h = (h * 31 + c.charCodeAt(0)) % 997; return 22 + (h % 38) }

export function HealthMap() {
  const { s, d } = useApp(), t = useT(), [ago, setAgo] = useState(0), [lid, setLid] = useState<LayerId>('prevent'), [sel, setSel] = useState<string | null>(null)
  const L = LAYERS.find((x) => x.id === lid)!, val = (g: string) => L.hot[g]?.[0] ?? base(g, lid)
  const g = sel ? GOVS.find((x) => x.id === sel) : undefined, ranked = GOVS.filter((x) => x.id !== L.hidden).sort((a, b) => val(b.id) - val(a.id)).slice(0, 5)
  const byBody = Object.entries(facsByBody(s.facs, sel ?? '', Date.now() - ago * 86_400_000))
  return <>
    <div className="card note small"><T ar="بيانات مجمّعة ومجهّلة، والمناطق ذات الأعداد القليلة مخفية. كل الأرقام توضيحية." en="Aggregated and anonymised; areas with few people are hidden. All numbers are illustrative." /></div>
    <div className="layer-tabs" role="tablist">{LAYERS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x.id === lid} style={{ ['--c' as string]: x.color }} onClick={() => { setLid(x.id); setSel(null) }}><T x={x.tab} /></button>)}</div>
    <h2 style={{ color: L.color }}><T x={L.title} /></h2>
    <div className="cols two">
      <div className="card map-card">
        <svg viewBox="0 0 370 330" role="img" aria-label={t(L.metric)} style={{ direction: 'ltr' }}>
          <path d={path(OUTLINE, true)} fill="#e9efec" stroke="#b9c8c2" strokeWidth="1.5" />
          <path d={path(NILE)} fill="none" stroke="#8dbfdd" strokeWidth="3" strokeLinecap="round" />{DELTA.map((x, i) => <path key={i} d={path(x)} fill="none" stroke="#8dbfdd" strokeWidth="2" />)}
          {GOVS.map((x) => {
            const hid = x.id === L.hidden, v = val(x.id), hot = !!L.hot[x.id], on = sel === x.id
            return <g key={x.id} className="gov" onClick={() => setSel(x.id)} role="button" tabIndex={0} aria-label={`${t(x.name)}: ${hid ? t(l('مخفية', 'hidden')) : v}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSel(x.id) }}>
              <title>{t(x.name)}{hid ? '' : ` · ${v}`}</title>
              <circle cx={x.at[0]} cy={x.at[1]} r={14} fill="transparent" />
              {hid ? <circle cx={x.at[0]} cy={x.at[1]} r={5} fill="#c9d3cf" stroke="#fff" strokeWidth="1.5" strokeDasharray="2 2" />
                : <circle cx={x.at[0]} cy={x.at[1]} r={3 + v / 9} fill={L.color} fillOpacity={hot ? 0.85 : 0.35} stroke={on ? '#11241f' : '#fff'} strokeWidth={on ? 2.5 : 1.5} />}
              {hot ? <text x={x.at[0] + 12} y={x.at[1] + 4} fontSize="11" fontWeight="700" fill="#11241f">{t(x.name)}</text> : null}
            </g>
          })}
        </svg>
        <p className="small"><b><T x={L.metric} /></b> · <span className="muted"><T ar="حجم الدائرة = قيمة المؤشر. اضغط على أي محافظة." en="Circle size = indicator value. Tap any governorate." /></span></p>
        {g ? <div className="card"><div className="row between"><h3><T ar={`منشآت ${g.name.ar} حسب جهة التبعية`} en={`${g.name.en}: facilities by affiliation`} /></h3><div className="row">{([[0, l('اليوم', 'Today')], [365, l('قبل عام', 'A year ago')]] as [number, L][]).map(([n, x]) => <Btn key={n} kind="sm" x={x} pressed={ago === n} go={() => setAgo(n)} />)}</div></div>
          {byBody.length ? byBody.map(([b, n]) => <div key={b} className="line small"><T x={bodyName(s, b)} /><T x={count(n, 'facility')} /></div>) : <p className="small muted"><T ar="لا توجد منشآت توضيحية هنا بعد" en="No sample facilities here yet" /></p>}<p className="small muted"><T ar="كل منشأة تُحسب على جهتها في الفترة المختارة." en="Each facility counts under its body for the chosen period." /></p></div> : null}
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
