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
  | { t: 'letterNew'; to: string; subject: string; body: string; urgent: boolean; fac?: string; conf?: boolean; need?: boolean; about?: Letter['about']; fix?: string; files?: Attach[]; draft?: boolean; send?: boolean; as?: string }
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
  return [...new Set(out)].filter((x) => x !== from && !(x === 'head@n6' && from === 'minister@top'))
}
/** The nearest superior who may issue it over this scope. */
export const issuerFor = (id: string, scope: string[]): string | null => chainOf(id).find((x) => canCirc(x) && inScope(x, scope)) ?? null
export const reaches = (c: Circ, id: string) => c.st !== 'up' && c.st !== 'back' && c.from !== id && c.scope.some((p) => within(parse(id).place, p))
export const circsOf = (s: State, id: string | null) => s.circs.filter((c) => !id || c.from === id || c.rec.by === id || (c.st === 'up' && c.to === id) || reaches(c, id))
export const circLate = (c: Circ, now: number) => (c.st === 'live' && now > c.due ? c.open : [])
/** What this person still has to confirm. */
export const owes = (c: Circ, id: string): 'got' | 'done' | null => (c.st !== 'live' ? null : c.open.includes(id) ? 'got' : c.undone.includes(id) ? 'done' : null)
export const unitName = (id: string): L => { const p = parse(id); return id === leadOf(p.place) ? placeName(p.place) : titleOf(id) }

