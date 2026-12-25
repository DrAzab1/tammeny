import { useState } from 'react'
import { opens } from './access'
import { capNow } from './accounts'
import { Icon } from './Icon'
import { inMillions, shareIn, six, sorted, three, type Node, type Top } from './now'
import { NOW_RULES } from './profile/main/now'
import { l, type L } from './rules'
import { Btn, N, NOW as AT, Pill, T, useApp } from './ui'

const fmt = (n: number) => n.toLocaleString('en')
const figure = (t: Top, x: Node): L => t.kind === 'share' ? l(`${shareIn(x)}%`, `${shareIn(x)}%`) : t.kind === 'money' ? l(`${inMillions(x.n)} مليون {money.a}`, `{cur} ${inMillions(x.n)} million`) : l(fmt(x.n), fmt(x.n))
const under = (t: Top, x: Node): L => t.kind === 'money' ? l(`من ${inMillions(x.of)} مليون`, `of ${inMillions(x.of)} million`) : l(`${fmt(x.n)} من ${fmt(x.of)}`, `${fmt(x.n)} of ${fmt(x.of)}`)
const last = (x: Node) => x.run?.at(-1)

/** Six figures and three short lists. Every row opens until the record itself. */
export function NowBoard() {
  const { s, d } = useApp(), c = capNow(s), tops = six(s, AT), [path, setPath] = useState<string[]>([]), t = tops.find((x) => x.id === path[0])
  const mayGo = (x: { run?: Node['run'] }) => { const a = last(x as Node); return !!a && a.t === 'nav' && opens(c, a.to) }, go = (x: { run?: Node['run'] }) => x.run!.forEach(d)
  if (t) {
    const trail: Node[] = [t]; for (const id of path.slice(1)) { const k = trail.at(-1)!.kids?.find((x) => x.id === id); if (k) trail.push(k) }
    const at = trail.at(-1)!, xs = sorted(t, at.kids ?? [])
    return <section className="card brief" data-focus><nav className="path no-print" aria-label={s.lang === 'en' ? 'Path' : 'المسار'}><span><button type="button" className="link-btn" onClick={() => setPath([])}><T x={l('صحة {country} الآن', '{country}’s health now')} /></button></span>{trail.map((x, i) => <span key={x.id}><span aria-hidden="true">› </span>{i === trail.length - 1 ? <b aria-current="page"><T x={x.name} /></b> : <button type="button" className="link-btn" onClick={() => setPath(path.slice(0, i + 1))}><T x={x.name} /></button>}</span>)}</nav>
      <h2><T x={at.name} /></h2><p className={t.kind === 'money' ? 'mid' : 'num big'}><T x={figure(t, at)} /></p><p className="muted"><T x={under(t, at)} /> · <T x={t.what} /></p>{at.sub ? <p><T x={at.sub} /></p> : null}
      <div className="dash-rows">{xs.map((x) => { const body = <><span className="top"><b><T x={x.name} /></b><span className="pct"><T x={x.kids || x.of > 1 ? figure(t, x) : t.kind === 'count' ? l(x.n ? 'أقل من شهر' : 'كافٍ', x.n ? 'Under a month' : 'Enough') : l(x.n ? 'نعم' : 'لا', x.n ? 'Yes' : 'No')} /></span></span><span className="small muted">{x.kids || x.of > 1 ? <T x={under(t, x)} /> : null}{x.sub ? <> <T x={x.sub} /></> : null}</span></>
        return x.kids ? <button type="button" key={x.id} className="dash-row" onClick={() => setPath([...path, x.id])}>{body}</button> : mayGo(x) ? <button type="button" key={x.id} className="dash-row" onClick={() => go(x)}>{body}</button> : <div key={x.id} className="dash-row">{body}</div> })}</div></section>
  }
  return <section className="stack" data-focus><div className="row between"><h2><T x={l('صحة {country} الآن', '{country}’s health now')} /></h2><Pill tone="yellow" x={l('بيانات مختلقة لمحافظتين توضيحيتين', 'Invented data for two sample {governorates}')} /></div>
    <div className="grid wide">{tops.map((x) => <button type="button" key={x.id} className="card door-card" onClick={() => setPath([x.id])}><span className="row"><Icon n={x.i} size={28} /><b><T x={x.name} /></b></span><span className={x.kind === 'money' ? 'mid' : 'num big'}><T x={figure(x, x)} /></span><span className="muted"><T x={x.what} /></span></button>)}</div>
    <div className="grid wide">{three(s, AT).map((y) => <div key={y.id} className="card"><h3><T x={y.name} /> <N>{y.xs.length}</N></h3>{y.xs.length ? y.xs.slice(0, 3).map((x, i) => <div key={i} className="line small"><span><b><T x={x.x} /></b><br /><span className="muted"><T x={x.sub} /></span></span>{mayGo(x) ? <Btn kind="sm" ar="افتح" en="Open" go={() => go(x)} /> : null}</div>) : <p className="small muted"><T ar="لا شيء الآن" en="Nothing now" /></p>}</div>)}</div>
    <details className="small"><summary><T ar="كيف حُسبت الأرقام" en="How the figures are counted" /></summary>{NOW_RULES.map((x) => <p key={x.name.en}><T x={x.name} /></p>)}</details></section>
}
