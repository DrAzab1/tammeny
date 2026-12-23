import { RULES } from './config'
import { DAY } from './kit'
import { isStop, type Stop } from './controls'
import { dep, sectorName } from './org'
import { boxNo, levelName, placeName, unitAbove } from './people'
import { l, type L } from './rules'

// Every unit is a party with its own box and its own registers. A few parties keep a short name used across the platform.
interface Party { name: L; kind: L; parent: string | null }
export const ORGS: Record<string, Party> = {
  minister: { name: dep(6), kind: l('ديوان', 'HQ'), parent: null },
  primary: { name: sectorName(3), kind: l('قطاع', 'Sector'), parent: 'minister' },
  curative: { name: sectorName(1), kind: l('قطاع', 'Sector'), parent: 'minister' },
  audit: { name: dep(28), kind: l('إدارة', 'Department'), parent: 'minister' },
  uhia: { name: l('هيئة التأمين الصحي الشامل', 'Universal Health Insurance Authority'), kind: l('هيئة مستقلة', 'Separate authority'), parent: null },
  digital: { name: dep(24), kind: l('إدارة', 'Department'), parent: 'minister' },
  dirA: { name: l('مديرية المحافظة التوضيحية', 'Sample directorate'), kind: l('مديرية', 'Directorate'), parent: 'minister' },
  dirB: { name: l('مديرية المحافظة التوضيحية الثانية', 'Second sample directorate'), kind: l('مديرية', 'Directorate'), parent: 'minister' },
  disA1: { name: l('إدارة صحية توضيحية', 'Sample health district'), kind: l('إدارة صحية', 'District'), parent: 'dirA' },
  disA2: { name: l('إدارة صحية توضيحية ثانية', 'Second sample health district'), kind: l('إدارة صحية', 'District'), parent: 'dirA' },
}
for (const [id, ar, en, parent] of [
  ['smc', dep(9).ar, dep(9).en, 'minister'], ['mental', dep(10).ar, dep(10).en, 'minister'], ['preventive', sectorName(2).ar, sectorName(2).en, 'minister'], ['univ', 'المجلس الأعلى للجامعات', 'Supreme Council of Universities', null],
  ['hio', 'الهيئة العامة للتأمين الصحي', 'Health Insurance Organisation', null], ['gothi', 'الهيئة العامة للمستشفيات والمعاهد التعليمية', 'Teaching hospitals and institutes organisation', null],
  ['cco', 'المؤسسة العلاجية', 'Curative care organisation', null], ['eha', 'هيئة الرعاية الصحية', 'Healthcare Authority', null],
] as [string, string, string, string | null][]) ORGS[id] = { name: l(ar, en), kind: id === 'preventive' ? l('قطاع', 'Sector') : parent ? l('أمانة', 'Secretariat') : l('هيئة', 'Authority'), parent }
/** A body approved as master data becomes a party that letters can go to. */
export function registerOrg(id: string, name: L): void { ORGS[id] ??= { name, kind: l('جهة تبعية', 'Body'), parent: null } }

const PLACE: Record<string, string> = { minister: 'top', primary: 'n3', curative: 'n1', preventive: 'n2', audit: 'n28', digital: 'n24', smc: 'n9', mental: 'n10', dirA: 'gov:dma', dirB: 'gov:dmb', disA1: 'ds:a1', disA2: 'ds:a2', ...Object.fromEntries(['uhia', 'univ', 'hio', 'gothi', 'cco', 'eha'].map((b) => [b, `b:${b}`])) }
const SHORT: Record<string, string> = { n6: 'minister', ...Object.fromEntries(Object.entries(PLACE).map(([k, v]) => [v, k])) }
/** The party a unit writes as, and the unit behind a party. */
export const partyOf = (place: string) => SHORT[place] ?? place
export const placeOfParty = (id: string): string | null => PLACE[id] ?? (id in ORGS ? null : id)
export function org(id: string): Party {
  if (ORGS[id]) return ORGS[id]
  const up = unitAbove(id)
  return { name: placeName(id), kind: levelName(id), parent: up ? partyOf(up) : null }
}
export const chain = (id: string): string[] => { const p = org(id).parent; return p ? [p, ...chain(p)] : [] }

