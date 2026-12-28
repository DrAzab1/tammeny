import { ITEMS } from './hospital'
import { CHAPTER, REFS } from './profile/main/refs'
import { GROUPS } from './groups'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { capNow } from './accounts'
import { CUTS, TYPES } from './catalog'
import { controlOf } from './controls'
import { BY_CONTROL, BY_CUT, BY_SCREEN, BY_TYPE, LEGAL, settled, sourcesText, STATES, type LegalRule, type LegalState } from './legal'
import { l, type L } from './rules'
import { CATALOG } from './screensHome'
import { Btn, N, Pill, T, useApp, useT, Dialog } from './ui'
import { plain } from './search'

/** Pages about the platform itself, where everyone sees the tag. */
const OPEN = ['about', 'rollout', 'before', 'security', 'legal', 'built', 'pilot', 'connect', 'questions']
const PAGE: Record<string, L> = { security: l('أمان البيانات', 'Data security') }
const EXTRA: Record<string, L> = { rollout: l('خطة التطبيق', 'Implementation plan') }
const nameOf = (id: string): L => CATALOG.flatMap((g) => g.xs).find((x) => x.to === id)?.name ?? PAGE[id] ?? EXTRA[id] ?? GROUPS.flat().find(([x]) => x === id)![1]

/** The services, requests, controls and removed steps that stand on a rule. */
export function usesOf(id: string): L[] {
  const pick = (m: Record<string, string[]>, name: (k: string) => L) => Object.keys(m).filter((k) => m[k].includes(id)).map(name), seen = new Set<string>()
  return [...pick(BY_SCREEN, nameOf), ...pick(BY_TYPE, (k) => TYPES.find((x) => x.id === k)!.name), ...pick(BY_CONTROL, (k) => controlOf(k).name), ...pick(BY_CUT, (k) => CUTS[k])].filter((x) => !seen.has(x.en) && seen.add(x.en))
}

function Rule({ x }: { x: LegalRule }) {
  return <div className="law"><div className="row between"><b><T x={x.rule} /></b><Pill tone={STATES[x.state].tone} x={STATES[x.state].name} /></div>
    {x.src.length ? <p className="small"><T ar="المصدر:" en="Source:" /> <T x={sourcesText(x)} /></p> : null}
    {x.proposed.length ? <p className="small"><T ar="المادة المقترحة:" en="Proposed article:" /> <N>{x.proposed.join(', ')}</N></p> : null}
    {x.checked ? null : <p className="small muted"><T ar="قيد التحقق من النص الرسمي" en="Official text being checked" /></p>}
    {x.link ? <p className="small"><a href={x.link} target="_blank" rel="noreferrer"><T ar="النص الرسمي" en="Official text" /></a></p> : null}</div>
}

/** One small tag per card: the least settled of its rules. It opens the details. Patients see it only in the pages about the platform. */
export function LawTag({ ids }: { ids?: string[] }) {
  const { s } = useApp(), [open, setOpen] = useState(false), t = useT(), xs = settled(ids), title = l('الأساس القانوني', 'Legal basis')
  if (!xs.length || (!OPEN.includes(s.screen) && (capNow(s)?.pid || s.job === 'patient' || ['me', 'family', 'sms'].includes(s.screen)))) return null
  const st = STATES[xs[0].state]
  return <>
    <button type="button" className={`lawtag ${st.tone}`} aria-haspopup="dialog" aria-label={`${t(title)}: ${t(st.name)}`} onClick={() => setOpen(true)}><span><T x={l(`السند القانوني: ${st.name.ar}`, `Legal status: ${st.name.en}`)} /></span></button>
    {open ? createPortal(<Dialog title={title} close={() => setOpen(false)}>{xs.map((x) => <Rule key={x.id} x={x} />)}</Dialog>, document.querySelector('.app') ?? document.body) : null}
  </>
}

export function Legal() {
  const [at, setAt] = useState<LegalState | null>(null), [q, setQ] = useState(''), t = useT()
  const hit = (x: LegalRule) => [x.rule, sourcesText(x), ...usesOf(x.id)].some((y) => plain(y.ar).includes(plain(q)) || plain(y.en).includes(plain(q)))
  const xs = LEGAL.filter((x) => (!at || x.state === at) && (!q.trim() || hit(x)))
  return <>
    <div className="card note"><T ar="مراجعة بحثية أولية، وليست رأيًا قانونيًا." en="An initial research review, not legal advice." /></div>
    <div className="grid three">{(Object.keys(STATES) as LegalState[]).map((k) => <button type="button" key={k} className={`card pick law-n ${at === k ? 'on' : ''}`} aria-pressed={at === k} onClick={() => setAt(at === k ? null : k)}><span className="big-n"><N>{LEGAL.filter((x) => x.state === k).length}</N></span><b><T x={STATES[k].name} /></b></button>)}</div>
    <div className="row no-print"><label className="field grow"><T ar="ابحث برقم القانون أو بكلمة" en="Search by law number or word" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: 151', 'e.g. 151'))} /></label><Btn kind="sm" ar="اطبع القائمة" en="Print the list" go={() => window.print()} /></div>
    {xs.map((x) => <details key={x.id + !!q.trim()} className="card" open={!!q.trim() || undefined}><summary><b><T x={x.rule} /></b> <Pill tone={STATES[x.state].tone} x={STATES[x.state].name} /></summary><Rule x={x} /><p className="small"><T ar="تستخدمه:" en="Used by:" /> {usesOf(x.id).map((u, i) => <span key={u.en}>{i ? ' · ' : ''}{t(u)}</span>)}</p></details>)}
    {REFS.length && !q.trim() && !at ? <details className="card"><summary><b><T ar="مراجع طبية وفنية" en="Clinical and technical references" /></b></summary>{REFS.map((x) => <div key={x.name.en} className="line small"><span><b><T x={x.name} /></b><br /><span className="muted"><T x={x.note} /></span></span>{x.url ? <a href={x.url} target="_blank" rel="noreferrer"><T ar="افتح" en="Open" /></a> : null}</div>)}<h3><T ar="جرعات الأطفال: الفصل المطلوب مراجعته" en="Child doses: the chapter to review" /></h3>{Object.entries(CHAPTER).map(([id, ch]) => <div key={id} className="line small"><T x={ITEMS[id]?.name ?? l(id, id)} /><b><T x={ch} /></b></div>)}<p className="small muted"><T ar="لا جرعة طفل قبل مراجعة صيدلي إكلينيكي وطبيب أطفال." en="No child dose before a clinical pharmacist and a paediatrician review it." /></p></details> : null}
    {xs.length ? null : <div className="card center muted"><T ar="لا توجد قاعدة بهذا البحث." en="No rule matches this search." /></div>}
  </>
}
