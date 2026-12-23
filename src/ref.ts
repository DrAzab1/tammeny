import { useEffect, useState } from 'react'
import { PROFILE } from './profile/id'
import { l } from './rules'

// The public list of districts and facilities: names, types and affiliation only.
// It is loaded when a place list opens, so the first screen never waits for it.
export interface RefDistrict { id: string; gov: string; name: { ar: string; en: string } }
export interface RefFac { id: string; gov: string; district: string; body: string; type: string; name: string }
export interface Ref { districts: RefDistrict[]; facs: RefFac[] }
export const REF: { now: Ref | null } = { now: null }

export async function loadRef(): Promise<Ref> {
  if (REF.now) return REF.now
  if (PROFILE !== 'main') return (REF.now = { districts: [], facs: [] })
  const x = (await import('./profile/main/data/reference.json')).default, byGov = x.districts as Record<string, string[]>
  // Names stay in Arabic in both languages: an English name would be an invention.
  const districts = Object.entries(byGov).flatMap(([gov, names]) => names.map((n, i) => ({ id: `${gov}.${i}`, gov, name: l(n, n) })))
  const facs = (x.facilities as string[][]).map(([gov, d, body, type, name], i) => ({ id: `r${i}`, gov, district: `${gov}.${byGov[gov].indexOf(d)}`, body, type, name }))
  return (REF.now = { districts, facs })
}
/** The list, or null while it loads. */
export function useRef27(): Ref | null {
  const [x, set] = useState(REF.now)
  useEffect(() => { if (!x) void loadRef().then(set) }, [x])
  return x
}
