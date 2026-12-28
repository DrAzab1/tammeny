import { fits } from './person'
import { bodyOf } from './fit'
import { capNow, face, workerIn } from './accounts'
import { FOLLOW, ORDER_SETS, POSSIBLE, PREOP, REGIMEN, RESULT, alarms, criticalSigns, drowsy, scoreFor, SIGNS, VACCINES, type Sign } from './clinical'
import { CRITICAL_TIME, DOSE_TIME, EMERGENCY } from './config'
import { DX, knownDx, needsReason } from './dx'
import { access, activeMeds, DEPTS, isOpenOrder, ITEMS, note, place, waitingAck, warnings, type Chart, type Med } from './hospital'
import { conLate, conMine } from './consult'
import { isReviewer, rvLate, rvRows } from './review'
import { DAY, did, halt, nameOf, no, swap, tell } from './kit'
import { bossOf, make, nameOfPerson, parse, titleOf } from './people'
import { chartOf } from './platform'
import { l, type L } from './rules'
import type { Patient, State } from './state'

// The clinical part of the one patient record: what happens at the bedside and in the health unit.
// It sits beside the chart (orders, allergies, medicines) and is keyed by the same patient, so there is never a second file.
// Records are named after HL7 FHIR resources. Nothing is deleted: a record is ended, or corrected by an addition.
const HR = 3_600_000
/** Who made a record, when, where, and how many times it changed. */
export interface Meta { id: string; by: string; at: number; upd: number; v: number; unit: string }
export interface Observation extends Meta, Record<Sign, number> { awake: boolean; air: boolean }
export interface LabReport extends Meta { val: Record<string, number> }
export type Drawing = 'chest' | 'heart' | 'baby' | 'belly' | 'head'
export interface ImagingReport extends Meta { name: L; text: L; pic: Drawing }
export type NoteKind = 'adm' | 'prog' | 'cons' | 'op' | 'nurse' | 'dis'
/** Signed when saved, and locked from then on. `adds` are later additions, each with a name and a time. */
export interface ClinicalNote extends Meta { kind: NoteKind; f: string[]; adds: { by: string; at: number; text: string }[] }
export interface Condition extends Meta { code: string; since: number; end?: number; why?: string }
export type DoseState = 'given' | 'late' | 'refused' | 'held'
export interface MedicationAdministration { id: string; med: string; due: number; st?: DoseState; by?: string; at?: number; second?: string; why?: string; fixes?: { by: string; at: number; was: DoseState; st: DoseState; why: string }[] }
export interface Task { id: string; name: L; due: number; every?: number; done?: { by: string; at: number } }
export interface Handover extends Meta { to: string; f: [string, string, string, string] }
/** The parts of an operation that the order itself does not hold. Consent and the three safety stops stay on the order. */
export interface Procedure { pre: number[]; note?: { by: string; at: number; text: string }; wake?: { by: string; at: number; text: string } }
export interface Program { growth?: [number, number][]; vacc?: Record<string, number>; born?: number; week?: { n: number; at: number }; seen?: number; plan?: L }
/** `Encounter` data of the present stay, and everything recorded about the person over time. */
export interface Clin {
  bed: string | null; dr: string | null; since: number; why: L; triage?: number; diet?: string; iso?: L; weight?: number; /** When it was last measured. */ weighed?: number; height?: number; before?: string[]
  vit: Observation[]; labs: LabReport[]; imgs: ImagingReport[]; notes: ClinicalNote[]; conds: Condition[]; doses: MedicationAdministration[]; tasks: Task[]
  fall?: number[]; skin?: number[]; risk?: { by: string; at: number }; io: { at: number; by: string; in: number; out: number }[]; care: { name: L; by: string; at: number; end?: number }[]; hand: Handover[]; op?: Procedure
  prog: Program; priv: { k: 'psych' | 'repro'; at: number; text: L }[]; scan?: { by: string; at: number }; new?: boolean
}
export interface Bed { id: string; dept: string; n: number; iso?: boolean; st: 'free' | 'busy' | 'clean'; pid?: string; out?: number }
export const STEPS: L[] = [l('الاستقبال', 'Reception'), l('القياسات', 'Vital signs'), l('الطبيب', 'Doctor'), l('الصيدلية', 'Pharmacy')]
export interface Queued { pid: string; at: number; ts: number[]; why: L; done?: boolean }
/** A critical vital sign: checked first, then with the doctor until it is acknowledged, like a critical laboratory result. `obs` keeps every reading behind it. */
export interface Crit { id: string; pid: string; dept: string; by: string; at: number; obs: string[]; x: L; st: 'check' | 'sent' | 'seen' | 'clear'; sure?: boolean; to: string; sent?: number; up?: string; seenBy?: string; seenAt?: number }
/** One emergency opening of a record, and its review. */
export interface Opening { id: string; pid: string; by: string; dept: string; why: string; at: number; until: number; due: number; to: string; up?: boolean; st: 'open' | 'ok' | 'bad'; note?: string; seen?: number }
export interface FollowUp { id: string; pid: string; due: number; what: L; done?: boolean }
export type EmrTab = 'sum' | 'visits' | 'conds' | 'notes' | 'vit' | 'meds' | 'labs' | 'imgs' | 'ops' | 'nurse' | 'docs' | 'orders' | 'prog' | 'family' | 'end'
export type EmrView = 'work' | 'cons' | 'er' | 'beds' | 'file' | 'queue' | 'lists'
export interface EmrState { clin: Record<string, Clin>; beds: Bed[]; line: Queued[]; ends: Opening[]; ups: FollowUp[]; crits: Crit[]; emr: { view: EmrView; tab: EmrTab } }
export type EmrAction =
  | { t: 'emr'; view?: EmrView; tab?: EmrTab; pid?: string } | { t: 'vitals'; v: Record<Sign, number> & { awake: boolean; air: boolean } } | { t: 'critSure'; id: string } | { t: 'critSeen'; id: string } | { t: 'doseFix'; id: string; st: DoseState; why: string } | { t: 'noteNew'; kind: NoteKind; f: string[] } | { t: 'noteAdd'; id: string; text: string }
  | { t: 'condAdd'; code: string } | { t: 'condEnd'; id: string; why: string } | { t: 'orderSet'; items: { id: string; why: string }[]; dx: string; why: string } | { t: 'diet'; id: string } | { t: 'triage'; level: number }
  | { t: 'dose'; id: string; five: number; how: 'give' | 'refused' | 'held'; second?: string; why?: string } | { t: 'taskNew'; name: string; hours: number } | { t: 'taskDone'; id: string } | { t: 'risk'; fall: number[]; skin: number[] } | { t: 'fluid'; in: number; out: number } | { t: 'careNew'; name: string } | { t: 'careEnd'; i: number } | { t: 'handover'; to: string; f: [string, string, string, string] }
  | { t: 'preop'; i: number } | { t: 'opNote'; text: string } | { t: 'wake'; text: string } | { t: 'bedMove'; pid: string; bed: string } | { t: 'bedReady'; bed: string } | { t: 'bedOut'; bed: string; days: number }
  | { t: 'lineNext'; pid: string } | { t: 'vaccGive'; id: string; note?: string } | { t: 'weigh'; kg: number } | { t: 'upDone'; id: string } | { t: 'endRule'; id: string; ok: boolean; note: string }
