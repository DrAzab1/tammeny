import { HEADS, JOB_GROUPS, jobOf, type Entry, type Head } from './roles'
import { Me } from './screensMe'
import { Btn, T, useApp } from './ui'

/** Buttons under one short heading. The same order every time. */
export function Menu({ xs }: { xs: Entry[] }) {
  const { s, d } = useApp()
  return <div className="grid wide">{xs.map((x) => <button type="button" key={x.name.en} className="card pick menu" onClick={() => { for (const a of x.run ?? []) d(a); d({ t: 'nav', to: x.to === 'login' && s.auth.step === 'in' ? 'visits' : x.to }) }}><span aria-hidden="true">{x.i}</span><b><T x={x.name} /></b></button>)}</div>
}
export function Roles() {
  const { s, d } = useApp(), job = jobOf(s.job)
  if (job?.id === 'patient') return <Me />
  if (job) return <><div className="row between"><h1><span aria-hidden="true">{job.i}</span> <T x={job.name} /></h1><Btn kind="sm" ar="غيّر الدور" en="Switch role" go={() => d({ t: 'job', id: null })} /></div>{(Object.keys(HEADS) as Head[]).filter((h) => job.menu[h]).map((h) => <section key={h} className="stack"><h2><T x={HEADS[h]} /></h2><Menu xs={job.menu[h]!} /></section>)}</>
  return <><h1><T ar="من أنت؟" en="Who are you?" /></h1>{JOB_GROUPS.map((g) => <section key={g.name.en} className="stack"><h2><T x={g.name} /></h2><div className="grid wide">{g.jobs.map((x) => <button type="button" key={x.id} className="card pick menu" onClick={() => d({ t: 'job', id: x.id })}><span aria-hidden="true">{x.i}</span><b><T x={x.name} /></b></button>)}</div></section>)}</>
}
