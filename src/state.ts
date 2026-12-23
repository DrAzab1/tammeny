import { seedLetters, type Letter, type LetterOp, type Rank } from './letters'
import { seedModules, withRx, type ModuleAction, type Modules } from './modules'
import type { MasterAction, MasterState } from './master'
import { dep } from './org'
import type { Places } from './places'
import type { Platform, PlatformAction } from './platform'
import { seedPlatform } from './seed'
import { l, reasonFor, type Decision, type Gps, type L, type Level, type Method, type Stamps, type Vitals } from './rules'

export type ClaimStatus = Decision | 'asked' | 'review' | 'paidAfter' | 'refused'
export type Screen =
  | 'home' | 'roles' | 'login' | 'visits' | 'verify' | 'reading' | 'doctor' | 'family' | 'sms' | 'unit' | 'claims' | 'ministry' | 'finale' | 'letters' | 'audit' | 'questions' | 'physio' | 'file' | 'log' | 'hospital' | 'me' | 'hub' | 'controls' | 'about' | 'staff' | 'views' | 'overview' | 'connect' | 'tourism' | 'flows' | 'healthmap' | 'kpis' | 'checkdoc' | 'before' | 'pilot' | 'master' | 'security' | 'cover' | 'rx' | 'refer' | 'samples' | 'hr' | 'between' | 'plan' | 'built' | 'services' | 'stories' | 'tree' | 'legal'
  | 'svc-rx' | 'svc-claims' | 'svc-supply' | 'svc-hospital' | 'svc-map'
export type Lang = 'ar' | 'en' | 'both'

export interface Sim { face: 'match' | 'other' | 'photo' | 'covered'; gps: Gps; device: 'ok' | 'expired' | 'disconnected'; reading: Level; repeat: 'down' | 'still'; online: boolean; camera: boolean }
export interface Patient { id: string; name: L; age: number; place: L; tag: L; tone: Level | 'info'; nid: string; history: number[]; pregnant?: boolean; withdrawn?: boolean; fac?: string }
export interface Reading { id: string; pid: string; by: string; ts: number; first: Vitals; repeat?: Vitals; symptoms: string[]; noSymptoms?: boolean; meds?: 'yes' | 'missed' | 'out'; preg?: boolean; stamps: Stamps; ambulance: boolean; called: boolean; done: boolean }
export interface Claim { id: string; rid?: string; site: L; by: string; stamps: Stamps; status: ClaimStatus; reason?: L; question?: string; fac?: string; ts?: number }
export interface PhysioSession { ts: number; ex: string; side: 'right' | 'left'; reps: number; best: number; pain: number; real: boolean }
/** Internal Audit work: a suspicion sent by the insurer, a corruption report, or a drawn sample. */
export interface Case { id: string; pid?: string; kind: 'referral' | 'tip' | 'sample'; claim?: string; by: string; text: L; status: 'open' | 'confirmed' | 'cleared' }
export interface Alert { id: string; rid?: string; pid: string; level: Level; info: L; ts: number; actions: L[]; closed: boolean; escalated: boolean; ambulance: boolean; symptoms?: boolean }
export interface Msg { id: string; pid: string; kind: 'sms' | 'voice' | 'reply'; text: L; ts: number }
export interface Referral { id: string; pid: string; from: L; reason: L; slot: string; status: 'booked' | 'arrived' | 'noshow' }
export interface Pack { id: string; pid: string; drug: L; by: L; status: 'topack' | 'packed' | 'short' }
export interface Toast { id: number; tone: Level | 'info'; text: L }
export interface Auth { step: 'password' | 'face' | 'in'; pwTries: number; faceTries: number; locked: null | 'password' | 'face'; resetAsked: boolean }
export interface Active { pid: string; source: 'visitor' | 'family'; method: Method | null; until: number; rid?: string }

