import type { Stop } from './controls'
import { dxName } from './dx'
import { ITEMS, note } from './hospital'
import { DAY, did, halt, nameOf, no, swap, tell } from './kit'
import { facOf } from './places'
import { chartOf } from './platform'
import { l, type L } from './rules'
import { WHO, type State } from './state'

// Referrals that stay open until the patient is seen, and samples that travel instead of the patient. Slots are illustrative.
export interface Slot { id: string; fac: string; spec: string; ts: number; left: number }
export interface Ref { id: string; pid: string; spec: string; slot: string; fac: string; from: string; ts: number; at: number; dx: string; why: string; info?: L; by?: L; status: 'booked' | 'arrived' | 'missed' }
export type SampleStep = 'taken' | 'sent' | 'received' | 'result'
export const SAMPLE_STEPS: Record<SampleStep, L> = { taken: l('أُخذت', 'Taken'), sent: l('أُرسلت', 'Sent'), received: l('وصلت المعمل', 'At the lab'), result: l('النتيجة', 'Result') }
export interface Sample { id: string; pid: string; item: string; fac: string; steps: { k: SampleStep; ts: number }[]; broken?: SampleStep; status: 'open' | 'done' | 'void' }
export interface Care2State { slots: Slot[]; refs: Ref[]; samples: Sample[] }
export type Care2Action = { t: 'refBook'; pid: string; slot: string; dx: string; why: string } | { t: 'refArrive'; id: string } | { t: 'refPass'; id: string } | { t: 'refAgain'; id: string; slot: string }
  | { t: 'smTake'; pid: string; item: string; fac: string } | { t: 'smStep'; id: string; k: SampleStep } | { t: 'smAgain'; id: string }
/** How long after the slot a referral waits before the referring unit is told. */
export const GRACE = 2 * 3_600_000

export const slotsFor = (s: State, spec: string, now: number) => s.slots.filter((x) => x.spec === spec && x.ts > now && x.left > 0).sort((a, b) => a.ts - b.ts)
export const specsOpen = (s: State, now: number) => [...new Set(s.slots.filter((x) => x.ts > now && x.left > 0).map((x) => x.spec))]
/** A missed blood pressure check at the unit puts the patient first on the home visit list. */
const toVisitor = (s: State, pid: string) => ({ done: s.done.filter((x) => x !== pid), todo: [pid, ...s.todo.filter((x) => x !== pid)], patients: swap(s.patients, pid, { tag: l('لم يحضر إلى الوحدة', 'Missed the unit slot'), tone: 'yellow' as const }) })
/** A slot that passed with nobody arriving goes back to whoever referred. */
export function refTick(s: State, now: number): State {
  const late = s.refs.filter((r) => r.status === 'booked' && r.at + GRACE < now)
  return late.reduce((st, r) => ({ ...st, refs: swap(st.refs, r.id, { status: 'missed' }), ...(r.spec === 'bpvisit' ? toVisitor(st, r.pid) : {}), log: [...st.log, { ts: now, who: WHO.system, what: l(`لم يصل ${nameOf(st, r.pid).ar} إلى موعد ${ITEMS[r.spec].name.ar}. تنبيه إلى ${facOf(st, r.from)?.name.ar}`, `${nameOf(st, r.pid).en} did not arrive for ${ITEMS[r.spec].name.en}. Alert to ${facOf(st, r.from)?.name.en}`) }] }), s)
}

const NEXT: Record<SampleStep, SampleStep | null> = { taken: null, sent: 'taken', received: 'sent', result: 'received' }
/** The step the chain is missing, if any. */
export const missingStep = (x: Sample, k: SampleStep): SampleStep | null => { const need = NEXT[k]; return need && !x.steps.some((y) => y.k === need) ? need : null }

