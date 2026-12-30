import { english } from './profile/sample/say'
import { createContext, useContext, useEffect, useState, type ReactNode, useRef } from 'react'
import type { Point } from './record'
import { inRole, jobOf } from './profile/main/roles'
import { l, type L, type Level } from './rules'
import type { Action, Screen, State } from './state'
import { AUTHOR } from './config'
import { CALENDAR } from './profile/words'
import { REAL_HELP } from './profile/real'

export const Ctx = createContext<{ s: State; d: (a: Action) => void; play: (id: string) => void }>(null!)
export const useApp = () => useContext(Ctx)

/** Plain string in the current language, for inline use. */
export function useT() {
  const { s } = useApp()
  return (x: L) => (s.lang === 'en' ? x.en : s.lang === 'ar' || x.ar === x.en ? x.ar : `${x.ar} · ${x.en}`)
}
/** Text block: in bilingual mode English sits under the Arabic. */
export function T({ ar, en, x }: { ar?: string; en?: string; x?: L }) {
  const { s } = useApp(), v = x ?? l(ar!, en!)
  // Text that someone typed in Arabic has no English version. It is marked as Arabic, so it is read and ordered correctly.
  if (s.lang === 'en') { const e = english(v); return /[\u0621-\u064a]/.test(e) ? <bdi lang={/[A-Za-z]/.test(e) ? 'en' : 'ar'} dir="auto">{e}</bdi> : <span lang="en">{e}</span> }
  if (s.lang === 'ar' || v.ar === v.en) return <span>{v.ar}</span>
  return <span>{v.ar}<span className="en" lang="en">{v.en}</span></span>
}
/** Latin-digit values keep their left-to-right order inside Arabic. */
export const N = ({ children }: { children: ReactNode }) => <span className="ltr">{children}</span>

export function Btn({ ar, en, x, go, kind = '', disabled, pressed, film }: { ar?: string; en?: string; x?: L; go: () => void; kind?: string; disabled?: boolean; pressed?: boolean; film?: string }) {
  return <button type="button" data-film={film} className={`btn ${kind}`} onClick={go} disabled={disabled} aria-pressed={pressed}><T ar={ar} en={en} x={x} /></button>
}
/** A table that becomes a list of labelled lines on a phone. */
export const Rows = ({ heads, rows }: { heads: L[]; rows: L[][] }) => <table className="pub"><thead><tr>{heads.map((h) => <th key={h.en}><T x={h} /></th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><span className="pub-h small muted"><T x={heads[j]} /></span><span><T x={c} /></span></td>)}</tr>)}</tbody></table>
export const Pill = ({ tone = '', x }: { tone?: string; x: L }) => { const t = useT(); return <span className={`pill ${tone}`}>{t(x)}</span> }
/** Said beside every figure that is written in and not worked out from the demo data. */
export const Sample = () => <span className="pill gray"><T ar="رقم توضيحي" en="Illustrative figure" /></span>
export const Kpi = ({ x, v, tone = '', go, sample }: { x: L; v: ReactNode; tone?: string; go?: () => void; sample?: boolean }) => {
  const body = <><span className="small muted"><T x={x} /></span><span className="num">{v}</span>{sample ? <Sample /> : null}</>
  return go ? <button type="button" className={`card pick edge-${tone}`} onClick={go}>{body}</button> : <div className={`card edge-${tone}`}>{body}</div>
}
export const LEVEL: Record<Level, L> = { green: l('أخضر', 'Green'), yellow: l('أصفر', 'Yellow'), red: l('أحمر', 'Red') }

export function useCountdown(until: number, onEnd?: () => void) {
  const [now, setNow] = useState(Date.now)
  const left = Math.max(0, Math.ceil((until - now) / 1000)), over = until > 0 && left === 0
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i) }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (over) onEnd?.() }, [over])
  return { left, text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }
}

export const Pulse = () => <svg viewBox="0 0 32 32" width="26" aria-hidden="true"><path d="M4 17h6l3-8 5 15 3-7h7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>

