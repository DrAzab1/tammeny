import { useState } from 'react'
import { aboutChild, hear } from './ahead'
import { relatives } from './family'
import { l } from './rules'
import { Where } from './screensAnswers'
import { Badge } from './screensNext'
import { nearest, understand, type Offer } from './talk'
import type { Action } from './state'
import { SERVICES5 } from './profile/main/doors'
import { fits } from './person'
import { Btn, NOW, T, useApp, useT } from './ui'

/** Opens what was offered. */
export const openOffer = (x: Offer): Action[] => [{ t: 'door5', ...(x.no ? { no: x.no } : { ask: x.ask }) }]
export const Pick = ({ x, film }: { x: Offer; film?: string }) => { const { d } = useApp(); return <button type="button" className="card pick menu offer" data-film={film} onClick={() => openOffer(x).forEach((a) => d(a))}><b><T x={x.name} /></b><Badge w={x.ways} /></button> }
/** Said in the person's own words: one service with its badge, then one other choice. */
export function SayIt() {
  const { s, d } = useApp(), t = useT(), [text, setText] = useState(''), [asked, setAsked] = useState(''), r = asked ? understand(asked) : null, h = asked ? hear(asked) : null
  // Only the children this service suits are offered.
  const best = r && !r.red ? r.best : null, y = SERVICES5.find((x) => x.no === best?.no), svc = best?.ask ?? (y?.way === 'ask' ? y.to : undefined)
  const ask = h && !h.red && r && !r.red && (h.said.svc === r.best.id || (h.said.id === 'preg' && r.best.no === 17)) ? h.said.ask : [], kids = aboutChild(asked) && s.me === s.user ? relatives(s, s.user, 'child').filter((k) => !svc || fits(s, k.pid, { svc }, NOW).v !== 'no') : []
  const er = () => { d({ t: 'whom', whom: 'street' }); d({ t: 'me', tab: 'services' }); d({ t: 'nav', to: 'me' }) }
  const go = () => { setAsked(text.trim()); if (understand(text)?.red) er() }
  return <section className="card say" data-say><h2><T ar="قل ما تحتاجه" en="Say what you need" /></h2>
    <label className="field"><T ar="اكتب بكلامك. لا يخرج النص من جهازك." en="Write it your way. It stays on your device." /><input data-film="say" value={text} placeholder={t(l('مثلًا: دكتور يكلمني', 'e.g. a doctor to call me'))} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) go() }} /></label>
    <button type="button" className="btn fill" data-film="say.go" disabled={!text.trim()} onClick={go}><T ar="ابحث" en="Find" /></button>
    {asked && !r ? <div className="stack" role="status"><b><T ar="لم نفهم الطلب. الأقرب:" en="Not understood. The closest:" /></b>{nearest(asked).map((x) => <Pick key={x.id} x={x} />)}<div><Btn kind="sm" ar="كلّم موظفًا" en="Talk to a person" go={() => d({ t: 'door5', no: 75 })} /></div></div> : null}
    {r && !r.red ? <div className="stack" role="status">
      {kids.length && !r.best.where ? <div className="row"><b><T x={r.best.name} /></b><Badge w={r.best.ways} /></div> : null}{kids.length ? <div className="row"><T ar="لمن؟" en="For whom?" />{kids.map((k) => <Btn key={k.pid} kind="sm" x={s.patients.find((p) => p.id === k.pid)!.name} go={() => { d({ t: 'whom', whom: 'child', pid: k.pid }); if (!r.best.where) openOffer(r.best).forEach((a) => d(a)) }} />)}</div> : null}
      {ask.length ? <details className="card red"><summary><b><T ar="هل يوجد شيء من هذا؟" en="Is any of these happening?" /></b></summary>{ask.map((q) => <button type="button" key={q.en} className="task red" onClick={er}><T x={q} /></button>)}</details> : null}
      {r.best.where ? <><b><T x={r.best.name} /></b><Where /></> : kids.length ? null : <Pick x={r.best} film="say.open" />}
      {r.other ? <><span className="small muted"><T ar="أو" en="Or" /></span><Pick x={r.other} /></> : null}</div> : null}</section>
}
