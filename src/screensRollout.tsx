import { useState } from 'react'
import { KPIS } from './kpi'
import { count } from './count'
import { NODES } from './org'
import { PROFILE, PROFILES, type ProfileId } from './profile/id'
import { LIMITS } from './profile/limits'
import { ROLLOUT } from './profile/main/rollout'
import { l, type L } from './rules'
import { Btn, Pill, Rows, T } from './ui'

const NAMES: Record<ProfileId, L> = { main: l('الملف الأساسي', 'Main profile'), second: l('بلد توضيحي ثانٍ', 'Second sample country') }
/** Opens the same page on another profile. Each one keeps its own data. */
export function openProfile(id: ProfileId) { const u = new URL(location.href); u.searchParams.set('profile', id); u.searchParams.set('page', 'rollout'); location.href = u.href }

export function Rollout() {
  const xs = ROLLOUT(KPIS.map((k) => ({ name: k.name, target: count(k.target, 'minute') }))), [at, setAt] = useState(xs[0].id), x = xs.find((y) => y.id === at)!
  return <><h2 className="h1"><T ar="خطة التطبيق" en="Implementation plan" /></h2><p className="small muted"><T ar="خطة مقترحة. كل القيم للمراجعة." en="A proposed plan. Every value is for review." /></p>
    <div className="row">{xs.map((y) => <Btn key={y.id} kind="sm" x={y.name} pressed={y.id === at} go={() => setAt(y.id)} />)}</div>
    <div className="card" data-focus><h2><T x={x.name} /></h2><Rows heads={x.heads} rows={x.rows} /></div>
    <div className="card"><h2><T ar="جرّب بلدًا آخر" en="Try another country" /></h2><p><T ar="النسخة نفسها، بهيكل وقوانين وعملة مختلفة." en="The same build, with another structure, laws and currency." /></p>
      <div className="row">{PROFILES.map((p) => <Btn key={p} kind="sm" x={NAMES[p]} pressed={p === PROFILE} go={() => openProfile(p)} />)}</div>
      <div className="row"><Pill tone="blue" x={l(`${NODES.length} وحدة في الهيكل`, `${NODES.length} units in the structure`)} /><Pill tone="blue" x={l(`حد المدير: ${count(LIMITS.head, 'pound').ar}`, `Manager’s limit: ${count(LIMITS.head, 'pound').en}`)} /></div></div></>
}
