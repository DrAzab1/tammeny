import { capNow } from './accounts'
import { DAY, did, halt, no, swap, tell } from './kit'
import { badFiles, escalate, heldBy, isLate, issue, letterOps, newLetter, org, partyOf, placeOfParty, reads, skipped, step, take, type Actor, type Attach, type Letter, type LetterOp, type NewLetter, type OpInput, type Rec, type Regs } from './letters'
import { isStop } from './controls'
import { chainOf, clsOf, leadOf, nameOfPerson, parse, placeName, teamOf, titleOf, unitsUnder } from './people'
import { heads, rightsOf } from './powers'
import { postById } from './posts'
import { isSample } from './places'
import { l, type L } from './rules'
import { grantFor, within } from './seats'
import type { State } from './state'
import { UN } from './profile/main/units'
export { seedMail } from './profile/sample/mail'

// The mailbox of every unit and every post: letters, circulars and the registers behind them.
export interface Circ {
  id: string; no: string | null; from: string; subject: L; body: L; scope: string[]; ts: number; start: number; end: number | null; due: number
  /** Ask each unit to confirm that it carried it out, not only that it was received. */
  impl: boolean; replaces?: string; files: Attach[]; st: 'up' | 'back' | 'live' | 'ended'
  /** Whoever must issue it, while it waits. */
  to?: string; why?: string
  /** Units that have not confirmed receipt, and those that have not confirmed carrying it out. */
  open: string[]; undone: string[]; at: Record<string, number>; warned?: boolean; rec: Rec
}
export interface MailState { letters: Letter[]; circs: Circ[]; regs: Regs }
export interface CircDraft { subject: string; body: string; scope: string[]; startIn: number; days: number | null; impl: boolean; replaces?: string; files?: Attach[] }
export type MailAction =
  | { t: 'letterNew'; to: string; subject: string; body: string; urgent: boolean; fac?: string; conf?: boolean; need?: boolean; about?: Letter['about']; fix?: string; files?: Attach[]; draft?: boolean; send?: boolean; as?: string; /** A date of its own, in days. */ days?: number }
  | { t: 'letterSee'; id: string }
  | { t: 'letterOp'; id: string; op: LetterOp; text?: string; to?: string; days?: number; files?: Attach[]; as?: string }
  | { t: 'letterEdit'; id: string; subject: string; body: string; files?: Attach[]; as?: string }
  | { t: 'letterLate'; id: string }
  | { t: 'circNew'; draft: CircDraft } | { t: 'circOp'; id: string; op: 'ok' | 'back' | 'got' | 'done' | 'end'; why?: string }

/** The boxes a person opens: their own unit, and any unit they hold a delegation for. */
export function boxesOf(s: State, now: number): string[] {
  const c = capNow(s)
  if (s.story || !c || c.pid) return [s.org]
  return [...new Set([partyOf(c.place), ...s.grants.filter((g) => g.to === c.id && g.start <= now && g.end > now).map((g) => partyOf(g.scope))])]
}
export function actorOf(s: State, now: number, as?: string): Actor {
  const c = capNow(s), boxes = boxesOf(s, now), party = as && boxes.includes(as) ? as : boxes[0]
  if (s.story || !c || c.pid) return { party, id: null, boss: s.rank === 'manager', desk: true }
  const place = placeOfParty(party) ?? c.place
  return { party, id: c.id, boss: heads(c.id, place) || !!grantFor(s, c.id, place, now), desk: postById(parse(c.id).post.id).family === 'admin' }
}
export type Folder = 'in' | 'out' | 'draft' | 'sign' | 'cc' | 'circ' | 'arch'
export function folderOf(x: Letter, w: Actor): Exclude<Folder, 'circ'> {
  if (x.arch.includes(w.party)) return 'arch'
  if (x.from === w.party) return x.status === 'approval' && w.boss ? 'sign' : ['draft', 'approval', 'returned'].includes(x.status) || !x.no ? 'draft' : 'out'
  if (x.to === w.party || x.hold.some((h) => h.party === w.party)) return x.status === 'answer' && heldBy(x).party === w.party && w.boss ? 'sign' : 'in'
  return 'cc'
}
export const mailOf = (s: State, w: Actor) => s.letters.filter((x) => reads(x, w))
/** Letters that wait for this person now. */
export const waiting = (s: State, w: Actor): Letter[] => mailOf(s, w).filter((x) => letterOps(x, w).some((o) => !['cancel', 'archive'].includes(o)) && (!heldBy(x).who || !w.id || heldBy(x).who === w.id || w.boss))

