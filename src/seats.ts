import { DAY, did, halt, no } from './kit'
import { bossOf, clsOf, EDITS, isLead, leadOf, nameOfPerson, parse, placeName, RUNGS, tierOf, titleOf } from './people'
import { TIERS, CLASSES, type Cls, type Tier } from './posts'
import { l, type L } from './rules'
import type { State } from './state'

// Who holds each post, who acts in it, and who was given a written delegation.
// Permissions belong to the seat, so they stay when a person moves, and the history stays on record.
export type HoldKind = 'holder' | 'acting' | 'leave'
export interface Hold { seat: string; who: L; kind: HoldKind; from: number; to: number | null; no: string }
/** Written: who gives, who receives, the units it covers, and both dates. */
export interface Grant { id: string; from: string; to: string; scope: string; start: number; end: number; no: string }
export interface SeatState { ladder: Record<string, { tier: Tier; cls: Cls }>; holds: Hold[]; vacant: string[]; grants: Grant[]; tree: { tab: 'tree' | 'places' | 'posts' | 'levels'; at: string } }
export type SeatAction =
  | { t: 'tree'; tab?: SeatState['tree']['tab']; at?: string }
  | { t: 'rung'; id: string; tier: Tier; cls: Cls }
  | { t: 'seatState'; seat: string; kind: 'vacant' | 'acting' | 'leave' | 'back'; by?: string; days?: number; no?: string }
  | { t: 'grant'; from: string; to: string; scope: string; days: number; no: string } | { t: 'grantEnd'; id: string }

const WHO = l('مسئول الهيكل', 'Structure administrator')
/** The units each aide follows. They may comment and draft there, and nothing more without a delegation. */
export const FOLLOWS: Record<string, string[]> = { 'vice@top': ['n1', 'n2', 'n3'], 'assistant@top': ['n7', 'n12'], 'advisor@top': ['n1'], 'aide@top': ['n6'] }
export const ACTING = l('قائم بأعمال', 'Acting')

/** Who sits in the post now: its holder, an acting holder, a stand-in during leave, or nobody. */
export function holderOf(s: SeatState, seat: string, now: number): { who: L; kind: HoldKind; by?: Hold } | null {
  const by = s.holds.find((x) => x.seat === seat && x.kind !== 'holder' && x.from <= now && (!x.to || x.to > now))
  if (by) return { who: by.who, kind: by.kind, by }
  return s.vacant.includes(seat) ? null : { who: nameOfPerson(seat), kind: 'holder' }
}
/** A delegation counts only between its two dates, and only for the units it names. */
export const grantFor = (s: SeatState, to: string, place: string, now: number) => s.grants.find((g) => g.to === to && g.start <= now && g.end > now && (g.scope === place || within(place, g.scope)))
/** Whether a unit sits under another one. */
export function within(place: string, over: string): boolean {
  if (over === 'top' || place === over) return true
  for (let x: string | null = bossOf(leadOf(place)); x; x = bossOf(x)) if (parse(x).place === over && x === leadOf(over)) return true
  return false
}
/** One answer to "may this person approve this?", used by every approval. */
export function mayApprove(s: SeatState, me: string, seat: string, askedBy: string, now: number): { control: string; msg: L } | null {
  if (me === askedBy) return no('sod', 'لا يعتمد أحد طلبه، حتى لو كان قائمًا بأعمال غيره', 'Nobody approves their own request, even when acting for someone else')
  const g = grantFor(s, me, parse(seat).place, now)
  if (me !== seat && !g) return no('access', 'هذا الاعتماد لوظيفة أخرى، ولا يوجد تفويض ساري', 'This approval belongs to another post, with no valid delegation')
  if (!g && clsOf(me) === 'advisory') return no('access', 'الوظيفة غير تنفيذية. الاعتماد بتفويض مكتوب', 'The post is not executive. Approval needs a written delegation')
  if (!g && !isLead(me)) return no('access', 'الاعتماد لشاغل وظيفة قيادية أو إشرافية', 'Approval belongs to a leading or supervisory post')
  return null
}

