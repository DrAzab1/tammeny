import type { Role, StartInput } from '../../flow'
import { postById } from '../../posts'
import { tryData, WORKS } from '../../work'
import { leadOf, make } from '../../people'

export interface WorkSample { type: string; by: Role; p: StartInput; steps: number; ago: number; at: { fac?: string; unit?: string; owner?: string } }
/** Who asked for the sample: the first post of the row, at its own place. */
function asker(from: string, fac: string): { unit?: string; fac?: string; owner: string } {
  if (/^\d+$/.test(from)) return { unit: `n${from}`, owner: `spec@n${from}` }
  if (from === 'any') return { fac, owner: 'desk@f:mal' }
  const p = postById(from.split('@')[0]), place = p.at ? (p.at === 'priv' ? 'p:pv1' : `b:${p.at}`) : p.seat === 'node' ? `n${p.only ?? 100}` : p.seat === 'gov' ? 'gov:dma' : p.seat === 'dist' ? 'ds:a1' : `f:${p.seat === 'unit' ? 'tun' : 'mal'}`
  return { ...(place.startsWith('f:') ? { fac: fac === 'tun' && p.seat !== 'unit' ? fac : place.slice(2) } : { unit: place }), owner: ['uhead', 'hhead', 'dhead', 'under', 'owner', 'bodyhead'].includes(p.id) ? leadOf(place) : make(p.id, place) }
}
/** First every post gets one that waits for it, then the rest have ended, so each department shows a finished record. */
export function workSamples(): WorkSample[] {
  const out: WorkSample[] = [], now = Date.now(), keys = (w: (typeof WORKS)[number]) => w.steps.map((x) => `${x.role}.${x.verb === 'approve' || x.verb === 'decide' ? 'lead' : 'staff'}`)
  const add = (w: (typeof WORKS)[number], steps: number, ago: number, title = w.sample.ar) => {
    const from = w.from[0], cit = w.kind === 'citizen', a = cit ? { fac: w.fac ?? 'mal', owner: undefined } : asker(from, w.fac ?? 'mal')
    out.push({ type: w.id, by: cit ? 'citizen' : 'emp', p: { title, ...(w.pid || cit ? { pid: w.pid ?? 'p1' } : {}), ...(w.first.length ? { data: tryData(w.first, now) } : {}) }, steps, ago, at: a })
  }
  // The post with the fewest services chooses first which one waits for it.
  const by = new Map<string, number[]>()
  WORKS.forEach((w, i) => { for (const k of new Set(keys(w))) by.set(k, [...(by.get(k) ?? []), i]) })
  const open = new Map<number, number>(), extra: [number, number][] = []
  for (const [k, xs] of [...by].sort((a, b) => a[1].length - b[1].length)) {
    if ([...open].some(([i, n]) => keys(WORKS[i])[n] === k)) continue
    const i = xs.find((n) => !open.has(n))
    if (i !== undefined) open.set(i, keys(WORKS[i]).indexOf(k))
    else { const j = xs.find((n) => !extra.some(([m]) => m === n)) ?? xs[0]; extra.push([j, keys(WORKS[j]).indexOf(k)]) }
  }
  WORKS.forEach((w, i) => {
    if (!open.has(i) || i % 2 || !WORKS.some((y, k) => k !== i && !open.has(k) && (w.in ? y.in === w.in : y.owner === w.owner && y.kind === w.kind))) add(w, w.steps.length, 4 + (i % 20))
    if (open.has(i)) add(w, open.get(i)!, i % 2)
  })
  extra.forEach(([i, n], k) => add(WORKS[i], n, 1, `${WORKS[i].name.ar} - ملف ${2 + extra.slice(0, k).filter(([m]) => m === i).length}`))
  return out
}
