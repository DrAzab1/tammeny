import { capNow, capOf, colleague, DEMO_ALL, fileOwner, placeOfBody, playerOf, workerIn, writerFor, type Cap, type Kind } from './accounts'
import { OPENS, typeOf } from './catalog'
import { mayOpen } from './family'
import { headFor, doneAt, isMine, mayAsk, postsFor } from './duty'
import { holder, type Role } from './flow'
import { halt, no } from './kit'
import { OWNER } from './org'
import { heldBy, partyOf, placeOfParty, type Letter } from './letters'
import { count } from './count'
import { leadOf, limitOf, make, nameOfPerson } from './people'
import { postById } from './posts'
import { heads, rightsOf } from './powers'
import { l } from './rules'
import { grantFor, within } from './seats'
import type { Action, Screen, State } from './state'
import { HOSTS } from './profile/main/hosts'
import { UN } from './profile/main/units'

import { siteOf } from './facility'
import { signStop } from './practice'
import { orderStop } from './track'
import { conActor } from './consult'
import { isReviewer } from './review'
import { stepAt } from './work'
import { meetsOf } from './meets'
// The one table of permissions: post + unit + capacity. The reducer reads it before every action,
// so hiding a button is never what protects the data.
export type Who = 'all' | Kind[]
const CARE: Kind[] = ['doctor', 'nurse', 'pharm', 'lab', 'rad', 'allied', 'desk'], LEAD: Kind[] = ['exec', 'middle', 'upper', 'aide', 'minister'], DESKS: Kind[] = ['office', 'structure', 'auditor', 'insurer']
const STAFF: Kind[] = [...CARE, 'body', 'visitor', 'stock', ...LEAD, ...DESKS], PLAN: Kind[] = [...LEAD, 'office', 'auditor'], NET: Kind[] = [...LEAD, 'office', 'auditor', 'structure'], ASKS: Kind[] = [...LEAD, 'office', 'auditor']

