import { capNow } from './accounts'
import { chartOf } from './platform'
import { ITEMS } from './hospital'
import { DAY, did, halt, no, tell } from './kit'
import { parse } from './people'
import { l, type L } from './rules'
import type { State } from './state'
import { stepAt } from './work'

// How we know that something really happened, by whom, where and when. The stronger the risk, the stronger the evidence.
export type Grade = 0 | 1 | 2 | 3 | 4
export const GRADES: L[] = [l('قول الشخص', 'What the person says'), l('المكان أو الوقت من الجهاز', 'Place or time from the device'), l('رمز متغير يُقرأ في المكان', 'A changing code read on the spot'), l('هوية مؤكدة', 'A confirmed identity'), l('شخصان، أو شخص وجهاز طبي', 'Two people, or a person and a medical device')]
/** One action and the evidence behind it. The place is the facility only, never an exact location. */
export interface Proof { id: string; act: string; need: Grade; got: Grade; ts: number; place: string; by: string; why?: string }
export interface Alarm { id: string; ts: number; pid: string; dept: string; what: L }
export interface ProofState { proofs: Proof[]; alarms: Alarm[]; /** Whether the code scanners work. When they do not, care goes on and the reason is kept. */ scanner: boolean }
export type ProofAction = { t: 'scanner'; on: boolean }

const list = (g: Grade, xs: string) => xs.trim().split(/\s+/).map((x) => [x, g] as const)
/** The evidence each action on a patient, on money or on a medicine needs. */
export const NEED: Record<string, Grade> = Object.fromEntries([
  ...list(0, 'cmpSay doseMark symptom noSymptoms meds apPrep apSure physioSave familyStart sos away'),
  ...list(1, 'apBook apWait apMove apOff apLate apGone refBook postpone callDoctor ambulance phoned verified windowExpired taskNew upDone repeat'),
  ...list(2, 'apHere apOpen openVisit finish measure vitals weigh smTake smStep smAgain dose doseFix rxGive rxMake rxHome rxTo packGive pack vaccGive triage bedMove bedReady bedOut refArrive refPass refAgain arriveHosp devAsk devBack fluid risk careNew careEnd taskDone wake lineNext stockUse stripSend shipNew devMove orderOp handover txRow txAct'),
  ...list(3, 'loginPw loginFace apDone consent order orderSet leaveHosp allergy stopMed condAdd condEnd noteNew noteAdd opNote glass merge oldPaper unknown docDose docRefer docAmbulance docClose docContact rvOp rvSet rvAnswer rvUrgent conNew conTake conAnswer conDid critSure critSeen diet preop preAsk preRule billSend billFix billRule tryPay ask answer examine examined payAdd payMove grantUse rightsPay spend dealPay lineMove actCost actLine actOk errNew errAppeal alternative rxAlt reorder short lotTell assetSet delegate agent docIssue docMissing addPatient openFile emr txStart txMet'),
  ...list(4, 'shipGot'),
])
/** Everything else: moving between pages, and office work that keeps its own signature and number. */
export const FREE = 'nav try filmDay lang sim toast reset big story job step tested leave clearStop door sign signOut passOff idea tree md net pl hub seat hosp hr docLate letterLate txLate txWhen txNudge txOff mdDue fraudBatch voice reminder reply noReply sevenDays remind tip fateSet prac rotaSet pracWhy site siteVisit violTold violPub visitPlan siteOpt me whom need door5 rsNew rsLook rsSend rsDrop rsAppeal rsSign rsCopy rsSecond rsClose rsLeave rsRows rsAbroad rsSeen rsKeep rsVar rsOk rsBoard rsGo rsBreach rsOut rsJudge rsAgainFor rsPub rsReply rsRule rsNo rsAsk ckAsk ckReply ckClose ckNote ckDid ckEnd ckLimit ckAllow ckOpen ckEdit ckLook ckSeen rpAsk rpNames rpRows rpSave rpSet rpRead rpTurn rpTask rpDone rpAgain rpFile rpSend rpEdit rpFix fwWrong fwWarn fwPlan fwHome fwRead fwShare fwShareEnd fwCut fwFix fwGive meetOut meetVote meetEnd meetDone meetAdd askReset unlock sessionEnd dash alertOpen sound tick endRule letterSee letterNew letterOp letterEdit circNew circOp qualNew hrAsk qualOp hrRule seatNew seatHere seatScore ideaReply ordNew ordJudge ordDue svcStop svcBack ordOp rollSet rollSend rollRule reqNew reqOp dataSend revReject revNew revDoc revGive revFind revPlan revFix revClose rec wfRun wfMove wfApprove actNew actLink planSend dealNew dealOffer dealAmend dealAmendOk dealExt dealStep dealShift indSet mo flowSave flowSubmit flowReview flowPublish mdDraft mdRule rung seatState grant grantEnd drawSample caseResult aud audStart flowAdvise ctlTest ctlRun passGive passEnd passOpen scanner'.split(' ')
type Act = { t: string } & Record<string, unknown>
/** Some actions need more than their usual evidence: a second person for blood or a high-risk medicine, a named decision, a newborn who leaves. */
export function needOf(s: State, a: Act): Grade {
  const g = NEED[a.t] ?? 0
  if (a.t === 'txAct' || a.t === 'txRow') { const x = s.tx.find((y) => y.id === a.id), st = x?.steps[x.at]; return x && stepAt(x)?.other ? 4 : st && ['approve', 'decide', 'pay'].includes(st.verb) ? 3 : g }
  if (a.t === 'orderOp') { const o = chartOf(s, s.hospPid).orders.find((y) => y.id === a.id); return o && ITEMS[o.item].two ? 4 : g }
  return a.t === 'leaveHosp' && isNewborn(s, s.hospPid, Date.now()) ? 4 : g
}

