import { typeOf } from './catalog'
import { DAY, did, halt, no, swap } from './kit'
import { nodeOf, OWNER } from './org'
import { l, type L } from './rules'
import type { Screen, State } from './state'

// A suggestion made on a staff screen goes to the department that owns that work, with a date for the answer.
export interface Idea { id: string; to: number; on: L; text: string; ts: number; due: number; reply?: string }
export type IdeaAction = { t: 'idea'; text: string } | { t: 'ideaReply'; id: string; text: string }
export const IDEA_DAYS = 10
/** The department behind each staff screen. On an open request, the owner of that service answers. */
export const DESK: Partial<Record<Screen, number>> = { unit: 86, doctor: 87, hospital: 60, hub: 32, letters: 103, staff: 94, flows: 28, kpis: 99, healthmap: 38, ministry: 39, audit: 28, controls: 28, master: 24, security: 97, 'svc-rx': 55, cover: 40, refer: 56, samples: 70, hr: 110, between: 54, connect: 54, plan: 38, checkdoc: 99, log: 28, 'svc-supply': 103 }
export const deskOf = (s: State): number | undefined => { const x = s.screen === 'hub' && s.sel ? s.tx.find((y) => y.id === s.sel) : undefined; return x ? OWNER[x.type] : DESK[s.screen] }
export function suggest(s: State, a: { t: string }, now: number): State | null {
  const x = a as IdeaAction, text = 'text' in x && typeof x.text === 'string' ? x.text.trim() : ''
  if (x.t === 'idea') {
    const to = deskOf(s), who = l('مستخدم الشاشة', 'Screen user')
    if (!to) return s
    if (!text) return halt(s, now, who, no('reason', 'اكتب اقتراحك في سطر واحد', 'Write your suggestion in one line'))
    const open = s.screen === 'hub' && s.sel ? s.tx.find((y) => y.id === s.sel) : undefined, on = open ? typeOf(open.type).name : nodeOf(to).name
    return did(s, now, who, `اقتراح إلى ${nodeOf(to).name.ar}`, `Suggestion to ${nodeOf(to).name.en}`, { ideas: [{ id: `i${s.seq + 1}`, to, on, text, ts: now, due: now + IDEA_DAYS * DAY }, ...s.ideas] })
  }
  if (x.t === 'ideaReply') {
    const y = s.ideas.find((z) => z.id === x.id)
    if (!y || y.reply) return s
    const who = nodeOf(y.to).name
    return text ? did(s, now, who, `رد على اقتراح: ${text}`, `Suggestion answered: ${text}`, { ideas: swap(s.ideas, y.id, { reply: text }) }) : halt(s, now, who, no('reason', 'اكتب الرد: ما الذي سيتغير، أو لماذا لا', 'Write the answer: what will change, or why not'))
  }
  return null
}
