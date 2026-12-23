import { Icon } from './Icon'
import { FOLLOW, groupOf, HEADS, JOB_GROUPS, jobOf, type Entry, type Head } from './roles'
import type { L } from './rules'
import { StoryList } from './screensHome'
import type { Action, State } from './state'
import { Btn, T, useApp } from './ui'

type D = (a: Action) => void
export const openEntry = (s: State, d: D, x: Pick<Entry, 'to' | 'run'>) => { for (const a of x.run ?? []) d(a); d({ t: 'nav', to: x.to === 'login' && s.auth.step === 'in' ? 'visits' : x.to }) }
export const openStep = (s: State, d: D, n: number) => {
  const x = jobOf(s.job)!.start[n]
  for (const a of x.prep?.(s) ?? []) d(a)
  openEntry(s, d, x); d({ t: 'step', n })
}

/** Buttons under one short heading. The same order every time. */
export function Menu({ xs }: { xs: Entry[] }) {
  const { s, d } = useApp()
  return <div className="grid wide">{xs.map((x) => <button type="button" key={x.name.en} className="card pick menu" onClick={() => openEntry(s, d, x)}><Icon n={x.i} size={28} /><b><T x={x.name} /></b></button>)}</div>
}
const Change = () => { const { s, d } = useApp(); return <Btn kind="sm" ar="غيّر الدور" en="Switch role" go={() => d({ t: 'job', id: null, group: groupOf(s)?.id === 'citizen' ? null : groupOf(s)?.id })} /> }
export function Roles() {
  const { s, d } = useApp(), job = jobOf(s.job), group = groupOf(s)
  if (!job) return <>{JOB_GROUPS.filter((g) => !group || g === group).map((g) => <section key={g.id} className="stack">{group ? null : <h2><T x={g.name} /></h2>}<div className="grid wide">{g.jobs.map((x) => <button type="button" key={x.id} className="card pick menu" onClick={() => d({ t: 'job', id: x.id })}><Icon n={x.i} size={30} /><b><T x={x.name} /></b></button>)}</div></section>)}</>
  const done = s.steps[job.id] ?? [], now = [0, 1, 2].find((n) => !done.includes(n))
  return <>
    <section className="stack"><h2><T ar="ابدأ من هنا" en="Start here" /></h2><ol className="start">{job.start.map((x, n) => <li key={n}><button type="button" className={`card pick menu ${n === now ? 'now' : ''}`} onClick={() => openStep(s, d, n)}><span className={`badge-n ${done.includes(n) ? 'ok' : ''}`}>{done.includes(n) ? <Icon n="done" size={20} /> : n + 1}</span><b><T x={x.name} /></b>{done.includes(n) ? <span className="sr"><T ar="تم" en="Done" /></span> : null}</button></li>)}</ol></section>
    <section className="stack"><h2><T ar="خدماتك" en="Your services" /></h2><Menu xs={(Object.keys(HEADS) as Head[]).flatMap((h) => job.menu[h] ?? [])} /></section>
    <section className="stack"><h2><T ar="شاهد مثالًا" en="See an example" /></h2><StoryList ids={job.stories} /></section>
    <div className="row"><Change /></div>
  </>
}

/** One button after a main action: the next step of the role, or the natural follow-up. */
export function NextBar() {
  const { s, d } = useApp(), x = s.next
  if (!x || s.story || s.screen === 'home' || s.screen === 'roles') return null
  const bar = (name: L, go: () => void) => <div className="nextbar no-print"><button type="button" className="btn fill with" onClick={go}><T x={name} /><Icon n="next" size={20} flip={s.lang !== 'en'} /></button></div>
  if ('step' in x) { const st = jobOf(s.job)?.start[x.step]; return st ? bar({ ar: `التالي: ${st.name.ar}`, en: `Next: ${st.name.en}` }, () => openStep(s, d, x.step)) : null }
  if ('end' in x) return bar({ ar: 'تمت الخطوات. ارجع إلى صفحة دورك', en: 'Steps done. Back to your role page' }, () => d({ t: 'nav', to: 'roles' }))
  const f = FOLLOW[x.key]
  return bar({ ar: `التالي: ${f.name.ar}`, en: `Next: ${f.name.en}` }, () => openEntry(s, d, f))
}