export const EMR_ACTS: EmrAction['t'][] = ['emr', 'vitals', 'critSure', 'critSeen', 'doseFix', 'noteNew', 'noteAdd', 'condAdd', 'condEnd', 'orderSet', 'diet', 'triage', 'dose', 'taskNew', 'taskDone', 'risk', 'fluid', 'careNew', 'careEnd', 'handover', 'preop', 'opNote', 'wake', 'bedMove', 'bedReady', 'bedOut', 'lineNext', 'vaccGive', 'weigh', 'upDone', 'endRule']

export const blankClin = (now: number, p: Partial<Clin> = {}): Clin => ({ bed: null, dr: null, since: now, why: l('لم يُسجل بعد', 'Not recorded yet'), vit: [], labs: [], imgs: [], notes: [], conds: [], doses: [], tasks: [], io: [], care: [], hand: [], prog: {}, priv: [], ...p })
const NONE = blankClin(0)
export const clinOf = (s: Pick<State, 'clin'>, pid: string): Clin => s.clin[pid] ?? NONE

export const NOTES: Record<NoteKind, { name: L; f: L[]; who: 'doctor' | 'nurse' }> = {
  adm: { name: l('ملاحظة دخول', 'Admission note'), who: 'doctor', f: [l('الشكوى وتاريخها', 'Complaint and history'), l('الفحص', 'Examination'), l('التقييم', 'Assessment'), l('الخطة', 'Plan')] },
  prog: { name: l('متابعة يومية', 'Daily progress'), who: 'doctor', f: [l('ما يقوله المريض', 'What the patient says'), l('الفحص والنتائج', 'Examination and results'), l('التقييم', 'Assessment'), l('الخطة', 'Plan')] },
  cons: { name: l('استشارة', 'Consultation'), who: 'doctor', f: [l('سؤال الاستشارة', 'The question'), l('الرأي', 'Opinion'), l('التوصية', 'Advice')] },
  op: { name: l('ملاحظة عملية', 'Operation note'), who: 'doctor', f: [l('العملية وما وُجد', 'Operation and findings'), l('المضاعفات', 'Complications'), l('تعليمات ما بعد العملية', 'After the operation')] },
  nurse: { name: l('ملاحظة تمريض', 'Nursing note'), who: 'nurse', f: [l('الحالة', 'Condition'), l('ما تم', 'What was done'), l('ما يلزم', 'What is needed')] },
  dis: { name: l('ملخص خروج', 'Discharge summary'), who: 'doctor', f: [l('سبب الدخول', 'Reason for admission'), l('ما تم', 'What was done'), l('التعليمات والمتابعة', 'Instructions and follow-up')] },
}

