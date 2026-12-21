import { CONTROLS } from './controls'
import { count } from './count'
import { l, type L } from './rules'
import type { Screen } from './state'
import { T, useApp } from './ui'

// One idea in one picture: three sides share one record, and independent oversight surrounds all of them.
interface Side { id: string; name: L; lines: [string[], string[]]; at: [number, number]; to: Screen; says: L; proof: L }
const SIDES: Side[] = [
  { id: 'patient', name: l('المريض', 'Patient'), lines: [['المريض'], ['Patient']], at: [180, 73], to: 'me', says: l('خدمة أسهل: ملف واحد، وتعرف أين وصل طلبك.', 'Easier: one record, and you know where your request stands.'), proof: l('وثائق من الملف، ومهلة لكل طلب', 'Documents from the record, a deadline for every request') },
  { id: 'provider', name: l('مقدم الخدمة', 'Provider'), lines: [['مقدم', 'الخدمة'], ['Provider']], at: [277, 241], to: 'hospital', says: l('عمل أيسر: الملف كامل أمامك، والبيانات تُكتب مرة واحدة.', 'Simpler: the full record in front of you, data entered once.'), proof: l('ملف واحد في كل الأقسام، وتنبيه الحساسية', 'One record in every department, allergy alerts') },
  { id: 'decision', name: l('متخذ القرار', 'Decision maker'), lines: [['متخذ', 'القرار'], ['Decision', 'maker']], at: [83, 241], to: 'healthmap', says: l('صورة أوضح: ترى الموارد والنتائج، فتعرف أين تتدخل أولًا.', 'Clearer: see resources and results, and know where to act first.'), proof: l('الخريطة الصحية، والمؤشرات التلقائية', 'Health map, automatic indicators') },
]
const WATCH = { to: 'controls' as Screen, name: l('الرقابة', 'Oversight'), says: l('تحيط بالأضلاع الثلاثة: لكل خطوة مسئول وأثر، ولكل مورد مسار يمكن تتبعه.', 'Surrounds all three sides: every step has an owner and a trace, every resource can be followed.'), proof: l(`${count(CONTROLS.length, 'control').ar} يمكنك اختبارها`, `${count(CONTROLS.length, 'control').en} you can test`) }

export function Triangle() {
  const { s, d } = useApp(), en = s.lang === 'en', go = (to: Screen) => d({ t: 'nav', to })
  return <div className="card tri">
    <svg viewBox="0 0 360 378" role="img" aria-label={en ? 'Patient, provider and decision maker share one record; oversight surrounds them' : 'المريض ومقدم الخدمة ومتخذ القرار حول ملف واحد، والرقابة تحيط بهم'}>
      <circle cx="180" cy="185" r="165" fill="#fbf6ea" stroke="#c98a28" strokeWidth="4" strokeDasharray="10 7" />
      {[[37, 103, 131, 157], [323, 103, 229, 157], [180, 350, 180, 241]].map((x) => <line key={x[0]} x1={x[0]} y1={x[1]} x2={x[2]} y2={x[3]} stroke="#c98a28" strokeWidth="2" strokeDasharray="3 5" />)}
      <path d="M180 73L277 241L83 241Z" fill="#d5ece6" stroke="#0c6e5e" strokeWidth="5" strokeLinejoin="round" />
      <text x="180" y="184" className="mid">{en ? 'One' : 'ملف'}</text><text x="180" y="205" className="mid">{en ? 'record' : 'واحد'}</text>
      {SIDES.map((x) => { const a = x.lines[en ? 1 : 0]; return <g key={x.id} onClick={() => go(x.to)} style={{ cursor: 'pointer' }}><circle cx={x.at[0]} cy={x.at[1]} r="39" fill="#0c6e5e" stroke="#fff" strokeWidth="4" />{a.map((w, i) => <text key={w} x={x.at[0]} y={x.at[1] + 5 + (i - (a.length - 1) / 2) * 17} className="tri-node">{w}</text>)}</g> })}
      <g onClick={() => go(WATCH.to)} style={{ cursor: 'pointer' }}><rect x="125" y="332" width="110" height="38" rx="19" fill="#c98a28" stroke="#fff" strokeWidth="4" /><text x="180" y="357" className="ring">{en ? 'Oversight' : 'الرقابة'}</text></g>
    </svg>
    <div className="tri-list">{[...SIDES, WATCH].map((x) => <button key={x.to} type="button" className={x === WATCH ? 'watch' : ''} onClick={() => go(x.to)}><b><T x={x.name} /></b><span><T x={x.says} /></span><span className="small muted"><T x={x.proof} /></span></button>)}</div>
  </div>
}
