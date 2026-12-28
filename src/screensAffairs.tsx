import { useState } from 'react'
import { opens } from './access'
import { capNow } from './accounts'
import { count } from './count'
import { mayAsk } from './duty'
import { typeOf } from './catalog'
import { pracOfAcct, leftDays, rotaOf } from './practice'
import { AFFAIRS } from './profile/main/doors'
import { PAYLINES, LEAVE_DAYS } from './profile/sample/affairs'
import { Ask } from './screensCitizen'
import { StopCard } from './screensHospital'
import { NotFound } from './screensGrid'
import type { Screen } from './state'
import { Btn, day, N, NOW, T, useApp } from './ui'

/** The affairs every employee shares, from the front desk to the head of a body. One door, and each opens a request or a page. */
export function Affairs() {
  const { s, d } = useApp(), c = capNow(s), [at, setAt] = useState<number | null>(null), x = AFFAIRS.find((y) => y.no === at)
  if (!c) return null
  const p = pracOfAcct(s, c.id), used = s.tx.filter((y) => y.type === 'leave' && y.owner === c.id && y.status === 'done').length, mine = p && c.place.startsWith('f:') ? rotaOf(s, c.place.slice(2)).filter((r) => r.p.id === p.id) : [], xs = AFFAIRS.filter((y) => (y.way === 'go' ? opens(c, y.to as Screen) && (y.to !== 'pracs' || !!p) && (y.to !== 'hr' || !!c.emp) : mayAsk(c, typeOf(y.to))))
  if (x) return <><div className="row between"><h2><T x={x.name} /></h2><Btn kind="sm" ar="رجوع" en="Back" go={() => setAt(null)} /></div><StopCard />
    {x.no === 6 ? <section className="card"><h3><T ar="بيان هذا الشهر" en="This month’s statement" /></h3>{PAYLINES.map((y) => <div key={y.name.en} className="line small"><T x={y.name} /><b><T x={count(y.n, 'pound')} /></b></div>)}<p className="small muted"><T ar="بنود مختلقة للتوضيح" en="Invented lines, for illustration" /></p></section> : null}
    {x.no === 3 ? <section className="card"><h3><T ar="رصيد الإجازات" en="Leave balance" /></h3>{LEAVE_DAYS.map((y, i) => <div key={y.name.en} className="line small"><T x={y.name} /><b><T x={count(Math.max(0, y.n - (i ? 0 : used * 3)), 'day')} /></b></div>)}</section> : null}
    {x.no === 5 ? <section className="card"><h3><T ar="نوباتي" en="My shifts" /></h3>{mine.length ? mine.map((r) => <div key={r.x.id} className="line small"><N>{day(r.x.day)}</N></div>) : <p className="small muted"><T ar="لا نوبات مسجلة هذا الشهر" en="No shifts recorded this month" /></p>}</section> : null}
    <Ask key={x.to} type={x.to} /></>
  return <>{p ? <div className="card"><div className="line"><span><T ar="ترخيصي" en="My licence" /> <N>{p.id}</N></span><b>{leftDays(p, NOW) > 0 ? <T ar={`ينتهي بعد ${count(leftDays(p, NOW), 'day', true).ar}`} en={`Ends in ${count(leftDays(p, NOW), 'day').en}`} /> : <T ar="منتهٍ" en="Expired" />}</b></div></div> : null}
    <div className="grid wide">{xs.map((y) => <button type="button" key={y.no} className="card pick menu" onClick={() => { if (y.way === 'ask') setAt(y.no); else { if (y.to === 'hub') d({ t: 'hub', tab: 'new', sel: null }); d({ t: 'nav', to: y.to as Screen }) } }}><b><T x={y.name} /></b></button>)}</div><NotFound /></>
}
