import type { Care2State, Ref, Slot } from '../../care2'
import { DAY } from '../../kit'
import { l, type L } from '../../rules'
import { WHO } from '../../state'

// Invented referrals and samples.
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
