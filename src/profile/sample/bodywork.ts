import { typeOf } from '../../catalog'
import type { Role, StartInput } from '../../flow'
import { BODY_WORK, deskOfRole } from '../main/bodywork'
import { ROWS } from './bodyrows'

// Sample requests for the bodies around the Ministry, so every desk opens on work of its own. All invented.
const SITE: Record<string, string> = { licclinic: 'pv2', liclab: 'pv4', licrad: 'pv5', pharmlic: 'pv6', pvmanager: 'pv7' }
const LEAD = ['hhead', 'uhead', 'under']
/** The person who asks, the part they ask in, and the place they ask from. */
function asker(type: string): { by: Role; owner?: string; unit?: string; fac: string } {
  const w = BODY_WORK[type]
  if (typeOf(type).side === 'patient') return { by: 'citizen', fac: 'mal' }
  const [post, at] = w.from[0].split('@'), desk = deskOfRole(post === 'bodyhead' ? `b_h_${at?.slice(2)}` : `b_${post}`)
  if (desk) { const place = desk.at === 'priv' ? `p:${SITE[type] ?? 'pv1'}` : `b:${desk.at}`; return { by: (post === 'bodyhead' ? `b_h_${desk.at}` : `b_${post}`) as Role, owner: `${post}@${place}`, unit: place, fac: 'mal' } }
  if (post === 'under' || post === 'pcare' || post === 'inspector') return { by: post === 'under' ? 'head' : 'pcare', owner: `${post}@gov:dma`, unit: post === 'under' ? 'gov:dma' : 'p:pv1', fac: 'mal' }
  return { by: LEAD.includes(post) ? 'head' : post === 'pharm' || post === 'hpharm' ? 'pharm' : 'emp', owner: `${post}@f:mal`, fac: 'mal' }
}
export interface Sample { type: string; by: Role; p: StartInput; steps: number; back: boolean; ago: number; at: { fac: string; unit?: string; owner?: string; on?: string } }
/** Whom or what each sample is about. */
const ABOUT: Record<string, { on?: string; data?: Record<string, string> }> = {
  qualeq: { on: 'prac:MP-10025' }, exam: { on: 'prac:MP-10025' }, regmatch: { on: 'prac:MP-10026' }, suspend: { on: 'prac:MP-10023' }, points: { on: 'prac:MP-10024', data: { act: 'inf26' } }, board: { on: 'prac:MP-10024', data: { place: 'mal', sup: 'MP-10022' } },
  recall: { data: { lot: 'L-801' } }, pharmlic: { data: { who: 'pr3' } }, shortage: { data: { item: 'insulin' } },
  pvmanager: { data: { who: 'MP-10022' } }, accprac: { data: { who: 'MP-10022' } },
}
export const bodySamples = (): Sample[] => ROWS.map((r) => { const { by, ...at } = asker(r.type), site = at.unit?.startsWith('p:') ? `site:${at.unit.slice(2)}` : undefined; return { type: r.type, by, p: { title: r.ar, ...(r.pid ? { pid: r.pid } : {}), ...ABOUT[r.type] }, steps: r.at === 'done' ? 99 : r.at === 'back' ? 0 : +r.at, back: r.at === 'back', ago: r.ago, at: { ...at, ...(site ? { on: site } : {}) } } })
