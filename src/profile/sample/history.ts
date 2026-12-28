import type { Measure } from '../main/measures'
import { MEASURES } from '../main/measures'

// Twenty-four months of invented records for the two sample governorates. They are made on the device from a fixed number,
// so every visit sees the same history. A row stands for a small group: how many people, and how many met the measure.
export const MONTHS = 24, LAST = MONTHS - 1
export interface Row { m: number; p: string; a: 0 | 1 | 2 | 3; x: 'm' | 'f'; c: string; d: 'htn' | 'dm' | 'none'; dep: string; why: string; n: number; k: number; /** Records with an empty field. */ miss: number; /** Single values, for times. */ v?: number[] }
export const SITES: { id: string; kind: 'h' | 'u'; size: number }[] = [{ id: 'mal', kind: 'h', size: 1.3 }, { id: 'min', kind: 'h', size: 1 }, { id: 'dei', kind: 'h', size: 0.8 }, { id: 'pss', kind: 'h', size: 1.1 }, { id: 'a', kind: 'h', size: 1.4 }, { id: 'b', kind: 'h', size: 0.9 }, { id: 'ax1', kind: 'h', size: 0.7 }, { id: 'tun', kind: 'u', size: 2.4 }, { id: 'ash', kind: 'u', size: 0.9 }, { id: 'del', kind: 'u', size: 0.7 }, { id: 'psu', kind: 'u', size: 0.8 }, { id: 'c', kind: 'u', size: 1 }]
const EAST = ['pss', 'a', 'b', 'ax1', 'psu', 'c'], WHY = ['forgot', 'side', 'cost', 'far', 'stock', 'night'], DEP = ['med', 'surg', 'icu', 'kids'], COV = ['uhi', 'hio', 'state']
const PER: Partial<Record<Measure['unit'], number>> = { p: 100, k: 1000 }
const hash = (x: string) => { let h = 2166136261; for (const ch of x) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }
/** A number from 0 to 1 that depends only on its name. */
const roll = (seed: number) => { let t = (seed + 0x6d2b79f5) | 0; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }
/** What was planted so that a careful reader finds it. */
const planted = (id: string, m: number, p: string, dep: string): { rate: number; miss: number; none?: boolean; why?: string } => {
  if (['29', '30', '31'].includes(id) && p === 'del') return { rate: 1, miss: 0, none: true }
  if (id === '29' && p === 'tun') return { rate: 0.55, miss: 0 }
  if (id === '16' && p === 'mal' && dep === 'med' && m > LAST - 3) return { rate: 3.4, miss: 0, why: 'night' }
  if (id === '2' && EAST.includes(p) && m === LAST) return { rate: 0.55, miss: 0.34 }
  if (id === '39' && p === 'dei') return { rate: 1.8, miss: 0 }
  return { rate: 1, miss: 0 }
}
const memo = new Map<string, Row[]>()
export function historyOf(id: string): Row[] {
  const got = memo.get(id)
  if (got) return got
  const q = MEASURES.find((x) => x.id === id)!, out: Row[] = [], per = PER[q.unit]
  if (q.size) for (const site of SITES.filter((x) => q.at === 'a' || x.kind === q.at)) {
    const own = 0.88 + roll(hash(`${id}${site.id}`))() * 0.24
    for (let m = 0; m < MONTHS; m++) {
      // The whole country moves a little from month to month, and each place a little on its own.
      const r = roll(hash(`${id}|${site.id}|${m}`)), wave = 1 + (roll(hash(`${id}|${m}`))() - 0.5) * 0.09 + (r() - 0.5) * 0.05, better = (q.up ? 1 : -1) * (m - LAST) * 0.0012
      for (let i = 0; i < 8; i++) {
        const dep = DEP[Math.floor(r() * 4)], a = (i % 4) as Row['a'], x = i < 4 ? 'm' : 'f', c = COV[Math.floor(r() * 3)], d = r() < 0.4 ? 'htn' : r() < 0.4 ? 'dm' : 'none', w = r(), z = planted(id, m, site.id, dep)
        if (z.none) continue
        const n = Math.max(1, Math.round(q.size * site.size * (0.7 + r() * 0.6))), level = q.base * own * wave * (1 + better) * z.rate, miss = Math.round(n * (z.miss || 0.02 + r() * 0.05)), why = z.why && r() < 0.8 ? z.why : WHY[Math.floor(w * 5)], row = { m, p: site.id, a, x, c, d, dep, why, n, miss } as const
        if (per) { const e = (n * level) / per, low = Math.floor(e); out.push({ ...row, k: Math.min(n, low + (r() < e - low ? 1 : 0)) }) }
        else if (q.unit === 'avg') out.push({ ...row, k: Math.round(n * Math.min(q.id === '31' ? 5 : Infinity, level * (0.94 + r() * 0.12))) })
        else out.push({ ...row, k: 0, v: Array.from({ length: n }, () => Math.max(1, Math.round(level * (0.5 + r() * 1.05)))) })
      }
    }
  }
  memo.set(id, out)
  return out
}
/** The month after a task was done, for one place: the planted cause is gone. */
export const nextMonth = (id: string, p: string): Row[] => historyOf(id).filter((r) => r.p === p && r.m === LAST - 6).map((r) => ({ ...r, m: MONTHS }))
export { hash, roll }
