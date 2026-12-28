import { capNow, type Cap } from './accounts'
import { did, halt, no, tell } from './kit'
import { leadOf, nameOfPerson, titleOf } from './people'
import { NODES } from './org'
import { SITES } from './profile/sample/history'
import { platform } from './platform'
import { holder } from './flow'
import { measureOf, SHOWN } from './profile/main/measures'
import { answer, keyOf, LAST, linkOf, newQuery, reveals, scopeOf, show, within, type Query } from './report'
import { l, type L } from './rules'
import type { State } from './state'

// Asking, keeping, sending and publishing a figure. The rules are here, so a link or another screen cannot go around them.
export type Every = 'day' | 'week' | 'month'
export interface Saved { id: string; by: string; name: string; q: Query; every?: Every; /** Tell me when the figure passes this. */ limit?: number; to: string[]; sent: number; unread: number; keep?: boolean }
export interface RepTask { id: string; m: string; q: Query; at: string; by: string; to: string; what: string; was: number | null; ts: number; due: number; st: 'open' | 'done' | 'closed'; reply?: string; again?: boolean; now?: number }
export interface Taken { id: string; by: string; key: string; kind: 'csv' | 'xls' | 'pdf'; why: string; ts: number; sum: string }
export interface Official { id: string; name: string; q: Query; by: string; ts: number; ver: number; v: number | null; n: number; k: number; tx: string; old?: { v: number | null; why: string } }
export interface RepState { rep: { asks: { by: string; key: string; link: string; n: number }[]; saved: Saved[]; tasks: RepTask[]; files: Taken[]; official: Official[] } }
export type RepAction = { t: 'rpAsk'; q: Query } | { t: 'rpNames'; q: Query } | { t: 'rpRows'; q: Query } | { t: 'rpSave'; q: Query; name: string } | { t: 'rpSet'; id: string; every?: Every | null; limit?: number | null; to?: string; drop?: boolean; keep?: boolean } | { t: 'rpRead'; id: string } | { t: 'rpTurn'; id: string }
  | { t: 'rpTask'; q: Query; to: string; what: string; /** The task is to complete the records, not to act on the figure. */ fix?: boolean } | { t: 'rpDone'; id: string; reply: string } | { t: 'rpAgain'; id: string } | { t: 'rpFile'; q: Query; kind: Taken['kind']; why: string } | { t: 'rpSend'; q: Query; name: string } | { t: 'rpEdit'; id: string } | { t: 'rpFix'; id: string; why: string }
const T = ['rpAsk', 'rpNames', 'rpRows', 'rpSave', 'rpSet', 'rpRead', 'rpTurn', 'rpTask', 'rpDone', 'rpAgain', 'rpFile', 'rpSend', 'rpEdit', 'rpFix']
export const EVERY: Record<Every, L> = { day: l('كل يوم', 'Every day'), week: l('كل أسبوع', 'Every week'), month: l('كل شهر', 'Every month') }
/** Nobody opened it three times in a row, so its owner is asked whether to stop it. */
export const UNREAD = 3
const DAY = 86_400_000, SITE_IDS = SITES.map((x) => x.id)
export const seedReports = (): RepState => ({ rep: { asks: [], tasks: [], files: [], official: [], saved: [
  { id: 'sv1', by: 'hhead@f:mal', name: 'الانتظار في المستشفى', q: { ...newQuery('10', 'mal'), by: 'month', from: 0 }, every: 'week', to: [], sent: 4, unread: 0 },
  { id: 'sv2', by: 'minister@top', name: 'انضباط السكر', q: { ...newQuery('2'), by: 'place' }, every: 'week', to: [], sent: 5, unread: 3 },
] } })
/** A check number, so a printed page can be compared with the record. */
export const sumOf = (text: string) => { let h = 5381; for (const ch of text) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return h.toString(36).toUpperCase().padStart(7, '0') }
/** Whose job it is to act on a figure at one place. */
export const doers = (at: string, m: string): string[] => at === 'mal' ? [['16', '17', '18', '19', '20', '21', '22'].includes(m) ? 'hpharm@f:mal' : 'meddir@f:mal', 'hhead@f:mal'] : at === 'all' ? [`head@n${NODES.some((n) => n.n === measureOf(m).owner) ? measureOf(m).owner : 36}`] : [leadOf(`${/^d[a-z]/.test(at) && at.length === 3 && !SITE_IDS.includes(at) ? 'gov' : SITE_IDS.includes(at) ? 'f' : 'ds'}:${at}`), ...(at === 'dma' ? ['pcare@gov:dma'] : [])]
export const placed = (o: Official, s: State): 'wait' | 'out' | 'back' => { const x = s.tx.find((y) => y.id === o.tx); return !x || x.status === 'refused' ? 'back' : holder(x) ? 'wait' : 'out' }
/** The figure on another page, read from the same dictionary. */
export const shownAs = (id: string) => (SHOWN[id] ? measureOf(SHOWN[id]) : undefined)
export const mySaved = (s: State, c: Cap) => s.rep.saved.filter((x) => x.by === c.id || x.to.includes(c.id))
export const passes = (s: State, x: Saved) => { const a = answer(s, x.q); return x.limit !== undefined && a.f.v !== null && (a.m.up ? a.f.v < x.limit : a.f.v > x.limit) }

