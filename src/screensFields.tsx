import type { Field } from './fields'
import { l } from './rules'
import { T, useT } from './ui'
import { hintOf, valuesOf, type Around } from './values'

/** Every form that asks for values shows them the same way: the name, the unit and range, and at once what cannot be true or is unusual. */
export function Fields({ fs, data, set, around, why, setWhy }: { fs: Field[]; data: Record<string, string>; set: (x: Record<string, string>) => void; around: Around; why?: string; setWhy?: (x: string) => void }) {
  const t = useT(), seen = valuesOf(fs, data, around), odd = seen.some((x) => x.r.v === 'ask')
  return <>{fs.map((f) => { const r = seen.find((x) => x.f.k === f.k)?.r, hint = hintOf(f); return <label key={f.k} className="field"><T x={f.name} />{hint ? <span className="small muted"><T x={hint} /></span> : null}
    {f.opts ? <select value={data[f.k] ?? ''} onChange={(e) => set({ ...data, [f.k]: e.target.value })}><option value="">—</option>{f.opts.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select>
      : <input type={f.kind === 'date' ? 'date' : 'text'} inputMode={f.kind === 'number' ? 'decimal' : undefined} aria-invalid={r?.v === 'no' || undefined} value={data[f.k] ?? ''} onChange={(e) => set({ ...data, [f.k]: e.target.value })} />}
    {r ? <span className={`small ${r.v === 'no' ? 'danger' : ''}`} role="status"><b><T x={r.say} /></b></span> : null}</label> })}
    {odd ? setWhy ? <label className="field"><T x={l('قيمة غير معتادة. اكتب السبب لتأكيدها', 'An unusual value. Write the reason to confirm it')} /><input value={why ?? ''} onChange={(e) => setWhy(e.target.value)} /></label> : <p className="small"><T x={l('قيمة غير معتادة. اكتب السبب في الملاحظة لتأكيدها', 'An unusual value. Write the reason in the note to confirm it')} /></p> : null}</>
}