export type LetterStatus = 'draft' | 'approval' | 'returned' | 'sent' | 'received' | 'assigned' | 'answer' | 'asked' | 'replied' | 'closed' | 'cancelled'
export type Rank = 'staff' | 'manager'
export type LetterOp = 'approve' | 'return' | 'resubmit' | 'receive' | 'assign' | 'reply' | 'okReply' | 'backReply' | 'ask' | 'supply' | 'close' | 'reopen' | 'cancel' | 'archive'
/** A file stays on the device. The letter keeps only what describes it. */
export interface Attach { id: string; name: string; size: number; type: string; by: L; ts: number; pt?: boolean }
export interface Item { kind: 'refer' | 'reply' | 'ask' | 'supply' | 'more'; ts: number; from: string; to: string; who?: string; text: string; no?: string; inNo?: string; files?: Attach[] }
/** Where a letter is now: the unit, and the employee once it is referred to one. The last entry is the current one. */
export interface Hold { party: string; who?: string; since: number; due: number | null; back?: LetterStatus }
/** Kept for every record, so that a server can take over later. */
export interface Rec { by: string; at: number; upd: number; v: number; unit: string }
export interface Letter {
  id: string; no: string | null; from: string; to: string; cc: string[]; subject: L; body: L
  urgent: boolean; conf?: boolean; need: boolean; status: LetterStatus; due: number | null; escalated: boolean; reply?: string; link?: string; fac?: string; about?: { k: 'tx' | 'dir' | 'act'; id: string }; fix?: string
  files: Attach[]; hold: Hold[]; ins: { party: string; no: string; ts: number }[]; items: Item[]; pend?: { text: string; files: Attach[]; by: string }; arch: string[]; why?: string
  trail: { ts: number; who: L; what: L }[]; rec: Rec
}

// ---- Registers: one yearly series for each unit, outgoing, incoming and circulars apart. Numbers only go up. ----
export type Regs = Record<string, number>
export type Book = 'o' | 'i' | 'c'
const seed = (x: string) => { let h = 11; for (const c of x) h = (h * 33 + c.charCodeAt(0)) % 9973; return 40 + (h % 700) }
export const bookKey = (party: string, year: number, k: Book) => { const p = placeOfParty(party); return `${p ? boxNo(p) : party}/${year}/${k}` }
export const startOf = (key: string) => seed(key)
export function take(regs: Regs, party: string, k: Book, now: number): [string, Regs] {
  const year = new Date(now).getFullYear(), key = bookKey(party, year, k), n = (regs[key] ?? startOf(key)) + 1
  return [`${key.slice(0, -2)}/${String(n).padStart(4, '0')}`, { ...regs, [key]: n }]
}

/** Everyone between the two parties in the reporting line gets a copy, so nobody is bypassed.
 *  The Minister's office is copied only on letters to or from a unit directly under it: daily work stays at its own level. */
export function ccFor(from: string, to: string): string[] {
  const a = [from, ...chain(from)], b = [to, ...chain(to)]
  const common = a.find((x) => b.includes(x)), upTo = (xs: string[]) => (common ? xs.slice(0, xs.indexOf(common)) : xs)
  const near = [from, to].some((x) => chain(x)[0] === 'minister')
  return [...upTo(a), ...upTo(b)].filter((x) => x !== from && x !== to && (x !== 'minister' || near))
}
/** Levels left out when a letter jumps up or down its own reporting line. */
export const skipped = (from: string, to: string): string[] => (chain(from).includes(to) || chain(to).includes(from) ? ccFor(from, to) : [])

// ---- Who acts ----
/** The unit a person acts for, and whether they sign for it. `desk` is set for whoever keeps the unit's mail. */
export interface Actor { party: string; id: string | null; boss: boolean; desk: boolean }
export const heldBy = (x: Letter): Hold => x.hold.at(-1) ?? { party: x.to, since: x.trail.at(-1)?.ts ?? 0, due: x.due }
const live: LetterStatus[] = ['sent', 'received', 'assigned', 'answer', 'asked']
export const isOpen = (x: Letter) => live.includes(x.status)
export const isLate = (x: Letter, now: number) => isOpen(x) && x.need && x.due !== null && now > x.due

