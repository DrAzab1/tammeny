import { useState } from 'react'
import { daysFrom, slotsOf } from './citizen'
import type { Tx } from './flow'
import { timeName, hourName, dayName } from './next'
import { near } from './near'
import { typeOf } from './catalog'
import { facOf, isSample } from './places'
import { Btn, NOW, T, useApp } from './ui'

/** The kind of appointment a place gives. */
export const kindAt = (fac: { type: string }) => (/^hospital|^institute$|^oncology/.test(fac.type) ? 'clinic' : 'unitvisit')
/** A day and an hour inside the request itself. The person never starts again. */
export function TxSlots({ x, move, done }: { x: Tx; move?: string; done?: () => void }) {
  const { s, d } = useApp(), own = facOf(s, x.fac), fac = own && isSample(own.gov) ? own : near(s, s.me, typeOf(x.type), NOW)[0]?.fac ?? facOf(s, 'mal')!, type = kindAt(fac), days = daysFrom(NOW), [on, setOn] = useState(days[0]), xs = slotsOf(s, fac.id, type, on, NOW).filter((y) => y.free)
  const first = days.flatMap((k) => slotsOf(s, fac.id, type, k, NOW)).find((y) => y.free), book = (at: number) => { d(move ? { t: 'apMove', id: move, at } : { t: 'apBook', type, fac: fac.id, at, tx: x.id }); done?.() }
  return <div className="stack">{first && !move ? <button type="button" className="btn fill" data-film="slot" onClick={() => book(first.at)}><T ar={`احجز أقرب موعد: ${timeName(first.at, NOW).ar}`} en={`Book the first time: ${timeName(first.at, NOW).en}`} /></button> : null}
    <details open={!!move}><summary className="small"><b><T ar="اختر يومًا وساعة أخرى" en="Choose another day and hour" /></b></summary><div className="row">{days.map((k) => <Btn key={k} kind="sm" x={dayName(k, NOW)} pressed={on === k} go={() => setOn(k)} />)}</div>{xs.length ? <div className="row">{xs.map((y) => <Btn key={y.at} kind="sm" x={hourName(y.at)} go={() => book(y.at)} />)}</div> : <p className="small"><T ar="هذا اليوم مكتمل." en="This day is full." /></p>}</details></div>
}