// ---- Circulars ----
export const canCirc = (id: string) => !!rightsOf(id).circ && heads(id, parse(id).place)
/** A circular stays inside the unit of the person who issues it, and below it. */
export const inScope = (id: string, scope: string[]) => scope.length > 0 && scope.every((p) => within(p, parse(id).place))
/** Real directorates hold no demo mail, so they are not followed one by one. */
const followed = (p: string) => { const [k, x] = p.split(':'); return k !== 'gov' || isSample(x) }
/** Whoever confirms for each unit. Inside one facility, that is each head of a department. */
export function receivers(from: string, scope: string[]): string[] {
  const down = (p: string): string[] => unitsUnder(p).filter(followed).flatMap((y) => [y, ...(y.startsWith('b:') ? [] : down(y))])
  const out = scope.flatMap((p) => (p.startsWith('f:') && p === parse(from).place ? teamOf(leadOf(p)) : [...(p === parse(from).place ? [] : [p]), ...down(p)].filter(followed).map(leadOf)))
  return [...new Set(out)].filter((x) => x !== from && !(x === `head@${UN.office}` && from === 'minister@top'))
}
/** The nearest superior who may issue it over this scope. */
export const issuerFor = (id: string, scope: string[]): string | null => chainOf(id).find((x) => canCirc(x) && inScope(x, scope)) ?? null
export const reaches = (c: Circ, id: string) => c.st !== 'up' && c.st !== 'back' && c.from !== id && c.scope.some((p) => within(parse(id).place, p))
export const circsOf = (s: State, id: string | null) => s.circs.filter((c) => !id || c.from === id || c.rec.by === id || (c.st === 'up' && c.to === id) || reaches(c, id))
export const circLate = (c: Circ, now: number) => (c.st === 'live' && now > c.due ? c.open : [])
/** What this person still has to confirm. */
export const owes = (c: Circ, id: string): 'got' | 'done' | null => (c.st !== 'live' ? null : c.open.includes(id) ? 'got' : c.undone.includes(id) ? 'done' : null)
export const unitName = (id: string): L => { const p = parse(id); return id === leadOf(p.place) ? placeName(p.place) : titleOf(id) }

export const who = (s: State): L => { const c = capNow(s); return c && !c.pid && !s.story ? nameOfPerson(c.id) : org(s.org).name }

/** Late letters go up one level and late units are reminded of a circular. It happens by itself, once for each. */
export function mailTick(s: State, now: number): State {
  const up = s.letters.some((x) => isLate(x, now) && !x.escalated && org(x.to).parent), warn = s.circs.some((c) => !c.warned && circLate(c, now).length)
  return up || warn ? { ...s, letters: up ? s.letters.map((x) => escalate(x, now)) : s.letters, circs: warn ? s.circs.map((c) => (!c.warned && circLate(c, now).length ? { ...c, warned: true } : c)) : s.circs } : s
}
/** A letter the platform writes for a unit after a decision: signed, numbered and sent. */
export function post(s: State, p: NewLetter, now: number): State {
  const r = issue(s.regs, `m${s.seq}`, p, now)
  return { ...s, seq: s.seq + 1, regs: r.regs, letters: [r.x, ...s.letters], touched: [...new Set([...s.touched, 'letters'])] }
}
/** Closes what is still open about something that has been settled elsewhere. */
export const settleLetters = (s: State, link: string, now: number): State => s.letters.filter((x) => x.link === link && x.status === 'replied').reduce((st, x) => { const r = step(st.regs, x, 'close', { party: x.from, id: null, boss: true, desk: true }, now); return isStop(r) ? st : { ...st, regs: r.regs, letters: st.letters.map((y) => (y.id === x.id ? r.x : y)) } }, s)

