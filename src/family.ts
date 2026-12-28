import type { IconName } from './Icon'
import type { Stop } from './controls'
import { note } from './hospital'
import { did, halt, nameOf, no, tell } from './kit'
import { validAway, WHY, type Away } from './near'
import { districtName } from './places'
import { chartOf } from './platform'
import { l, type L } from './rules'
import type { State } from './state'

// One person uses the platform; the file on screen may be theirs, their child's, or a relative's who agreed.
export type Rel = 'child' | 'spouse' | 'parent' | 'other'
export type Whom = 'self' | Rel | 'street'
export type Need = 'prevent' | 'treat'
export const WHOM: Record<Whom, { i: IconName; name: L }> = {
  self: { i: 'citizen', name: l('لنفسي', 'Myself') }, child: { i: 'child', name: l('ابني أو ابنتي', 'My child') }, spouse: { i: 'spouse', name: l('زوجي أو زوجتي', 'My spouse') },
  parent: { i: 'parent', name: l('والدي أو والدتي', 'My father or mother') }, other: { i: 'relatives', name: l('فرد آخر من الأسرة', 'Another relative') }, street: { i: 'sos', name: l('شخص في حالة طارئة', 'Someone in an emergency') },
}
/** Family files: `b` is the relation of the second person to the first. */
export interface Kin { a: string; b: string; rel: Rel }
export interface FamilyState { user: string; whom: Whom | null; need: Need | null; kin: Kin[]; agents: Record<string, string[]>; /** Relatives the owner lets see the confidential entries as well. */ shares: Record<string, string[]>; sos: { ts: number; op: SosOp }[] }
export type SosOp = 'call' | 'share' | 'notify'
export type FamilyAction = { t: 'whom'; whom: Whom | null; pid?: string } | { t: 'need'; need: Need | null } | { t: 'agent'; pid: string; who: string; on: boolean; secret?: boolean } | { t: 'sos'; op: SosOp } | { t: 'away'; to: Away | null }
const BACKWARDS: Record<Rel, Rel> = { child: 'parent', parent: 'child', spouse: 'spouse', other: 'other' }
export const relatives = (s: State, of: string, rel?: Rel): { pid: string; rel: Rel }[] => s.kin.flatMap((k) => (k.a === of ? [{ pid: k.b, rel: k.rel }] : k.b === of ? [{ pid: k.a, rel: BACKWARDS[k.rel] }] : [])).filter((x) => !rel || x.rel === rel)
const minor = (s: State, pid: string) => (s.patients.find((p) => p.id === pid)?.age ?? 99) < 18
/** Your own file, your minor child's, or an adult's who put you on their list. */
export const mayOpen = (s: State, user: string, pid: string) => user === pid || (minor(s, pid) && relatives(s, user, 'child').some((x) => x.pid === pid)) || !!s.agents[pid]?.includes(user)
/** The confidential entries stay hidden from a relative until the owner shares them. */
export const seesSecret = (s: State, user: string, pid: string) => user === pid || (mayOpen(s, user, pid) && !!s.shares[pid]?.includes(user))
/** The files this person may read, their own first. */
export const readable = (s: State, user: string): string[] => [user, ...relatives(s, user).map((x) => x.pid).filter((pid) => mayOpen(s, user, pid))]
export const acting = (s: State) => s.user !== s.me

const OPENS = ['docIssue', 'delegate', 'agent']
/** What a person may not do in a file that is not open to them. Booking and asking on their behalf stay allowed. */
export function guard(s: State, a: { t: string }, now: number): State | null {
  if (a.t === 'whom' || a.t === 'need' || !acting(s) || mayOpen(s, s.user, s.me)) return null
  const x = a as { t: string; tab?: string; pid?: string }
  if ((x.t === 'me' && !x.pid && (x.tab === 'record' || x.tab === 'privacy')) || (OPENS.includes(x.t) && x.pid === s.me)) return halt(s, now, nameOf(s, s.user), no('access', 'لم يوافق صاحب الملف بعد. يمكنك الحجز له الآن.', 'The owner has not agreed yet. You can still book for them.') as Stop)
  return null
}
const FOR = ['txStart', 'docIssue', 'docMissing', 'rxHome', 'refBook']
/** Whatever is done for someone else says so in their file and in the sealed log. */
export function behalf(prev: State, next: State, a: { t: string }, now: number): State {
  const pid = (a as { pid?: string; p?: { pid?: string } }).pid ?? (a as { p?: { pid?: string } }).p?.pid
  if (!FOR.includes(a.t) || next.stop || next === prev || next.log.length === prev.log.length || !acting(next) || pid !== next.me || !next.charts[pid]) return next
  const by = nameOf(next, next.user), what = l(`تم بواسطة ${by.ar} نيابة عنه`, `Done by ${by.en} on their behalf`)
  return { ...next, charts: { ...next.charts, [pid]: note(chartOf(next, pid), 'records', what, now) }, log: [...next.log, { ts: now, who: by, what: l(`إجراء نيابة عن ${nameOf(next, pid).ar}`, `Acted for ${nameOf(next, pid).en}`) }] }
}
export const SOS: Record<SosOp, { i: IconName; name: L; done: L }> = {
  call: { i: 'call', name: l('اطلب الإسعاف', 'Call an ambulance'), done: l('وصل طلبك إلى الإسعاف (محاكاة). ابقَ بجانبه.', 'The ambulance has your request (simulated). Stay with them.') },
  share: { i: 'pin', name: l('أرسل الموقع', 'Share the location'), done: l('أُرسل موقعك إلى الإسعاف (محاكاة).', 'Your location was sent to the ambulance (simulated).') },
  notify: { i: 'nearest', name: l('أبلغ أقرب طوارئ', 'Tell the nearest emergency unit'), done: l('استعدّ أقرب قسم طوارئ لاستقباله (محاكاة).', 'The nearest emergency unit is getting ready (simulated).') },
}

