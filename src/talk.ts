import { typeOf } from './catalog'
import { given } from './layout'
import { SERVICES5 } from './profile/main/doors'
import { BESIDE, TALK_ROWS } from './profile/main/talk'
import { DANGER } from './profile/sample/heard'
import { MODES, type Mode } from './profile/main/modes'
import { modeOf, waysOf } from './modes'
import { l, type L } from './rules'
import { plain } from './search'

// Words instead of lists. The rules are local, and nothing that is typed leaves the device.
export interface Offer { id: string; no?: number; ask?: string; where?: boolean; name: L; ways: Mode[] }
/** One spelling for every way to write a word. */
export const same = (x: string) => plain(x).replace(/[ؤ]/g, 'و').replace(/[ئء]/g, 'ي').replace(/ـ/g, '').replace(/(.)\1{2,}/g, '$1').replace(/[^\p{L}\p{N}\s'-]+/gu, ' ').replace(/\s+/g, ' ').trim()
const bare = (w: string) => w.replace(/^(?:و|ف)?(?:بال|لل|ال)(?=.{2})/, '')
const ROWS = TALK_ROWS.trim().split('\n').map((r) => { const [id, xs] = r.split(' | '); return { id, xs: xs.split(', ').map((x) => same(x).split(' ').map(bare)) } }).filter(({ id }) => { const y = SERVICES5.find((x) => String(x.no) === id); return y ? given(y) : id === 'where' || !!typeOf(id) })
/** The words themselves, with and without the small letters that join them. */
const words = (text: string) => same(text).split(' ').filter(Boolean).flatMap((w) => [w, bare(w)])
const has = (ws: string[], term: string) => ws.some((w) => (term.length < 4 ? w === term || (term.length > 2 && w.startsWith(term) && w.length <= term.length + 2) : w.startsWith(term)))
const LABEL = l('أين وصل طلبي؟', 'Where is my request?')
export function offer(id: string): Offer {
  const y = SERVICES5.find((x) => String(x.no) === id)
  return y ? { id, no: y.no, name: y.name, ways: modeOf(y) } : id === 'where' ? { id, where: true, name: LABEL, ways: ['phone'] } : { id, ask: id, name: typeOf(id).name, ways: waysOf(id) }
}
/** Every service these words may mean, the closest first. The longest phrase that is all there wins. */
export function meant(text: string): string[] {
  const ws = words(text)
  return ROWS.map((r) => ({ id: r.id, n: Math.max(0, ...r.xs.filter((x) => x.every((t) => has(ws, t))).map((x) => x.join('').length + x.length * 3)) })).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => x.id)
}
export const danger = (text: string) => { const x = same(text), w = ` ${x} `; return DANGER.some((d) => { const y = same(d); return y.length < 6 ? w.includes(` ${y}`) : x.includes(y) }) }
const pairs = (x: string) => new Set(Array.from({ length: Math.max(0, x.length - 1) }, (_, i) => x.slice(i, i + 2)))
/** When nothing matches: the three services spelled most like it. */
export function nearest(text: string, n = 3): Offer[] {
  const ws = same(text).split(' ').map(bare).filter((w) => w.length > 2), like = (a: string, b: string) => { const p = pairs(a), q = pairs(b); let k = 0; for (const x of p) if (q.has(x)) k++; return p.size + q.size ? (2 * k) / (p.size + q.size) : 0 }
  const score = (xs: string[]) => Math.max(0, ...ws.map((w) => Math.max(0, ...xs.map((x) => like(w, x)))))
  const all = new Map<string, number>()
  for (const r of ROWS) all.set(r.id, score(r.xs.flat()))
  for (const y of SERVICES5.filter(given)) all.set(String(y.no), Math.max(all.get(String(y.no)) ?? 0, score(same(`${y.name.ar} ${y.name.en}`).split(' ').map(bare))))
  const out = [...all].filter(([, v]) => v >= 0.34).sort((a, b) => b[1] - a[1]).map(([id]) => id)
  return [...out, '27', '30', '26'].filter((x, i, xs) => xs.indexOf(x) === i).slice(0, n).map(offer)
}
/** One service, and one other choice. */
export function understand(text: string): { red: true } | { red: false; best: Offer; other?: Offer } | null {
  if (danger(text)) return { red: true }
  const ids = meant(text)
  if (!ids.length) return null
  const two = BESIDE[ids[0]] ?? ids[1]
  return { red: false, best: offer(ids[0]), other: two && two !== ids[0] ? offer(two) : undefined }
}
/** The search in "All services" uses the same words, then the names. */
export const searched = (text: string): Offer[] => meant(text).slice(0, 8).map(offer)
export const wayIcons = (x: Offer) => x.ways.map((w) => MODES[w])