export interface State extends Platform, Places, MasterState, Modules {
  lang: Lang; screen: Screen; sim: Sim; auth: Auth
  patients: Patient[]; todo: string[]; done: string[]; postponed: Record<string, L>
  active: Active | null; readings: Reading[]; queue: string[]
  sessions: PhysioSession[]; claims: Claim[]; cases: Case[]; alerts: Alert[]; msgs: Msg[]; missedCalls: number
  referrals: Referral[]; packs: Pack[]; strips: { who: L; n: number; ordered: boolean }[]
  log: { ts: number; who: L; what: L }[]; supervisor: L[]; recs: { id: string; text: L; started: boolean }[]
  filePid: string; fileFrom: Screen; views: { pid: string; who: L; ts: number }[]; big: boolean
  letters: Letter[]; org: string; rank: Rank; letterId: string | null
  touched: string[]; toast: Toast | null; story: { id: string; step: number } | null; seq: number
}

import './care'
export type Action =
  | PlatformAction | MasterAction | ModuleAction
  | { t: 'nav'; to: Screen } | { t: 'lang'; lang: Lang } | { t: 'sim'; patch: Partial<Sim> } | { t: 'toast'; toast: Omit<Toast, 'id'> | null }
  | { t: 'reset' } | { t: 'loginPw'; ok: boolean } | { t: 'loginFace'; ok: boolean } | { t: 'askReset' } | { t: 'unlock' } | { t: 'sessionEnd' }
  | { t: 'openVisit'; pid: string } | { t: 'postpone'; pid: string; why: L } | { t: 'addPatient'; name: string; age: number; nid: string; consent: boolean }
  | { t: 'familyStart'; pid: string } | { t: 'verified'; method: Method } | { t: 'windowExpired' }
  | { t: 'measure' } | { t: 'repeat' } | { t: 'symptom'; id: string } | { t: 'callDoctor' } | { t: 'ambulance' } | { t: 'finish' }
  | { t: 'docContact'; aid: string; how: 'video' | 'phone' | 'videoFailed' } | { t: 'docDose'; aid: string; drug: L } | { t: 'docRefer'; aid: string; slot: string }
  | { t: 'docAmbulance'; aid: string } | { t: 'docClose'; aid: string } | { t: 'docLate'; aid: string }
  | { t: 'voice'; pid: string } | { t: 'reminder'; pid: string } | { t: 'reply'; pid: string } | { t: 'noReply'; pid: string } | { t: 'sevenDays'; pid: string }
  | { t: 'arrive'; id: string } | { t: 'noshow'; id: string } | { t: 'pack'; id: string } | { t: 'short'; id: string } | { t: 'alternative'; id: string } | { t: 'reorder'; i: number }
  | { t: 'tryPay'; id: string } | { t: 'ask'; id: string; q: string } | { t: 'answer'; id: string; ok: boolean } | { t: 'examine'; id: string } | { t: 'examined'; id: string; outcome: 'pay' | 'refuse' | 'suspect' }
  | ({ t: 'physioSave' } & Omit<PhysioSession, 'ts'>) | { t: 'noSymptoms' } | { t: 'meds'; v: 'yes' | 'missed' | 'out' } | { t: 'openFile'; pid: string; who: L } | { t: 'consent'; pid: string; on: boolean } | { t: 'big'; on: boolean }
  | { t: 'drawSample' } | { t: 'tip' } | { t: 'caseResult'; id: string; confirmed: boolean }
  | { t: 'fraudBatch' } | { t: 'rec'; id: string } | { t: 'story'; id: string | null; step?: number }
  | { t: 'seat'; org?: string; rank?: Rank; letter?: string } | { t: 'letterNew'; to: string; subject: string; body: string; urgent: boolean; fac?: string } | { t: 'letterOp'; id: string; op: LetterOp; text?: string } | { t: 'letterLate'; id: string }