const who = (s: State): L => { const c = capNow(s); return c && !c.pid && !s.story ? nameOfPerson(c.id) : org(s.org).name }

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
    case 'letterNew': {
      const w = actorOf(s, now, x.as), subject = x.subject.trim(), body = x.body.trim(), jump = skipped(w.party, x.to)
      if (x.to === w.party || !subject || !body) return tell(s, 'red', 'اختر جهة أخرى واكتب الموضوع والنص', 'Choose another party and fill in subject and text')
      if (jump.length && !x.urgent) return halt(s, now, who(s), no('access', `تخطّي مستوى للعاجل فقط. ابدأ بـ${org(jump[0]).name.ar}`, `Only urgent letters skip a level. Start with: ${org(jump[0]).name.en}`))
      const bad = badFiles(x.files ?? [], !!x.conf, x.to)
      if (bad) return halt(s, now, who(s), bad)
      const p: NewLetter = { from: w.party, to: x.to, subject: l(subject, subject), body: l(body, body), urgent: x.urgent, conf: x.conf, need: x.need ?? true, fac: x.fac, about: x.about, fix: x.fix, files: x.files ?? [], by: w.id ?? undefined }, id = `m${s.seq}`
      if (x.send && w.boss) { const r = issue(s.regs, id, p, now); return tell(did(s, now, who(s), `خطاب صادر ${r.x.no}`, `Outgoing letter ${r.x.no}`, { letters: [r.x, ...s.letters], regs: r.regs, letterId: id }), 'green', `أُرسل برقم صادر ${r.x.no}`, `Sent, outgoing number ${r.x.no}`) }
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
type Go = [LetterOp, string, OpInput?, ('staff' | 'boss')?]
export function seedMail(now: number): MailState {
  let regs: Regs = {}
  const H = 'f:mal', U = 'f:tun', file = (name: string, kb: number, by: L): Attach => ({ id: `seed-${name}`, name, size: kb * 1024, type: name.split('.').at(-1)!, by, ts: now - 2 * DAY })
  const mk = (id: string, ago: number, p: Omit<NewLetter, 'subject' | 'body'> & { s: L; b: L }, ops: Go[], every = 0.15): Letter => {
    const { s, b, ...q } = p, t0 = now - ago * DAY, on = (xs: Attach[] | undefined, ts: number) => xs?.map((f) => ({ ...f, ts }))
    return ops.reduce((x, [op, party, input, rank], i) => {
      const at = t0 + (i + 1) * every * DAY, r = step(regs, x, op, { party, id: rank === 'staff' ? (input?.to ?? 'staff') : null, boss: rank !== 'staff', desk: true }, at, { ...input, ...(input?.files ? { files: on(input.files, at) } : {}), ...(rank === 'staff' ? { to: undefined } : {}) })
      if (isStop(r)) throw new Error(`${id} ${op}: ${r.msg.en}`)
      regs = r.regs; return r.x
    }, newLetter(id, { ...q, ...(q.files ? { files: on(q.files, t0) } : {}), subject: s, body: b }, t0))
  }
  const ok = (party: string): Go => ['approve', party]
  /** Referred inside the unit to the person whose work it is. */
  const give = (party: string, to: string, text: string, days: number): Go => ['assign', party, { to, text, days, name: nameOfPerson(to) }]
  // In order of date, so each register runs forward.
  const all = [
    mk('m0', 45, { from: 'dirA', to: 'curative', urgent: false, fac: 'mal', s: l('صيانة أجهزة الغسيل الكلوي بمستشفى الأمل التوضيحي', 'Dialysis machine maintenance at Al-Amal Sample Hospital'), b: l('برجاء الموافقة على خطة الصيانة السنوية.', 'Please approve the yearly maintenance plan.') }, [ok('dirA'), ['receive', 'curative'], ['reply', 'curative', { text: 'تمت الموافقة على الخطة' }], ['close', 'dirA']]),
    mk('m6', 9, { from: 'minister', to: 'dirA', urgent: true, s: l('زمن انتظار نتائج المعامل بمستشفيات المحافظة', 'Waiting time for laboratory results in the governorate'), b: l('ارتفع متوسط الانتظار عن المستهدف. برجاء إعداد خطة بمواعيد محددة.', 'The average wait is above target. Please prepare a plan with dates.'), files: [file('ملخص-المؤشر.pdf', 320, l('مكتب الوزير', 'Minister’s office'))] }, [ok('minister'), ['receive', 'dirA'], ['assign', 'dirA', { to: 'disA1', text: 'موقف مستشفيات الإدارة خلال يومين', days: 4 }], ['receive', 'disA1'], ['assign', 'disA1', { to: H, text: 'اكتب السبب وما يلزم للإصلاح', days: 3 }], ['receive', H], ['assign', H, { to: 'chemist@f:mal', text: 'برجاء إعداد بيان بالأجهزة المتوقفة', days: 2, name: nameOfPerson('chemist@f:mal') }]]),
    mk('m3', 5, { from: 'dirA', to: 'dirB', urgent: false, s: l('الاستفادة من تجربة أجهزة الأسرة', 'Learning from the family device trial'), b: l('نرغب في الاطلاع على نتائج التجربة لديكم.', 'We would like to see the results of your trial.') }, [ok('dirA'), ['receive', 'dirB'], ['reply', 'dirB', { text: 'مرفق ملخص النتائج', files: [file('ملخص-التجربة.pdf', 210, org('dirB').name)] }]]),
    mk('m7', 4, { from: H, to: 'disA1', urgent: false, fac: 'mal', s: l('طلب صيانة جهاز التحاليل', 'Repair of the laboratory analyser'), b: l('الجهاز متوقف منذ أسبوع. نرجو سرعة إصلاحه أو توفير بديل.', 'The device has been down for a week. Please repair it or send another.'), files: [file('تقرير-فني.pdf', 180, nameOfPerson('engineer@f:mal'))], by: 'engineer@f:mal' }, [ok(H), ['receive', 'disA1']]),
    mk('m15', 4, { from: 'n12', to: 'minister', urgent: false, s: l('التقرير ربع السنوي لسلامة المرضى', 'Quarterly patient safety report'), b: l('مرفق المؤشرات وخطة خفض العدوى.', 'The indicators and the plan to reduce infections are attached.'), files: [file('سلامة-المرضى.pdf', 280, org('n12').name)] }, [ok('n12'), ['receive', 'minister'], give('minister', 'assistant@top', 'برجاء متابعة تنفيذ الخطة', 3)]),
    mk('m17', 4, { from: 'n29', to: 'minister', urgent: false, s: l('مشروع قرار تنظيم حجز أسرّة الرعاية المركزة', 'Draft decision on booking intensive care beds'), b: l('مرفق مشروع القرار بعد المراجعة القانونية.', 'The draft decision is attached after legal review.'), files: [file('مشروع-القرار.pdf', 150, org('n29').name)] }, [ok('n29'), ['receive', 'minister'], give('minister', 'advisor@top', 'برجاء إبداء الرأي الفني', 3)]),
    mk('m21', 4, { from: 'minister', to: 'n36', urgent: false, s: l('مذكرة تفاهم لتدريب أطباء الطوارئ', 'Memorandum on training emergency doctors'), b: l('برجاء مراجعة الالتزامات المتبادلة وعرض الصيغة النهائية.', 'Please review the mutual commitments and present the final text.'), files: [file('مذكرة-التفاهم.pdf', 190, org('minister').name)] }, [ok('minister'), ['receive', 'n36']]),
    mk('m30', 4, { from: 'dirA', to: 'f:mal', urgent: false, s: l('قائمة التحقق للولادة الآمنة', 'Safe childbirth checklist'), b: l('برجاء تأكيد استخدام القائمة في كل ولادة.', 'Please confirm that the list is used at every birth.') }, [ok('dirA'), ['receive', 'f:mal'], give('f:mal', 'ward@f:mal/obgyn', 'برجاء مراجعة التطبيق مع الفريق', 3)]),
    mk('m1', 3, { from: 'primary', to: 'dirA', urgent: false, s: l('موقف تغطية القرى بالزيارات المنزلية', 'Home visit coverage of villages'), b: l('برجاء موافاتنا ببيان القرى التي لم تُزر منذ 30 يومًا.', 'Please send the list of villages not visited for 30 days.') }, [ok('primary'), ['receive', 'dirA']]),
    mk('m8', 3, { from: 'audit', to: 'n101', urgent: false, s: l('مستندات عملية توريد توضيحية', 'Papers of a sample supply contract'), b: l('برجاء إرسال محضر الفحص والاستلام.', 'Please send the inspection and receipt minutes.') }, [ok('audit')]),
    mk('m14', 3, { from: 'preventive', to: 'minister', urgent: false, s: l('مقترح تحديث جدول التطعيمات', 'Proposed update of the vaccination schedule'), b: l('نعرض البدائل وتكلفة كل بديل للموافقة.', 'We present the options and the cost of each for approval.'), files: [file('بدائل-الجدول.pdf', 310, org('preventive').name)] }, [ok('preventive'), ['receive', 'minister'], give('minister', 'vice@top', 'برجاء دراسة البدائل وإبداء الرأي', 3)]),
    mk('m16', 3, { from: 'uhia', to: 'minister', urgent: false, s: l('مقترح جدولة مستحقات المستشفيات', 'Proposed schedule for amounts due to hospitals'), b: l('نقترح السداد على أربع دفعات خلال العام.', 'We propose four payments over the year.') }, [ok('uhia'), ['receive', 'minister'], give('minister', 'aide@top', 'برجاء إعداد مذكرة عرض', 3)]),
    mk('m18', 3, { from: 'n25', to: 'n5', urgent: false, s: l('مشروع موازنة العام المالي الجديد', 'Draft budget for the new financial year'), b: l('مرفق المشروع بعد مناقشة القطاعات.', 'The draft is attached after discussion with the sectors.'), files: [file('مشروع-الموازنة.xlsx', 410, org('n25').name)] }, [ok('n25'), ['receive', 'n5']]),
    mk('m27', 3, { from: 'disA1', to: 'f:mal', urgent: false, s: l('الالتزام بمراجعة الفتح الطارئ للملفات', 'Reviewing emergency record openings'), b: l('برجاء بيان عدد الحالات ونتيجة مراجعتها.', 'Please state the number of cases and the outcome.') }, [ok('disA1'), ['receive', 'f:mal'], give('f:mal', 'privacy@f:mal', 'برجاء إعداد البيان دون أسماء', 3)]),
    mk('m31', 3, { from: 'dirA', to: 'f:mal', urgent: false, s: l('زمن الانتظار بالطوارئ حسب درجة الخطورة', 'Emergency waiting time by urgency'), b: l('برجاء بيان أسباب التأخر في الحالات العاجلة.', 'Please state why urgent cases wait.') }, [ok('dirA'), ['receive', 'f:mal'], give('f:mal', 'doctor@f:mal/er', 'برجاء مراجعة حالات الأسبوع', 3)]),
    mk('m32', 3, { from: 'dirA', to: 'f:mal', urgent: false, s: l('قائمة انتظار عمليات المرارة', 'Waiting list for gallbladder surgery'), b: l('برجاء ترتيب القائمة حسب الأولوية الطبية.', 'Please order the list by medical priority.') }, [ok('dirA'), ['receive', 'f:mal'], give('f:mal', 'consult@f:mal', 'برجاء مراجعة الترتيب والمواعيد', 3)]),
    mk('m33', 3, { from: 'dirA', to: 'f:mal', urgent: false, s: l('تدريب التمريض على مؤشر الإنذار المبكر', 'Training nurses on the early warning score'), b: l('برجاء ترشيح ممرضة من كل قسم للتدريب.', 'Please name one nurse from each ward.') }, [ok('dirA'), ['receive', 'f:mal'], give('f:mal', 'nurse@f:mal/obgyn', 'رُشحتِ للتدريب. برجاء تأكيد الموعد المناسب', 3)]),
    mk('m5', 2, { from: 'dirA', to: 'curative', urgent: false, fac: 'mal', s: l('احتياج مستشفى الأمل التوضيحي من أطباء التخدير', 'Anaesthetists needed at Al-Amal Sample Hospital'), b: l('برجاء دراسة سد العجز في أطباء التخدير.', 'Please look at covering the shortage of anaesthetists.'), files: [file('حصر-العجز.xlsx', 64, nameOfPerson('gspec@gov:dma'))] }, [ok('dirA'), ['receive', 'curative']]),
    mk('m9', 2, { from: 'disA1', to: U, urgent: false, s: l('تقرير الزيارات المنزلية الشهري', 'Monthly home visit report'), b: l('برجاء رفع التقرير، مع أسباب الزيارات التي لم تتم.', 'Please send the report, with reasons for missed visits.') }, [ok('disA1'), ['receive', U], ['assign', U, { to: 'visitor@f:tun', text: 'برجاء إعداد التقرير', days: 3, name: nameOfPerson('visitor@f:tun') }]]),
    mk('m13', 2, { from: 'n5', to: 'minister', urgent: false, s: l('موقف الصرف من الموازنة في النصف الأول', 'Budget spending in the first half'), b: l('مرفق نسب الصرف لكل قطاع. نعرض مقترح إعادة توزيع الوفر.', 'Spending by sector is attached. We propose how to redistribute the savings.'), files: [file('موقف-الصرف.xlsx', 120, org('n5').name)] }, [ok('n5'), ['receive', 'minister']]),
    mk('m19', 2, { from: 'curative', to: 'n13', urgent: false, s: l('توزيع أجهزة القسطرة القلبية', 'Placement of cardiac catheter machines'), b: l('برجاء إعداد مقترح التوزيع حسب عدد المرضى والمسافة.', 'Please propose the placement by patient numbers and distance.') }, [ok('curative'), ['receive', 'n13']]),
    mk('m20', 2, { from: 'dirA', to: 'n57', urgent: false, s: l('حالات تنتظر العرض على اللجنة الطبية', 'Cases waiting for the medical committee'), b: l('برجاء تحديد أقرب جلسة. الملفات مكتملة على المنصة.', 'Please set the nearest session. The files are complete on the platform.') }, [ok('dirA'), ['receive', 'n57']]),
    mk('m22', 2, { from: 'dirA', to: 'n109', urgent: false, s: l('مستحقات أطباء نُقلوا بين مديريتين', 'Entitlements of doctors who moved directorates'), b: l('برجاء تحديد الجهة التي تصرف بدل الانتقال.', 'Please state which body pays the travel allowance.') }, [ok('dirA'), ['receive', 'n109'], give('n109', 'spec@n109', 'برجاء دراسة الحالة وإعداد الرد', 3)]),
    mk('m23', 2, { from: 'dirA', to: 'n112', urgent: false, s: l('اعتماد قائمة طعام مرضى الكلى', 'Approval of the kidney patients’ menu'), b: l('مرفق القائمة المقترحة لمستشفيات المحافظة.', 'The proposed menu for the governorate’s hospitals is attached.'), files: [file('قائمة-الطعام.pdf', 90, org('dirA').name)] }, [ok('dirA'), ['receive', 'n112']]),
    mk('m24', 2, { from: 'f:mal', to: 'uhia', urgent: false, s: l('اعتراض على إعادة مطالبة', 'Objection to a returned claim'), b: l('أرفقنا التشخيص وسبب الطلب. نرجو إعادة النظر.', 'We attached the diagnosis and the reason. Please look again.') }, [ok('f:mal'), ['receive', 'uhia'], give('uhia', 'reviewer@b:uhia', 'برجاء مراجعة المطالبة والرد', 3)]),
    mk('m25', 2, { from: 'n101', to: 'audit', urgent: false, s: l('الرد على ملاحظة تعدد عروض الأسعار', 'Answer to the finding on quotations'), b: l('مرفق سجل العروض والإجراء التصحيحي.', 'The quotation register and the corrective action are attached.'), files: [file('سجل-العروض.pdf', 130, org('n101').name)] }, [ok('n101'), ['receive', 'audit'], give('audit', 'auditor@n28', 'برجاء التحقق من تنفيذ الإجراء', 3)]),
    mk('m26', 2, { from: 'n27', to: 'n107', urgent: false, s: l('مقترح إنشاء وحدة لمتابعة التدريب', 'Proposed training follow-up unit'), b: l('مرفق الاختصاصات والوظائف المطلوبة.', 'The duties and the posts needed are attached.') }, [ok('n27'), ['receive', 'n107'], give('n107', 'structure@n107', 'برجاء مراجعة عدم تكرار الاختصاص', 3)]),
    mk('m28', 2, { from: 'disA1', to: 'f:tun', urgent: false, s: l('احتياجات عيادة الأسنان من المستلزمات', 'Supplies needed by the dental clinic'), b: l('برجاء بيان الحشوات وأدوات التعقيم المطلوبة للربع القادم.', 'Please list the fillings and sterilising tools for next quarter.') }, [ok('disA1'), ['receive', 'f:tun'], give('f:tun', 'dentist@f:tun', 'برجاء إعداد البيان حسب عدد الحالات', 3)]),
    mk('m29', 2, { from: 'disA1', to: 'f:tun', urgent: false, s: l('متابعة مرضى الضغط والسكر المتغيبين', 'Follow-up of patients who missed visits'), b: l('برجاء بيان من لم يحضر وخطة التواصل معه.', 'Please list missed visits and the plan to reach them.') }, [ok('disA1'), ['receive', 'f:tun'], give('f:tun', 'famdoc@f:tun', 'برجاء مراجعة القائمة واقتراح المواعيد', 3)]),
    mk('m34', 2, { from: 'dirA', to: 'f:mal', urgent: false, s: l('رصيد أدوية الطوارئ', 'Emergency medicine stock'), b: l('برجاء بيان الأصناف التي تقل عن رصيد شهر.', 'Please list items below one month of stock.') }, [ok('dirA'), ['receive', 'f:mal'], give('f:mal', 'pharm@f:mal', 'برجاء إعداد البيان من رصيد الصيدلية', 3)]),
    mk('m35', 2, { from: 'dirA', to: 'f:min', urgent: false, s: l('موعد معايرة جهاز الأشعة', 'Date to calibrate the X-ray machine'), b: l('برجاء إرسال شهادة المعايرة الأخيرة وموعد القادمة.', 'Please send the last certificate and the next date.') }, [ok('dirA'), ['receive', 'f:min'], give('f:min', 'radtech@f:min', 'برجاء تجهيز الشهادة وتحديد الموعد', 3)]),
    mk('m36', 2, { from: 'uhia', to: 'f:mal', urgent: false, s: l('مطالبات عادت للتصحيح', 'Claims returned for correction'), b: l('برجاء استكمال التشخيص وسبب الطلب قبل انتهاء المهلة.', 'Please complete the diagnosis and the reason before the deadline.') }, [ok('uhia'), ['receive', 'f:mal'], give('f:mal', 'accounts@f:mal', 'برجاء التصحيح وإعادة الإرسال', 3)]),
    mk('m37', 2, { from: 'disA1', to: 'f:mal', urgent: false, s: l('زمن انتظار المرضى عند الاستقبال', 'Waiting time at reception'), b: l('برجاء بيان ساعات الزحام وعدد العاملين في كل نوبة.', 'Please state the busy hours and staff per shift.') }, [ok('disA1'), ['receive', 'f:mal'], give('f:mal', 'desk@f:mal', 'برجاء إعداد البيان من سجل الوصول', 3)]),
    mk('m38', 2, { from: 'primary', to: 'dirA', urgent: false, s: l('ترشيح العاملين لتدريب طب الأسرة', 'Names for family medicine training'), b: l('برجاء إرسال الترشيحات قبل نهاية الأسبوع.', 'Please send the names before the end of the week.') }, [ok('primary'), ['receive', 'dirA'], give('dirA', 'gspec@gov:dma', 'برجاء تجهيز خطاب الترشيحات', 3)]),
    mk('m39', 2, { from: 'dirA', to: 'disA1', urgent: false, s: l('البيان الشهري للخدمات', 'Monthly service return'), b: l('برجاء مراجعة الأرقام قبل رفعها.', 'Please check the figures before sending them.') }, [ok('dirA'), ['receive', 'disA1'], give('disA1', 'stat@ds:a1', 'برجاء مطابقة البيان مع تقارير الوحدات', 3)]),
    mk('m40', 2, { from: 'n101', to: 'n100', urgent: false, s: l('توفر بند لشراء أجهزة قياس الضغط', 'Budget line for blood pressure monitors'), b: l('برجاء تأكيد الرصيد قبل طرح العملية.', 'Please confirm the balance before the tender.') }, [ok('n101'), ['receive', 'n100'], give('n100', 'spec@n100', 'برجاء مراجعة رصيد البند', 3)]),
    mk('m2', 1, { from: 'uhia', to: 'disA1', urgent: true, s: l('قراءات خارج نطاق القرية', 'Readings taken outside the village'), b: l('برجاء توضيح أسباب تسجيل قراءتين على بعد 6 كم.', 'Please explain two readings recorded 6 km away.') }, [ok('uhia')]),
    mk('m10', 1, { from: 'n100', to: 'n37', urgent: false, s: l('طلب مناقلة بين بندين', 'Request to move funds between two items'), b: l('الرصيد لا يكفي حتى نهاية العام. مرفق المقترح.', 'The balance will not last to the end of the year. The proposal is attached.'), files: [file('مقترح-المناقلة.xlsx', 48, nameOfPerson('spec@n100'))], by: 'spec@n100' }, []),
    mk('m12', 1, { from: 'curative', to: 'minister', urgent: false, s: l('اعتماد خطة زيادة أسرّة الرعاية المركزة', 'Approval of the plan to add intensive care beds'), b: l('تضيف الخطة 40 سريرًا في محافظتين توضيحيتين. مرفق التكلفة والجدول الزمني.', 'The plan adds 40 beds in two sample governorates. Cost and timetable are attached.'), files: [file('خطة-الأسرّة.pdf', 540, org('curative').name)] }, [ok('curative')]),
    mk('m11', 0.5, { from: U, to: 'disA1', urgent: false, s: l('طلب جهاز رسم قلب للوحدة', 'ECG device for the unit'), b: l('نحوّل مرضى ألم الصدر إلى المستشفى دون رسم قلب.', 'Chest pain patients are referred without an ECG.'), by: 'famdoc@f:tun' }, []),
    mk('m4', 0, { from: 'digital', to: 'curative', urgent: false, s: l('احتياجات التدريب على المنصة', 'Training needs for the platform'), b: l('برجاء موافاتنا بأعداد العاملين المطلوب تدريبهم في كل مديرية.', 'Please send the number of staff to train in each directorate.'), by: 'spec@n24' }, []),
  ]
  const circ = (id: string, from: string, scope: string[], ago: number, subject: L, body: L, open: string[], p: Partial<Circ> = {}): Circ => {
    const ts = now - ago * DAY, [n, r] = take(regs, partyOf(parse(from).place), 'c', ts); regs = r
    return { id, no: n, from, subject, body, scope, ts, start: ts, end: null, due: ts + ACK_DAYS * DAY, impl: false, files: [], st: 'live', open, undone: [], at: {}, rec: { by: from, at: ts, upd: ts, v: 1, unit: parse(from).place }, ...p }
  }
  const circs = [
    circ('c1', 'minister@top', ['top'], 9, l('الالتزام بمواعيد الرد على المخاطبات', 'Keeping to reply dates'), l('يُرد على كل خطاب في موعده. ما يتأخر يظهر لدى المستوى الأعلى.', 'Every letter is answered on time. Late ones appear to the level above.'), ['dhead@ds:a2']),
    circ('c2', 'head@n2', ['n2'], 4, l('خطوات الإبلاغ عن الأمراض المعدية', 'Steps for reporting infectious diseases'), l('يُسجل الاشتباه في ملف المريض فور الكشف.', 'Suspected cases are recorded at the examination.'), []),
    circ('c3', 'under@gov:dma', ['gov:dma'], 2, l('مراجعة أرصدة أدوية الطوارئ', 'Review of emergency medicine stock'), l('تراجع كل منشأة رصيدها وترفع النواقص قبل نهاية الأسبوع.', 'Each facility checks its stock and reports shortages by the weekend.'), ['dhead@ds:a2', 'hhead@f:mal', 'uhead@f:tun'], { impl: true, undone: ['dhead@ds:a1', 'dhead@ds:a2', 'hhead@f:mal', 'uhead@f:tun'] }),
    circ('c4', 'hhead@f:mal', ['f:mal'], 1, l('مواعيد نوبات الأسبوع القادم', 'Next week’s shifts'), l('الجدول مرفق. طلبات التبديل عن طريق مشرف القسم.', 'The table is attached. Ask the ward supervisor to swap a shift.'), ['matron@f:mal', 'ward@f:mal/obgyn', 'pharm@f:mal'], { files: [file('جدول-النوبات.xlsx', 46, nameOfPerson('hhead@f:mal'))] }),
  ]
  return { letters: all.reverse(), circs: circs.reverse(), regs }
}