/** How to reach the author, by email only. It is about the idea, never a medical service. */
const ASK = `mailto:${AUTHOR.email}?subject=${encodeURIComponent('طلب رقم واتساب · WhatsApp number request')}&body=${encodeURIComponent('الاسم · Name:\r\nالجهة · Organization:\r\nسبب التواصل · Reason:\r\n')}`
/** Beside every coloured medical result: the limits behind it are nobody's approved protocol yet. */
export const Limits = () => <p className="small muted"><T ar="حدود تجريبية، الإصدار 1. الاعتماد الطبي: لم يتم بعد." en="Demo limits, version 1. Clinical approval: not yet given." /></p>
/** A panel over the page. The browser keeps the keyboard inside it, closes it with Escape, and focus returns to where it was. */
export function Dialog({ title, close, children }: { title: L; close: () => void; children: ReactNode }) {
  const { s } = useApp(), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const el = ref.current!, from = document.activeElement as HTMLElement | null; if (!el.open) el.showModal(); return () => { el.close(); from?.focus?.({ preventScroll: true }) } }, [])
  return <dialog ref={ref} className="drawer" aria-label={s.lang === 'en' ? title.en : title.ar} onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === e.currentTarget) close() }}><div><div className="row between"><h2 className="h1"><T x={title} /></h2><Btn kind="sm" ar="إغلاق" en="Close" go={close} /></div>{children}</div></dialog>
}
/** Not part of the demo: what to do in a real emergency. */
export const RealHelp = () => <p className="real-help"><T x={REAL_HELP.say} /> <a href={`tel:${REAL_HELP.phone}`}>{REAL_HELP.phone}</a></p>
/** Said beside every field that takes free text or a file. */
export const NoReal = () => <p className="small muted"><T ar="لا تُدخل أسماء أو بيانات حقيقية" en="Do not enter real names or data" /></p>
export function Contact() {
  return <span className="contact"><a href={`mailto:${AUTHOR.email}`} className="ltr">{AUTHOR.email}</a><a href={ASK}><T ar="اطلب رقم الواتساب عبر البريد الإلكتروني" en="Request the WhatsApp number by email" /></a></span>
}
export function Trend({ values: raw, target = 140, danger = 180, min = 100, max = 200 }: { values: (number | Point)[]; target?: number; danger?: number | null; min?: number; max?: number }) {
  const t = useT(), { s } = useApp(), pts = raw.map((x): Point => (typeof x === 'number' ? { v: x } : x)), values = pts.map((x) => x.v)
  if (!values.length) return <p className="muted small">{t(l('لا توجد قراءات سابقة', 'No earlier readings'))}</p>
  const x = (i: number) => 42 + (i * 238) / Math.max(1, values.length - 1), y = (v: number) => 108 - ((v - min) / (max - min)) * 92, last = values.length - 1
  return (
    <svg viewBox="0 0 310 130" role="img" aria-label={`${t(l('آخر القراءات', 'Last readings'))}: ${pts.map((x) => `${x.tag ? `${t(x.tag)} ` : ''}${x.text ?? x.v}`).join(', ')}`} style={{ direction: 'ltr', width: '100%' }}>
      {[...(danger === null ? [] : [[danger, '#c5302b']]), [target, '#2c8a50']].map(([v, c]) => <g key={v}><line x1="22" x2="300" y1={y(+v)} y2={y(+v)} stroke={String(c)} strokeDasharray="4 4" /><text x="2" y={y(+v) + 4} fontSize="10" fill={String(c)}>{v}</text></g>)}
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="#14231f" strokeWidth="2.2" />
      {values.map((v, i) => <g key={i}><circle cx={x(i)} cy={y(v)} r={i === last ? 5.5 : 3.6} fill={danger !== null && v >= danger ? '#c5302b' : '#14231f'} /><text x={x(i)} y={y(v) + 18} fontSize="11" textAnchor="middle" fontWeight={i === last ? 700 : 400}>{pts[i].text ?? v}</text>{pts[i].tag ? <text x={x(i)} y={y(v) - 9} fontSize="10" fontWeight="700" textAnchor="middle">{s.lang === 'en' ? pts[i].tag!.en : pts[i].tag!.ar}</text> : null}</g>)}
    </svg>
  )
}

export function LogList({ filter }: { filter?: (who: L) => boolean }) {
  const { s } = useApp(), t = useT(), rows = s.log.filter((x) => !filter || filter(x.who)).slice(-8).reverse()
  return (
    <div className="card">
      <h3><T ar="سجل القرارات (لا يُعدَّل)" en="Decision log (cannot be edited)" /></h3>
      {rows.length ? rows.map((x, i) => <div key={i} className="line small"><span>{t(x.who)}: {t(x.what)}</span><N>{clock(x.ts)}</N></div>) : <p className="muted small"><T ar="سيظهر هنا كل إجراء مع صاحبه ووقته" en="Each action will appear here with who and when" /></p>}
    </div>
  )
}
export const clock = (ts: number) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
/** When the app was opened. Enough for validity and due dates, and stable while rendering. */
export const NOW = Date.now()
export const day = (ts: number) => {
  const ar = typeof document !== 'undefined' && document.documentElement.lang === 'ar', d = new Date(ts).toLocaleDateString(ar ? CALENDAR.ar : CALENDAR.en, { day: 'numeric', month: ar ? 'long' : 'short', ...(Math.abs(NOW - ts) > 90 * 86_400_000 && new Date(ts).getFullYear() !== new Date(NOW).getFullYear() ? { year: 'numeric' } : {}) })
  return ar ? `\u2067${d}\u2069` : d
}
/** Points the way the text is read. */
export const To = () => { const { s } = useApp(); return <span aria-hidden="true">{s.lang === 'en' ? ' → ' : ' ← '}</span> }

/** The page above each screen, for someone who did not come in through a role. */
const ABOUT: Screen[] = ['built', 'rollout', 'connect', 'before', 'security', 'pilot', 'questions', 'legal']
export const BACK: Partial<Record<Screen, Screen>> = {
  roles: 'home', services: 'home', about: 'home', stories: 'services', finale: 'stories', verify: 'visits', reading: 'visits', log: 'controls',
  ...Object.fromEntries(ABOUT.map((x) => [x, 'about'])),
}
/** Where "back" leads: deeper pages first, then the role page, then the list it was opened from. */
export function backOf(s: State): Screen | null {
  if (s.screen === 'home') return null
  if (s.screen === 'file') return s.fileFrom
  if (s.screen === 'log' && s.via === 'roles' && s.job && jobOf(s.job)!.menu.team?.some((x) => x.to === 'log')) return 'roles'
  if (s.screen === 'legal' && inRole(s)) return 'roles'
  return BACK[s.screen] ?? (inRole(s) ? 'roles' : 'services')
}
