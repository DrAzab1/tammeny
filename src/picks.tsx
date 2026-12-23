import { colleague, face, fileOwner, playerOf, workerIn, writerFor } from './accounts'
import { ROLES, type Role } from './flow'
import { DEPTS } from './hospital'
import { partiesOf } from './master'
import { inRole } from './roles'
import { l } from './rules'
import type { Screen, State } from './state'
import { T, useApp, useT } from './ui'

const PEOPLE: Screen[] = ['hospital', 'svc-hospital', 'master', 'me', 'hub', 'letters', 'hr']
export const VISIT: Screen[] = ['login', 'visits', 'verify', 'reading', 'family']
/** Who the demo is acting as on this screen. In a role it is already chosen, so it sits in the simulation panel. */
export const hasPeople = (s: State) => PEOPLE.includes(s.screen) && (s.screen !== 'hub' || s.tab !== 'who' && s.tab !== 'org') && (s.screen !== 'hr' || s.hr.view === 'me')
export const hasSim = (s: State) => VISIT.includes(s.screen) || s.screen === 'claims' || hasPeople(s)
/** The users who take part on this screen. Changing the person here is a sign-in, not a change of permissions. */
function players(s: State): string[] {
  if (s.screen === 'hospital' || s.screen === 'svc-hospital') return [...Object.keys(DEPTS).map(workerIn), ...(s.acct && !s.acct.startsWith('pt:') ? [colleague(s.acct, 1), colleague(s.acct, 2)] : [])]
  if (s.screen === 'master') return ['structure@n107', 'structure@n107#2']
  if (s.screen === 'me') return s.patients.filter((p) => s.charts[p.id] && !p.id.startsWith('u') && p.age >= 18).map((p) => `pt:${p.id}`)
  if (s.screen === 'hr') return s.staff.map((x) => fileOwner(x.id)).filter((x) => x !== null)
  if (s.screen === 'letters' || s.tab === 'reports' || s.tab === 'orders') return partiesOf(s).flatMap((k) => [writerFor(k, 'manager'), writerFor(k, 'staff')]).filter((x) => x !== null)
  return (Object.keys(ROLES) as Role[]).map(playerOf)
}
export function Acting() {
  const { s, d } = useApp(), t = useT(), xs = [...new Set([...(s.acct ? [s.acct] : []), ...players(s)])]
  return <label className="field"><T ar="أنت داخل باسم" en="You are signed in as" /><select value={s.acct ?? ''} onChange={(e) => d({ t: 'sign', id: e.target.value, quiet: true })}>{xs.map((id) => { const f = face(s, id); return <option key={id} value={id}>{t(l(`${f.title.ar} · ${f.unit.ar} · ${f.name.ar}`, `${f.title.en} · ${f.unit.en} · ${f.name.en}`))}</option> })}</select></label>
}
/** The same choice on the page itself, only for someone who did not come in through a role. */
export const ActingCard = () => { const { s } = useApp(); return inRole(s) || s.story ? null : <div className="card"><Acting /></div> }
