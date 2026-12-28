import { capNow } from './accounts'
import { typeOf } from './catalog'
import { POSTS } from './posts'
import { AFFAIRS, SERVICES5 } from './profile/main/doors'
import { LIVES, MISSING, MOMENTS, momentsOf, NEEDS10, STAGES, type Cell } from './profile/main/grid'
import type { L } from './rules'
import { Btn, day, N, NOW, T, useApp } from './ui'
import { doesOf } from './work'

/** The last line of every list and of every empty search: it reaches a person, and the register of missing services. */
export function NotFound() {
  const { s, d } = useApp(), c = capNow(s)
  return <div><Btn kind="sm" ar="لم أجد ما أحتاجه" en="I did not find what I need" go={() => {
    if (c && !c.pid) { d({ t: 'hub', tab: 'new', sel: null, want: 'e54' }); d({ t: 'nav', to: 'hub' }); return }
    if (!c) d({ t: 'sign', id: 'pt:p1' })
    d({ t: 'door5', ask: 'm157' }); d({ t: 'nav', to: 'roles' })
  }} /></div>
}
const nameIn = (id: string, staff: boolean): L => (id[0] === '#' ? (staff ? AFFAIRS : SERVICES5).find((x) => x.no === +id.slice(1))!.name : typeOf(id).name)
const Cells = ({ heads, cells, staff = false }: { heads: L[]; cells: Cell[]; staff?: boolean }) => <>{cells.map((c, i) => <div key={heads[i].en} className="line small"><b><T x={heads[i]} /></b><span className={c.why ? 'muted' : undefined}>{c.why ? <T x={c.why} /> : c.ids.map((id, k) => <span key={id}>{k ? ' · ' : ''}<T x={nameIn(id, staff)} /></span>)}</span></div>)}</>
/** What we asked, cell by cell, and what people told us is missing. */
export function Coverage() {
  const { s } = useApp(), xs = s.tx.filter((x) => MISSING.includes(x.type)), fresh = xs.filter((x) => NOW - x.ts < 30 * 86_400_000), empty = STAGES.flatMap((x) => x.cells).filter((c) => c.why).length
  return <section className="card"><h2><T ar="هل الخدمات كاملة؟" en="Is every service here?" /></h2>
    <p className="small"><T ar="خانات بها خدمة:" en="Cells with a service:" /> <b><N>{STAGES.length * NEEDS10.length - empty}</N></b> · <T ar="خانات بسبب مكتوب:" en="Cells with a written reason:" /> <b><N>{empty}</N></b></p>
    <details><summary><T ar="المواطن: كل مرحلة وكل احتياج" en="Citizens: every stage and need" /></summary>{STAGES.map((x) => <details key={x.name.en}><summary><T x={x.name} /></summary><Cells heads={NEEDS10} cells={x.cells} /></details>)}</details>
    <details><summary><T ar="العاملون: كل وظيفة وكل لحظة" en="Staff: every post and moment" /></summary>{POSTS.map((p) => <details key={p.id}><summary><T x={p.name} /></summary><Cells staff heads={MOMENTS} cells={momentsOf(p.id, p.job, p.tier !== 'staff', doesOf(p.id))} /></details>)}</details>
    <details><summary><T ar="كل بداية ونهاية" en="Every beginning and end" /></summary>{LIVES.map((x) => <div key={x.name.en} className="line small"><b><T x={x.name} /></b><span>{x.from.map((id, k) => <span key={id}>{k ? ' · ' : ''}<T x={typeOf(id).name} /></span>)} ← {x.to.map((id, k) => <span key={id}>{k ? ' · ' : ''}<T x={typeOf(id).name} /></span>)}</span></div>)}</details>
    <h3><T ar="خدمات ناقصة" en="Missing services" /></h3><p className="small muted"><T ar="تراجعها خدمة المواطنين والتطوير المؤسسي كل شهر." en="Citizen service and institutional development review them monthly." /></p>
    {fresh.length ? fresh.map((x) => <div key={x.id} className="line small"><span><T x={{ ar: String(x.data?.need ?? x.title), en: String(x.data?.need ?? x.title) }} /></span><span className="muted"><N>{day(x.ts)}</N> · {x.status === 'done' ? <T ar="رُد عليها" en="Answered" /> : <T ar="قيد المراجعة" en="Under review" />}</span></div>) : <p className="small muted"><T ar="لا شيء هذا الشهر" en="None this month" /></p>}
  </section>
}
