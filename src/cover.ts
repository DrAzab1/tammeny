import { priceOf } from './care'
import type { Stop } from './controls'
import { dxName } from './dx'
import { count } from './count'
import { holder, ROLES, type Tx } from './flow'
import { ITEMS } from './hospital'
import { DAY, did, halt, nameOf, no, swap } from './kit'
import { chartOf, platform } from './platform'
import { l, type L, type Stamps } from './rules'
import type { State } from './state'

// Insurance before the service, and a claim that assembles itself after it. Plans, limits and dates are illustrative.
export interface Plan { name: L; out: string[]; limit: number }
export const PLANS: Record<string, Plan> = {
  base: { name: l('التغطية الأساسية', 'Basic cover'), out: ['mri', 'cDental'], limit: 1000 },
  wide: { name: l('التغطية الموسعة', 'Extended cover'), out: [], limit: 5000 },
}
export interface Cover { plan: string; until: number }
export type BillField = 'pre' | 'dx' | 'why' | 'face' | 'gps' | 'time' | 'device'
export interface Bill { id: string; pid: string; item: string; oid: string; fac?: string; pre?: string; dx?: string; why?: string; stamps: Stamps; amount: number; ts: number; status: 'draft' | 'sent' | 'paid' | 'back'; tries: number; refusal?: Refusal; note?: string; due?: number }
export interface CoverState { covers: Record<string, Cover>; bills: Bill[] }
export type CoverAction = { t: 'preAsk'; pid: string; item: string; dx: string; why: string } | { t: 'preRule'; id: string; ok: boolean; note?: string }
  | { t: 'billSend'; id: string } | { t: 'billFix'; id: string; field: BillField; v?: string } | { t: 'billRule'; id: string; ok: boolean; why?: Refusal; note?: string }
/** What an insurer can say no to, in plain words, with the field that settles it. */
export const REFUSALS = {
  dx: { name: l('التشخيص لا يفسر الخدمة', 'The diagnosis does not explain the service'), fix: 'dx' },
  why: { name: l('السبب الطبي غير واضح', 'The medical reason is not clear'), fix: 'why' },
  face: { name: l('هوية المريض غير موثقة', 'The patient’s identity is not verified'), fix: 'face' },
  pre: { name: l('الموافقة المسبقة لا تخص هذه الخدمة', 'The pre-authorization is for another service'), fix: 'pre' },
} as const satisfies Record<string, { name: L; fix: BillField }>
export type Refusal = keyof typeof REFUSALS
export const RESEND_DAYS = 14

export const covered = (s: State, pid: string, now: number) => (s.covers[pid]?.until ?? 0) > now
export const outside = (s: State, pid: string, item: string) => !!PLANS[s.covers[pid]?.plan]?.out.includes(item)
export const needsPre = (s: State, pid: string, item: string) => outside(s, pid, item) || priceOf(item) > (PLANS[s.covers[pid]?.plan]?.limit ?? 0)
/** The latest pre-authorization request for this person and service. It is an ordinary request, so the patient sees it too. */
export const preOf = (s: State, pid: string, item: string): Tx | undefined => s.tx.find((x) => x.type === 'approval' && x.pid === pid && x.item === item)
export const preState = (x?: Tx): 'none' | 'open' | 'ok' | 'refused' => (!x ? 'none' : x.status === 'done' ? 'ok' : x.status === 'refused' ? 'refused' : 'open')