// ---- Reading the record ----
export const sideOf = (s: State): 'hosp' | 'unit' => { const c = capNow(s); return c && !c.pid && parse(c.id).post.seat === 'unit' ? 'unit' : 'hosp' }
export const patientOf = (s: State, pid: string): Patient | undefined => s.patients.find((p) => p.id === pid)
export const scoreOf = (s: State, pid: string) => { const v = clinOf(s, pid).vit.at(-1); return v ? scoreFor(patientOf(s, pid), v) : null }
/** Signs outside the limits for people who have no score: pregnant women and children. */
export const alarmsOf = (s: State, pid: string): Sign[] => { const v = clinOf(s, pid).vit.at(-1); return v ? alarms(patientOf(s, pid), v) : [] }
const signs = (xs: Sign[]): L => l(xs.map((k) => SIGNS[k].name.ar).join('، '), xs.map((k) => SIGNS[k].name.en).join(', '))
export const isNew = (o: { ts: number }, now: number) => now - o.ts < 12 * HR
/** Doses still to be given. A stopped medicine leaves the sheet by itself. */
export const openDoses = (c: Clin, ch: Chart) => c.doses.filter((d) => !d.st && activeMeds(ch).some((m) => m.id === d.med)).sort((a, b) => a.due - b.due)
export const lateDose = (d: MedicationAdministration, now: number) => !d.st && d.due < now - DOSE_TIME.late * 60_000
/** The critical value still open for this patient, if any. Their name carries the mark until a doctor has seen it. */
export const critOf = (s: State, pid: string) => s.crits.find((c) => c.pid === pid && (c.st === 'check' || c.st === 'sent'))
/** Confidential entries open only for the team treating that condition. Everyone else is told that something is hidden. */
export const seesPrivate = (k: 'psych' | 'repro', dept: string) => (k === 'psych' ? dept === 'psych' : dept === 'obgyn' || dept === 'unit')
const plain = (x: string) => x.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
/** Other people whose name is close enough to be mistaken: same first and second name. */
export function lookalikes(s: State, pid: string): Patient[] {
  const key = (p?: Patient) => plain(p?.name.ar ?? '').split(' ').slice(0, 2).join(' '), me = key(patientOf(s, pid))
  return me.includes(' ') && !pid.startsWith('u') ? s.patients.filter((p) => p.id !== pid && s.charts[p.id] && key(p) === me) : []
}
/** What the medicine list was before the stay, and what became of each one. */
export function compareMeds(c: Clin, ch: Chart): { m: string; name: L; dose: L; st: 'new' | 'same' | 'stopped' }[] {
  const was = c.before ?? [], now = activeMeds(ch)
  return [...now.map((m) => ({ m: m.id, name: m.name, dose: m.dose, st: was.includes(m.id) ? ('same' as const) : ('new' as const) })), ...was.filter((x) => !now.some((m) => m.id === x)).map((x) => ({ m: x, name: ITEMS[x]?.name ?? l(x, x), dose: l('', ''), st: 'stopped' as const }))]
}
export const erNext = (s: State, pid: string): L => {
  const c = clinOf(s, pid), ch = chartOf(s, pid)
  return !c.triage ? l('تصنيف الحالة', 'Triage') : !c.notes.some((n) => NOTES[n.kind].who === 'doctor' && n.at >= c.since) ? l('كشف الطبيب', 'Doctor to see') : ch.orders.some(waitingAck) ? l('نتيجة حرجة تنتظر الطبيب', 'Critical result for the doctor') : ch.orders.some((o) => isOpenOrder(o)) ? l('في انتظار النتائج', 'Waiting for results') : l('قرار دخول أو خروج', 'Admit or discharge')
}
export interface Job { pid: string; tab: EmrTab; view?: EmrView; x: L; tone: 'red' | 'yellow' | 'blue' | 'gray'; due?: number }
/** Everything waiting for this person in this department, most urgent first. */
export function workOf(s: State, now: number): Job[] {
  const c = capNow(s), dept = s.dept, out: Job[] = []
  if (!c || c.pid) return out
  // The clinical pharmacist reviews and does not dispense, so the list is their own.
  if (isReviewer(c.id)) return rvRows(s, now).filter((r) => r.r.st === 'wait').map((r) => ({ pid: r.pid, tab: 'meds' as const, x: l(`مراجعة: ${ITEMS[r.o.item].name.ar}`, `Review: ${ITEMS[r.o.item].name.en}`), tone: rvLate(r.r, now) || r.r.urgent ? 'red' as const : 'yellow' as const, due: r.r.due }))
  for (const p of s.patients) {
    const ch = s.charts[p.id], k = clinOf(s, p.id)
    if (!ch) continue
    for (const o of ch.orders) if (isOpenOrder(o) && ITEMS[o.item].to === dept && !o.due && !o.cons) out.push({ pid: p.id, tab: 'orders', x: l(`طلب: ${ITEMS[o.item].name.ar}`, `Order: ${ITEMS[o.item].name.en}`), tone: 'yellow' })
    if (ch.at !== dept) continue
    const w = scoreOf(s, p.id), z = critOf(s, p.id)
    if (z && (c.kind === 'doctor' ? z.st === 'sent' : c.kind === 'nurse' && z.st === 'check')) out.push({ pid: p.id, tab: c.kind === 'doctor' ? 'sum' : 'vit', x: l(`قيمة حرجة: ${z.x.ar}`, `Critical value: ${z.x.en}`), tone: 'red' })
    if (c.kind === 'doctor') {
      for (const o of ch.orders) if (waitingAck(o)) out.push({ pid: p.id, tab: 'orders', x: l(`نتيجة حرجة: ${ITEMS[o.item].name.ar}`, `Critical result: ${ITEMS[o.item].name.en}`), tone: 'red' }); else if (o.status === 'done' && ITEMS[o.item].test && isNew(o, now) && !o.id.startsWith('h')) out.push({ pid: p.id, tab: 'labs', x: l(`نتيجة جديدة: ${ITEMS[o.item].name.ar}`, `New result: ${ITEMS[o.item].name.en}`), tone: 'blue' })
      const consent = ch.orders.filter((o) => o.status === 'new' && ITEMS[o.item].consent && !o.consent)
      if (consent.length) out.push({ pid: p.id, tab: 'orders', x: l('موافقة لم تُؤخذ بعد', 'Consent not taken yet'), tone: 'yellow' })
      if (DEPTS[dept].site === 'hosp' && !k.notes.some((n) => NOTES[n.kind].who === 'doctor' && now - n.at < DAY)) out.push({ pid: p.id, tab: 'notes', x: l('لا توجد متابعة خلال 24 ساعة', 'No progress note in 24 hours'), tone: 'gray' })
    }
    if (c.kind === 'nurse') {
      const d = openDoses(k, ch)[0]
      if (d && d.due < now + 2 * HR) out.push({ pid: p.id, tab: 'meds', x: l(`جرعة: ${activeMeds(ch).find((m) => m.id === d.med)!.name.ar}`, `Dose: ${activeMeds(ch).find((m) => m.id === d.med)!.name.en}`), tone: lateDose(d, now) ? 'red' : 'yellow', due: d.due })
      for (const t of k.tasks) if (!t.done && t.due < now + 4 * HR) out.push({ pid: p.id, tab: 'nurse', x: t.name, tone: t.due < now ? 'red' : 'gray', due: t.due })
    }
    if (w && w.level !== 'green' && ['doctor', 'nurse'].includes(c.kind)) out.push({ pid: p.id, tab: 'vit', x: l(`درجة الإنذار ${w.n}`, `Warning score ${w.n}`), tone: w.level })
    const off = alarmsOf(s, p.id)
    if (off.length && !z && ['doctor', 'nurse'].includes(c.kind)) out.push({ pid: p.id, tab: 'vit', x: l(`علامات خارج الحد: ${signs(off).ar}`, `Signs outside the limits: ${signs(off).en}`), tone: 'red' })
  }
  if (c.kind === 'doctor') {
    for (const q of s.cons) {
      if (!q.ans && conMine(q, c.id)) out.push({ pid: q.pid, tab: 'sum', view: 'cons', x: l(`استشارة: ${q.q}`, `Consultation: ${q.q}`), tone: conLate(q, now) || q.urg === 'now' ? 'red' : 'yellow', due: q.due })
      else if (q.ans && !q.end && q.from === dept && q.ans.by !== c.id) out.push({ pid: q.pid, tab: 'sum', view: 'cons', x: l(`رأي استشاري: ${DEPTS[q.dept].name.ar}`, `Consultant opinion: ${DEPTS[q.dept].name.en}`), tone: 'blue' })
    }
    for (const r of rvRows(s, now)) if (r.o.from === dept && (r.r.st === 'ask' || (r.r.st === 'no' && r.r.lines.at(-1)!.at > now - DAY))) out.push({ pid: r.pid, tab: 'orders', x: l(`${r.r.st === 'ask' ? 'سؤال من الصيدلي الإكلينيكي' : 'رفضها الصيدلي الإكلينيكي'}: ${ITEMS[r.o.item].name.ar}`, `${r.r.st === 'ask' ? 'Question from the clinical pharmacist' : 'Refused by the clinical pharmacist'}: ${ITEMS[r.o.item].name.en}`), tone: 'yellow' })
  }
  if (DEPTS[dept].site === 'unit') for (const q of s.line) if (!q.done && c.kind === (['desk', 'nurse', 'doctor', 'pharm'] as const)[q.at]) out.push({ pid: q.pid, tab: q.at === 1 ? 'vit' : 'sum', x: l(`في الدور: ${q.why.ar}`, `In the queue: ${q.why.en}`), tone: 'yellow', due: undefined })
  const R = { red: 0, yellow: 1, blue: 2, gray: 3 }
  return out.sort((a, b) => R[a.tone] - R[b.tone] || (a.due ?? 0) - (b.due ?? 0))
}
/** What the health unit acts on. */
export function unitLists(s: State, now: number): Record<'vacc' | 'preg' | 'chronic' | 'refs' | 'ups', { pid: string; x: L; at?: number }[]> {
  const mine = s.patients.filter((p) => s.charts[p.id] && s.clin[p.id]), age = (ts?: number) => (ts ? Math.floor((now - ts) / DAY) : 999)
  return {
    vacc: mine.flatMap((p) => { const g = clinOf(s, p.id).prog; return g.born ? VACCINES.filter((v) => !g.vacc?.[v.id] && g.born! + v.m * 30.4 * DAY < now + FOLLOW.vaccine * DAY).map((v) => ({ pid: p.id, x: v.name, at: g.born! + v.m * 30.4 * DAY })) : [] }),
    preg: mine.filter((p) => p.pregnant && age(clinOf(s, p.id).prog.seen) > FOLLOW.pregnancy).map((p) => ({ pid: p.id, x: l('لا زيارة حمل منذ أكثر من شهر', 'No antenatal visit for over a month'), at: clinOf(s, p.id).prog.seen })),
    chronic: mine.filter((p) => !p.pregnant && !s.charts[p.id].at && clinOf(s, p.id).conds.some((c) => !c.end && ['E11', 'I10', 'N18'].includes(c.code)) && age(clinOf(s, p.id).prog.seen) > FOLLOW.chronic).map((p) => ({ pid: p.id, x: l('مريض مزمن لم يُتابع منذ شهرين', 'Chronic patient not seen for two months'), at: clinOf(s, p.id).prog.seen })),
    refs: s.refs.filter((r) => r.status === 'missed' && s.charts[r.pid]).map((r) => ({ pid: r.pid, x: l(`لم يصل إلى: ${ITEMS[r.spec].name.ar}`, `Did not arrive: ${ITEMS[r.spec].name.en}`), at: r.at })),
    ups: s.ups.filter((u) => !u.done).map((u) => ({ pid: u.pid, x: u.what, at: u.due })),
  }
}