/** Who opens each screen. A screen that is not listed is open to everyone. No manager opens a screen with named patients. */
export const SCREENS: Partial<Record<Screen, Kind[]>> = {
  work: STAFF, affairs: STAFF, me: ['patient'], family: ['patient'], sms: ['patient'], physio: ['patient', 'allied'], login: ['visitor'], visits: ['visitor'], verify: ['visitor', 'patient'], reading: ['visitor', 'patient'],
  hospital: CARE, 'svc-hospital': CARE, doctor: ['doctor'], file: ['doctor', 'nurse', 'visitor', 'pharm', 'auditor'], rx: ['doctor', 'pharm'], review: ['pharm'], 'svc-rx': ['doctor', 'pharm'], refer: ['doctor', 'nurse', 'visitor', 'desk'], samples: ['doctor', 'nurse', 'lab', 'visitor'], unit: ['pharm', 'stock', 'visitor'],
  cover: ['doctor', 'rad', 'desk', 'insurer'], 'svc-claims': ['doctor', 'rad', 'desk', 'insurer'], claims: ['insurer'], hr: STAFF, staff: [...LEAD, 'office', 'structure'], hub: STAFF, letters: STAFF, between: NET, plan: PLAN, flows: NET, tree: STAFF, master: ['structure'], audit: ['auditor'], checks: [...LEAD, 'auditor', 'office'], study: STAFF, log: ['auditor', 'structure'],
  now: ['minister', 'aide', 'watch'], liab: ['patient', 'body', 'exec'], amb: ['body', 'doctor', 'desk'], payer: ['patient', 'desk', 'body', 'insurer'], track: ['pharm', 'stock', 'body'], pracs: [...CARE, 'visitor', 'body', 'office', 'exec', 'middle', 'upper'], sites: ['body', 'insurer', 'office', 'auditor', ...LEAD], openings: ['office', ...LEAD],
  money: PLAN, stock: ['pharm', 'stock', ...PLAN], 'svc-supply': ['pharm', 'stock', ...PLAN], brief: ['minister', 'aide', 'auditor'], dash: [...LEAD, 'auditor'], healthmap: PLAN, 'svc-map': PLAN, kpis: PLAN, reports: [...PLAN, 'body', 'pharm'], ministry: LEAD, overview: PLAN, views: PLAN, security: ['auditor', 'structure'],
}
/** Who may carry out each action. The type asks for every action, so a new one cannot be forgotten. */
export const ACTS: Record<Action['t'], Who> = {
  // Moving around, settings and events the presenter simulates
  try: 'all', filmDay: 'all', nav: 'all', lang: 'all', sim: 'all', toast: 'all', reset: 'all', big: 'all', story: 'all', job: 'all', step: 'all', tested: 'all', leave: 'all', clearStop: 'all', door: 'all', sign: 'all', signOut: 'all', passOff: 'all', idea: 'all', tree: 'all', md: 'all', net: 'all', pl: 'all', hub: 'all', seat: 'all', hosp: 'all', hr: 'all',
  docLate: 'all', letterLate: 'all', txLate: 'all', mdDue: 'all', fraudBatch: 'all', voice: 'all', reminder: 'all', reply: 'all', noReply: 'all', sevenDays: 'all', remind: 'all', tip: 'all',
  errNew: ['patient'], errAppeal: ['patient'], payAdd: ['body', 'insurer'], payMove: ['body', 'insurer'], grantUse: ['desk'], fateSet: ['body'], packGive: ['pharm', 'body'], shipNew: ['pharm', 'stock', 'body'], shipGot: ['pharm', 'stock', 'body'], lotTell: ['pharm'], devMove: ['body'], prac: 'all', rotaSet: ['exec', 'body'], pracWhy: [...CARE, 'exec', 'body'], site: 'all', siteVisit: ['office', 'middle'], violTold: ['office', 'middle'], violPub: ['office', 'middle'], visitPlan: ['office', 'middle'], siteOpt: ['minister'],
  // The citizen
  me: ['patient'], whom: ['patient'], need: ['patient'], agent: ['patient'], away: ['patient'], sos: ['patient'], delegate: ['patient'], rightsPay: ['patient'], familyStart: ['patient'], physioSave: ['patient', 'allied'], docIssue: ['patient', 'desk'], docMissing: ['patient', 'desk'], cmpSay: ['patient'], txWhen: ['patient'], txNudge: ['patient'], txOff: ['patient'], txMet: 'all', txStart: 'all', txAct: 'all', txRow: 'all', door5: 'all', rsNew: 'all', rsLook: 'all', rsSend: 'all', rsDrop: 'all', rsAppeal: 'all', rsSign: 'all', rsCopy: 'all', rsSecond: 'all', rsClose: 'all', rsLeave: 'all', rsRows: 'all', rsAbroad: 'all', rsSeen: 'all', rsKeep: 'all', rsVar: 'all', rsOk: 'all', rsBoard: 'all', rsGo: 'all', rsBreach: 'all', rsOut: 'all', rsJudge: 'all', rsAgainFor: 'all', rsPub: 'all', rsReply: 'all', rsRule: 'all', rsNo: 'all', rsAsk: 'all', ckAsk: 'all', ckReply: 'all', ckClose: 'all', ckNote: 'all', ckDid: 'all', ckEnd: 'all', ckLimit: 'all', ckAllow: 'all', ckOpen: 'all', ckEdit: 'all', ckLook: 'all', ckSeen: 'all', rpAsk: ASKS, rpNames: ASKS, rpRows: ASKS, rpSave: ASKS, rpSet: ASKS, rpRead: ASKS, rpTurn: 'all', rpTask: ASKS, rpDone: STAFF, rpAgain: ASKS, rpFile: ASKS, rpSend: ASKS, rpEdit: ASKS, rpFix: ASKS, fwWrong: 'all', fwPlan: ['patient'], fwHome: ['patient'], fwRead: ['patient'], fwShare: ['patient'], fwShareEnd: ['patient'], fwWarn: [...LEAD, 'doctor', 'nurse', 'pharm', 'stock', 'desk'], fwCut: ['pharm'], fwGive: ['pharm'], fwFix: ['pharm'], apBook: ['patient'], apWait: ['patient'], apMove: ['patient'], apOff: ['patient'], apPrep: ['patient'], apHere: ['patient', 'desk'], apSure: ['patient'], apOpen: ['doctor', 'nurse', 'allied'], apLate: ['desk', 'nurse'], apGone: ['desk', 'nurse'], scanner: 'all', doseMark: ['patient'], apDone: ['doctor', 'nurse', 'allied'], meetOut: STAFF, meetVote: STAFF, meetEnd: STAFF, meetDone: STAFF, meetAdd: STAFF,
  // Home visits
  loginPw: ['visitor'], loginFace: ['visitor'], askReset: ['visitor'], unlock: ['visitor'], sessionEnd: ['visitor'], openVisit: ['visitor'], postpone: ['visitor'], addPatient: ['visitor'], callDoctor: ['visitor', 'patient'], ambulance: ['visitor', 'patient'], phoned: ['visitor', 'patient'], verified: ['visitor', 'patient'], windowExpired: ['visitor', 'patient'], measure: ['visitor', 'patient'], repeat: ['visitor', 'patient'], symptom: ['visitor', 'patient'], noSymptoms: ['visitor', 'patient'], meds: ['visitor', 'patient'], finish: ['visitor', 'patient'], consent: ['visitor', 'patient'],
  // Care, each within the profession
  docContact: ['doctor'], docDose: ['doctor'], docRefer: ['doctor'], docAmbulance: ['doctor'], docClose: ['doctor'], openFile: ['doctor', 'nurse', 'visitor', 'pharm', 'auditor'],
  order: ['doctor'], orderOp: CARE, leaveHosp: ['doctor'], arriveHosp: ['doctor', 'nurse', 'desk'], glass: ['doctor', 'nurse'], allergy: ['doctor', 'nurse'], stopMed: ['doctor'], oldPaper: ['doctor', 'desk'], unknown: ['doctor', 'nurse', 'desk'], merge: ['desk'],
  refBook: ['doctor'], refArrive: ['doctor', 'nurse', 'desk', 'visitor'], refPass: ['doctor', 'nurse', 'desk', 'visitor'], refAgain: ['doctor', 'nurse', 'desk', 'visitor'], smTake: ['nurse', 'doctor', 'lab', 'visitor'], smStep: ['lab', 'nurse', 'visitor'], smAgain: ['nurse', 'doctor', 'lab', 'visitor'],
  rxGive: ['pharm'], rxMake: ['pharm'], rvOp: ['pharm'], rvSet: ['pharm'], rvAnswer: ['doctor'], rvUrgent: ['doctor'], conNew: ['doctor'], conTake: ['doctor'], conAnswer: ['doctor'], conDid: ['doctor'], dash: [...LEAD, 'auditor'], devAsk: ['exec', 'stock'], devBack: ['exec', 'stock'], alertOpen: 'all', sound: 'all', tick: 'all', rxAlt: ['pharm'], rxTo: ['patient', 'pharm', 'doctor'], rxHome: ['patient', 'pharm', 'doctor'], pack: ['pharm', 'stock'], short: ['pharm', 'stock'], alternative: ['pharm'], reorder: ['pharm', 'stock', 'visitor'],
  emr: CARE, vitals: ['doctor', 'nurse'], critSure: ['doctor', 'nurse'], critSeen: ['doctor'], doseFix: ['nurse'], noteNew: ['doctor', 'nurse'], noteAdd: ['doctor', 'nurse'], condAdd: ['doctor'], condEnd: ['doctor'], orderSet: ['doctor'], diet: ['doctor'], triage: ['doctor', 'nurse'], dose: ['nurse'], taskNew: ['doctor', 'nurse'], taskDone: ['nurse'], risk: ['nurse'], fluid: ['nurse'], careNew: ['nurse'], careEnd: ['nurse'], handover: ['nurse'],
  preop: ['doctor', 'nurse'], opNote: ['doctor'], wake: ['nurse'], bedMove: ['doctor', 'nurse', 'desk'], bedReady: ['nurse', 'desk'], bedOut: ['doctor', 'nurse'], lineNext: CARE, vaccGive: ['doctor', 'nurse'], weigh: ['doctor', 'nurse'], upDone: ['doctor', 'nurse'], endRule: ['office', ...LEAD],
  // Insurance
  preAsk: ['doctor', 'rad', 'desk'], preRule: ['insurer'], billSend: ['desk'], billFix: ['desk'], billRule: ['insurer'], tryPay: ['insurer'], ask: ['insurer'], answer: ['insurer'], examine: ['insurer'], examined: ['insurer'],
  // Administration
  letterSee: STAFF, letterNew: STAFF, letterOp: STAFF, letterEdit: STAFF, circNew: STAFF, circOp: STAFF, qualNew: STAFF, hrAsk: STAFF, qualOp: [...LEAD, 'office'], hrRule: [...LEAD, 'office'], seatNew: [...LEAD, 'office'], seatHere: [...LEAD, 'office'], seatScore: [...LEAD, 'office'], ideaReply: [...LEAD, 'office', 'structure'],
  ordNew: LEAD, ordJudge: LEAD, ordDue: 'all', svcStop: ['exec'], svcBack: ['exec'], ordOp: NET.concat('desk'), rollSet: NET, rollSend: NET, rollRule: NET, reqNew: [...LEAD, 'office'], reqOp: [...NET, 'body'], dataSend: NET, revReject: NET, revNew: NET, revDoc: NET, revGive: NET, revFind: NET, revPlan: NET, revFix: NET, revClose: NET,
  rec: LEAD, wfRun: [...LEAD, 'office'], wfMove: [...LEAD, 'office'], wfApprove: LEAD,
  actNew: [...LEAD, 'office'], actLink: [...LEAD, 'office'], actCost: [...LEAD, 'office'], actLine: [...LEAD, 'office'], actOk: ['minister'], planSend: [...LEAD, 'office'], dealNew: [...LEAD, 'office'], dealOffer: [...LEAD, 'office'], dealAmend: [...LEAD, 'office'], dealAmendOk: ['minister'], dealExt: [...LEAD, 'office'], dealStep: [...LEAD, 'office'], dealPay: [...LEAD, 'office'], dealShift: [...LEAD, 'office'], spend: [...LEAD, 'office'], indSet: [...LEAD, 'office'],
  mo: 'all', lineMove: [...LEAD, 'office'], stockUse: ['stock', 'pharm'], stripSend: ['stock', 'pharm'], assetSet: ['stock', 'exec'],
  flowSave: [...LEAD, 'office', 'structure'], flowSubmit: [...LEAD, 'office', 'structure'], flowReview: ['office', ...LEAD], flowPublish: LEAD,
  // Structure, master data and audit
  mdDraft: ['structure'], mdRule: ['structure'], rung: ['structure'], seatState: ['structure'], grant: ['structure'], grantEnd: ['structure'], drawSample: ['auditor'], caseResult: ['auditor'], aud: 'all', audStart: ['auditor'], flowAdvise: ['auditor'], ctlTest: 'all', ctlRun: 'all', passGive: [...LEAD, 'office'], passEnd: [...LEAD, 'office'], passOpen: NET,
}

