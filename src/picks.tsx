import { ROLES, type Role } from './flow'
import { DEPTS } from './hospital'
import { ORGS } from './letters'
import { partiesOf } from './master'
import { inRole } from './roles'
import { l, type L } from './rules'
import type { Screen, State } from './state'
import { Btn, T, useApp, useT } from './ui'

const Pick = ({ x, v, set, opts }: { x: L; v: string; set: (v: string) => void; opts: [string, L][] }) => { const t = useT(); return <label className="field"><T x={x} /><select value={v} onChange={(e) => set(e.target.value)}>{opts.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label> }
const PEOPLE: Screen[] = ['hospital', 'svc-hospital', 'master', 'me', 'hub', 'letters', 'hr']
export const VISIT: Screen[] = ['login', 'visits', 'verify', 'reading', 'family']
/** Who the demo is acting as on this screen. In a role it is already chosen, so it sits in the simulation panel. */
export const hasPeople = (s: State) => PEOPLE.includes(s.screen) && (s.screen !== 'hub' || s.tab !== 'who' && s.tab !== 'org') && (s.screen !== 'hr' || s.hr.view === 'me')
export const hasSim = (s: State) => VISIT.includes(s.screen) || s.screen === 'claims' || hasPeople(s)
export function Acting() {
  const { s, d } = useApp(), person = (ar: string, en: string, ar2: string, en2: string) => <div className="stack"><b><T ar="الشخص" en="Person" /></b><div className="row"><Btn kind="sm" ar={ar} en={en} pressed={s.person === 1} go={() => d({ t: 'hosp', person: 1 })} /><Btn kind="sm" ar={ar2} en={en2} pressed={s.person === 2} go={() => d({ t: 'hosp', person: 2 })} /></div></div>
  if (s.screen === 'hospital' || s.screen === 'svc-hospital') { const group = (k: string, n: L) => <optgroup key={k} label={s.lang === 'en' ? n.en : n.ar}>{Object.entries(DEPTS).filter(([, x]) => x.kind === k).map(([id, x]) => <option key={id} value={id}>{s.lang === 'en' ? x.name.en : x.name.ar}</option>)}</optgroup>
    return <><label className="field"><T ar="أنت في قسم" en="You are in" /><select value={s.dept} onChange={(e) => d({ t: 'hosp', dept: e.target.value })}>{group('care', l('أقسام علاجية', 'Care'))}{group('service', l('أقسام خدمات', 'Services'))}{group('admin', l('أقسام إدارية', 'Administrative'))}</select></label>{person('الأول', 'First', 'زميل آخر', 'A colleague')}</> }
  if (s.screen === 'master') return person('الموظف 1', 'Employee 1', 'الموظف 2', 'Employee 2')
  if (s.screen === 'me') return <Pick x={l('جرّب بصفة', 'Try as')} v={s.user} set={(pid) => d({ t: 'me', pid })} opts={s.patients.filter((p) => s.charts[p.id] && !p.id.startsWith('u') && p.age >= 18).map((x) => [x.id, l(`${x.name.ar} · ${x.tag.ar}`, `${x.name.en}, ${x.tag.en}`)])} />
  if (s.screen === 'hr') return <Pick x={l('الموظف', 'Employee')} v={s.hr.me} set={(me) => d({ t: 'hr', me })} opts={s.staff.map((x) => [x.id, x.name])} />
  const org = <Pick x={l('أنت تعمل باسم', 'You act for')} v={s.org} set={(o) => d({ t: 'seat', org: o })} opts={partiesOf(s).map((k) => [k, ORGS[k].name])} />
  if (s.screen === 'letters') return <>{org}<div className="row"><Btn kind="sm" ar="مدير" en="Manager" pressed={s.rank === 'manager'} go={() => d({ t: 'seat', rank: 'manager' })} /><Btn kind="sm" ar="موظف" en="Staff" pressed={s.rank === 'staff'} go={() => d({ t: 'seat', rank: 'staff' })} /></div></>
  if (s.screen === 'hub') return s.tab === 'reports' || s.tab === 'orders' ? org : <Pick x={l('أنت تعمل بدور', 'You act as')} v={s.role} set={(r) => d({ t: 'hub', role: r as Role, sel: s.sel })} opts={Object.entries(ROLES)} />
  return null
}
/** The same choice on the page itself, only for someone who did not come in through a role. */
export const ActingCard = () => { const { s } = useApp(); return inRole(s) || s.story ? null : <div className="card"><Acting /></div> }