export const WHO = {
  soad: l('الرائدة سعاد محمود', 'Visitor Soad Mahmoud'), amal: l('الرائدة أمل', 'Visitor Amal R.'), nadia: l('الرائدة نادية', 'Visitor Nadia S.'),
  mona: l('د. منى حسن', 'Dr. Mona Hassan'), unit: l('وحدة الزهور التوضيحية', 'Al-Zohour sample unit'), insurer: l('مراجع المطالبات · هيئة التأمين الصحي الشامل', 'Claims reviewer, Universal Health Insurance Authority'),
  audit: dep(28), ministry: l('الوزارة', 'Ministry'), system: l('النظام', 'System'), physio: l('العلاج الطبيعي', 'Physiotherapy'),
}
export const PLACE = { tuna: l('قرية النور', 'Al-Nour village'), ash: l('قرية الزهور', 'Al-Zohour village'), delga: l('قرية الوادي', 'Al-Wadi village'), ps: l('مدينة الشاطئ', 'Al-Shatea town'), minya: l('مدينة الأمل', 'Al-Amal town') }
/** The health unit each sample village is registered with. */
export const UNIT_OF: Record<string, string> = { [PLACE.tuna.en]: 'tun', [PLACE.ash.en]: 'ash', [PLACE.delga.en]: 'del', [PLACE.ps.en]: 'psu', [PLACE.minya.en]: 'ash' }
export const OK: Stamps = { face: 'face', gps: 'in', time: 'ok', device: 'ok' }
export const freshAuth = (): Auth => ({ step: 'password', pwTries: 0, faceTries: 0, locked: null, resetAsked: false })

const P = (id: string, name: L, age: number, place: L, tag: L, tone: Patient['tone'], nid: string, history: number[], pregnant = false): Patient => ({ id, name, age, place, tag, tone, nid, history, pregnant, fac: UNIT_OF[place.en] })
const C = (id: string, site: L, by: string, p: Partial<Stamps>, status: ClaimStatus): Claim => ({ id, site, by, stamps: { ...OK, ...p }, status, reason: reasonFor({ ...OK, ...p }) })
const A = (id: string, pid: string, level: Level, info: L, ts: number): Alert => ({ id, pid, level, info, ts, actions: [], closed: false, escalated: false, ambulance: false })