export const TURN = 30 * 1000
/** A six-digit number for one place or one person that changes every 30 seconds. A photo of an old one does not work. */
export function codeOf(key: string, now: number): string { let h = 5381; for (const c of `${key}#${Math.floor(now / TURN)}`) h = (h * 33 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1_274_126_177) >>> 0; return String(h % 1_000_000).padStart(6, '0') }
export const codeOk = (key: string, code: string | undefined, now: number) => code?.trim() === codeOf(key, now)

const motherOf = (s: State, pid: string) => Object.entries(s.charts).find(([, c]) => c.births?.some((b) => b.kid === pid))?.[0]
export const isNewborn = (s: State, pid: string, now: number) => { const p = s.patients.find((x) => x.id === pid); return !!p && !pid.startsWith('u') && now - p.born <= 28 * DAY }
/** The number on the wrist. A mother and her newborn wear the same one. */
export function bandOf(s: State, pid: string): string { let h = 17; for (const c of motherOf(s, pid) ?? pid) h = (h * 131 + c.charCodeAt(0)) % 1_000_000; return `B-${String(h).padStart(6, '0')}` }

export function proof(s: State, a: { t: string }, now: number): State | null {
  const x = a as ProofAction
  if (x.t !== 'scanner') return null
  return did(s, now, l('النظام', 'System'), x.on ? 'عاد ماسح الرموز إلى العمل' : 'توقف ماسح الرموز. يستمر العمل ويُسجل السبب', x.on ? 'The code scanner works again' : 'The code scanner stopped. Work goes on and the reason is kept', { scanner: x.on })
}
/** Keeps the evidence of what went through. A broken scanner lowers the grade and is written down. */
export function proofTick(prev: State, next: State, a: Act, now: number): State {
  if (next === prev || next.stop || next.seq === prev.seq) return next
  const need = needOf(prev, a)
  if (need < 2) return next
  const c = capNow(prev), scans = need !== 3, got = scans && !prev.scanner ? 1 : need, at = c && !c.pid ? parse(c.id).place : a.t === 'apHere' ? `f:${prev.appts.find((y) => y.id === a.id)?.fac ?? ''}` : ''
  return { ...next, proofs: [...next.proofs, { id: `pf${next.seq}`, act: a.t, need, got, ts: now, place: at, by: c?.id ?? 'system', ...(got < need ? { why: 'scanner' } : {}) }].slice(-400) }
}
/** How much of each place's work has the evidence it needs. The lowest comes first, because it is the first to review. */
export function shares(s: State, place?: string): { place: string; n: number; met: number; why: number }[] {
  const by = new Map<string, Proof[]>()
  for (const p of s.proofs) if (p.place.startsWith('f:') && (!place || p.place === place)) by.set(p.place, [...(by.get(p.place) ?? []), p])
  return [...by].map(([k, xs]) => ({ place: k, n: xs.length, met: Math.round((xs.filter((x) => x.got >= x.need).length / xs.length) * 100), why: xs.filter((x) => x.got < x.need).length })).sort((x, y) => x.met - y.met)
}
/** A newborn leaves only with the number the mother wears. Anything else is refused and the guards are told. */
export function bandStop(s: State, pid: string, band: string | undefined, now: number): State | null {
  if (!isNewborn(s, pid, now) || band?.trim() === bandOf(s, pid)) return null
  const who = l('سوار المولود', 'Newborn bracelet')
  if (!band?.trim()) return halt(s, now, who, no('evidence', 'امسح سوار الأم قبل خروج المولود', 'Scan the mother’s bracelet before the newborn leaves'))
  const r = halt(s, now, who, no('evidence', 'السوار لا يطابق الأم. لا يخرج المولود، وأُبلغ الأمن', 'The bracelet does not match the mother. The newborn stays, and security was told'))
  return tell({ ...r, alarms: [...r.alarms, { id: `al${r.seq}`, ts: now, pid, dept: s.dept, what: l('سوار مولود لا يطابق سوار الأم', 'A newborn’s bracelet does not match the mother’s') }] }, 'red', 'إنذار أمن: سوار لا يطابق', 'Security alarm: the bracelet does not match')
}
/** An invented month at the two sample facilities. */
export const seedProofs = (now: number): ProofState => ({
  scanner: true, alarms: [],
  proofs: [['f:mal', 40, 37], ['f:tun', 25, 16]].flatMap(([place, n, met]) => Array.from({ length: n as number }, (_, i): Proof => { const good = i < (met as number); return { id: `pf-${place}-${i}`, act: ['vitals', 'dose', 'smTake', 'orderOp'][i % 4], need: 2, got: good ? 2 : 1, ts: now - (i + 1) * DAY / 2, place: place as string, by: 'system', ...(good ? {} : { why: 'scanner' }) } })),
})