export interface Check { id: 'cover' | 'plan' | 'pre'; name: L; ok: boolean; say: L }
/** The three checks in order. A failed check stops the ones after it. */
export function checks(s: State, pid: string, item: string, now: number): Check[] {
  const c = s.covers[pid], p = c && PLANS[c.plan], out: Check[] = []
  const on = covered(s, pid, now)
  out.push({ id: 'cover', name: l('التغطية اليوم', 'Cover today'), ok: on, say: on ? p.name : c ? l('انتهى الاشتراك. جدّده، أو قدّم الخدمة بسعرها المعلن.', 'The cover has ended. Renew it, or give the service at its published price.') : l('لا يوجد اشتراك تأمين. سجّل طلب اشتراك، أو قدّم الخدمة بسعرها المعلن.', 'There is no insurance. Start an application, or give the service at its published price.') })
  if (!on) return out
  const inPlan = !outside(s, pid, item)
  out.push({ id: 'plan', name: l('الخدمة ضمن التغطية', 'Service in the plan'), ok: inPlan, say: inPlan ? l('مشمولة', 'Included') : l('غير مشمولة، فتحتاج إلى موافقة مسبقة.', 'Not included, so it needs a pre-authorization.') })
  if (needsPre(s, pid, item)) {
    const x = preOf(s, pid, item), st = preState(x)
    out.push({ id: 'pre', name: l('الموافقة المسبقة', 'Pre-authorization'), ok: st === 'ok', say: st === 'ok' ? l('صدرت الموافقة. ابدأ الخدمة.', 'Approved. Start the service.') : st === 'open' ? l('الطلب عند جهة التأمين. انتظر الرد قبل بدء الخدمة.', 'The insurer has the request. Wait for the answer before starting.') : st === 'refused' ? l(`رُفض الطلب: ${x!.trail.at(-1)!.what.ar}. عدّل السبب وأعد الطلب.`, `Refused: ${x!.trail.at(-1)!.what.en}. Change the reason and ask again.`) : l('اطلب الموافقة قبل بدء الخدمة.', 'Ask for approval before starting the service.') })
  }
  return out
}

/** Everything a claim still needs before it may leave, each with the field that fixes it. */
export function billGaps(s: State, b: Bill): { field: BillField; control: string; msg: L }[] {
  const out: { field: BillField; control: string; msg: L }[] = [], add = (field: BillField, control: string, ar: string, en: string) => out.push({ field, control, msg: l(ar, en) })
  if (needsPre(s, b.pid, b.item)) {
    const x = s.tx.find((y) => y.id === b.pre)
    if (!x || preState(x) !== 'ok') add('pre', 'preauth', 'هذه الخدمة تحتاج إلى موافقة مسبقة قبل المطالبة. اطلبها من شاشة التغطية.', 'This service needs a pre-authorization before it can be claimed. Ask for it on the cover screen.')
    else if (x.item !== b.item || x.pid !== b.pid) add('pre', 'preauth', 'الموافقة المسبقة تخص خدمة أخرى. اربط الموافقة الصحيحة.', 'The pre-authorization is for another service. Link the right one.')
  }
  if (!dxName(b.dx)) add('dx', 'reason', 'التشخيص غير مكتوب. اختره من القائمة.', 'The diagnosis is missing. Pick it from the list.')
  if (!b.why?.trim()) add('why', 'reason', 'السبب الطبي غير مكتوب. اكتبه في سطر واحد.', 'The medical reason is missing. Write it in one line.')
  if (b.stamps.face === 'none') add('face', 'evidence', 'هوية المريض غير موثقة. وثّقها الآن.', 'The patient’s identity is not verified. Verify it now.')
  if (b.stamps.gps !== 'in') add('gps', 'evidence', 'مكان الخدمة غير مثبت. أكّد المنشأة.', 'The place of service is not confirmed. Confirm the facility.')
  if (b.stamps.time !== 'ok') add('time', 'evidence', 'وقت الخدمة غير مثبت. أكّد وقت التنفيذ.', 'The time of service is not confirmed. Confirm when it was done.')
  if (b.stamps.device !== 'ok') add('device', 'evidence', 'الجهاز غير موثق. سجّل الجهاز المستخدم.', 'The device is not confirmed. Record the device used.')
  return out
}

/** Built from the order, the record and the pre-authorization. Nobody types it. */
export function assemble(s: State, pid: string, oid: string, now: number): Bill | null {
  const o = chartOf(s, pid).orders.find((x) => x.id === oid)
  if (!o || !covered(s, pid, now) || !['lab', 'img', 'op'].includes(ITEMS[o.item].kind) || s.bills.some((b) => b.oid === oid && b.pid === pid)) return null
  return { id: `B-${2041 + s.bills.length}`, pid, item: o.item, oid, fac: s.patients.find((p) => p.id === pid)?.fac, pre: preState(preOf(s, pid, o.item)) === 'ok' ? preOf(s, pid, o.item)!.id : undefined, dx: o.dx, why: o.why, stamps: { face: 'face', gps: 'in', time: 'ok', device: 'ok' }, amount: priceOf(o.item), ts: now, status: 'draft', tries: 0 }
}
/** Runs after every action: each service finished just now gets its claim. */
export function billNew(prev: State, next: State, now: number): State {
  if (prev.charts === next.charts) return next
  let s = next
  for (const [pid, c] of Object.entries(next.charts)) {
    if (prev.charts[pid] === c || !prev.charts[pid]) continue
    for (const o of c.orders) if (o.status === 'done' && !prev.charts[pid].orders.some((y) => y.id === o.id && y.status === 'done')) { const b = assemble(s, pid, o.id, now); if (b) s = { ...s, bills: [b, ...s.bills] } }
  }
  return s
}

