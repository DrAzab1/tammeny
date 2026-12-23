import { Icon } from './Icon'
import { useState } from 'react'
import type { TxType } from './flow'
import { crumb, directorate, DISTRICTS, facOf, gives, SAMPLE_GOVS, typeName } from './places'
import { l } from './rules'
import { Pick } from './screensHospital'
import { NOW, T, useApp } from './ui'

/** Where: "governorate › district › facility · affiliation", as it was on the date of the record. */
export function Where({ fac, ts = NOW, body }: { fac?: string; ts?: number; body?: string }) {
  const { s } = useApp(), x = crumb(s, fac, ts, body)
  return x ? <p className="small muted"><Icon n="pin" size={16} /> <T x={x} /></p> : null
}

/** Four lists, each filtered by the one above. Nothing is typed, and what is kept is the facility's id. */
export function PlacePick({ v, set, type }: { v: string; set: (id: string) => void; type?: TxType }) {
  const { s } = useApp(), f = facOf(s, v), ok = s.facs.filter((x) => !type || gives(x, type)), [at, setAt] = useState({ gov: f?.gov ?? 'dma', district: f?.district ?? 'a1', kind: 'all' })
  const first = (gov: string, district: string, kind: string) => ok.find((x) => x.gov === gov && x.district === district && (kind === 'all' || x.type === kind))?.id ?? ''
  const move = (n: typeof at) => { setAt(n); set(first(n.gov, n.district, n.kind)) }
  const zones = DISTRICTS.filter((x) => x.gov === at.gov), kinds = s.facTypes.filter((k) => ok.some((x) => x.district === at.district && x.type === k.id)), list = ok.filter((x) => x.district === at.district && (at.kind === 'all' || x.type === at.kind))
  return <div className="card"><h3><T ar="مكان تقديم الخدمة" en="Place of service" /></h3>
    <div className="grid wide">
      <Pick x={l('{governorate}', '{Governorate}')} v={at.gov} set={(gov) => move({ gov, district: DISTRICTS.filter((x) => x.gov === gov).sort((a, b) => +!!first(gov, b.id, 'all') - +!!first(gov, a.id, 'all'))[0].id, kind: 'all' })} opts={SAMPLE_GOVS.map((g) => [g.id, g.name])} />
      <Pick x={l('{directorate.a} الشئون الصحية', 'Health {directorate}')} v={at.gov} set={() => {}} opts={[[at.gov, directorate(at.gov)]]} />
      <Pick x={l('الإدارة الصحية', 'Health district')} v={at.district} set={(district) => move({ ...at, district, kind: 'all' })} opts={zones.map((x) => [x.id, x.name])} />
      {kinds.length > 1 ? <Pick x={l('نوع المنشأة', 'Facility type')} v={at.kind} set={(kind) => move({ ...at, kind })} opts={[['all', l('كل الأنواع', 'All types')], ...kinds.map((k) => [k.id, typeName(s, k.id)] as [string, typeof k.name])]} /> : null}
      {list.length ? <Pick x={l('المنشأة', 'Facility')} v={v} set={set} opts={list.map((x) => [x.id, x.name])} /> : null}
    </div>
    {list.length ? <Where fac={v} /> : <p className="small"><T ar="لا توجد منشأة تقدم هذه الخدمة هنا. اختر منطقة أخرى." en="No facility here offers this service. Choose another area." /></p>}
    </div>
}