export function mail(s: State, a: { t: string }, now: number): State | null {
  const x = a as MailAction
  switch (x.t) {
    case 'letterSee': return { ...s, letterId: x.id }
    case 'letterNew': {
      const w = actorOf(s, now, x.as), subject = x.subject.trim(), body = x.body.trim(), jump = skipped(w.party, x.to)
      if (x.to === w.party || !subject || !body) return tell(s, 'red', 'اختر جهة أخرى واكتب الموضوع والنص', 'Choose another party and fill in subject and text')
      if (jump.length && !x.urgent) return halt(s, now, who(s), no('access', `تخطّي مستوى للعاجل فقط. ابدأ بـ${org(jump[0]).name.ar}`, `Only urgent letters skip a level. Start with: ${org(jump[0]).name.en}`))
      const bad = badFiles(x.files ?? [], !!x.conf, x.to)
      if (bad) return halt(s, now, who(s), bad)
      const p: NewLetter = { from: w.party, to: x.to, subject: l(subject, subject), body: l(body, body), urgent: x.urgent, conf: x.conf, need: x.need ?? true, fac: x.fac, about: x.about, fix: x.fix, files: x.files ?? [], by: w.id ?? undefined }, id = `m${s.seq}`
      if (x.send && w.boss) { const r = issue(s.regs, id, p, now); if (x.days && x.days > 0) r.x = { ...r.x, due: now + x.days * DAY, hold: r.x.hold.map((h, i, all) => (i === all.length - 1 ? { ...h, due: now + x.days! * DAY } : h)) }; return tell(did(s, now, who(s), `خطاب صادر ${r.x.no}`, `Outgoing letter ${r.x.no}`, { letters: [r.x, ...s.letters], regs: r.regs, letterId: id }), 'green', `أُرسل برقم صادر ${r.x.no}`, `Sent, outgoing number ${r.x.no}`) }
      const y = { ...s, seq: s.seq + 1, stop: null, letterId: id, letters: [newLetter(id, p, now, x.draft), ...s.letters] }
      return x.draft ? tell(y, 'info', 'حُفظت المسودة', 'Draft saved') : tell(y, 'info', 'كُتب، وينتظر اعتماد المدير', 'Written, waiting for the manager’s approval')
    }
    case 'letterEdit': {
      const m = s.letters.find((y) => y.id === x.id), w = actorOf(s, now, x.as)
      if (!m) return s
      if (m.no) return halt(s, now, who(s), no('sentlock', 'الخطاب المُرسل لا يُعدّل. اكتب خطاب تصحيح مرتبطًا به', 'A sent letter is not edited. Write a linked correction'))
      if (m.from !== w.party || !x.subject.trim() || !x.body.trim()) return halt(s, now, who(s), no('access', 'التعديل لمن كتب المسودة أو رئيسه', 'Only the writer or their manager edits a draft'))
      const files = x.files ?? m.files, bad = badFiles(files, !!m.conf, m.to)
      if (bad) return halt(s, now, who(s), bad)
      return { ...s, seq: s.seq + 1, stop: null, letters: swap(s.letters, m.id, { subject: l(x.subject.trim(), x.subject.trim()), body: l(x.body.trim(), x.body.trim()), files, rec: { ...m.rec, upd: now, v: m.rec.v + 1 } }) }
    }
    case 'letterOp': {
      const m = x.id === '@' ? s.letters[0] : s.letters.find((y) => y.id === x.id), w = actorOf(s, now, x.as)
      if (!m) return s
      if (['approve', 'okReply'].includes(x.op) && !w.boss && w.id && clsOf(w.id) === 'advisory') return halt(s, now, who(s), no('adviser', 'الوظيفة غير تنفيذية. الاعتماد بتفويض مكتوب', 'The post is not executive. Approval needs a written delegation'))
      const r = step(s.regs, m, x.op, w, now, { text: x.text, to: x.to, days: x.days, files: x.files, name: x.to?.includes('@') ? nameOfPerson(x.to) : who(s) } as OpInput)
      if (isStop(r)) return halt(s, now, who(s), r)
      const what = r.x.trail.at(-1)!.what, y = did(s, now, who(s), `${what.ar} · ${r.x.no ?? 'مسودة'}`, `${what.en} · ${r.x.no ?? 'draft'}`, { letters: s.letters.map((k) => (k.id === m.id ? r.x : k)), regs: r.regs })
      return { ...y, touched: [...new Set([...y.touched, 'letters'])], toast: null }
    }
    case 'letterLate': return { ...s, seq: s.seq + 1, letters: s.letters.map((y) => (y.id === x.id ? escalate({ ...y, due: y.due === null ? null : now - 1 }, now) : y)) }
    case 'circNew': {
      const c = capNow(s), d = x.draft, subject = d.subject.trim(), body = d.body.trim()
      if (!c || c.pid) return halt(s, now, who(s), no('circ', 'سجّل الدخول بوظيفة تملك إصدار التعميم', 'Sign in with a post that may issue circulars'))
      if (!subject || !body) return tell(s, 'red', 'اكتب الموضوع والنص', 'Write the subject and the text')
      const bad = badFiles(d.files ?? [], false, 'all')
      if (bad) return halt(s, now, who(s), bad)
      const base: Circ = { id: `c${s.seq}`, no: null, from: c.id, subject: l(subject, subject), body: l(body, body), scope: d.scope, ts: now, start: now + d.startIn * DAY, end: d.days ? now + (d.startIn + d.days) * DAY : null, due: now + ACK_DAYS * DAY, impl: d.impl, replaces: d.replaces, files: d.files ?? [], st: 'up', open: [], undone: [], at: {}, rec: { by: c.id, at: now, upd: now, v: 1, unit: c.place } }
      if (canCirc(c.id)) {
        if (!inScope(c.id, d.scope)) return halt(s, now, who(s), no('circ', 'نطاق التعميم خارج ما يتبعك', 'The circular goes beyond the units under you'))
        return issueCirc(s, base, c.id, now)
      }
      const to = issuerFor(c.id, d.scope)
      if (!to) return halt(s, now, who(s), no('circ', 'لا أحد في خطك الوظيفي يملك هذا النطاق', 'Nobody in your reporting line may issue over this scope'))
      return tell(did(s, now, who(s), `رفع مسودة تعميم: ${subject}`, `Draft circular sent up: ${subject}`, { circs: [{ ...base, to }, ...s.circs] }), 'info', `رُفعت المسودة إلى ${titleOf(to).ar}`, `The draft went up to: ${titleOf(to).en}`)
    }
    case 'circOp': {
      const c = s.circs.find((y) => y.id === x.id), me = capNow(s)
      if (!c || !me) return s
      const put = (p: Partial<Circ>) => ({ circs: swap(s.circs, c.id, { ...p, rec: { ...c.rec, upd: now, v: c.rec.v + 1 } }) })
      if (x.op === 'ok' || x.op === 'back') {
        if (c.st !== 'up') return s
        if (c.to !== me.id || !canCirc(me.id) || !inScope(me.id, c.scope)) return halt(s, now, who(s), clsOf(me.id) === 'advisory' ? no('adviser', 'الوظيفة غير تنفيذية. الإصدار لصاحب السلطة', 'The post is not executive. The competent authority issues it') : no('circ', 'إصدار التعميم لوظيفة أخرى', 'Another post issues this circular'))
        if (x.op === 'ok') return issueCirc({ ...s, circs: s.circs.filter((y) => y.id !== c.id) }, c, me.id, now)
        return x.why?.trim() ? did(s, now, who(s), `إرجاع مسودة تعميم: ${x.why.trim()}`, `Draft circular returned: ${x.why.trim()}`, put({ st: 'back', why: x.why.trim() })) : halt(s, now, who(s), no('reason', 'اكتب سبب الإرجاع', 'Write why it is returned'))
      }
      if (x.op === 'end') return c.from !== me.id ? halt(s, now, who(s), no('circ', 'ينهيه من أصدره', 'Whoever issued it ends it')) : did(s, now, who(s), `انتهاء العمل بالتعميم ${c.no}`, `Circular ${c.no} ended`, put({ st: 'ended', end: now }))
      if (owes(c, me.id) !== x.op) return s
      const unit = unitName(me.id)
      return x.op === 'got' ? did(s, now, who(s), `استلام التعميم ${c.no}: ${unit.ar}`, `Circular ${c.no} received: ${unit.en}`, put({ open: c.open.filter((y) => y !== me.id), at: { ...c.at, [me.id]: now } }))
        : did(s, now, who(s), `تنفيذ التعميم ${c.no}: ${unit.ar}`, `Circular ${c.no} carried out: ${unit.en}`, put({ undone: c.undone.filter((y) => y !== me.id), at: { ...c.at, [me.id]: now } }))
    }
  }
  return null
}
export const ACK_DAYS = 3
function issueCirc(s: State, c: Circ, by: string, now: number): State {
  const [n, regs] = take(s.regs, partyOf(parse(by).place), 'c', now), all = receivers(by, c.scope)
  const live: Circ = { ...c, no: n, from: by, to: undefined, st: 'live', ts: now, start: Math.max(now, c.start), due: now + ACK_DAYS * DAY, open: all, undone: c.impl ? all : [], rec: { ...c.rec, upd: now, v: c.rec.v + 1 } }
  const old = c.replaces ? s.circs.map((y) => (y.id === c.replaces && y.from === by ? { ...y, st: 'ended' as const, end: now } : y)) : s.circs
  return tell(did(s, now, who(s), `إصدار تعميم ${n}: ${c.subject.ar}`, `Circular ${n} issued: ${c.subject.en}`, { circs: [live, ...old], regs }), 'green', `صدر التعميم برقم ${n}`, `Circular issued, number ${n}`)
}

// ---- The mail already in the system. Every letter is made up and belongs to the sample places. ----
export type Go = [LetterOp, string, OpInput?, ('staff' | 'boss')?]