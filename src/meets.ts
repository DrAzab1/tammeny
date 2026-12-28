import { capNow, type Cap } from './accounts'
import type { Stop } from './controls'
import { DAY, did, halt, no, swap } from './kit'
import { nameOfPerson } from './people'
import { l, type L } from './rules'
import type { State } from './state'

// One committee, used by every committee: members for a period, an agenda, a declared conflict, votes, a numbered decision and tasks.
export interface Item { id: string; title: L; votes: Record<string, 'yes' | 'no'>; out: string[]; res?: { no: string; ok: boolean; ts: number }; task?: { what: string; who: string; due: number; done?: number } }
export interface Meet { id: string; place: string; name: L; basis: L; members: string[]; until: number; on: number; items: Item[] }
export interface MeetState { meets: Meet[] }
export type MeetAction = { t: 'meetOut'; id: string; item: string } | { t: 'meetVote'; id: string; item: string; v: 'yes' | 'no' } | { t: 'meetEnd'; id: string; item: string; what: string } | { t: 'meetDone'; id: string; item: string } | { t: 'meetAdd'; id: string; title: string }

/** Committees this account sits on, or whose place it leads. */
export const meetsOf = (s: State, c: Cap | null): Meet[] => (c ? s.meets.filter((m) => m.members.includes(c.id) || (c.lead && m.place === c.place)) : [])
/** The members who may vote on an item: everyone without a link to it. */
export const voters = (m: Meet, x: Item) => m.members.filter((id) => !x.out.includes(id))
export const tally = (x: Item) => { const v = Object.values(x.votes); return { yes: v.filter((k) => k === 'yes').length, no: v.filter((k) => k === 'no').length } }
export function meetStop(m: Meet, x: Item | undefined, who: string, t: MeetAction['t'], now: number): Stop | null {
  if (!m.members.includes(who)) return no('access', 'لست عضوًا في هذه اللجنة', 'You are not a member of this committee')
  if (m.until < now) return no('checklist', 'انتهت مدة اللجنة', 'The committee’s term has ended')
  if (t === 'meetAdd') return null
  if (!x) return no('access', 'البند غير موجود', 'No such item')
  if (t === 'meetDone') return x.task?.who === who || m.members[0] === who ? null : no('access', 'التكليف ليس لك', 'This task is not yours')
  if (x.res) return no('checklist', 'صدر القرار في هذا البند', 'This item already has a decision')
  if (t === 'meetVote' && x.out.includes(who)) return no('coi', 'أعلنت صلتك بهذا البند، فلا تصوّت عليه', 'You declared a link to this item, so you cannot vote on it')
  if (t === 'meetEnd') {
    if (m.members[0] !== who) return no('access', 'يعلن القرار رئيس اللجنة', 'The chair announces the decision')
    if (Object.keys(x.votes).length * 2 <= voters(m, x).length) return no('checklist', 'لم يصوّت أكثر من نصف الأعضاء بعد', 'More than half of the members have not voted yet')
    const y = tally(x); if (y.yes === y.no) return no('checklist', 'تساوت الأصوات. تُعاد المناقشة', 'The votes are equal. Discuss it again')
  }
  return null
}
export function meets(s: State, a: { t: string }, now: number): State | null {
  if (!a.t.startsWith('meet')) return null
  const x = a as MeetAction, m = s.meets.find((y) => y.id === x.id), me = capNow(s)?.id ?? ''
  if (!m) return s
  const it = 'item' in x ? m.items.find((y) => y.id === x.item) : undefined, who = nameOfPerson(me || m.members[0]), bad = meetStop(m, it, me, x.t, now)
  if (bad) return halt(s, now, who, bad)
  const put = (p: Partial<Item>) => ({ meets: swap(s.meets, m.id, { items: swap(m.items, it!.id, p) }) })
  switch (x.t) {
    case 'meetAdd': return x.title.trim() ? did(s, now, who, 'أضاف بندًا إلى جدول الأعمال', 'Added an agenda item', { meets: swap(s.meets, m.id, { items: [...m.items, { id: `i${s.seq + 1}`, title: l(x.title.trim(), x.title.trim()), votes: {}, out: [] }] }) }) : halt(s, now, who, no('reason', 'اكتب البند', 'Write the item'))
    case 'meetOut': { const votes = { ...it!.votes }; delete votes[me]; return did(s, now, who, 'أعلن صلته بالبند وتنحّى', 'Declared a link to the item and stepped aside', put({ out: [...new Set([...it!.out, me])], votes })) }
    case 'meetVote': return did(s, now, who, 'صوّت على بند', 'Voted on an item', put({ votes: { ...it!.votes, [me]: x.v } }))
    case 'meetEnd': { const y = tally(it!), ok = y.yes > y.no, n = `${m.id.toUpperCase()}-${100 + s.seq}`; return did(s, now, who, `أعلن القرار ${n}`, `Announced decision ${n}`, put({ res: { no: n, ok, ts: now }, ...(ok && x.what.trim() ? { task: { what: x.what.trim(), who: m.members[1], due: now + 7 * DAY } } : {}) })) }
    case 'meetDone': return it!.task ? did(s, now, who, 'أنهى تكليف اللجنة', 'Finished the committee’s task', put({ task: { ...it!.task, done: now } })) : s
  }
}
