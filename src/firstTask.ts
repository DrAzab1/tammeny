import { capNow, doorOf, type Door } from './accounts'
import { isMine } from './duty'
import { typeOf } from './catalog'
import { holder } from './flow'
import { decides } from './modes'
import { dayName, jobHas, nextOf, whoHas } from './next'
import { measureOf } from './profile/main/measures'
import { titleOf } from './people'
import { l, type L } from './rules'
import type { Action, State } from './state'

// One thing to try after signing in, for each entry. It closes when it is finished, and the menu opens it again.
export interface First { /** When this person signed in, or opened the card again. */ ts: number; /** The entries whose card is finished or closed. */ hide: Door[] }
export type FirstAction = { t: 'try'; on: boolean }
export interface Task { door: Door; ask: L; run: Action[]; /** What happened, and who has seen it. */ end?: { what: L; who: L; when: L } }
const ASK: Record<Door, L> = {
  ask: l('اطلب مكالمة من طبيب', 'Ask a doctor to call you'), give: l('رد على أول مريض ينتظرك', 'Answer the first patient waiting for you'), work: l('راجع أول طلب وقرر', 'Check the first request and decide'),
  lead: l('افتح رقمًا يحتاج إلى قرار، واسأل لماذا', 'Open a figure that needs a decision, and ask why'), body: l('افحص أول معاملة لجهتك', 'Check the first request of your body'),
}
const person = (name: L, job: L | null): L => (job && name.ar !== job.ar ? l(`${name.ar}، ${job.ar}`, `${name.en}, ${job.en}`) : name)
export function taskOf(s: State, now: number): Task | null {
  const c = capNow(s)
  if (!c || c.kind === 'watch') return null
  const door = doorOf(c.id), ts = s.first?.ts ?? now, base = { door, ask: ASK[door] }
  if (door === 'ask') {
    const x = s.tx.find((y) => y.type === 'tele' && y.pid === s.me && y.ts > ts), n = x && nextOf(s, x, now)
    return { ...base, run: [{ t: 'door5', no: 30 }], ...(x && n ? { end: { what: n.step, who: person(whoHas(x), jobHas(x)), when: n.when } } : {}) }
  }
  if (door === 'lead') {
    const x = s.rep.tasks.find((y) => y.by === c.id && y.ts > ts)
    if (x) return { ...base, run: [], end: { what: l(`تكليف: ${x.what} · ${measureOf(x.m).name.ar}`, `Task: ${x.what} · ${measureOf(x.m).name.en}`), who: titleOf(x.to), when: dayName(x.due, now) } }
    if (c.lead) return { ...base, run: [] }
  }
  const moved = s.tx.find((y) => y.trail.at(-1)!.ts > ts && y.ts <= ts)
  if (moved) return { ...base, run: [], end: { what: moved.trail.at(-1)!.what, who: holder(moved) ? person(whoHas(moved), jobHas(moved)) : l('صاحب الطلب والسجل', 'The requester and the record'), when: holder(moved) ? dayName(moved.due, now) : dayName(now, now) } }
  const mine = s.tx.filter((x) => isMine(c, x)), first = mine.find((x) => decides(x.type) && !typeOf(x.type).secret) ?? mine[0]
  return first ? { ...base, run: [{ t: 'hub', tab: 'mine', sel: first.id }, { t: 'nav', to: 'hub' }] } : null
}
export function tries(s: State, a: { t: string }): State | null {
  if (a.t !== 'try') return null
  const c = capNow(s), door = c && doorOf(c.id), hide = (s.first?.hide ?? []).filter((x) => x !== door)
  return !door ? s : (a as FirstAction).on ? { ...s, first: { ts: Date.now(), hide }, screen: 'roles', door5: {} } : { ...s, first: { ts: s.first?.ts ?? 0, hide: [...hide, door] } }
}
