import type { FacilityState, Mark, SiteEv, SiteVisit, Viol } from '../../facility'
import { l } from '../../rules'
import { itemsFor, YEAR } from '../main/facility'
import { privOf } from './sites'

// The register as it stands on the first day. Every facility here is invented or stands in a sample governorate.
const DAY = 86_400_000
export function seedFacility(now: number): FacilityState {
  const siteEvs: SiteEv[] = [], siteVisits: SiteVisit[] = []
  const ev = (site: string, k: SiteEv['k'], ago: number, more: Partial<SiteEv> = {}) => siteEvs.push({ id: `e${siteEvs.length + 1}`, site, k, ts: now - ago * DAY, ...more })
  const to = (days: number) => ({ to: now + days * DAY })
  const visit = (site: string, ago: number, bad: string[] = [], priv = site.startsWith('pv')) => {
    const marks: Mark[] = itemsFor(priv ? privOf(site).kind : undefined).map((i) => ({ item: i.id, ok: !bad.includes(i.id), proof: 'صورة توضيحية' }))
    siteVisits.push({ id: `sv${siteVisits.length + 1}`, site, ts: now - ago * DAY, by: priv ? `inspector@gov:${privOf(site).gov}` : 'spec@n12', kind: priv ? 'yearly' : 'quality', marks, sign: 'مدير المنشأة', sent: true })
    return siteVisits[siteVisits.length - 1].id
  }
  for (const [site, ago, no] of [['pv1', 900, 'L-0901'], ['pv3', 700, 'L-0903'], ['pv6', 500, 'L-0906'], ['pv7', 1000, 'L-0907'], ['pv8', 1200, 'L-0908']] as const) ev(site, 'lic', ago, { no })
  ev('pv8', 'licStop', 20, { note: l('وقف مؤقت لعدم وجود مدير مسئول', 'Suspended: no responsible manager') })
  for (const [site, left] of [['pv1', 200], ['pv2', 340], ['pv3', 90], ['pv5', 300], ['pv6', 150], ['pv7', -12]] as const) ev(site, 'fund', 365 - left, { no: `F-09${site.slice(2)}`, ...to(left) })
  for (const [site, who] of [['pv1', 'pr1'], ['pv3', 'pr2'], ['pv6', 'pr3'], ['pv7', 'pr4']] as const) ev(site, 'mgr', 400, { ref: who })
  ev('pv1', 'price', 120, { note: l('قائمة أسعار معتمدة', 'Approved price list') }); ev('pv3', 'price', 200, { note: l('قائمة أسعار معتمدة', 'Approved price list') })
  for (const [site, left] of [['mal', 700], ['tun', 1000], ['min', 500], ['pv1', 900]] as const) ev(site, 'reg', 4 * YEAR - left, to(left))
  ev('mal', 'acc', 500, to(3 * YEAR - 500)); ev('tun', 'acc', 3 * YEAR - 40, to(40)); ev('min', 'acc', 200, { ...to(YEAR - 200), prelim: true }); ev('del', 'acc', 3 * YEAR + 25, to(-25)); ev('pv1', 'acc', 300, to(3 * YEAR - 300))
  for (const site of ['mal', 'tun', 'del', 'pv1']) ev(site, 'deal', 250, { ...to(115), note: l('عيادات وتحاليل وأشعة', 'Clinics, tests and imaging') })
  const found = visit('pv1', 45, ['steril'])
  visit('pv3', 402); visit('pv6', 180); visit('pv7', 330, ['prices']); visit('pv8', 60, ['manager'])
  for (const [site, ago] of [['mal', 90], ['tun', 60], ['min', 150], ['ash', 210], ['mlo', 240], ['del', 300], ['dei', 130]] as const) visit(site, ago)
  const viols: Viol[] = [
    { id: 'vl1', site: 'pv1', item: 'steril', ts: now - 45 * DAY, visit: found, told: now - 3 * DAY, proof: 'مدير المنشأة' },
    { id: 'vl2', site: 'pv7', item: 'prices', ts: now - 330 * DAY, visit: 'sv4', told: now - 330 * DAY, proof: 'مدير المنشأة', tx: 'old', end: now - 305 * DAY, pub: now - 285 * DAY },
    { id: 'vl3', site: 'pv8', item: 'manager', ts: now - 60 * DAY, visit: 'sv5', tx: 'old', told: now - 60 * DAY, end: now - 5 * DAY },
  ]
  return { siteEvs, siteVisits, viols, siteDates: {}, siteOpts: { renew: false, tele: true, deliver: true }, siteAt: null }
}