export function cover(s: State, a: { t: string }, now: number): State | null {
  const x = a as CoverAction, who = ROLES[s.role], stopped = (r: Stop) => halt(s, now, who, r), bill = 'id' in x ? s.bills.find((b) => b.id === x.id || (x.id === '@' && b === s.bills[0])) : undefined
  switch (x.t) {
    case 'preAsk': {
      if (s.role !== 'hospital' && s.role !== 'unit') return stopped(no('access', 'المنشأة هي التي تطلب الموافقة المسبقة', 'The facility asks for the pre-authorization'))
      if (!dxName(x.dx) || !x.why.trim()) return stopped(no('reason', 'اختر التشخيص واكتب السبب الطبي', 'Pick the diagnosis and write the medical reason'))
      const n = ITEMS[x.item].name, st = platform(s, { t: 'txStart', type: 'approval', p: { title: n.ar, pid: x.pid, item: x.item } } as { t: string }, now)!
      if (st.stop) return st
      // The facility's own check is this very request, so it goes straight to the insurer.
      return { ...platform({ ...st, role: 'hospital' }, { t: 'txAct', id: st.sel!, op: 'ok', p: { note: `${dxName(x.dx)!.ar}. ${x.why.trim()}` } } as { t: string }, now)!, role: s.role }
    }
    case 'preRule': {
      const y = x.id === '@' ? s.tx.find((z) => z.type === 'approval' && holder(z) === 'insurer') : s.tx.find((z) => z.id === x.id)
      return y ? platform(s, { t: 'txAct', id: y.id, op: x.ok ? 'ok' : 'refuse', p: { note: x.note } } as { t: string }, now) : s
    }
    case 'billFix': {
      if (!bill || (bill.status !== 'draft' && bill.status !== 'back')) return s
      const v = x.v?.trim() ?? '', pre = preOf(s, bill.pid, bill.item)
      if ((x.field === 'dx' && !dxName(v)) || (x.field === 'why' && !v)) return stopped(no('reason', 'اختر التشخيص واكتب السبب الطبي', 'Pick the diagnosis and write the medical reason'))
      if (x.field === 'pre' && preState(pre) !== 'ok') return stopped(no('preauth', 'لا توجد موافقة مسبقة لهذه الخدمة. اطلبها من شاشة التغطية.', 'There is no pre-authorization for this service. Ask for it on the cover screen.'))
      const p: Partial<Bill> = x.field === 'dx' ? { dx: v } : x.field === 'why' ? { why: v } : x.field === 'pre' ? { pre: pre!.id } : { stamps: { ...bill.stamps, ...({ face: { face: 'fingerprint' }, gps: { gps: 'in' }, time: { time: 'ok' }, device: { device: 'ok' } } as const)[x.field] } }
      return did(s, now, who, `استكمال المطالبة ${bill.id}`, `Claim ${bill.id} completed`, { bills: swap(s.bills, bill.id, p) })
    }
    case 'billSend': {
      if (!bill || (bill.status !== 'draft' && bill.status !== 'back')) return s
      if (s.role === 'insurer') return stopped(no('sod', 'جهة التأمين تراجع المطالبة ولا ترسلها', 'The insurer reviews a claim and does not send it'))
      if (bill.status === 'back' && bill.due! < now) return stopped(no('deadline', `فات موعد إعادة إرسال ${bill.id}. قدّم اعتراضًا من طلبات التأمين.`, `The time to resend ${bill.id} has passed. File an appeal under insurance requests.`))
      const g = billGaps(s, bill)
      if (g.length) return stopped({ control: g[0].control, msg: l(g.map((y) => y.msg.ar).join(' '), g.map((y) => y.msg.en).join(' ')) })
      return did(s, now, who, `إرسال المطالبة ${bill.id}: ${ITEMS[bill.item].name.ar}`, `Claim ${bill.id} sent: ${ITEMS[bill.item].name.en}`, { bills: swap(s.bills, bill.id, { status: 'sent', tries: bill.tries + 1, due: undefined }) })
    }
    case 'billRule': {
      if (!bill || bill.status !== 'sent') return s
      if (s.role !== 'insurer') return stopped(no('sod', 'من أرسل المطالبة لا يقررها. القرار لجهة التأمين.', 'Whoever sent the claim does not decide it. The insurer does.'))
      if (x.ok) return did(s, now, who, `قبول المطالبة ${bill.id} ودفعها`, `Claim ${bill.id} accepted and paid`, { bills: swap(s.bills, bill.id, { status: 'paid' }) })
      if (!x.why) return stopped(no('reason', 'اختر سبب الرفض ليعرف المستشفى ما يصححه', 'Pick a reason, so the facility knows what to fix'))
      const r = REFUSALS[x.why]
      return did(s, now, who, `إعادة المطالبة ${bill.id}: ${r.name.ar}`, `Claim ${bill.id} returned: ${r.name.en}`, { bills: swap(s.bills, bill.id, { status: 'back', refusal: x.why, note: x.note?.trim() || undefined, due: now + RESEND_DAYS * DAY }) })
    }
    default: return null
  }
}
export const billLine = (s: State, b: Bill): L => { const n = nameOf(s, b.pid), i = ITEMS[b.item].name; return l(`${i.ar} · ${n.ar}`, `${i.en} · ${n.en}`) }
export const resendBy = (b: Bill, now: number): L => { const d = Math.max(0, Math.ceil((b.due! - now) / DAY)); return d ? l(`أعد الإرسال خلال ${count(d, 'day', true).ar}`, `Resend within ${count(d, 'day').en}`) : l('انتهت المهلة', 'The time has passed') }