export function seats(s: State, a: { t: string }, now: number): State | null {
  const x = a as SeatAction, stop = (r: ReturnType<typeof no>) => halt(s, now, WHO, r)
  if (x.t === 'tree') return { ...s, stop: null, tree: { tab: x.tab ?? s.tree.tab, at: x.at ?? s.tree.at } }
  if (!['rung', 'seatState', 'grant', 'grantEnd'].includes(x.t)) return null
  if (s.role !== 'master') return stop(no('access', 'تعديل الهيكل لمسئول الهيكل فقط', 'Only the structure administrator edits the structure'))
  if (x.t === 'rung') {
    const r = RUNGS.find((y) => y.id === x.id)
    if (!r || x.id === 'minister') return stop(no('access', 'هذه الوظيفة ثابتة في الهيكل', 'This post is fixed in the structure'))
    return did(s, now, WHO, `عدّل تصنيف ${r.name.ar}: ${TIERS[x.tier].ar}، ${CLASSES[x.cls].ar}`, `Classified ${r.name.en}: ${TIERS[x.tier].en}, ${CLASSES[x.cls].en}`, { ladder: (EDITS.now = { ...s.ladder, [x.id]: { tier: x.tier, cls: x.cls } }) })
  }
  if (x.t === 'seatState') {
    const t = titleOf(x.seat), at = placeName(parse(x.seat).place), ended = s.holds.map((h) => (h.seat === x.seat && h.kind !== 'holder' && !h.to ? { ...h, to: now } : h)), line = (ar: string, en: string) => [`${ar}: ${t.ar} · ${at.ar}`, `${en}: ${t.en} · ${at.en}`] as const
    if (x.kind === 'back') return did(s, now, WHO, ...line('عاد شاغل الوظيفة', 'The holder is back'), { vacant: s.vacant.filter((y) => y !== x.seat), holds: ended })
    if (x.kind === 'vacant') return s.vacant.includes(x.seat) ? stop(no('dup', 'الوظيفة شاغرة بالفعل', 'The post is already vacant')) : did(s, now, WHO, ...line('أصبحت الوظيفة شاغرة', 'The post is now vacant'), { vacant: [...s.vacant, x.seat], holds: [...ended, { seat: x.seat, who: nameOfPerson(x.seat), kind: 'holder', from: now - 700 * DAY, to: now, no: '' }] })
    if (!x.by || x.by === x.seat) return stop(no('reason', 'اختر من يقوم بالعمل', 'Choose who will do the work'))
    if (!x.no?.trim()) return stop(no('reason', 'اكتب رقم القرار', 'Write the decision number'))
    if (x.kind === 'leave' && (!x.days || x.days > 90)) return stop(no('deadline', 'مدة الإجازة بين يوم و90 يومًا', 'Leave is between 1 and 90 days'))
    const h: Hold = { seat: x.seat, who: nameOfPerson(x.by), kind: x.kind, from: now, to: x.days ? now + x.days * DAY : null, no: x.no.trim() }
    return did(s, now, WHO, ...line('سُجّل قائم بالأعمال', 'An acting holder is recorded'), { holds: [...ended, h] })
  }
  if (x.t === 'grant') {
    if (tierOf(x.from) === 'staff' || clsOf(x.from) === 'advisory') return stop(no('access', 'من لا يعتمد لا يفوّض', 'Whoever cannot approve cannot delegate'))
    if (x.from === x.to || !x.no.trim()) return stop(no('reason', 'اكتب رقم القرار واختر المفوَّض إليه', 'Write the decision number and choose the delegate'))
    if (x.days < 1 || x.days > 365) return stop(no('deadline', 'مدة التفويض بين يوم وسنة', 'A delegation lasts between a day and a year'))
    if (!within(x.scope, parse(x.from).place)) return stop(no('access', 'لا يفوّض أحد في ما هو خارج نطاقه', 'Nobody delegates what is outside their scope'))
    return did(s, now, WHO, `سُجّل تفويض رقم ${x.no.trim()} إلى ${titleOf(x.to).ar}`, `Delegation ${x.no.trim()} recorded for ${titleOf(x.to).en}`, { grants: [{ id: `g${s.seq + 1}`, from: x.from, to: x.to, scope: x.scope, start: now, end: now + x.days * DAY, no: x.no.trim() }, ...s.grants] })
  }
  const g = s.grants.find((y) => y.id === (x as { id: string }).id)
  return g ? did(s, now, WHO, `انتهى التفويض رقم ${g.no}`, `Delegation ${g.no} ended`, { grants: s.grants.map((y) => (y.id === g.id ? { ...y, end: now } : y)) }) : s
}
export const seedSeats = (now: number): SeatState => ({
  ladder: {}, vacant: ['head@n111', 'dhead@ds:a3'], tree: { tab: 'tree', at: 'top' },
  holds: [{ seat: 'dhead@ds:a3', who: nameOfPerson('dhead@ds:a1'), kind: 'acting', from: now - 40 * DAY, to: null, no: '31/2026' }, { seat: 'hhead@f:min', who: nameOfPerson('hdep@f:min'), kind: 'leave', from: now - 2 * DAY, to: now + 5 * DAY, no: '58/2026' }],
  grants: [{ id: 'g1', from: 'minister@top', to: 'vice@top', scope: 'n1', start: now - 30 * DAY, end: now + 60 * DAY, no: '12/2026' }],
})
/** Kept in step with the saved ladder, so tiers read the same everywhere. */
export const syncLadder = (s: SeatState) => { EDITS.now = s.ladder }