// ---- Doses follow the medicine list ----
/** The hours of one medicine between two moments, on a fixed daily grid. */
export function hoursOf(med: string, from: number, to: number): number[] {
  const r = REGIMEN[med]; if (!r) return []
  const d = new Date(from), base = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8).getTime() - 3 * DAY, out: number[] = []
  for (let x = base; x <= to; x += r.every * HR) if (x > from) out.push(x)
  return out
}
const sheet = (m: Med, from: number, to: number): MedicationAdministration[] => hoursOf(m.id, from, to).map((due) => ({ id: `${m.id}-${due}`, med: m.id, due }))
const AHEAD = DAY
/** A medicine that has just arrived starts soon. Hours too close to that first dose are left out, so two never fall together. */
const firstSheet = (m: Med, now: number): MedicationAdministration[] => { const r = REGIMEN[m.id], first = now + DOSE_TIME.first * 60_000; return r ? [{ id: `${m.id}-${first}`, med: m.id, due: first }, ...sheet(m, first + (r.every / 2) * HR, now + AHEAD)] : [] }
const inWard = (c: Chart) => !!c.at && DEPTS[c.at].site === 'hosp' && DEPTS[c.at].kind === 'care' && c.at !== 'opd'

/** Runs before every action: the sheet moves forward, emergency openings close, and late reviews go up. */
export function emrTick(s: State, now: number): State {
  let clin = s.clin, charts = s.charts, ends = s.ends, log = s.log, crits = s.crits
  for (const c of s.crits) {
    // Nobody pressed either button: the doctor is told anyway, and sees that it was not confirmed.
    if (c.st === 'check' && now - c.at >= CRITICAL_TIME.confirm * 60_000) crits = swap(crits, c.id, { st: 'sent', sent: c.at + CRITICAL_TIME.confirm * 60_000 })
    const x = crits.find((y) => y.id === c.id)!, up = x.st === 'sent' && !x.up && now - x.sent! >= CRITICAL_TIME.ack * 60_000 ? bossOf(x.to) : null
    if (up) { crits = swap(crits, c.id, { up }); log = [...log, { ts: now, who: l('المنصة', 'The platform'), what: l(`قيمة حرجة لم يطّلع عليها الطبيب، وصُعّدت إلى ${titleOf(up).ar}`, `A critical value nobody opened went up to ${titleOf(up).en}`) }] }
  }
  for (const [pid, c] of Object.entries(s.clin)) {
    const ch = s.charts[pid]
    if (!ch || !inWard(ch)) continue
    const last = Math.max(now, ...c.doses.map((d) => d.due)) , more = last > now + AHEAD / 2 ? [] : activeMeds(ch).flatMap((m) => sheet(m, Math.max(last, Math.max(0, ...c.doses.filter((d) => d.med === m.id).map((d) => d.due)) + ((REGIMEN[m.id]?.every ?? 0) / 2) * HR), now + AHEAD)).filter((d) => !c.doses.some((y) => y.id === d.id))
    if (more.length) clin = { ...clin, [pid]: { ...c, doses: [...c.doses, ...more] } }
  }
  for (const e of s.ends) {
    const ch = charts[e.pid]
    if (e.until <= now && ch?.glass.includes(e.dept) && !ends.some((y) => y.id !== e.id && y.pid === e.pid && y.dept === e.dept && y.until > now)) { charts = { ...charts, [e.pid]: note({ ...ch, glass: ch.glass.filter((d) => d !== e.dept) }, e.dept, l('انتهى وقت الفتح الطارئ وأُغلق الملف', 'Emergency access ended and the record closed'), now) } }
    if (e.st === 'open' && e.due <= now && !e.up) { const to = reviewer(bossOf(e.to), e.by); ends = swap(ends, e.id, { up: true, to: to ?? e.to }); log = [...log, { ts: now, who: l('المنصة', 'The platform'), what: l(`تأخرت مراجعة فتح طارئ وصُعّدت إلى ${titleOf(to ?? e.to).ar}`, `A late emergency review went up to ${titleOf(to ?? e.to).en}`) }] }
  }
  return clin === s.clin && charts === s.charts && ends === s.ends && crits === s.crits ? s : { ...s, clin, charts, ends, crits, log }
}
/** Never the person who opened the record, and never their direct manager. */
export function reviewer(from: string | null, by: string): string | null { let x = from; while (x && (x === by || x === bossOf(by))) x = bossOf(x); return x }

/** What follows from actions handled elsewhere: results become numbers, new medicines get hours, and beds are freed. */
export function emrAfter(prev: State, next: State, a: { t: string } & Record<string, unknown>, now: number): State {
  let s = next
  const c = capNow(s), pid = s.hospPid
  if (a.t === 'hosp' && !s.stop) {
    const named = !!a.pid, tab: EmrTab = a.tab === 'ask' ? 'orders' : a.tab === 'end' ? 'end' : 'sum', serve = DEPTS[s.dept].kind !== 'care'
    s = { ...s, emr: { view: named && !(serve && prev.screen !== 'hospital') ? 'file' : sideOf(s) === 'unit' && !named ? 'queue' : 'work', tab } }
    if (named && c && !c.pid && s.views.length > prev.views.length) s = { ...s, views: s.views.map((v, i) => (i === s.views.length - 1 ? { ...v, as: titleOf(c.id) } : v)) }
  }
  if (a.t === 'glass' && !s.stop && c && !c.pid && s.charts[pid] !== prev.charts[pid]) {
    const place = parse(c.id).place, first = place.startsWith('f:') && parse(c.id).post.seat === 'hosp' ? make('privacy', place) : bossOf(c.id), to = reviewer(first, c.id) ?? 'minister@top', id = `en${s.seq + 1}`, who = face(s, c.id)
    s = { ...s, seq: s.seq + 1, ends: [{ id, pid, by: c.id, dept: s.dept, why: String(a.why).trim(), at: now, until: now + EMERGENCY.hours * HR, due: now + EMERGENCY.reviewHours * HR, to, st: 'open'}, ...s.ends], views: [...s.views, { pid, who: DEPTS[s.dept].name, ts: now, as: who.title, why: String(a.why).trim() }], msgs: [...s.msgs, { id, pid, kind: 'sms', ts: now, text: l(`فُتح ملفك في حالة طارئة بقسم ${DEPTS[s.dept].name.ar}. سيُراجع السبب وتصلك النتيجة.`, `Your record was opened in an emergency at ${DEPTS[s.dept].name.en}. The reason will be reviewed and you will be told.`) }] }
  }
  if (s.charts === prev.charts) return s
  for (const [id, ch] of Object.entries(s.charts)) {
    const was = prev.charts[id]
    if (was === ch) continue
    let k = s.clin[id] ?? blankClin(now), beds = s.beds
    const k0 = k, unit = ch.at ?? s.dept, meta = (n: string): Meta => ({ id: `${n}${s.seq}-${id}`, by: c && !c.pid ? c.id : 'chemist@f:mal', at: now, upd: now, v: 1, unit })
    for (const o of ch.orders) if (o.status === 'done' && was?.orders.some((y) => y.id === o.id && y.status !== 'done') && RESULT[o.item]) k = { ...k, labs: [...k.labs, { ...meta('lb'), val: o.critical ? RESULT[o.item].bad : RESULT[o.item].ok }] }
    if (inWard(ch)) for (const m of activeMeds(ch)) if (!was || !activeMeds(was).some((y) => y.id === m.id)) k = { ...k, doses: [...k.doses, ...firstSheet(m, now).filter((d) => !k.doses.some((y) => y.id === d.id))] }
    if (was && was.at !== ch.at) {
      if (!was.at && ch.at) k = { ...k, since: now, triage: undefined, before: activeMeds(ch).map((m) => m.id), dr: null, bed: null, op: undefined }
      const bed = beds.find((b) => b.pid === id)
      if (bed && bed.dept !== ch.at) { beds = swap(beds, bed.id, { st: 'clean', pid: undefined, out: undefined }); k = { ...k, bed: null } }
      if (!ch.at && was.at && DEPTS[was.at].site === 'hosp') s = { ...s, ups: [{ id: `up${s.seq}`, pid: id, due: now + 7 * DAY, what: l(`متابعة بعد الخروج من ${DEPTS[was.at].name.ar}`, `Follow-up after leaving ${DEPTS[was.at].name.en}`) }, ...s.ups] }
    }
    if (k !== k0 || beds !== s.beds) s = { ...s, clin: { ...s.clin, [id]: k }, beds }
  }
  return s
}