export function care2(s: State, a: { t: string }, now: number): State | null {
  const x = a as Care2Action, who = WHO.unit, stopped = (z: Stop) => halt(s, now, who, z)
  switch (x.t) {
    case 'refBook': {
      const slot = s.slots.find((y) => y.id === x.slot)
      if (!slot || slot.left < 1 || slot.ts <= now) return tell(s, 'yellow', 'هذا الموعد لم يعد متاحًا. اختر موعدًا آخر.', 'That slot is no longer free. Choose another.')
      if (!dxName(x.dx) || !x.why.trim()) return stopped(no('reason', 'اختر التشخيص واكتب سبب الإحالة', 'Pick the diagnosis and write why you refer'))
      if (s.refs.some((r) => r.pid === x.pid && r.spec === slot.spec && r.status === 'booked')) return stopped(no('dup', 'للمريض إحالة مفتوحة لهذا التخصص. عدّل موعدها.', 'The patient has an open referral for this specialty. Change its slot.'))
      const p = s.patients.find((y) => y.id === x.pid)!, sp = ITEMS[slot.spec].name, f = facOf(s, slot.fac)!.name
      const r: Ref = { id: `rf${s.seq + 1}`, pid: x.pid, spec: slot.spec, slot: slot.id, fac: slot.fac, from: p.fac ?? 'mal', ts: now, at: slot.ts, dx: x.dx, why: x.why.trim(), status: 'booked' }
      const st = did(s, now, WHO.unit, `إحالة ${p.name.ar} إلى ${sp.ar} في ${f.ar}`, `${p.name.en} referred to ${sp.en} at ${f.en}`, { refs: [r, ...s.refs], slots: swap(s.slots, slot.id, { left: slot.left - 1 }), charts: { ...s.charts, [x.pid]: note(chartOf(s, x.pid), 'unit', l(`إحالة إلى ${sp.ar} في ${f.ar}`, `Referred to ${sp.en} at ${f.en}`), now) } })
      return { ...st, msgs: [...st.msgs, { id: r.id, pid: x.pid, kind: 'sms', ts: now, text: l(`موعدك في ${sp.ar} · ${f.ar}. ملفك سيصل قبلك.`, `Your ${sp.en} appointment at ${f.en}. Your file gets there first.`) }] }
    }
    case 'refArrive': case 'refPass': case 'refAgain': {
      const r = s.refs.find((y) => y.id === x.id || (x.id === '@' && y.status !== 'arrived'))
      if (!r || r.status === 'arrived') return s
      const n = nameOf(s, r.pid), sp = ITEMS[r.spec].name
      if (x.t === 'refPass') return r.status === 'booked' ? refTick({ ...s, seq: s.seq + 1, refs: swap(s.refs, r.id, { at: now - GRACE - 1 }) }, now) : s
      if (x.t === 'refArrive') return r.status === 'booked' ? did(s, now, WHO.unit, `وصل ${n.ar} إلى ${sp.ar}، وأُغلقت الإحالة`, `${n.en} arrived at ${sp.en}. Referral closed`, { refs: swap(s.refs, r.id, { status: 'arrived' }), charts: { ...s.charts, [r.pid]: note(chartOf(s, r.pid), r.spec === 'bpvisit' ? 'unit' : 'opd', l(`حضر موعد ${sp.ar}`, `Attended ${sp.en}`), now, 'visit') } }) : s
      const slot = s.slots.find((y) => y.id === x.slot)
      if (!slot || slot.left < 1 || slot.ts <= now) return tell(s, 'yellow', 'هذا الموعد لم يعد متاحًا. اختر موعدًا آخر.', 'That slot is no longer free. Choose another.')
      const st = did(s, now, WHO.unit, `تواصل مع ${n.ar} وحجز موعد جديد في ${sp.ar}`, `${n.en} contacted; new ${sp.en} slot booked`, { refs: swap(s.refs, r.id, { status: 'booked', slot: slot.id, fac: slot.fac, at: slot.ts }), slots: swap(s.slots, slot.id, { left: slot.left - 1 }) })
      return { ...st, msgs: [...st.msgs, { id: `${r.id}-${st.seq}`, pid: r.pid, kind: 'sms', ts: now, text: l(`موعدك الجديد في ${sp.ar} · ${facOf(s, slot.fac)!.name.ar}.`, `Your new ${sp.en} appointment is at ${facOf(s, slot.fac)!.name.en}.`) }] }
    }
    case 'smTake': {
      if (s.samples.some((y) => y.pid === x.pid && y.item === x.item && y.status === 'open')) return stopped(no('dup', 'لهذا التحليل عينة مفتوحة. تابعها.', 'This test already has an open sample. Follow that one.'))
      const id = `S-${String(1000 + s.seq + 1)}`, n = ITEMS[x.item].name
      return did(s, now, facOf(s, x.fac)!.name, `أخذ عينة ${id}: ${n.ar}`, `Sample ${id} taken: ${n.en}`, { samples: [{ id, pid: x.pid, item: x.item, fac: x.fac, steps: [{ k: 'taken', ts: now }], status: 'open' }, ...s.samples] })
    }
    case 'smStep': case 'smAgain': {
      const y = s.samples.find((z) => z.id === x.id || (x.id === '@' && z === s.samples[0]))
      if (!y || y.status !== 'open') return s
      const place = facOf(s, y.fac)!.name, n = ITEMS[y.item].name
      if (x.t === 'smAgain') { const st = did(s, now, place, `إلغاء العينة ${y.id} لانقطاع سلسلتها`, `Sample ${y.id} cancelled: broken chain`, { samples: swap(s.samples, y.id, { status: 'void' }) }); return care2(st, { t: 'smTake', pid: y.pid, item: y.item, fac: y.fac } as Care2Action, now) }
      if (y.steps.some((z) => z.k === x.k)) return s
      const gap = missingStep(y, x.k)
      const broken = y.broken ?? gap ?? undefined, step = SAMPLE_STEPS[x.k], lab = l('المعمل', 'Laboratory'), by = x.k === 'sent' ? place : lab
      // The lab may physically receive a sample whose dispatch nobody recorded. It is flagged, and no result leaves it.
      if (x.k === 'result' && broken) return halt({ ...s, samples: swap(s.samples, y.id, { broken }) }, now, lab, no('chain', `خطوة «${SAMPLE_STEPS[broken].ar}» غير مسجلة. خذ عينة جديدة.`, `The step “${SAMPLE_STEPS[broken].en}” was not recorded. Take a new sample.`))
      const st = did(s, now, by, `العينة ${y.id}: ${step.ar}${gap ? ' · خطوة ناقصة' : ''}`, `Sample ${y.id}: ${step.en}${gap ? ' · step missing' : ''}`, { samples: swap(s.samples, y.id, { broken, steps: [...y.steps, { k: x.k, ts: now }], status: x.k === 'result' ? 'done' : 'open' }) })
      if (x.k !== 'result') return st
      const c = chartOf(st, y.pid), r = ITEMS[y.item].ok
      return { ...st, charts: { ...st.charts, [y.pid]: note({ ...c, orders: [...c.orders, { id: `sm${y.id}`, item: y.item, from: 'unit', ts: now, status: 'done', checks: [], result: r }] }, 'lab', l(`${n.ar}: ${r.ar}`, `${n.en}: ${r.en}`), now, 'lab') }, msgs: [...st.msgs, { id: y.id, pid: y.pid, kind: 'sms', ts: now, text: l(`نتيجة ${n.ar} في ملفك الآن.`, `Your ${n.en} result is in your file now.`) }] }
    }
    default: return null
  }
}

