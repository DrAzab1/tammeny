import type { L } from './rules'
import { T, useT } from './ui'

/** One scale per chart, the value as text beside each bar. */
export function Bars({ rows, unit, max: top }: { rows: { x: L; v: number; tone?: string }[]; unit: L; max?: number }) {
  const t = useT(), max = top ?? Math.max(1, ...rows.map((r) => r.v))
  return <div className="bars" role="table">{rows.map((r) => <div key={r.x.en} className="bar-row" role="row" title={`${t(r.x)}: ${r.v} ${t(unit)}`}>
    <span role="cell" className="bar-x">{r.tone ? <i className={`dot ${r.tone}`} aria-hidden="true" /> : null}<T x={r.x} /></span>
    <span role="cell" className="bar-track"><span className={`bar-fill ${r.tone ?? ''}`} style={{ inlineSize: `${(r.v / max) * 100}%` }} /></span>
    <b role="cell" className="ltr bar-v">{r.v}</b></div>)}</div>
}