// ---- Writing in the record ----
/** Each role opens the record at what it came for. The safety strip stays above every tab. */
export const startTab = (post: string | null): EmrTab => (post === 'diet' ? 'vit' : ['pharm', 'cpharm', 'oncpharm', 'ivpharm', 'drugpharm'].includes(post ?? '') ? 'meds' : ['nurse', 'charge', 'oncnurse', 'midwife'].includes(post ?? '') ? 'nurse' : 'sum')
/** What could hurt this patient, read from what the team already recorded. */
export function dangers(s: State, pid: string): { fall: boolean; food: boolean; high: L[]; cr: number } {
  const c = chartOf(s, pid), k = clinOf(s, pid)
  return { fall: (k.fall?.length ?? 0) > 1, food: !!k.skin?.includes(2) || s.tx.some((x) => x.pid === pid && x.status === 'open' && ['diet1', 'diet3', 'diet4'].includes(x.type)), high: c.meds.filter((m) => !m.stopped && REGIMEN[m.id]?.high).map((m) => m.name), cr: c.creatinine }
}
export function emr(s: State, a: { t: string }, now: number): State | null {
  const x = a as EmrAction
  if (!EMR_ACTS.includes(x.t)) return null
  const cap = capNow(s)
  if (x.t === 'emr') {
    const pid = x.pid ?? s.hospPid, st: State = { ...s, stop: null, hospPid: pid, emr: { view: x.view ?? (x.pid ? 'file' : s.emr.view), tab: x.tab ?? (x.pid ? startTab(cap && !cap.pid ? parse(cap.id).post.id : null) : s.emr.tab) } }
    return x.pid && cap && !cap.pid && access(chartOf(s, pid), s.dept) === 'full' ? { ...st, seq: s.seq + 1, views: [...s.views, { pid, who: DEPTS[s.dept].name, ts: now, as: titleOf(cap.id) }] } : st
  }
  const me = cap && !cap.pid ? cap.id : null, w = me ? nameOfPerson(me) : l('زائر', 'Visitor'), refuse = (id: string, ar: string, en: string) => halt(s, now, w, no(id, ar, en))
  if (!me) return refuse('access', 'سجّل الدخول أولًا', 'Sign in first')
  const kind = cap!.kind
  // Actions that are not about the open record.
  switch (x.t) {
    case 'endRule': {
      const e = s.ends.find((y) => y.id === x.id)
      if (!e || e.st !== 'open') return s
      if (me === e.by || me === bossOf(e.by)) return refuse('sod', 'لا يراجع الفتح من قام به ولا مديره المباشر', 'Neither the person who opened it nor their manager may review it')
      if (me !== e.to) return refuse('access', `المراجعة لدى ${titleOf(e.to).ar}`, `The review is with the ${titleOf(e.to).en}`)
      if (!x.note.trim()) return refuse('reason', 'اكتب نتيجة المراجعة', 'Write the outcome of the review')
      const st = did(s, now, w, x.ok ? 'مراجعة فتح طارئ: مبرر' : 'مراجعة فتح طارئ: غير مبرر، وأُحيل إلى التحقيق', x.ok ? 'Emergency opening reviewed: justified' : 'Emergency opening reviewed: not justified, sent to investigation', { ends: swap(s.ends, e.id, { st: x.ok ? 'ok' : 'bad', note: x.note.trim(), seen: now }) })
      return tell({ ...st, cases: x.ok ? s.cases : [{ id: `q${s.seq + 1}`, pid: e.pid, kind: 'tip' as const, by: e.dept, text: l(`فتح طارئ غير مبرر، للتحقيق. ${x.note.trim()}`, `Unjustified emergency opening, for investigation. ${x.note.trim()}`), status: 'open' as const }, ...s.cases], msgs: [...s.msgs, { id: `m${s.seq + 1}`, pid: e.pid, kind: 'sms', ts: now, text: x.ok ? l('روجع فتح ملفك في حالة الطوارئ. كان له ما يبرره.', 'The emergency opening of your record was reviewed. It was justified.') : l('روجع فتح ملفك. لم يكن مبررًا، وأُحيل إلى التحقيق.', 'The opening of your record was reviewed. It was not justified and is being investigated.') }] }, x.ok ? 'green' : 'yellow', 'سُجلت النتيجة، ووصلت رسالة إلى المريض', 'Outcome recorded, and the patient was told')
    }
    case 'bedMove': {
      const b = s.beds.find((y) => y.id === x.bed), ch = chartOf(s, x.pid), k = clinOf(s, x.pid)
      if (!b || !s.charts[x.pid]) return s
      if (b.st !== 'free') return refuse('dup', b.st === 'clean' ? 'السرير تحت التنظيف' : 'السرير مشغول', b.st === 'clean' ? 'The bed is being cleaned' : 'The bed is taken')
      if (k.iso && !b.iso) return refuse('checklist', 'المريض معزول، ويحتاج إلى سرير عزل', 'The patient is isolated and needs an isolation bed')
      if (!ch.at || DEPTS[ch.at].site !== 'hosp') return refuse('access', 'سجّل وصول المريض أولًا', 'Record the arrival first')
      const moved = ch.at !== b.dept, n = nameOf(s, x.pid), beds = s.beds.map((y) => (y.id === b.id ? { ...y, st: 'busy' as const, pid: x.pid } : y.pid === x.pid ? { ...y, st: 'clean' as const, pid: undefined, out: undefined } : y))
      return tell(did(s, now, w, `${n.ar}: ${DEPTS[b.dept].name.ar}، سرير ${b.n}`, `${n.en}: ${DEPTS[b.dept].name.en}, bed ${b.n}`, { beds, clin: { ...s.clin, [x.pid]: { ...k, bed: b.id } }, charts: moved ? { ...s.charts, [x.pid]: note({ ...ch, at: b.dept }, b.dept, l(`نقل إلى ${DEPTS[b.dept].name.ar}`, `Moved to ${DEPTS[b.dept].name.en}`), now, 'visit') } : s.charts }), 'green', moved ? 'نُقل المريض، والسرير السابق للتنظيف' : 'سُكّن المريض في السرير', moved ? 'Patient moved. The old bed goes to cleaning' : 'The patient has a bed')
    }
    case 'bedReady': return did(s, now, w, `سرير جاهز: ${x.bed}`, `Bed ready: ${x.bed}`, { beds: s.beds.map((b) => (b.id === x.bed && b.st === 'clean' ? { ...b, st: 'free' as const } : b)) })
    case 'bedOut': return { ...s, seq: s.seq + 1, stop: null, beds: s.beds.map((b) => (b.id === x.bed && b.pid ? { ...b, out: now + x.days * DAY } : b)) }
    case 'lineNext': {
      const q = s.line.find((y) => y.pid === x.pid && !y.done)
      if (!q) return s
      const end = q.at >= STEPS.length - 1
      return tell({ ...s, seq: s.seq + 1, stop: null, line: s.line.map((y) => (y === q ? { ...y, done: end || undefined, at: end ? y.at : y.at + 1, ts: [...y.ts, now] } : y)), ...(end ? { clin: { ...s.clin, [x.pid]: { ...clinOf(s, x.pid), prog: { ...clinOf(s, x.pid).prog, seen: now } } } } : {}) }, 'green', end ? 'انتهت زيارة اليوم' : `انتقل إلى: ${STEPS[q.at + 1].ar}`, end ? 'Today’s visit is finished' : `Moved to: ${STEPS[q.at + 1].en}`)
    }
    case 'upDone': return did(s, now, w, 'تمت متابعة بعد الخروج', 'Follow-up after discharge done', { ups: swap(s.ups, x.id, { done: true }) })
  }
  // Everything below writes in the open record, so the person must be treating this patient now.
  const pid = s.hospPid, k = clinOf(s, pid), ch = chartOf(s, pid), n = nameOf(s, pid), p = patientOf(s, pid), dept = s.dept
  if (!s.charts[pid] || access(ch, dept) !== 'full') return refuse('access', 'الملف للفريق المعالج الآن فقط', 'The record is for the team treating the patient now')
  const need = (role: 'doctor' | 'nurse' | 'both'): State | null => (role === 'both' ? ['doctor', 'nurse'].includes(kind) : kind === role) ? null : refuse('access', role === 'nurse' ? 'هذا الإجراء من التمريض' : role === 'doctor' ? 'هذا الإجراء من الطبيب المعالج' : 'هذا الإجراء من الطبيب أو التمريض', role === 'nurse' ? 'Nurses do this' : role === 'doctor' ? 'The treating doctor does this' : 'A doctor or a nurse does this')
  const save = (q: Partial<Clin>, c: Chart = ch): Partial<State> => ({ clin: { ...s.clin, [pid]: { ...k, ...q } }, ...(c === ch ? {} : { charts: { ...s.charts, [pid]: c } }) }), meta = (id: string): Meta => ({ id: `${id}${s.seq + 1}`, by: me, at: now, upd: now, v: 1, unit: dept }), ok = (ar: string, en: string, q: Partial<Clin>, c?: Chart) => did(s, now, w, `${ar} · ${n.ar}`, `${en} · ${n.en}`, save(q, c))
  switch (x.t) {
    case 'vitals': {
      const bad = need('both'); if (bad) return bad
      const wrong = (Object.keys(SIGNS) as Sign[]).find((q) => !(q === 'sys' || q === 'dia') || x.v.sys ? !(x.v[q] >= POSSIBLE[q][0] && x.v[q] <= POSSIBLE[q][1]) : false)
      if (wrong || (x.v.sys && x.v.dia >= x.v.sys)) return refuse('evidence', `قراءة غير ممكنة: ${SIGNS[wrong ?? 'dia'].name.ar}. أعد القياس`, `Not possible: ${SIGNS[wrong ?? 'dia'].name.en}. Measure again`)
      const v: Observation = { ...meta('ob'), ...x.v }, sc = scoreFor(p, v), off = alarms(p, v), hot = criticalSigns(p, v), sleepy = drowsy(p, v), open = critOf(s, pid)
      const what = l([...hot.map((q) => `${SIGNS[q].name.ar} ${v[q]}`), ...(sleepy ? ['غير واعٍ تمامًا'] : [])].join('، '), [...hot.map((q) => `${SIGNS[q].name.en} ${v[q]}`), ...(sleepy ? ['not fully awake'] : [])].join(', ')), bad3 = hot.length > 0 || sleepy
      // The second reading decides a value that was waiting to be checked. Both stay in the record.
      const crits: Crit[] = open ? swap(s.crits, open.id, { obs: [...open.obs, v.id], ...(bad3 ? { x: what, ...(open.st === 'check' ? { st: 'sent' as const, sure: true, sent: now } : {}) } : open.st === 'check' ? { st: 'clear' as const } : {}) }) : bad3 ? [{ id: `cv${s.seq + 1}`, pid, dept, by: me, at: now, obs: [v.id], x: what, st: 'check', to: k.dr ?? workerIn(dept) }, ...s.crits] : s.crits
      const st = { ...ok('تسجيل علامات حيوية', 'Vital signs recorded', { vit: [...k.vit, v] }), crits }
      if (bad3) return open ? tell(st, 'red', `أُبلغ الطبيب: ${what.ar}`, `Doctor notified: ${what.en}`) : tell(st, 'red', `قيمة حرجة: ${what.ar}. أعد القياس أو أكّدها`, `Critical value: ${what.en}. Measure again or confirm it`)
      if (off.length) return tell(st, 'red', `خارج حدود الفئة: ${signs(off).ar}. ظهرت في قائمة الطبيب`, `Outside the limits: ${signs(off).en}. It is on the doctor’s list`)
      return sc && sc.level !== 'green' ? tell(st, sc.level, `درجة الإنذار ${sc.n}. ظهرت في قائمة الطبيب`, `Warning score ${sc.n}. It is on the doctor’s list`) : tell(st, 'green', 'سُجلت العلامات الحيوية', 'Vital signs recorded')
    }
    case 'critSure': {
      const bad = need('both'), c = s.crits.find((y) => y.pid === pid && y.st === 'check' && (y.id === x.id || x.id === '@')); if (bad || !c) return bad ?? s
      return tell({ ...ok(`قيمة حرجة مؤكدة: ${c.x.ar}`, `Critical value confirmed: ${c.x.en}`, {}), crits: swap(s.crits, c.id, { st: 'sent', sure: true, sent: now }) }, 'red', 'أُبلغ الطبيب', 'Doctor notified')
    }
    case 'critSeen': {
      const bad = need('doctor'), c = s.crits.find((y) => y.pid === pid && y.st === 'sent' && (y.id === x.id || x.id === '@')); if (bad || !c) return bad ?? s
      return tell({ ...ok(`اطّلع الطبيب على قيمة حرجة: ${c.x.ar}`, `Critical value seen by the doctor: ${c.x.en}`, {}), crits: swap(s.crits, c.id, { st: 'seen', seenBy: me, seenAt: now }) }, 'green', 'سُجل اطلاعك ووقته', 'Recorded, with your name and the time')
    }
    case 'noteNew': {
      const t = NOTES[x.kind], bad = need(t.who); if (bad) return bad
      const f = x.f.map((y) => y.trim())
      if (f.length < t.f.length || f.some((y) => !y)) return refuse('reason', 'أكمل خانات الملاحظة قبل التوقيع', 'Complete the note before signing')
      return tell(ok(`توقيع ${t.name.ar}`, `${t.name.en} signed`, { notes: [{ ...meta('nt'), kind: x.kind, f, adds: [] }, ...k.notes], ...(t.who === 'doctor' && !k.dr ? { dr: me } : {}) }), 'green', 'وُقّعت الملاحظة وأُغلقت. التصحيح بالإضافة فقط', 'Signed and locked. Corrections are additions')
    }
    case 'noteAdd': {
      const bad = need('both'); if (bad) return bad
      return x.text.trim() ? ok('إضافة إلى ملاحظة موقعة', 'Addition to a signed note', { notes: k.notes.map((y) => (y.id === x.id ? { ...y, upd: now, v: y.v + 1, adds: [...y.adds, { by: me, at: now, text: x.text.trim() }] } : y)) }) : refuse('reason', 'اكتب الإضافة', 'Write the addition')
    }
    case 'condAdd': {
      const bad = need('doctor'), d = DX.find((y) => y.code === x.code); if (bad) return bad
      if (!d) return refuse('reason', 'اختر التشخيص من القائمة', 'Pick the diagnosis from the list')
      const suit = fits(s, pid, { dx: d.code }, now)
      if (suit.v === 'no') return refuse('fit', suit.why!.ar, suit.why!.en)
      if (k.conds.some((y) => y.code === d.code && !y.end)) return refuse('dup', 'التشخيص مسجل بالفعل', 'This diagnosis is already recorded')
      return ok(`تشخيص: ${d.name.ar}`, `Diagnosis: ${d.name.en}`, { conds: [{ ...meta('cn'), code: d.code, since: now }, ...k.conds] }, { ...ch, problems: ch.problems.some((y) => y.en === d.name.en) ? ch.problems : [...ch.problems, d.name] })
    }
    case 'condEnd': {
      const bad = need('doctor'), q = k.conds.find((y) => y.id === x.id); if (bad || !q) return bad ?? s
      const d = DX.find((y) => y.code === q.code)!
      return x.why.trim() ? ok(`إنهاء تشخيص: ${d.name.ar}`, `Diagnosis ended: ${d.name.en}`, { conds: swap(k.conds, q.id, { end: now, why: x.why.trim(), upd: now, v: q.v + 1 }) }, { ...ch, problems: ch.problems.filter((y) => y.en !== d.name.en) }) : refuse('reason', 'اكتب سبب إنهاء التشخيص', 'Write why the diagnosis ended')
    }
    case 'orderSet': {
      const bad = need('doctor'); if (bad) return bad
      let c = ch, i = 0
      if (!x.items.length) return refuse('reason', 'اختر طلبًا واحدًا على الأقل', 'Choose at least one order')
      for (const y of x.items) {
        const dx = x.dx || knownDx(c)
        if (needsReason(y.id) && (!dx || !x.why.trim())) return refuse('reason', 'اختر التشخيص واكتب السبب الطبي', 'Pick the diagnosis and write the medical reason')
        const z = place(c, y.id, dept, y.why, bodyOf(p, now), `o${s.seq + 1}-${i}`, now)
        if ('control' in z) return halt(s, now, w, { control: z.control, msg: l(`${ITEMS[y.id].name.ar}: ${z.msg.ar}`, `${ITEMS[y.id].name.en}: ${z.msg.en}`) })
        c = { ...z, orders: z.orders.map((o) => (o.id === `o${s.seq + 1}-${i}` ? { ...o, dx: dx || undefined } : o)) }; i++
      }
      return tell({ ...ok(`مجموعة طلبات (${i})`, `Order set (${i})`, {}, c), emr: { ...s.emr, tab: 'orders' } }, 'green', 'وصل كل طلب إلى قسمه', 'Each order reached its department')
    }
    case 'diet': return need('doctor') ?? ok('تعديل التغذية', 'Diet changed', { diet: x.id })
    case 'triage': return need('both') ?? ok(`تصنيف الطوارئ: ${x.level}`, `Triage level: ${x.level}`, { triage: x.level })
    case 'dose': {
      const bad = need('nurse'), d = k.doses.find((y) => y.id === x.id) ?? (x.id[0] === '@' ? openDoses(k, ch).find((y) => y.med === x.id.slice(1)) : undefined), m = d && activeMeds(ch).find((y) => y.id === d.med), why = x.why?.trim() ?? ''; if (bad) return bad
      if (!d || d.st) return s
      if (!m) return refuse('checklist', 'أوقف الطبيب هذا الدواء', 'The doctor stopped this medicine')
      if (x.how !== 'give') return why ? ok(`جرعة لم تُعطَ: ${m.name.ar}`, `Dose not given: ${m.name.en}`, { doses: swap(k.doses, d.id, { st: x.how, by: me, at: now, why }) }) : refuse('reason', 'اكتب سبب عدم إعطاء الجرعة', 'Write why the dose was not given')
      const w = warnings(m.id, ch, bodyOf(p, now), now), hard = w.find((y) => y.hard), hand = w.find((y) => y.control === 'allergy')
      if (hard) return refuse(hard.control, hard.msg.ar, hard.msg.en)
      if (hand && !why) return refuse('allergy', `${hand.msg.ar}، واكتب نتيجة المراجعة`, `${hand.msg.en}, and write what you found`)
      if (x.five < 5) return refuse('checklist', 'أكّد المريض والدواء والجرعة والطريق والوقت', 'Confirm the patient, medicine, dose, route and time')
      if (d.due > now + DOSE_TIME.early * 60_000) return refuse('checklist', 'لم يحن وقت هذه الجرعة بعد', 'It is too early for this dose')
      if (REGIMEN[m.id]?.high && (!x.second || x.second === me)) return refuse('twoperson', 'دواء عالي الخطورة: يلزم تأكيد زميل آخر', 'High-risk medicine: a colleague must confirm')
      const late = lateDose(d, now)
      if (late && !why) return refuse('reason', 'الجرعة متأخرة. اكتب السبب', 'The dose is late. Write the reason')
      return tell(ok(`إعطاء ${m.name.ar}`, `${m.name.en} given`, { doses: swap(k.doses, d.id, { st: late ? 'late' : 'given', by: me, at: now, second: x.second, why: why || undefined }) }), 'green', 'سُجلت الجرعة باسمك ووقتها', 'Dose recorded with your name and the time')
    }
    case 'doseFix': {
      // A recorded dose is never unticked. The first entry stays, and the correction sits beside it.
      const bad = need('nurse'), d = k.doses.find((y) => y.id === x.id); if (bad || !d?.st) return bad ?? s
      if (!x.why.trim()) return refuse('reason', 'اكتب سبب التصحيح', 'Write why it is being corrected')
      const was = d.fixes?.at(-1)?.st ?? d.st
      if (was === x.st) return refuse('dup', 'هذه هي الحالة المسجلة بالفعل', 'This is already what is recorded')
      return tell(ok(`تصحيح جرعة مسجلة: ${ITEMS[d.med].name.ar}`, `Recorded dose corrected: ${ITEMS[d.med].name.en}`, { doses: swap(k.doses, d.id, { fixes: [...(d.fixes ?? []), { by: me, at: now, was, st: x.st, why: x.why.trim() }] }) }), 'green', 'أُضيف التصحيح، وبقي التسجيل الأول', 'Correction added. The first entry stays')
    }
    case 'taskNew': return need('both') ?? (x.name.trim() ? ok(`مهمة تمريض: ${x.name.trim()}`, `Nursing task: ${x.name.trim()}`, { tasks: [...k.tasks, { id: `tk${s.seq + 1}`, name: l(x.name.trim(), x.name.trim()), due: now + x.hours * HR }] }) : refuse('reason', 'اكتب المهمة', 'Write the task'))
    case 'taskDone': {
      const bad = need('nurse'), t = k.tasks.find((y) => y.id === x.id); if (bad || !t || t.done) return bad ?? s
      return ok(`مهمة تمت: ${t.name.ar}`, `Task done: ${t.name.en}`, { tasks: [...swap(k.tasks, t.id, { done: { by: me, at: now } }), ...(t.every ? [{ id: `tk${s.seq + 1}`, name: t.name, every: t.every, due: now + t.every * HR }] : [])] })
    }
    case 'risk': return need('nurse') ?? ok('تقييم خطر السقوط وقرح الفراش', 'Fall and pressure ulcer risk assessed', { fall: x.fall, skin: x.skin, risk: { by: me, at: now } })
    case 'fluid': return need('nurse') ?? (x.in >= 0 && x.out >= 0 && x.in + x.out > 0 && x.in <= 5000 && x.out <= 5000 ? ok('توازن السوائل', 'Fluid balance', { io: [...k.io, { at: now, by: me, in: x.in, out: x.out }] }) : refuse('evidence', 'اكتب كمية ممكنة بالمللي', 'Write a possible amount in ml'))
    case 'careNew': return need('nurse') ?? (x.name.trim() ? ok('بند في خطة الرعاية', 'Care plan item', { care: [...k.care, { name: l(x.name.trim(), x.name.trim()), by: me, at: now }] }) : refuse('reason', 'اكتب البند', 'Write the item'))
    case 'careEnd': return need('nurse') ?? ok('انتهى بند في خطة الرعاية', 'Care plan item ended', { care: k.care.map((y, i) => (i === x.i ? { ...y, end: now } : y)) })
    case 'handover': {
      const bad = need('nurse'); if (bad) return bad
      if (x.f.some((y) => !y.trim())) return refuse('checklist', 'أكمل خانات التسليم الأربع', 'Complete the four handover fields')
      if (x.to === me) return refuse('twoperson', 'سلّم النوبة إلى زميل آخر', 'Hand over to a colleague')
      return tell(ok('تسليم نوبة', 'Shift handover', { hand: [{ ...meta('hd'), to: x.to, f: x.f }, ...k.hand] }), 'green', 'سُجل التسليم باسم الطرفين', 'Handover recorded for both people')
    }
    case 'preop': return need('both') ?? ok(`قبل العملية: ${PREOP[x.i].ar}`, `Before the operation: ${PREOP[x.i].en}`, { op: { ...(k.op ?? { pre: [] }), pre: [...new Set([...(k.op?.pre ?? []), x.i])] } })
    case 'opNote': case 'wake': {
      const bad = need(x.t === 'opNote' ? 'doctor' : 'nurse'); if (bad) return bad
      if ((k.op?.pre.length ?? 0) < PREOP.length) return refuse('checklist', 'فحص ما قبل العملية لم يكتمل', 'The pre-operation check is not complete')
      return x.text.trim() ? ok(x.t === 'opNote' ? 'ملاحظة العملية' : 'متابعة الإفاقة', x.t === 'opNote' ? 'Operation note' : 'Recovery', { op: { ...k.op!, [x.t === 'opNote' ? 'note' : 'wake']: { by: me, at: now, text: x.text.trim() } } }) : refuse('reason', 'اكتب الملاحظة', 'Write the note')
    }
    case 'vaccGive': {
      const bad = need('both'), v = VACCINES.find((y) => y.id === x.id); if (bad || !v || !k.prog.born || k.prog.vacc?.[v.id]) return bad ?? s
      if (k.prog.born + v.m * 30.4 * DAY > now + 3 * DAY) return refuse('checklist', 'لم يحن موعد هذا التطعيم بعد', 'This vaccine is not due yet')
      // The demo holds no list of vaccine reactions, so any recorded allergy needs a person's written check.
      const g = ch.allergies.find((y) => y.type === 'food' || y.type === 'drug'), seen = x.note?.trim()
      if (g && !seen) return refuse('allergy', `لديه حساسية: ${g.name.ar}. راجع موانع التطعيم واكتب النتيجة`, `Recorded allergy: ${g.name.en}. Check the vaccine and write what you found`)
      return tell(ok(`تطعيم: ${v.name.ar}`, `Vaccine: ${v.name.en}`, { prog: { ...k.prog, vacc: { ...k.prog.vacc, [v.id]: now } } }, note(ch, dept, l(`تطعيم: ${v.name.ar}${seen ? ` · مراجعة الحساسية: ${seen}` : ''}`, `Vaccine: ${v.name.en}${seen ? ` · allergy check: ${seen}` : ''}`), now, 'vacc')), 'green', 'سُجلت الجرعة، وظهر الموعد التالي', 'Dose recorded. The next date is shown')
    }
    case 'weigh': {
      const bad = need('both'); if (bad) return bad
      if (!(x.kg > 1 && x.kg < 250)) return refuse('evidence', 'اكتب وزنًا ممكنًا بالكيلوجرام', 'Write a possible weight in kilograms')
      const g = k.prog.born ? [...(k.prog.growth ?? []), [Math.round(((now - k.prog.born) / DAY / 30.4) * 10) / 10, x.kg] as [number, number]] : k.prog.growth
      return ok('تسجيل الوزن', 'Weight recorded', { weight: x.kg, weighed: now, prog: { ...k.prog, growth: g } })
    }
  }
  return null
}
export const setById = (id: string) => ORDER_SETS.find((y) => y.id === id)!