/** Choosing a relative on the "where" page stays on that page. */
const stay = (s: State, whom: Whom): State['meTab'] => (s.meTab === 'where' && whom !== 'street' ? 'where' : 'services')
export function family(s: State, a: { t: string }, now: number): State | null {
  const x = a as FamilyAction | { t: 'me'; pid?: string; tab?: State['meTab'] }
  switch (x.t) {
    // Choosing who you are starts again from your own file.
    case 'me': return x.pid ? { ...s, stop: null, user: x.pid, me: x.pid, whom: null, need: null, meTab: x.tab ?? s.meTab } : null
    case 'whom': {
      if (x.whom === null) return { ...s, stop: null, whom: null, need: null, me: s.user }
      if (x.whom === 'self' || x.whom === 'street') return { ...s, stop: null, whom: x.whom, need: null, me: s.user, meTab: stay(s, x.whom) }
      const list = relatives(s, s.user, x.whom), pid = x.pid && list.some((y) => y.pid === x.pid) ? x.pid : list[0]?.pid
      if (!pid) return tell(s, 'yellow', 'لا يوجد أحد بهذه الصلة. اطلب إضافته من الوحدة الصحية.', 'Nobody with this relation is on file. Ask your health unit.')
      return { ...s, stop: null, whom: x.whom, need: null, me: pid, meTab: stay(s, x.whom) }
    }
    case 'need': return { ...s, stop: null, need: x.need }
    case 'away': {
      const away = { ...s.away }
      delete away[s.user]
      if (!x.to) return did(s, now, nameOf(s, s.user), 'العودة إلى العنوان المسجل', 'Back at the registered address', { away })
      if (!validAway(x.to, now)) return halt(s, now, nameOf(s, s.user), no('access', 'اختر المكان والسبب ومدة لا تزيد على 90 يومًا', 'Choose a place, a reason and a stay of up to 90 days'))
      return did(s, now, nameOf(s, s.user), `مكان مؤقت: ${districtName(x.to.district).ar} (${WHY[x.to.why].ar})`, `Temporary place: ${districtName(x.to.district).en} (${WHY[x.to.why].en})`, { away: { ...away, [s.user]: x.to } })
    }
    case 'agent': {
      if (s.user !== x.pid) return halt(s, now, nameOf(s, s.user), no('access', 'صاحب الملف وحده يختار من يتصرف نيابة عنه', 'Only the file’s owner chooses who may act for them'))
      if (x.secret) {
        if (x.on && !s.agents[x.pid]?.includes(x.who)) return halt(s, now, nameOf(s, s.user), no('access', 'اسمح له بالتصرف نيابة عنك أولًا', 'Allow them to act for you first'))
        const who = nameOf(s, x.who), had = (s.shares[x.pid] ?? []).filter((y) => y !== x.who)
        return did(s, now, nameOf(s, x.pid), x.on ? `السماح لـ ${who.ar} برؤية القيود السرية` : `حجب القيود السرية عن ${who.ar}`, x.on ? `${who.en} may now see the confidential entries` : `Confidential entries hidden from ${who.en}`, { shares: { ...s.shares, [x.pid]: x.on ? [...had, x.who] : had } })
      }
      const now2 = s.agents[x.pid] ?? [], n = nameOf(s, x.who), agents = { ...s.agents, [x.pid]: x.on ? [...new Set([...now2, x.who])] : now2.filter((y) => y !== x.who) }
      return did(s, now, nameOf(s, x.pid), x.on ? `السماح لـ ${n.ar} بالتصرف نيابة عنه` : `إلغاء السماح لـ ${n.ar}`, x.on ? `${n.en} may now act for them` : `${n.en} may no longer act for them`, { agents, ...(x.on ? {} : { shares: { ...s.shares, [x.pid]: (s.shares[x.pid] ?? []).filter((y) => y !== x.who) } }) })
    }
    case 'sos': return did(s, now, nameOf(s, s.user), `طوارئ: ${SOS[x.op].name.ar} (محاكاة)`, `Emergency: ${SOS[x.op].name.en} (simulated)`, { sos: [...s.sos, { ts: now, op: x.op }] })
    default: return null
  }
}
export const seedFamily = (): FamilyState => ({ shares: {}, user: 'g1', whom: null, need: null, sos: [], kin: [{ a: 'g1', b: 'p1', rel: 'parent' }, { a: 'f1', b: 'f2', rel: 'spouse' }, { a: 'p3', b: 'c1', rel: 'child' }, { a: 'g1', b: 'p5', rel: 'parent' }, { a: 'p3', b: 'p4', rel: 'parent' }, { a: 'p2', b: 'p4', rel: 'other' }, { a: 'h7', b: 'k1', rel: 'child' }, { a: 'k3', b: 'h4', rel: 'child' }], agents: { p1: ['g1'], f1: ['f2'], f2: ['f1'] } })
