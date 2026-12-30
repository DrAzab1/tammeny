import type { TxType } from './flow'
import { DISTRICTS, facOf, gives, isSample, kindOfType, placeless, type Fac } from './places'
import { l, type L } from './rules'
import { pausedAt } from './decide'
import type { State } from './state'
import { isUrgent } from './modes'
import { isOff } from './values'

// Where to go for a service: the closest facilities to the registered address, or to where the person is staying.
// Positions and hours are invented and belong to the sample places only. No real facility carries one.
const DAY = 86_400_000
/** Kilometres on the sample map. */
const AT: Record<string, [number, number]> = { tun: [0, 0], ash: [4, 3], mal: [7, -2], mlo: [6, -1], del: [16, 8], dei: [19, 5], min: [34, -10], pss: [310, 40], a: [313, 42], b: [308, 37], psu: [326, 52], c: [323, 49], ax1: [329, 47], ax2: [318, 55] }
const CENTRE: Record<string, [number, number]> = { a1: [3, 1], a2: [17, 6], a3: [33, -9], b1: [310, 39], b2: [325, 50] }
/** Outpatient hours by type of facility. */
const HOURS: Record<string, [number, number]> = { hospital: [9, 14], center: [8, 20], unit: [8, 14], office: [8, 14] }

export type AwayWhy = 'holiday' | 'family' | 'work' | 'study' | 'care' | 'other'
export const WHY: Record<AwayWhy, L> = {
  holiday: l('مصيف أو إجازة', 'Holiday'), family: l('زيارة الأهل', 'Family visit'), work: l('عمل', 'Work'),
  study: l('دراسة', 'Study'), care: l('علاج أو مرافقة مريض', 'Treatment or with a patient'), other: l('سبب آخر', 'Another reason'),
}
export const STAYS = [7, 14, 30, 90]
export interface Away { district: string; why: AwayWhy; until: number }
export interface NearState { away: Record<string, Away> }
/** The place where the person using the platform is staying now. It ends by itself on its last day. */
export const awayOf = (s: State, now: number): Away | null => { const x = s.away[s.user]; return x && x.until > now ? x : null }
export const validAway = (x: Away, now: number) => DISTRICTS.some((d) => d.id === x.district) && x.why in WHY && x.until > now && x.until <= now + 91 * DAY

/** What people most often look for, in their own words. Each one is a service of the list. */
export const FIND: { type: string; name: L; child?: boolean }[] = [
  { type: 'dental', name: l('خلع أو حشو أو كشف أسنان', 'Dental: extraction, filling or check') }, { type: 'childvacc', name: l('تطعيم طفل', 'Child vaccination'), child: true },
  { type: 'clinic', name: l('كشف في عيادة', 'Clinic visit') }, { type: 'labtest', name: l('تحليل', 'Lab test') }, { type: 'scan', name: l('أشعة', 'Scan') },
  { type: 'refill', name: l('علاج شهري', 'Monthly medicine') }, { type: 'pregnancy', name: l('متابعة حمل', 'Antenatal care') },
]
export interface Near { fac: Fac; km: number; own: boolean; open: boolean; hours: [number, number]; /** The next time it opens, when it is closed now. */ opens?: number }
/** Emergency departments never close. Clinic hours do not apply to them. */
export const ER_HOURS: [number, number] = [0, 24]
const openAt = (now: number, h: [number, number]) => !isOff(now) && new Date(now).getHours() >= h[0] && new Date(now).getHours() < h[1]
const nextOpen = (now: number, h: [number, number]) => { for (let k = 0; k < 10; k++) { const d = new Date(now); d.setDate(d.getDate() + k); d.setHours(h[0], 0, 0, 0); if (d.getTime() > now && !isOff(d.getTime())) return d.getTime() } return undefined }
function around(s: State, pid: string, now: number, ok: (f: Fac) => boolean, er: boolean): Near[] {
  const home = s.patients.find((p) => p.id === pid)?.fac ?? 'tun', x = awayOf(s, now), h = AT[home] ?? CENTRE[facOf(s, home)?.district ?? 'a1'] ?? AT.tun, from = x ? CENTRE[x.district] : [h[0] - 1, h[1] + 1]
  return s.facs.filter((f) => isSample(f.gov) && AT[f.id] && ok(f)).map((f) => {
    const hours = er ? ER_HOURS : HOURS[kindOfType(f.type)] ?? HOURS.unit, open = er || openAt(now, hours)
    return { fac: f, km: Math.max(1, Math.round(Math.hypot(AT[f.id][0] - from[0], AT[f.id][1] - from[1]) * 1.2)), own: f.id === home, open, hours, ...(open ? {} : { opens: nextOpen(now, hours) }) }
  }).sort((a, b) => a.km - b.km)
}
/** Sample facilities within reach that give the service, the closest first. */
export const near = (s: State, pid: string, type: TxType, now: number): Near[] => around(s, pid, now, (f) => gives(f, type) && !pausedAt(s, f.id, type.id), isUrgent(type.id)).filter((x) => x.km <= 100)
/** The closest emergency department, open day and night. */
export const nearestEr = (s: State, pid: string, now: number): Near | undefined => around(s, pid, now, (f) => kindOfType(f.type) === 'hospital', true)[0]
/** The place a booking goes to when none was chosen: the registered unit at home, the closest one while away. */
export const usual = (s: State, pid: string, type: TxType, now: number): Fac | undefined => (awayOf(s, now) ? near(s, pid, type, now)[0]?.fac : undefined)
/** The place a request card suggests first: none for a service that needs no place. */
export const askPlace = (s: State, pid: string, type: TxType, now: number): string | undefined => (placeless(type) ? undefined : near(s, pid, type, now)[0]?.fac.id)
