import { capNow } from './accounts'
import { opens } from './access'
import { count } from './count'
import { LEVELS, levelOfUser, moneyOf, type LevelId, type Rights } from './powers'
import { limitOf } from './people'
import { l, type L } from './rules'
import { Btn, Pill, T, useApp } from './ui'

const NONE = l('لا', 'No'), PLAN: Record<string, L> = { ok: l('يعتمد', 'Approves'), do: l('يقترح وينفذ', 'Proposes and carries out'), see: l('يطّلع', 'Views') }, PEOPLE: Record<string, L> = { ok: l('يقرر', 'Decides'), ask: l('يطلب', 'Asks') }
const money = (n: number): L => (n >= 1_000_000_000 ? l('دون حد', 'No limit') : n ? l(`حتى ${count(n, 'pound').ar}`, `Up to ${count(n, 'pound').en}`) : NONE)
const rows = (r: Rights, n: number): [L, L][] => [
  [l('يتابع', 'Follows'), r.sees], [l('يعتمد مبالغ', 'Approves amounts'), money(r.sign ? n : 0)], [l('يوقّع خطابات وحدته', 'Signs unit letters'), r.sign ? l('نعم', 'Yes') : NONE], [l('يصدر تعميمًا على', 'Issues circulars to'), r.circ ?? l('يعدّ مسودة ويرفعها', 'Drafts and sends up')],
  [l('يصدر توجيهات', 'Issues directives'), r.order ? l('لمن يتبعه', 'To units below') : NONE], [l('الخطة والتمويل', 'Plan and funding'), r.plan ? PLAN[r.plan] : NONE], [l('الخريطة والأولويات', 'Map and priorities'), r.map ? l('نعم', 'Yes') : NONE], [l('التكليف وسد العجز', 'Placement and shortage'), r.people ? PEOPLE[r.people] : NONE], [l('يفوّض كتابةً', 'Delegates in writing'), r.give ? l('نعم', 'Yes') : NONE],
]
const Rows = ({ xs }: { xs: [L, L][] }) => <>{xs.map(([k, v]) => <div key={k.en} className={`line small ${v === NONE ? 'off' : ''}`}><T x={k} /><b><T x={v} /></b></div>)}</>

/** On the desk: what this post may do, and nothing about anyone else. */
export function MyPowers({ id }: { id: string }) {
  const { s, d } = useApp(), k = levelOfUser(id)
  return <details className="card powers"><summary><b><T ar="صلاحياتي" en="What I may do" /></b> <Pill x={LEVELS[k].name} /></summary><Rows xs={rows(LEVELS[k], limitOf(id))} />{opens(capNow(s), 'tree') ? <div><Btn kind="sm" ar="قارن بين المستويات" en="Compare the levels" go={() => { d({ t: 'tree', tab: 'levels' }); d({ t: 'nav', to: 'tree' }) }} /></div> : null}</details>
}
/** All levels side by side, with the current one marked. */
export function Levels() {
  const { s } = useApp(), mine = s.acct && !s.acct.startsWith('pt:') ? levelOfUser(s.acct) : null
  return <><p className="small muted"><T ar="حدود وصلاحيات مقترحة، تطبقها المنصة قبل كل إجراء." en="Proposed limits and rights, applied before every action." /></p>
    <div className="grid wide">{(Object.keys(LEVELS) as LevelId[]).map((k) => <div key={k} className={`card ${k === mine ? 'mine-level' : ''}`}><div className="row between"><h3><T x={LEVELS[k].name} /></h3>{k === mine ? <Pill tone="green" x={l('مستواي', 'My level')} /> : null}</div><Rows xs={rows(LEVELS[k], moneyOf(k))} /></div>)}</div></>
}