/** Drafts stay with the sender. Nobody else sees a letter before it is approved. */
export const canSee = (x: Letter, party: string) => party === x.from || (x.no !== null && (party === x.to || x.cc.includes(party) || x.hold.some((h) => h.party === party) || (x.escalated && org(x.to).parent === party)))
/** Inside a unit: the head sees all, the mail desk sees what is not confidential, and an employee sees their own part. */
export function reads(x: Letter, w: Actor): boolean {
  if (!canSee(x, w.party)) return false
  if (!w.id) return true
  const own = x.rec.by === w.id || x.hold.some((h) => h.who === w.id)
  return own || (x.status !== 'draft' && (w.boss || (w.desk && !x.conf)))
}
/** What this person may do with this letter now. The reducer refuses anything else. */
export function letterOps(x: Letter, w: Actor): LetterOp[] {
  const h = heldBy(x), out: LetterOp[] = [], add = (...o: LetterOp[]) => { out.push(...o) }
  if (w.party === x.from) {
    if (x.status === 'draft') add(...(w.boss ? ['approve'] as LetterOp[] : ['resubmit'] as LetterOp[]), 'cancel')
    if (x.status === 'approval' && w.boss) add('approve', 'return')
    if (x.status === 'returned') add('resubmit', 'cancel')
    if (x.status === 'asked' && x.hold.length < 2) add('supply')
    if (x.status === 'replied' && w.boss) add('close', 'reopen')
    if (w.boss && ['sent', 'received'].includes(x.status) && !x.items.length) add('cancel')
  }
  if (w.party === h.party && isOpen(x)) {
    if (x.status === 'sent' && (w.boss || w.desk)) add('receive')
    if (x.status === 'received') { if (w.boss) add('reply', 'assign', 'ask'); if (!x.need && (w.boss || w.desk)) add('close') }
    if (x.status === 'assigned' && (w.boss || w.desk || h.who === w.id)) add('reply', ...(w.boss ? ['assign', 'ask'] as LetterOp[] : []))
    if (x.status === 'answer' && w.boss) add('okReply', 'backReply')
  }
  if (['closed', 'cancelled'].includes(x.status) && (w.boss || w.desk) && !x.arch.includes(w.party)) add('archive')
  return [...new Set(out)]
}

const SAID: Record<LetterOp, L> = {
  approve: l('اعتماد وإرسال', 'Approved and sent'), return: l('إرجاع للتعديل', 'Returned for changes'), resubmit: l('تقديم للاعتماد', 'Sent for approval'),
  receive: l('استلام وتسجيل في الوارد', 'Received and registered'), assign: l('إحالة', 'Referred'), reply: l('رد', 'Replied'), okReply: l('اعتماد الرد وإرساله', 'Reply approved and sent'), backReply: l('إرجاع الرد للتعديل', 'Reply returned for changes'),
  ask: l('طلب استكمال', 'Completion requested'), supply: l('استكمال', 'Completed'), close: l('إغلاق', 'Closed'), reopen: l('الرد غير كافٍ، إعادة فتح', 'Answer not enough, reopened'), cancel: l('إلغاء مع بقاء الرقم', 'Cancelled, number kept'), archive: l('حفظ في الأرشيف', 'Archived'),
}
/** These cannot go through without words. */
export const WORDS: LetterOp[] = ['reply', 'return', 'backReply', 'ask', 'supply', 'cancel']
const dueFrom = (x: Letter, now: number) => (x.need ? now + RULES.letterDays[x.urgent ? 'urgent' : 'normal'] * DAY : null)
const stop = (control: string, ar: string, en: string): Stop => ({ control, msg: l(ar, en) })