/** What a read-only seat may do: move around, and nothing that leaves a mark on a record. */
const READS: Action['t'][] = ['nav', 'lang', 'big', 'story', 'job', 'step', 'tested', 'leave', 'clearStop', 'toast', 'door', 'sign', 'signOut', 'passOff', 'tree', 'reset', 'site', 'tick', 'sound', 'try', 'filmDay']
type Any = { t: string } & Record<string, unknown>
const txOf = (s: State, id: unknown) => (id === '@' ? (s.tx.find((x) => holder(x)) ?? s.tx[0]) : s.tx.find((x) => x.id === id))
/** Bodies outside the Ministry have no demo users, so their answers are part of the simulation. */
const outside = (b: unknown) => typeof b === 'string' && b.startsWith('x-')
const mine = (c: Cap, b: unknown) => outside(b) || c.body === b
/** Internal audit opens a record only while a case about it is open. */
export const caseFor = (s: State, pid: string) => s.cases.some((c) => c.status === 'open' && (c.pid === pid || s.readings.some((r) => r.pid === pid && s.claims.some((k) => k.id === c.claim && k.kind === 'home' && k.rid === r.id))))

/** The level decides too: two managers of different rank do not open or approve the same things. */
const MAPS: Screen[] = ['healthmap', 'svc-map', 'ministry', 'overview'], PLANS = ['actNew', 'actLink', 'actCost', 'actLine', 'planSend', 'dealNew', 'dealOffer', 'dealAmend', 'dealExt', 'dealStep', 'dealPay', 'dealShift', 'spend', 'indSet'], PLACING = ['seatNew', 'seatHere', 'seatScore']
const ranked = (c: Cap) => c.lead || c.kind === 'aide'
const letterOf = (s: State, id: unknown): Letter | undefined => (id === '@' ? s.letters[0] : s.letters.find((y) => y.id === id))
/** Units whose mail this account may handle: its own, and those it holds a delegation for. */
const inBox = (s: State, c: Cap, m: Letter) => [m.from, m.to, heldBy(m).party, ...m.cc].some((p) => p === partyOf(c.place) || (!!placeOfParty(p) && !!grantFor(s, c.id, placeOfParty(p)!, Date.now())))
/** The last approval of an amount must come from someone whose limit covers it. */
export function overLimit(s: State, c: Cap, a: Action): number | null {
  if (a.t !== 'txAct' || a.op !== 'ok') return null
  const t = txOf(s, a.id), st = t?.steps[t.at]
  if (!t?.amount || st?.verb !== 'approve' || t.steps.slice(t.at + 1).some((x) => x.verb === 'approve')) return null
  const limit = Math.max(limitOf(c.id), ...s.grants.filter((g) => g.to === c.id && g.start <= Date.now() && g.end > Date.now()).map((g) => limitOf(g.from)))
  return t.amount > limit ? limit : null
}