export function seedCover(now: number): CoverState {
  const good: Stamps = { face: 'face', gps: 'in', time: 'ok', device: 'ok' }, b = (id: number, pid: string, item: string, days: number, dx: string, why: string, p: Partial<Bill>): Bill => ({ id: `B-${id}`, pid, item, oid: `s${id}`, fac: { p1: 'tun', p2: 'tun', p3: 'ash', p5: 'del', f1: 'psu', f2: 'psu' }[pid], dx, why, stamps: good, amount: priceOf(item), ts: now - days * DAY, status: 'paid', tries: 1, ...p })
  return {
    covers: { p1: { plan: 'base', until: now + 200 * DAY }, p2: { plan: 'base', until: now + 90 * DAY }, p3: { plan: 'base', until: now + 300 * DAY }, p4: { plan: 'base', until: now - 12 * DAY }, p5: { plan: 'base', until: now + 40 * DAY }, f1: { plan: 'wide', until: now + 250 * DAY }, f2: { plan: 'wide', until: now + 250 * DAY }, c1: { plan: 'base', until: now + 300 * DAY } },
    bills: [
      b(2040, 'p3', 'us', 1, 'O13', '', { status: 'draft', tries: 0, stamps: { ...good, face: 'none' } }),
      b(2039, 'p2', 'kidney', 4, 'I10', 'متابعة', { status: 'back', refusal: 'why', due: now + 9 * DAY }),
      b(2038, 'p5', 'hba1c', 6, 'I10', 'متابعة السكر كل 3 شهور', { status: 'back', refusal: 'dx', due: now + 7 * DAY }),
      b(2037, 'f1', 'xray', 7, 'J18', 'سعال مستمر وحرارة', { status: 'sent' }),
      b(2036, 'p1', 'kidney', 30, 'N18', 'متابعة وظائف الكلى', {}), b(2035, 'p2', 'hba1c', 33, 'E11', 'متابعة السكر كل 3 شهور', {}), b(2034, 'f2', 'hba1c', 35, 'E11', 'متابعة السكر كل 3 شهور', {}),
      b(2033, 'p3', 'us', 60, 'O13', 'متابعة نمو الجنين', { tries: 2, refusal: 'why' }),
    ],
  }
}