// ---- Attachments ----
export const FILE_TYPES = '.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx'
const KINDS = /\.(pdf|png|jpe?g|webp|docx?|xlsx?)$/i, MB = 1024 * 1024
/** Only a facility that treats people, or the insurer, may receive a patient's file. */
const mayHold = (party: string) => party.startsWith('f:') || party === 'uhia'
export function badFiles(files: Attach[], conf: boolean, to: string): Stop | null {
  if (files.length > 5) return stop('file', 'خمسة مرفقات على الأكثر', 'Five attachments at most')
  if (files.some((f) => !KINDS.test(f.name))) return stop('file', 'المسموح: PDF أو صورة أو Word أو Excel', 'Allowed: PDF, image, Word or Excel')
  if (files.some((f) => f.size > 5 * MB)) return stop('file', 'حجم الملف 5 ميجابايت على الأكثر', 'A file may be 5 MB at most')
  if (files.some((f) => f.pt) && !(conf && mayHold(to))) return stop('file', 'ملف المريض يُرسل في خطاب سري، ولمن يحق له الاطلاع', 'A patient file needs a confidential letter to someone allowed to see it')
  return null
}

export interface NewLetter { from: string; to: string; subject: L; body: L; urgent: boolean; conf?: boolean; need?: boolean; link?: string; fac?: string; about?: Letter['about']; fix?: string; files?: Attach[]; by?: string }
export function newLetter(id: string, p: NewLetter, now: number, draft = false): Letter {
  const { by, ...x } = p
  return { need: true, files: [], ...x, id, no: null, cc: ccFor(p.from, p.to), status: draft ? 'draft' : 'approval', due: null, escalated: false, hold: [], ins: [], items: [], arch: [], rec: { by: by ?? 'system', at: now, upd: now, v: 1, unit: p.from }, trail: [{ ts: now, who: org(p.from).name, what: draft ? l('إنشاء مسودة', 'Draft written') : l('إنشاء وطلب اعتماد', 'Written and sent for approval') }] }
}
export interface OpInput { text?: string; to?: string; files?: Attach[]; days?: number; name?: L }
/** One step on one letter. It gives back the letter and the registers, or the reason for refusing. */
export function step(regs: Regs, x: Letter, op: LetterOp, w: Actor, now: number, p: OpInput = {}): { x: Letter; regs: Regs } | Stop {
  const text = p.text?.trim() ?? '', h = heldBy(x), files = p.files ?? []
  if (op === 'close' && x.need && isOpen(x)) return stop('answered', 'لا يُغلق خطاب يحتاج ردًا قبل الرد عليه', 'A letter that needs a reply is not closed before the reply')
  if (!letterOps(x, w).includes(op)) return stop('access', 'هذا الإجراء ليس من صلاحيتك الآن', 'You cannot do this now')
  if (WORDS.includes(op) && !text) return stop('reason', op === 'reply' ? 'اكتب الرد أولًا' : 'اكتب السبب أو المطلوب', op === 'reply' ? 'Write the reply first' : 'Write the reason or what is needed')
  if (files.length) { const bad = badFiles(files, !!x.conf, x.from); if (bad) return bad }
  let r = regs, y: Letter = { ...x }, what = text ? l(`${SAID[op].ar}: ${text}`, `${SAID[op].en}: ${text}`) : SAID[op]
  const num = (party: string, k: Book) => { const [n, next] = take(r, party, k, now); r = next; return n }
  const top = (q: Partial<Hold>): Hold[] => [...y.hold.slice(0, -1), { ...h, ...q }], item = (i: Omit<Item, 'ts' | 'text'>): Item[] => [...y.items, { ts: now, text, ...(files.length ? { files } : {}), ...i }]
  /** The sender registers the reply when it is dealt with. */
  const seen = () => { const n = y.items.map((i) => i.kind).lastIndexOf('reply'); if (n >= 0 && !y.items[n].inNo && y.items[n].to === x.from) { const no = num(x.from, 'i'); y = { ...y, items: y.items.map((i, k) => (k === n ? { ...i, inNo: no } : i)) } } }
  const answer = (said: string, fs: Attach[]) => {
    const no = num(w.party, 'o'), up = x.hold.length > 1 ? x.hold.at(-2)! : null, to = up ? up.party : x.from, it: Item = { kind: 'reply', ts: now, from: w.party, to, text: said, no, ...(fs.length ? { files: fs } : {}) }
    // A unit below answers the unit that referred the letter, which then answers the sender.
    if (up) { const inNo = num(to, 'i'); y = { ...y, pend: undefined, status: 'received', items: [...y.items, { ...it, inNo }], hold: [...x.hold.slice(0, -2), { party: up.party, since: now, due: x.due }] } }
    else y = { ...y, pend: undefined, status: 'replied', reply: said, items: [...y.items, it] }
  }
  switch (op) {
    case 'approve': { const no = x.no ?? num(x.from, 'o'); y = { ...y, no, status: 'sent', due: dueFrom(x, now) }; y.hold = [{ party: x.to, since: now, due: y.due }]; break }
    case 'return': y = { ...y, status: 'returned', why: text }; break
    case 'resubmit': y = { ...y, status: 'approval', why: undefined }; break
    case 'receive': { const no = num(w.party, 'i'); y = { ...y, status: 'received', ins: [...x.ins, { party: w.party, no, ts: now }], hold: top({ since: now }) }; what = l(`${what.ar} · ${no}`, `${what.en} · ${no}`); break }
    case 'assign': {
      const due = p.days ? now + p.days * DAY : x.due, unit = p.to && !p.to.includes('@') ? p.to : null
      if (unit && w.id && !chain(unit).includes(w.party)) return stop('access', 'الإحالة لوحدة تتبعك فقط', 'Refer only to a unit under yours')
      y = unit ? { ...y, status: 'sent', items: item({ kind: 'refer', from: w.party, to: unit }), hold: [...(x.hold.length ? x.hold : [h]), { party: unit, since: now, due }] } : { ...y, status: 'assigned', items: item({ kind: 'refer', from: w.party, to: w.party, who: p.to }), hold: top({ who: p.to, since: now, due }) }
      const name = unit ? org(unit).name : p.name; if (name) what = l(`إحالة إلى ${name.ar}${text ? `: ${text}` : ''}`, `Referred to ${name.en}${text ? `: ${text}` : ''}`)
      break
    }
    case 'reply': if (w.boss || !w.id) answer(text, files); else { y = { ...y, status: 'answer', pend: { text, files, by: w.id } }; what = l('إعداد رد وتقديمه للاعتماد', 'Reply drafted and sent for approval') } break
    case 'okReply': answer(x.pend!.text, x.pend!.files); break
    case 'backReply': y = { ...y, status: 'assigned', why: text }; break
    case 'ask': y = { ...y, status: 'asked', items: item({ kind: 'ask', from: w.party, to: x.from }), hold: top({ back: x.status }) }; break
    case 'supply': y = { ...y, status: h.back ?? 'received', items: item({ kind: 'supply', from: x.from, to: h.party }), hold: top({ back: undefined, since: now, due: dueFrom(x, now) }), due: dueFrom(x, now), escalated: false }; break
    case 'close': seen(); y = { ...y, status: 'closed' }; break
    case 'reopen': seen(); y = { ...y, status: 'assigned', due: dueFrom(x, now), escalated: false, items: item({ kind: 'more', from: x.from, to: x.to }), hold: [{ party: x.to, since: now, due: dueFrom(x, now) }] }; break
    case 'cancel': y = { ...y, status: 'cancelled', why: text, due: null }; break
    case 'archive': y = { ...y, arch: [...x.arch, w.party] }; break
  }
  return { regs: r, x: { ...y, trail: [...x.trail, { ts: now, who: p.name && w.id && !p.to ? p.name : org(w.party).name, what }], rec: { ...x.rec, upd: now, v: x.rec.v + 1 } } }
}
const AS = (party: string): Actor => ({ party, id: null, boss: true, desk: true })
/** Written and signed in one go, by the head of the sending unit. */
export function issue(regs: Regs, id: string, p: NewLetter, now: number): { x: Letter; regs: Regs } {
  const r = step(regs, newLetter(id, p, now), 'approve', AS(p.from), now)
  if (isStop(r)) throw new Error(r.msg.en)
  return r
}
/** Overdue letters climb one level by themselves, once. */
export function escalate(x: Letter, now: number): Letter {
  const up = org(x.to).parent
  if (!isLate(x, now) || x.escalated || !up) return x
  return { ...x, escalated: true, trail: [...x.trail, { ts: now, who: l('النظام', 'System'), what: l(`فات الموعد. تصعيد إلى ${org(up).name.ar}`, `Overdue. Escalated to ${org(up).name.en}`) }] }
}