/** Internal audit examines, writes and advises. It never approves, pays, publishes or edits, whatever the rank. */
const AUDIT = UN.audit, AUDIT_MAY: Action['t'][] = ['openFile', 'drawSample', 'caseResult', 'audStart', 'flowAdvise', 'revDoc', 'revFind', 'revClose', 'letterNew', 'letterOp', 'letterEdit', 'circOp', 'qualNew', 'hrAsk', 'reqOp', 'ordOp']
const auditStep = (s: State, id: unknown) => { const t = txOf(s, id), st = t && holder(t) ? t.steps[t.at] : null; return !st || st.verb === 'check' }
/** The department that owns a workflow. */
export const flowHome = (type: unknown) => `n${OWNER[type as string] ?? 107}`
const reviewOf = (s: State, id: unknown) => (id === '@' ? s.reviews[0] : s.reviews.find((v) => v.id === id))
/** Whether this account may do this now. The unit and the capacity count, not only the post. */
export function may(s: State, c: Cap, a: Action): boolean {
  const x = a as unknown as Any, who = ACTS[a.t]
  if (who !== 'all' && !who.includes(c.kind)) return false
  if (c.kind === 'watch' && !READS.includes(a.t)) return false
  if (c.place === AUDIT && !(who === 'all' ? x.t !== 'txAct' || auditStep(s, x.id) : AUDIT_MAY.includes(a.t) && x.op !== 'ok')) return false
  const r = ranked(c) ? rightsOf(c.id) : null
  if (r && PLANS.includes(x.t) && r.plan !== 'do' && r.plan !== 'ok') return false
  if (r && PLACING.includes(x.t) && r.people !== 'ok') return false
  switch (x.t) {
    case 'rec': return !!r?.map && r.order
    case 'wfApprove': return !!r?.sign
    case 'packGive': case 'shipNew': case 'shipGot': case 'lotTell': return handles(c) && c.place !== 'b:drug'
    case 'devMove': return c.place === 'b:proc'
    case 'payAdd': case 'payMove': return c.place === 'b:uhia' || c.place === 'b:hio'
    case 'fateSet': return c.place === 'b:eha'
    case 'rvOp': return isReviewer(c.id)
    case 'devAsk': case 'devBack': { const f = s.faults.find((y) => y.id === x.id); return !f || c.place === `f:${f.place}` }
    case 'hub': return !x.role || c.roles.includes(x.role as Role)
    case 'seat': return (!x.org || x.org === c.org) && (!x.rank || x.rank === c.rank || c.rank === 'manager')
    case 'hosp': return (!x.dept || x.dept === c.dept) && (!x.person || c.id === colleague(c.id, x.person as number))
    case 'hr': return !x.me || x.me === c.emp
    case 'me': return !x.pid || x.pid === c.pid
    // A patient's messages, readings and sessions belong to that account, or to a relative who agreed.
    case 'voice': case 'reminder': case 'reply': case 'noReply': case 'sevenDays': case 'familyStart': case 'physioSave': return !c.pid || !x.pid || mayOpen(s, c.pid, x.pid as string)
    case 'openFile': return c.kind !== 'auditor' || caseFor(s, x.pid as string)
    case 'txStart': return !!OPENS[x.type as string] || mayAsk(c, typeOf(x.type as string))
    case 'txAct': { const t = txOf(s, x.id), h = t && holder(t); if (!h) return true; if (!c.roles.includes(h)) return isMine(c, t!); if ((!!postsFor(t!) || h === 'governor' || /^[dp]_/.test(h)) && !isMine(c, t!)) return false; const st = t!.steps[t!.at]; return !(x.op === 'ok' && t!.status === 'open' && st.verb === 'approve' && ['head', 'sector', 'minister'].includes(h)) || c.lead }
    case 'txMet': { const t = txOf(s, x.id); return !t || isMine(c, t) }
    case 'txRow': { const t = txOf(s, x.id); return !!t && isMine(c, t) }
    case 'meetOut': case 'meetVote': case 'meetEnd': case 'meetDone': case 'meetAdd': return !s.meets.some((m) => m.id === x.id) || meetsOf(s, c).some((m) => m.id === x.id)
    case 'lineMove': return mine(c, UN.budget)
    case 'revNew': return !x.by || outside(x.by)
    case 'revDoc': case 'revFind': case 'revClose': { const v = reviewOf(s, x.id); return !v || (v.by === AUDIT ? c.place === AUDIT : c.place !== AUDIT) }
    case 'revGive': case 'revPlan': case 'revFix': case 'revReject': { const v = reviewOf(s, x.id); return !v || mine(c, v.dept) }
    case 'flowSave': case 'flowSubmit': return c.kind === 'structure' || !x.type || c.place === flowHome(x.type)
    case 'flowReview': return c.roles.includes('legal')
    case 'flowPublish': return c.lead && (!x.type || c.place === flowHome(x.type))
    case 'passGive': case 'passEnd': return c.place === UN.office || c.place === 'top' && c.kind === 'minister'
    case 'stockUse': case 'stripSend': case 'assetSet': { const at = (x.t === 'assetSet' ? s.assets : s.ledger).find((y) => y.id === x.id)?.place; return !at || c.place === `f:${at}` }
    case 'letterOp': { const m = letterOf(s, x.id); return !m || inBox(s, c, m) }
    case 'circOp': { const m = s.circs.find((y) => y.id === x.id); return !m || (['ok', 'back'].includes(x.op as string) ? m.to === c.id : x.op === 'end' ? m.from === c.id : m.open.includes(c.id) || m.undone.includes(c.id)) }
    case 'ordNew': { const p = placeOfBody(x.from as string); if (c.kind === 'aide') return !!p && !!grantFor(s, c.id, p, Date.now()); return !!r?.order && heads(c.id, c.place) && (mine(c, x.from) || (!!p && within(p, c.place))) }
    case 'ordOp': case 'reqOp': case 'rollRule': case 'dataSend': case 'ordJudge': return mine(c, x.as)
    case 'svcStop': return c.place === `f:${x.fac as string}`
    case 'svcBack': { const p = s.pauses.find((y) => y.id === x.id); return !p || c.place === `f:${p.fac}` }
    case 'rollSet': case 'rollSend': return mine(c, x.body)
    case 'actLink': case 'actCost': case 'actLine': case 'actOk': case 'dealAmendOk': case 'dealStep': case 'dealShift': case 'indSet': return mine(c, `n${x.as as number}`)
    default: return true
  }
}
/** The user who would normally do this. */
function named(s: State, a: Action): string | null {
  const x = a as unknown as Any, lead = (b: unknown) => { const p = typeof b === 'string' ? placeOfBody(b) : null; return p === UN.office ? 'minister@top' : p ? leadOf(p) : null }
  switch (x.t) {
    case 'hub': return x.role ? playerOf(x.role as Role) : null
    case 'seat': return x.org || x.rank ? writerFor((x.org as string) ?? s.org, (x.rank as 'staff' | 'manager') ?? 'manager') : null
    case 'hosp': return x.dept ? workerIn(x.dept as string) : x.person && s.acct && !s.acct.startsWith('pt:') ? colleague(s.acct, x.person as number) : null
    case 'hr': return fileOwner(x.me as string)
    case 'me': return `pt:${x.pid as string}`
    case 'voice': case 'reminder': case 'reply': case 'noReply': case 'sevenDays': case 'physioSave': case 'familyStart': return x.pid ? `pt:${x.pid as string}` : null
    case 'txRow': case 'txAct': { const t = txOf(s, x.id), h = t && holder(t), again = t && stepAt(t)?.other ? headFor(t) : null; if (again && t!.did?.[t!.at - 1] === again) return colleague(again, 2); return h ? headFor(t!) ?? postsFor(t!)?.map((p) => make(p, doneAt(t!) ?? (postById(p).seat === 'unit' ? 'f:tun' : 'f:mal')))[0] ?? playerOf(h) : null }
    case 'siteVisit': case 'visitPlan': return `inspector@gov:${siteOf(s, x.site as string)?.gov ?? 'dma'}`
    case 'violTold': case 'violPub': return `pcare@gov:${siteOf(s, s.viols.find((v) => v.id === x.id)?.site ?? 'pv1')?.gov ?? 'dma'}`
    case 'rotaSet': return leadOf(`${String(x.place ?? 'mal').startsWith('pv') ? 'p' : 'f'}:${String(x.place ?? 'mal')}`)
    case 'shipGot': { const y = s.ships.find((z) => z.id === x.id); return !y ? 'pstore@b:proc' : y.to === 'depot' ? 'pstore@b:proc' : y.to.startsWith('pv') ? `pvmgr@p:${y.to}` : make('pharm', `f:${y.to}`) }
    case 'shipNew': return 'pstore@b:proc'
    case 'packGive': return 'pharm@f:mal'
    case 'lotTell': return 'pharm@f:mal'
    case 'devMove': return 'pservice@b:proc'
    case 'errNew': return 'pt:p1'
    case 'errAppeal': return `pt:${txOf(s, x.id)?.pid ?? 'p1'}`
    case 'payAdd': case 'payMove': return 'imembers@b:hio'
    case 'meetOut': case 'meetVote': case 'meetEnd': case 'meetDone': case 'meetAdd': return (s.meets.find((m) => m.id === x.id) ?? s.meets[0]).members[0]
    case 'grantUse': return `desk@f:${s.stateDecs.find((g) => g.id === x.id)?.place ?? 'mal'}`
    case 'fateSet': return 'ebranch@b:eha'
    case 'siteOpt': return 'minister@top'
    case 'rvOp': return 'cpharm@f:mal'
    case 'rvSet': return 'hpharm@f:mal'
    case 'devAsk': case 'devBack': { const f = s.faults.find((y) => y.id === x.id); return f ? leadOf(`f:${f.place}`) : null }
    case 'rvAnswer': case 'rvUrgent': case 'conNew': case 'critSeen': return workerIn(s.charts[s.hospPid]?.at ?? s.dept)
    case 'conTake': case 'conAnswer': case 'conDid': return conActor(s, x)
    case 'endRule': return s.ends.find((e) => e.id === x.id)?.to ?? null
    case 'letterOp': { const m = letterOf(s, x.id); return m ? writerFor(['draft', 'approval', 'returned', 'replied', 'asked'].includes(m.status) ? m.from : heldBy(m).party, 'manager') : null }
    case 'circOp': { const m = s.circs.find((y) => y.id === x.id); return m ? (['ok', 'back'].includes(x.op as string) ? m.to : x.op === 'end' ? m.from : (m.open[0] ?? m.undone[0])) ?? null : null }
    case 'ordNew': return lead(x.from)
    case 'ordOp': case 'reqOp': case 'rollRule': case 'dataSend': case 'ordJudge': return lead(x.as)
    case 'svcStop': return leadOf(`f:${x.fac as string}`)
    case 'svcBack': { const p = s.pauses.find((y) => y.id === x.id); return p ? leadOf(`f:${p.fac}`) : null }
    case 'rollSet': case 'rollSend': return lead(x.body)
    case 'actLink': case 'actCost': case 'actLine': case 'actOk': case 'dealAmendOk': case 'dealStep': case 'dealShift': case 'indSet': return x.as === 6 ? 'minister@top' : make('head', `n${x.as as number}`)
    case 'lineMove': return `head@${UN.budget}`
    case 'revGive': case 'revPlan': case 'revFix': case 'revReject': { const v = reviewOf(s, x.id); return v ? lead(v.dept) : null }
    case 'flowSave': case 'flowSubmit': case 'flowPublish': return x.type ? `head@${flowHome(x.type)}` : `head@${UN.contracts}`
    case 'flowReview': return `spec@${UN.legal}`
    case 'passGive': case 'passEnd': return `head@${UN.office}`
    case 'stockUse': case 'stripSend': case 'assetSet': { const at = (x.t === 'assetSet' ? s.assets : s.ledger).find((y) => y.id === x.id)?.place; return at ? make(x.t === 'stockUse' && !at.startsWith('mal') ? 'pharm' : 'store', `f:${at}`) : null }
    case 'preAsk': case 'billSend': case 'billFix': return 'accounts@f:mal'
    default: return null
  }
}
export function userFor(s: State, a: Action): string | null {
  const first = named(s, a)
  return [first, ...DEMO_ALL].find((id) => id && may(s, capOf(s, id), a)) ?? null
}
/** Of the bodies, only the drug authority, the procurement body and private facilities handle packs and devices. */
const PAYS = ['b:uhia', 'b:hio', 'b:eha', 'b:cco', 'b:univ', 'b:gothi']
const handles = (c: Cap) => c.kind !== 'body' || /^(b:drug|b:proc|p:)/.test(c.place)
export const opens = (c: Cap | null, to: Screen) => to === 'liab' ? !!c && (c.kind === 'patient' || c.kind === 'exec' || ['b:liab', 'b:uhia', 'b:acc'].includes(c.place) || c.place.startsWith('p:')) : to === 'amb' ? !!c && (['doctor', 'desk'].includes(c.kind) || c.place === 'b:amb') : to === 'payer' ? !!c && (c.kind === 'patient' || c.kind === 'desk' || PAYS.includes(c.place)) : to === 'track' ? !!c && SCREENS.track!.includes(c.kind) && handles(c) : to === 'review' ? !!c && isReviewer(c.id) : !SCREENS[to] || (!!c && SCREENS[to]!.includes(c.kind) && (!ranked(c) || (MAPS.includes(to) ? rightsOf(c.id).map : to === 'plan' ? !!rightsOf(c.id).plan : true)))
export const hostOf = (s: State, to: Screen): string => HOSTS[to] ?? DEMO_ALL.find((id) => opens(capOf(s, id), to))!

