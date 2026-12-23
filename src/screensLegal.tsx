import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { capNow } from './accounts'
import { CUTS, TYPES } from './catalog'
import { controlOf } from './controls'
import { BY_CONTROL, BY_CUT, BY_SCREEN, BY_TYPE, LEGAL, settled, sourcesText, STATES, type LegalRule, type LegalState } from './legal'
import { l, type L } from './rules'
import { CATALOG } from './screensHome'
import { Btn, N, Pill, T, useApp, useT } from './ui'

/** Pages about the platform itself, where everyone sees the tag. */
const OPEN = ['about', 'rollout', 'before', 'security', 'legal', 'built', 'pilot', 'connect', 'questions']
const PAGE: Record<string, L> = { security: l('أمان البيانات', 'Data security') }
const EXTRA: Record<string, L> = { rollout: l('خطة التطبيق', 'Implementation plan') }
const nameOf = (id: string): L => CATALOG.flatMap((g) => g.xs).find((x) => x.to === id)?.name ?? PAGE[id] ?? EXTRA[id]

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
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [open])
  if (!xs.length || (!OPEN.includes(s.screen) && (capNow(s)?.pid || s.job === 'patient' || ['me', 'family', 'sms'].includes(s.screen)))) return null
  const st = STATES[xs[0].state]
  return <>
    <button type="button" className={`lawtag ${st.tone}`} aria-haspopup="dialog" aria-label={`${t(title)}: ${t(st.name)}`} onClick={() => setOpen(true)}><span><T x={st.name} /></span></button>
    {open ? createPortal(<div className="drawer" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}><div role="dialog" aria-modal="true" aria-label={t(title)}><div className="row between"><h1><T x={title} /></h1><Btn kind="sm" ar="إغلاق" en="Close" go={() => setOpen(false)} /></div>{xs.map((x) => <Rule key={x.id} x={x} />)}</div></div>, document.querySelector('.app') ?? document.body) : null}
  </>
}

const plain = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064b-\u0652]/g, '').trim()
export function Legal() {
  const [at, setAt] = useState<LegalState | null>(null), [q, setQ] = useState(''), t = useT()
  const hit = (x: LegalRule) => [x.rule, sourcesText(x), ...usesOf(x.id)].some((y) => plain(y.ar).includes(plain(q)) || plain(y.en).includes(plain(q)))
  const xs = LEGAL.filter((x) => (!at || x.state === at) && (!q.trim() || hit(x)))
  return <>
    <div className="card note"><T ar="مراجعة بحثية أولية، وليست رأيًا قانونيًا." en="An initial research review, not legal advice." /></div>
    <div className="grid three">{(Object.keys(STATES) as LegalState[]).map((k) => <button type="button" key={k} className={`card pick law-n ${at === k ? 'on' : ''}`} aria-pressed={at === k} onClick={() => setAt(at === k ? null : k)}><span className="big-n"><N>{LEGAL.filter((x) => x.state === k).length}</N></span><b><T x={STATES[k].name} /></b></button>)}</div>
    <div className="row no-print"><label className="field grow"><T ar="ابحث برقم القانون أو بكلمة" en="Search by law number or word" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(l('مثلًا: 151', 'e.g. 151'))} /></label><Btn kind="sm" ar="اطبع القائمة" en="Print the list" go={() => window.print()} /></div>
    {xs.map((x) => <div key={x.id} className="card"><Rule x={x} /><p className="small"><T ar="تستخدمه:" en="Used by:" /> {usesOf(x.id).map((u, i) => <span key={u.en}>{i ? ' · ' : ''}{t(u)}</span>)}</p></div>)}
    {xs.length ? null : <div className="card center muted"><T ar="لا توجد قاعدة بهذا البحث." en="No rule matches this search." /></div>}
  </>
}
