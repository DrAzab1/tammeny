import type { DecideState, Decision } from '../../decide'
import { DAY } from '../../kit'
import type { Order } from '../../relations'
import { l } from '../../rules'

// Invented decisions.
// ---- Sample data, all of it invented ----
export const seedDecide = (now: number): DecideState => ({ pauses: [{ id: 'ps0', fac: 'del', type: 'dental', why: 'عطل في جهاز الأسنان', ts: now - 6 * DAY }] })
/** The decision cards of the sample directives, and two older decisions whose review has come or is near. */
export function seedCards(orders: Order[], now: number): Order[] {
  const card = (problem: string, ind: string, was: number, target: number, a: [string, number], b: [string, number], why: string, line: string, days: number): Decision => ({ problem, ind, was, target, opts: [{ name: a[0], cost: a[1] }, { name: b[0], cost: b[1] }], pick: 0, why, post: 'dr-dma', line, review: now + days * DAY, judged: [] })
  const old = (id: string, no: string, ar: string, en: string, days: number, c: Decision): Order => ({ id, no, from: 'n6', text: l(ar, en), ts: now - days * DAY, due: now - (days - 7) * DAY, card: c, rows: [{ body: 'dr-dma', up: 'n6', st: 'ok', ts: now - (days - 6) * DAY, proof: 'تقرير متابعة' }] })
  const C: Record<string, Decision> = {
    ors1: card('ارتفاع حالات العدوى المبلغ عنها', 'inf', 29, 20, ['جرد المستلزمات واستكمال الناقص', 90_000], ['شراء كمية إضافية لكل المنشآت', 900_000], 'النقص في منشآت محددة', 'ln16', 25),
    ors2: card('أدوية طوارئ غير متوفرة في بعض المستشفيات', 'out', 60, 30, ['مراجعة الأرصدة ونقل الفائض', 40_000], ['شراء عاجل', 600_000], 'يوجد فائض في مستشفيات قريبة', 'ln15', 25),
  }
  return [...orders.map((o) => (C[o.id] ? { ...o, card: C[o.id] } : o)),
    old('ors3', 'D-19', 'تشغيل غرف العمليات مساءً يومين في الأسبوع', 'Run operating rooms two evenings a week', 48, card('طول انتظار العمليات', 'ac7', 72, 45, ['تشغيل مسائي في المستشفيات الحالية', 700_000], ['تجهيز غرف جديدة', 9_000_000], 'أسرع وأقل تكلفة', 'ln10', -3)),
    old('ors4', 'D-18', 'أيام فحص مبكر في الوحدات', 'Screening days in health units', 60, card('قلة عدد من خضعن للفحص المبكر', 'ac4', 110, 200, ['أيام فحص أسبوعية في الوحدات', 1_200_000], ['حملة سنوية واحدة', 2_000_000], 'أقرب إلى مكان السكن', 'ln5', 18))]
}