export function reports(s: State, a: { t: string }, now: number): State | null {
  if (!T.includes(a.t)) return null
  const x = a as RepAction, c = capNow(s), me = c?.id ?? 'demo', who = c ? nameOfPerson(c.id) : l('مستخدم', 'A user'), scope = c ? scopeOf(c) : 'all', stop = (k: string, ar: string, en: string) => halt(s, now, who, no(k, ar, en))
  const put = (p: Partial<RepState['rep']>) => ({ rep: { ...s.rep, ...p } }), id = `rp${s.seq}`
  if ('q' in x) {
    if (!within(s, scope, x.q.at)) return stop('access', 'هذا المكان خارج نطاقك', 'This place is outside your scope')
    if (x.t === 'rpNames') return stop('access', 'التقرير يعرض أعدادًا فقط. الأسماء لمن يعالج المريض', 'Reports show totals only. Names are for those who treat the patient')
    if (x.t === 'rpRows') return stop('access', 'لا يمكن تنزيل سجلات الأفراد', 'Records of single people cannot be downloaded')
    const w = answer(s, x.q)
    if (reveals(s, me, x.q, w.f.n)) return stop('access', 'الفرق بين هذا السؤال وسؤالك السابق أقل من 10 أشخاص، فقد يكشف شخصًا', 'It differs from your last question by under 10 people, which could reveal someone')
    if (x.t === 'rpAsk') return { ...s, stop: null, ...put({ asks: [...s.rep.asks.filter((y) => !(y.by === me && y.key === keyOf(x.q))), { by: me, key: keyOf(x.q), link: linkOf(x.q), n: w.f.n }].slice(-200) }) }
    if (x.t === 'rpSave') return !x.name.trim() ? stop('evidence', 'اكتب اسمًا للتقرير', 'Write a name for the report') : tell(did(s, now, who, `حفظ تقرير ${x.name}`, `Saved the report ${x.name}`, put({ saved: [{ id, by: me, name: x.name.trim(), q: x.q, to: [], sent: 0, unread: 0 }, ...s.rep.saved] })), 'green', 'حُفظ التقرير', 'The report is saved')
    if ((w.f.v === null || w.small) && !(x.t === 'rpTask' && x.fix)) return stop('evidence', 'لا رقم يمكن استخدامه في هذا السؤال', 'This question has no figure that can be used')
    if (x.t === 'rpFile') return x.why.trim().length < 5 ? stop('reason', 'اكتب سبب التنزيل', 'Write why you need the file') : did(s, now, who, `نزّل ${w.m.name.ar}: ${x.why}`, `Downloaded ${w.m.name.en}: ${x.why}`, put({ files: [{ id, by: me, key: keyOf(x.q), kind: x.kind, why: x.why.trim(), ts: now, sum: sumOf(`${keyOf(x.q)}|${w.f.n}|${w.f.k}|${w.f.v}`) }, ...s.rep.files] }))
    if (x.t === 'rpTask') {
      if (!c?.lead && c?.kind !== 'aide') return stop('access', 'التكليف يصدره صاحب القرار في المكان', 'Tasks are given by whoever leads the place')
      if (w.grey && !x.fix) return stop('report', `ينقص هذا الرقم ${w.f.gaps}% من سجلاته. أصلح البيانات أولًا`, `${w.f.gaps}% of its records are incomplete. Fix the data first`)
      if (!x.what.trim()) return stop('evidence', 'اكتب المطلوب', 'Write what is needed')
      const t: RepTask = { id, m: x.q.m, q: x.q, at: x.q.at, by: me, to: x.to, what: x.what.trim(), was: w.small ? null : w.f.v, ts: now, due: now + 30 * DAY, st: 'open' }
      const next = did(s, now, who, `كلّف ${titleOf(x.to).ar}: ${t.what}`, `Gave a task to ${titleOf(x.to).en}: ${t.what}`, put({ tasks: [t, ...s.rep.tasks] }))
      return tell(next, 'green', 'أُرسل التكليف، ويُقاس الرقم مرة أخرى بعد شهر', 'The task is sent. The figure is measured again in a month')
    }
    if (x.t === 'rpSend') {
      if (w.grey) return stop('report', 'لا يُنشر رقم ينقصه أكثر من خُمس سجلاته', 'A figure missing over a fifth of its records is not published')
      return file(s, now, me, who, x.q, x.name, 1)
    }
    return null
  }
  if (x.t === 'rpSet') {
    const y = s.rep.saved.find((z) => z.id === x.id)
    if (!y || y.by !== me) return stop('access', 'التقرير لصاحبه فقط', 'Only its owner changes a report')
    if (x.drop) return did(s, now, who, `أوقف تقرير ${y.name}`, `Stopped the report ${y.name}`, put({ saved: s.rep.saved.filter((z) => z.id !== y.id) }))
    return did(s, now, who, `عدّل تقرير ${y.name}`, `Changed the report ${y.name}`, put({ saved: s.rep.saved.map((z) => (z.id !== y.id ? z : { ...z, ...(x.every !== undefined ? { every: x.every ?? undefined } : {}), ...(x.limit !== undefined ? { limit: x.limit ?? undefined } : {}), ...(x.to ? { to: [...new Set([...z.to, x.to])] } : {}), ...(x.keep ? { unread: 0 } : {}) })) }))
  }
  if (x.t === 'rpRead') return { ...s, ...put({ saved: s.rep.saved.map((z) => (z.id === x.id ? { ...z, unread: 0 } : z)) }) }
  if (x.t === 'rpTurn') return { ...s, ...put({ saved: s.rep.saved.map((z) => (z.id === x.id ? { ...z, sent: z.sent + 1, unread: z.unread + 1 } : z)) }) }
  if (x.t === 'rpDone' || x.t === 'rpAgain') {
    const y = s.rep.tasks.find((z) => (x.id === '@' ? z.st !== 'closed' : z.id === x.id)); if (!y) return s
    const set = (p: Partial<RepTask>) => put({ tasks: s.rep.tasks.map((z) => (z.id === y.id ? { ...z, ...p } : z)) })
    if (x.t === 'rpDone') return y.to !== me ? stop('access', 'يرد من كُلّف فقط', 'Only the person given the task replies') : !x.reply.trim() ? stop('evidence', 'اكتب ما تم', 'Write what was done') : did(s, now, who, `نفّذ التكليف: ${x.reply}`, `Finished the task: ${x.reply}`, set({ st: 'done', reply: x.reply.trim() }))
    if (y.st !== 'done') return stop('evidence', 'لم يُنفَّذ التكليف بعد', 'The task is not finished yet')
    const next = { ...s, ...set({ again: true }) }, w = answer(next, { ...y.q, from: LAST + 1, to: LAST + 1 })
    return did(next, now, who, `أُعيد القياس: كان ${show(w.m, y.was).ar}، والآن ${show(w.m, w.f.v).ar}`, `Measured again: was ${show(w.m, y.was).en}, now ${show(w.m, w.f.v).en}`, { rep: { ...next.rep, tasks: next.rep.tasks.map((z) => (z.id === y.id ? { ...z, st: 'closed' as const, now: w.f.v ?? undefined } : z)) } })
  }
  const o = s.rep.official.find((z) => z.id === (x as { id: string }).id)
  if (!o) return s
  if (x.t === 'rpEdit') return stop('sentlock', 'الرقم المعتمد لا يتغير. أصدر نسخة جديدة بسبب', 'An approved figure does not change. Issue a new version with a reason')
  return x.why.trim().length < 5 ? stop('reason', 'اكتب ما تغيّر ولماذا', 'Write what changed and why') : file(s, now, me, who, o.q, o.name, o.ver + 1, { v: o.v, why: x.why.trim() })
}
/** Freezes the figure and sends it through the check that already stands before any number is published. */
function file(s: State, now: number, me: string, who: L, q: Query, name: string, ver: number, old?: Official['old']): State {
  const w = answer(s, q), id = `of${s.seq}`, sent = platform({ ...s, acct: s.acct }, { t: 'txStart', type: 'w99_2', p: { title: ver > 1 ? `${name} (نسخة ${ver})` : name, data: { src: 'سجلات المنصة', val: `${Math.round(w.f.n)}` } } } as never, now)
  if (!sent || sent.stop) return sent ?? s
  const tx = sent.tx.find((x) => !s.tx.some((y) => y.id === x.id))!.id
  return did(sent, now, who, `جمّد النسخة ${ver} من ${name} وأرسلها للمراجعة`, `Froze version ${ver} of ${name} and sent it for checking`, { rep: { ...s.rep, official: [{ id, name, q, by: me, ts: now, ver, v: w.f.v, n: w.f.n, k: w.f.k, tx, ...(old ? { old } : {}) }, ...s.rep.official] } })
}