export function seedCare2(now: number): Care2State {
  const base = new Date(now).setHours(0, 0, 0, 0), slot = (id: string, fac: string, spec: string, day: number, h: number, left: number): Slot => ({ id, fac, spec, ts: base + day * DAY + h * 3_600_000, left })
  const r = (id: string, pid: string, spec: string, fac: string, days: number, status: Ref['status'], dx: string, why: string): Ref => ({ id, pid, spec, fac, slot: '', from: { p2: 'tun', f1: 'psu', p4: 'del' }[pid] ?? 'ash', ts: now - (days + 6) * DAY, at: now - days * DAY, dx, why, status })
  const f = (id: string, pid: string, fac: string, hours: number, status: Ref['status'], dx: string, by: L, info: L): Ref => ({ id, pid, spec: 'bpvisit', slot: '', fac, from: fac, ts: now - DAY, at: hours < 0 ? now + hours * 3_600_000 : base + DAY + hours * 3_600_000, dx, why: info.ar, info, by, status })
  return {
    slots: [slot('k1', 'min', 'cCardio', 2, 10, 3), slot('k2', 'mal', 'cCardio', 5, 9, 2), slot('k3', 'a', 'cCardio', 1, 11, 1), slot('k4', 'pss', 'cCardio', 3, 12, 4), slot('k5', 'mal', 'cOb', 1, 10, 2), slot('k6', 'min', 'cOb', 3, 9, 5), slot('k7', 'min', 'kEye', 4, 10, 6), slot('k8', 'pss', 'kEye', 2, 13, 2), slot('k9', 'min', 'kKidney', 6, 11, 2), slot('k10', 'mal', 'kBones', 2, 9, 3), slot('k11', 'min', 'kPed', 1, 9, 4), slot('k12', 'mal', 'kPed', 3, 10, 3), slot('k13', 'ash', 'bpvisit', 1, 11, 4), slot('k14', 'tun', 'bpvisit', 1, 10, 4)],
    refs: [r('rf1', 'p2', 'kEye', 'min', 3, 'missed', 'E11', 'متابعة الشبكية'), r('rf2', 'f1', 'cCardio', 'pss', 9, 'arrived', 'I10', 'ضغط غير منضبط'), r('rf3', 'p4', 'kBones', 'mal', 14, 'arrived', 'M17', 'ألم مستمر في الركبة'),
      f('r1', 'p3', 'ash', -1, 'arrived', 'O13', WHO.soad, l('ضغط 142/91، حامل أسبوع 32', 'BP 142/91, pregnant week 32')), f('r2', 'p2', 'tun', 11, 'booked', 'I10', WHO.soad, l('ضغط 144/92 في القياس المنزلي', 'BP 144/92 at the home reading')), f('r3', 'p4', 'del', 12, 'booked', 'I10', WHO.amal, l('مراجعة ضغط بعد تعديل الجرعة', 'BP review after dose change'))],
    samples: [
      { id: 'S-0998', pid: 'p2', item: 'lipids', fac: 'tun', steps: [{ k: 'taken', ts: now - DAY }, { k: 'sent', ts: now - DAY + 3_600_000 }], status: 'open' },
      { id: 'S-0997', pid: 'p4', item: 'uric', fac: 'del', steps: [{ k: 'taken', ts: now - DAY }, { k: 'received', ts: now - DAY / 2 }], broken: 'sent', status: 'open' },
    ],
  }
}
