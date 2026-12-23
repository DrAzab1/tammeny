import { RULES } from './config'
import { dep, sectorName } from './org'
import { l, type L } from './rules'

// Illustrative structure: names and reporting lines must be checked against the real chart.
export const ORGS: Record<string, { name: L; kind: L; parent: string | null }> = {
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

export type LetterStatus = 'approval' | 'returned' | 'sent' | 'received' | 'assigned' | 'replied' | 'closed'
export type Rank = 'staff' | 'manager'
export type LetterOp = 'approve' | 'return' | 'resubmit' | 'receive' | 'assign' | 'reply' | 'close' | 'reopen'
export interface Letter {
  id: string; no: string | null; from: string; to: string; cc: string[]; subject: L; body: L
  urgent: boolean; status: LetterStatus; due: number | null; escalated: boolean; reply?: string; link?: string; fac?: string
  trail: { ts: number; who: L; what: L }[]
}

const chain = (id: string): string[] => { const p = ORGS[id].parent; return p ? [p, ...chain(p)] : [] }

/** Everyone between the two parties in the reporting line gets a copy, so nobody is bypassed. */
export function ccFor(from: string, to: string): string[] {
  const a = [from, ...chain(from)], b = [to, ...chain(to)]
  const common = a.find((x) => b.includes(x)), upTo = (xs: string[]) => (common ? xs.slice(0, xs.indexOf(common)) : xs)
  return [...upTo(a), ...upTo(b)].filter((x) => x !== from && x !== to)
}

/** What this person may do with this letter now. The reducer refuses anything else. */
export function letterOps(x: Letter, org: string, rank: Rank): LetterOp[] {
  if (org === x.from) {
    if (x.status === 'approval') return rank === 'manager' ? ['approve', 'return'] : []
    if (x.status === 'returned') return ['resubmit']
    if (x.status === 'replied') return ['close', 'reopen']
  }
  if (org === x.to) {
    if (x.status === 'sent') return ['receive']
    if (x.status === 'received') return rank === 'manager' ? ['assign', 'reply'] : []
    if (x.status === 'assigned') return ['reply']
  }
  return []
}
/** Drafts stay with the sender. Nobody else sees a letter before it is approved. */
export const canSee = (x: Letter, org: string) =>
  org === x.from || (!['approval', 'returned'].includes(x.status) && (org === x.to || x.cc.includes(org) || (x.escalated && ORGS[x.to].parent === org)))

export const isOpen = (x: Letter) => ['sent', 'received', 'assigned'].includes(x.status)
export const isLate = (x: Letter, now: number) => isOpen(x) && x.due !== null && now > x.due

const NEXT: Record<LetterOp, LetterStatus> = { approve: 'sent', return: 'returned', resubmit: 'approval', receive: 'received', assign: 'assigned', reply: 'replied', close: 'closed', reopen: 'assigned' }
const SAID: Record<LetterOp, L> = {
  approve: l('اعتماد وإرسال', 'Approved and sent'), return: l('إرجاع للتعديل', 'Returned for changes'), resubmit: l('إعادة تقديم للاعتماد', 'Sent for approval again'),
  receive: l('استلام', 'Received'), assign: l('تكليف موظف بالرد', 'Assigned to staff'), reply: l('رد', 'Replied'), close: l('إغلاق', 'Closed'), reopen: l('الرد غير كافٍ، إعادة فتح', 'Answer not enough, reopened'),
}
const DAY = 86_400_000
const dueFrom = (x: Letter, now: number) => now + RULES.letterDays[x.urgent ? 'urgent' : 'normal'] * DAY

export function newLetter(id: string, p: Pick<Letter, 'from' | 'to' | 'subject' | 'body' | 'urgent' | 'link' | 'fac'>, now: number): Letter {
  return { ...p, id, no: null, cc: ccFor(p.from, p.to), status: 'approval', due: null, escalated: false, trail: [{ ts: now, who: ORGS[p.from].name, what: l('إنشاء وطلب اعتماد', 'Written and sent for approval') }] }
}
export function step(x: Letter, op: LetterOp, org: string, rank: Rank, no: string, now: number, text?: string): Letter | null {
  if (!letterOps(x, org, rank).includes(op)) return null
  if (op === 'reply' && !text?.trim()) return null
  const said = text ? l(`${SAID[op].ar}: ${text}`, `${SAID[op].en}: ${text}`) : SAID[op]
  return {
    ...x, status: NEXT[op], no: op === 'approve' ? (x.no ?? no) : x.no, reply: op === 'reply' ? text : x.reply,
    due: op === 'approve' || op === 'reopen' ? dueFrom(x, now) : x.due, escalated: op === 'reopen' ? false : x.escalated,
    trail: [...x.trail, { ts: now, who: ORGS[org].name, what: said }],
  }
}
/** Overdue letters climb one level by themselves, once. */
export function escalate(x: Letter, now: number): Letter {
  const up = ORGS[x.to].parent
  if (!isLate(x, now) || x.escalated || !up) return x
  return { ...x, escalated: true, trail: [...x.trail, { ts: now, who: l('النظام', 'System'), what: l(`فات الموعد. تصعيد إلى ${ORGS[up].name.ar}`, `Overdue. Escalated to ${ORGS[up].name.en}`) }] }
}

export function seedLetters(now: number): Letter[] {
  const mk = (id: string, from: string, to: string, subject: L, body: L, urgent: boolean, ops: [LetterOp, string, Rank, string?][], ago: number): Letter =>
    ops.reduce((x, [op, org, rank, text], i) => step(x, op, org, rank, `2026/${1180 + Number(id.slice(1))}`, now - ago * DAY + (i + 1) * 3_600_000, text) ?? x,
      newLetter(id, { from, to, subject, body, urgent }, now - ago * DAY))
  return [
    mk('m1', 'primary', 'dirA', l('موقف تغطية القرى بالزيارات المنزلية', 'Home visit coverage of villages'), l('برجاء موافاتنا ببيان القرى التي لم تُزر منذ 30 يومًا.', 'Please send the list of villages not visited for 30 days.'), false, [['approve', 'primary', 'manager'], ['receive', 'dirA', 'staff']], 3),
    mk('m2', 'uhia', 'disA1', l('قراءات خارج نطاق القرية', 'Readings taken outside the village'), l('برجاء توضيح أسباب تسجيل قراءتين على بعد 6 كم.', 'Please explain two readings recorded 6 km away.'), true, [['approve', 'uhia', 'manager']], 1),
    mk('m3', 'dirA', 'dirB', l('الاستفادة من تجربة أجهزة الأسرة', 'Learning from the family device trial'), l('نرغب في الاطلاع على نتائج التجربة لديكم.', 'We would like to see the results of your trial.'), false, [['approve', 'dirA', 'manager'], ['receive', 'dirB', 'staff'], ['reply', 'dirB', 'manager', 'مرفق ملخص النتائج']], 5),
    // Two letters about one hospital: an old one that is closed, and one that is still open.
    { ...mk('m0', 'dirA', 'curative', l('صيانة أجهزة الغسيل الكلوي بمستشفى الأمل التوضيحي', 'Dialysis machine maintenance at Al-Amal Sample Hospital'), l('برجاء الموافقة على خطة الصيانة السنوية.', 'Please approve the yearly maintenance plan.'), false, [['approve', 'dirA', 'manager'], ['receive', 'curative', 'staff'], ['reply', 'curative', 'manager', 'تمت الموافقة على الخطة'], ['close', 'dirA', 'manager']], 45), fac: 'mal' },
    { ...mk('m5', 'dirA', 'curative', l('احتياج مستشفى الأمل التوضيحي من أطباء التخدير', 'Anaesthetists needed at Al-Amal Sample Hospital'), l('برجاء دراسة سد العجز في أطباء التخدير.', 'Please look at covering the shortage of anaesthetists.'), false, [['approve', 'dirA', 'manager'], ['receive', 'curative', 'staff']], 2), fac: 'mal' },
    mk('m4', 'digital', 'curative', l('احتياجات التدريب على المنصة', 'Training needs for the platform'), l('برجاء موافاتنا بأعداد العاملين المطلوب تدريبهم في كل مديرية.', 'Please send the number of staff to train in each directorate.'), false, [], 0),
  ]
}
