import { CLINICAL } from './config'
import { activeMeds, ITEMS, type Chart } from './hospital'
import { l, type L } from './rules'
import type { Alert, Patient, Reading } from './state'

// The chart is the only place diagnoses, allergies, medicines and tests are kept. Every screen reads them from here.
const join = (xs: L[], none: L): L => (xs.length ? l(xs.map((x) => x.ar).join('، '), xs.map((x) => x.en).join(', ')) : none)
export const conditionsOf = (c: Chart): L => join(c.problems, l('لا يوجد تشخيص مسجّل', 'No recorded diagnosis'))
export const medsOf = (c: Chart): L => join(activeMeds(c).map((m) => l(`${m.name.ar} ${m.dose.ar}`.trim(), `${m.name.en} ${m.dose.en}`.trim())), l('لا يوجد', 'None'))
/** Newest results first: finished tests, plus results that came as a note and not as an order. */
export function latestTests(c: Chart, n = 4): { ts: number; name: L; result: L }[] {
  const day = (ts: number) => Math.floor(ts / 86_400_000)
  const done = c.orders.filter((o) => o.status === 'done' && ITEMS[o.item].test).map((o) => ({ ts: o.ts, name: ITEMS[o.item].name, result: o.result ?? ITEMS[o.item].ok }))
  const notes = c.entries.filter((e) => (e.kind === 'lab' || e.kind === 'img') && !e.secret && !e.old && !done.some((x) => day(x.ts) === day(e.ts))).map((e) => ({ ts: e.ts, name: e.text, result: l('', '') }))
  return [...done, ...notes].sort((a, b) => b.ts - a.ts).slice(0, n)
}

/** One point on the blood pressure chart. A red reading and its repeat are two points, each with its own label. */
export interface Point { v: number; tag?: L; text?: string }
export function bpPoints(history: number[], readings: Pick<Reading, 'first' | 'repeat'>[]): Point[] {
  return [...history.map((v) => ({ v })), ...readings.flatMap((r): Point[] => (r.repeat
    ? [{ v: r.first.sys, tag: l('الأولى', 'First'), text: `${r.first.sys}/${r.first.dia}` }, { v: r.repeat.sys, tag: l('الإعادة', 'Repeat'), text: `${r.repeat.sys}/${r.repeat.dia}` }]
    : [{ v: r.first.sys, text: `${r.first.sys}/${r.first.dia}` }]))]
}

/** The order of the doctor's queue, and the sentence that explains it on screen. PROVISIONAL, see config.ts. */
export const QUEUE_RULE = l('الترتيب: الإسعاف أولًا، ثم الأحمر المصحوب بأعراض، ثم الأحمر دون أعراض، ثم الأصفر. وعند التساوي: الحامل ثم الأحدث.', 'Order: ambulance first, then red with symptoms, then red without symptoms, then yellow. Ties: pregnant patients, then the newest.')
const RANK = { red: 0, yellow: 1, green: 2 }
export function sortAlerts(alerts: Alert[], patients: Patient[]): Alert[] {
  const preg = (a: Alert) => +!!patients.find((p) => p.id === a.pid)?.pregnant
  return [...alerts].sort((a, b) => +a.closed - +b.closed || +b.ambulance - +a.ambulance || RANK[a.level] - RANK[b.level] || +!!b.symptoms - +!!a.symptoms || preg(b) - preg(a) || b.ts - a.ts)
}

/** Patients whose last known pressure is on target, out of those with any reading. */
export function reachedTarget(patients: Patient[], readings: Reading[]): { ok: number; n: number } {
  const last = patients.map((p) => { const r = readings.filter((x) => x.pid === p.id && x.done).at(-1); return r ? (r.repeat ?? r.first).sys : p.history.at(-1) }).filter((x) => x !== undefined)
  return { ok: last.filter((v) => v < CLINICAL.bp.yellowSys).length, n: last.length }
}