/** Before every action. A story changes to the right user by itself. Anyone else is stopped, and told who can do it. */
export function gate(s: State, a: Action, now: number): { s: State; end: boolean } {
  if (a.t === 'tick') return { s, end: true } // time passed, and nobody did anything
  const open = { s: s.pass ? { ...s, pass: null } : s, end: false }, c = capNow(s)
  if (s.story) {
    const free = a.t === 'nav' ? opens(c, a.to) : a.t === 'openFile' ? !!c && may(s, c, a) : ACTS[a.t] === 'all' && !named(s, a) ? true : !!c && may(s, c, a)
    if (free) return open
    const id = a.t === 'nav' ? hostOf(s, a.to) : userFor(s, a)
    return id ? { s: { ...s, acct: id }, end: false } : open
  }
  if (!c || a.t === 'sign') return open
  if (may(s, c, a)) {
    const lic = signStop(s, c, a.t, now)
    const reg = lic ? null : orderStop(s, a as never)
    if (reg) return { s: halt(s, now, nameOfPerson(c.id), reg), end: true }
    if (lic) return { s: halt(s, now, nameOfPerson(c.id), lic), end: true }
    const cap = overLimit(s, c, a)
    if (cap !== null) { const t = txOf(s, (a as unknown as Any).id)!, up = DEMO_ALL.find((id) => { const y = capOf(s, id); return y.roles.includes(holder(t)!) && y.lead && limitOf(id) >= t.amount! }) ?? null; return { s: { ...halt(s, now, nameOfPerson(c.id), no('limit', `المبلغ أكبر من حدّك: ${count(cap, 'pound').ar}`, `Above your limit: ${count(cap, 'pound').en}`)), pass: up }, end: true } }
    const h = a.t === 'txAct' ? holder(txOf(s, a.id)!) : null, part = h ?? (['preAsk', 'billSend', 'billFix'].includes(a.t) ? 'hospital' : null)
    return part && part !== s.role && c.roles.includes(part) ? { s: { ...s, role: part }, end: false } : open
  }
  const id = userFor(s, a), who = c.pid ? s.patients.find((p) => p.id === c.pid)!.name : nameOfPerson(c.id)
  return { s: { ...halt(s, now, who, no('access', 'هذا الإجراء ليس من صلاحيات حسابك', 'Your account cannot do this')), pass: id }, end: true }
}
/** In a story the person shown is always someone who may see the screen. */
export const shown = (s: State): State => (s.story && !opens(capNow(s), s.screen) ? { ...s, acct: s.screen === 'me' ? `pt:${s.user}` : hostOf(s, s.screen) } : s)
export const NO_ACCESS = l('هذه الشاشة ليست ضمن صلاحيات حسابك', 'Your account cannot open this screen')