export function initial(lang: Lang = 'both', now = Date.now()): State {
  const MIN = 60_000, seeded = seedPlatform(now)
  return {
    lang, screen: 'home', seq: 100, toast: null, story: null, touched: [],
    sim: { face: 'match', gps: 'in', device: 'ok', reading: 'red', repeat: 'still', online: true, camera: false },
    auth: freshAuth(),
    patients: [
      P('p1', l('الحاج محمد حسن إدريس', 'Mohamed Hassan Idris'), 67, PLACE.tuna, l('أولوية: ضغطه يرتفع', 'Priority: BP rising'), 'red', '0517', [152, 160, 172]),
      P('p2', l('فاطمة عبد الرحيم', 'Fatma Abdel Rahim'), 58, PLACE.tuna, l('متأخرة 9 أيام', '9 days overdue'), 'yellow', '2204', [138, 144, 141]),
      P('p3', l('هند صالح', 'Hend Saleh'), 27, PLACE.ash, l('حامل · أسبوع 32', 'Pregnant, week 32'), 'info', '9310', [118, 131, 142], true),
      P('p4', l('عثمان جابر', 'Othman Gaber'), 71, PLACE.delga, l('زيارة شهرية', 'Monthly visit'), 'green', '7741', [136, 133, 134]),
      P('p5', l('زينب علي', 'Zeinab Ali'), 59, PLACE.delga, l('سكر مرتفع', 'High glucose'), 'red', '6120', [130, 134, 132]),
      P('f1', l('الحاج حسن', 'Hajj Hassan'), 64, PLACE.ps, l('ملف أسرة', 'Family file'), 'green', '1190', [134, 131, 128]),
      P('f2', l('الحاجة سعاد', 'Hajja Soad'), 60, PLACE.ps, l('ملف أسرة', 'Family file'), 'green', '4471', [126, 127, 125]),
      P('g1', l('كريم محمد', 'Karim Mohamed'), 28, PLACE.tuna, l('مقبل على الزواج', 'Getting married'), 'green', '8032', []),
      P('c1', l('عمر هشام', 'Omar Hesham'), 4, PLACE.ash, l('طفل · ملف أسرة', 'Child, family file'), 'green', '0084', []),
    ],
    todo: ['p1', 'p2', 'p3', 'p4'], done: [], postponed: {}, active: null, readings: [], queue: [],
    claims: [C('C-104233', PLACE.minya, 'V-014', {}, 'pay'), C('C-104235', PLACE.ps, 'F-2210', {}, 'pay'), C('C-104234', PLACE.minya, 'V-061', { gps: 'out' }, 'hold'), C('C-104236', PLACE.minya, 'V-061', { time: 'pattern' }, 'hold'), C('C-104237', PLACE.minya, 'V-018', { face: 'fingerprint' }, 'payLogged')].map((c, i) => ({ ...c, fac: UNIT_OF[c.site.en], ts: now - (i + 3) * 1440 * MIN })),
    cases: [], filePid: 'p1', fileFrom: 'home', views: [], big: false,
    sessions: [[21, 128, 6, 5], [14, 136, 8, 4], [7, 143, 9, 3]].map(([ago, best, reps, pain]) => ({ ts: now - ago * 1440 * MIN, ex: 'knee', side: 'right', best, reps, pain, real: false })),
    alerts: [
      { ...A('a5', 'p5', 'red', l('سكر 342 · عطش وإرهاق', 'Glucose 342 · thirst, fatigue'), now - 2 * MIN), symptoms: true },
      A('a3', 'p3', 'yellow', l('ضغط 142/91 · ثاني قراءة هذا الأسبوع', 'BP 142/91 · second this week'), now - 90 * MIN),
      A('a2', 'p2', 'yellow', l('سكر صائم 168', 'Fasting glucose 168'), now - 180 * MIN),
    ],
    msgs: [], missedCalls: 0,
    referrals: [
      { id: 'r1', pid: 'p3', from: WHO.soad, reason: l('ضغط 142/91، حامل أسبوع 32', 'BP 142/91, pregnant week 32'), slot: '10:30', status: 'arrived' },
      { id: 'r2', pid: 'p2', from: WHO.soad, reason: l('سكر صائم 168', 'Fasting glucose 168'), slot: '11:00', status: 'booked' },
      { id: 'r3', pid: 'p4', from: WHO.amal, reason: l('مراجعة ضغط بعد تعديل الجرعة', 'BP review after dose change'), slot: '12:15', status: 'booked' },
    ],
    packs: [{ id: 'k1', pid: 'p5', drug: l('ميتفورمين 500 مجم', 'Metformin 500 mg'), by: WHO.amal, status: 'topack' }],
    strips: [{ who: WHO.soad, n: 120, ordered: false }, { who: WHO.amal, n: 35, ordered: false }, { who: WHO.nadia, n: 18, ordered: false }],
    log: [], supervisor: [],
    recs: [
      { id: 'visitors', text: l('إدارة توضيحية: 6 قرى بلا زيارة منذ 30 يومًا. إضافة 4 رائدات', 'Sample district: 6 villages unvisited for 30+ days. Add 4 visitors'), started: false },
      { id: 'strips', text: l('نقص شرائط في وحدتين توضيحيتين. إعادة الطلب عبر الإمداد', 'Strip stock-outs in 2 sample units. Reorder through supply'), started: false },
      { id: 'nudges', text: l('محافظة توضيحية: 19% من الأسر فاتها قياس أسبوعي. رسائل تذكير', 'Sample governorate: 19% of families missed a weekly reading. Add SMS nudges'), started: false },
    ],
    ...seeded, ...seedModules(now), charts: withRx(seeded.charts, now),
    letters: seedLetters(now), org: 'dirA', rank: 'manager', letterId: null,
  }
}
export const REC_TO: Record<string, string> = { visitors: 'disA2', strips: 'disA1', nudges: 'dirB' }
