import { bornAt, type Sex } from './fit'
import { linkAll } from './links'
import type { Rank } from './letters'
import { INPATIENTS } from './profile/sample/emrSeed'
import { seedModules, withRx, type ModuleAction, type Modules } from './modules'
import type { MasterAction, MasterState } from './master'
import { dep } from './org'
import type { Places } from './places'
import type { Platform, PlatformAction } from './platform'
import { priceOf } from './care'
import type { Claim, ClaimStatus, HomeClaim } from './claims'
import { seedBills } from './cover'
import { seedPlatform } from './profile/sample/seed'
import { l, reasonFor, type Gps, type L, type Level, type Method, type Stamps, type Vitals } from './rules'

export type Screen =
  | 'study' | 'checks' | 'home' | 'work' | 'affairs' | 'bodies' | 'sites' | 'find' | 'pracs' | 'track' | 'payer' | 'liab' | 'amb' | 'now' | 'brief' | 'dash' | 'published' | 'rollout' | 'openings' | 'roles' | 'login' | 'visits' | 'verify' | 'reading' | 'doctor' | 'family' | 'sms' | 'unit' | 'claims' | 'ministry' | 'finale' | 'letters' | 'audit' | 'questions' | 'physio' | 'file' | 'log' | 'hospital' | 'me' | 'hub' | 'controls' | 'about' | 'staff' | 'views' | 'overview' | 'connect' | 'tourism' | 'flows' | 'healthmap' | 'kpis' | 'reports' | 'checkdoc' | 'before' | 'pilot' | 'master' | 'security' | 'cover' | 'rx' | 'review' | 'refer' | 'samples' | 'hr' | 'between' | 'plan' | 'built' | 'services' | 'stories' | 'tree' | 'legal'
  | 'svc-rx' | 'svc-claims' | 'svc-supply' | 'stock' | 'money' | 'svc-hospital' | 'svc-map'
export type Lang = 'ar' | 'en' | 'both'

export interface Sim { face: 'match' | 'other' | 'photo' | 'covered'; gps: Gps; device: 'ok' | 'expired' | 'disconnected'; reading: Level | 'sugar'; repeat: 'down' | 'still'; online: boolean; camera: boolean }
export interface Patient { id: string; name: L; age: number; /** The age is worked out from the birth date and never typed twice. */ born: number; sex: Sex; visitor?: boolean; died?: number; place: L; tag: L; tone: Level | 'info'; nid: string; history: number[]; pregnant?: boolean; withdrawn?: boolean; fac?: string }
export interface Reading { id: string; pid: string; by: string; ts: number; first: Vitals; repeat?: Vitals; symptoms: string[]; noSymptoms?: boolean; meds?: 'yes' | 'missed' | 'out'; preg?: boolean; stamps: Stamps; ambulance: boolean; /** No network: the visitor phoned the ambulance and said so. */ phoned?: boolean; called: boolean; done: boolean; visit?: string }
export interface PhysioSession { pid: string; ts: number; ex: string; side: 'right' | 'left'; reps: number; best: number; pain: number; real: boolean }
/** Internal Audit work: a suspicion sent by the insurer, a corruption report, or a drawn sample. */
export interface Case { id: string; pid?: string; kind: 'referral' | 'tip' | 'sample'; claim?: string; by: string; text: L; status: 'open' | 'confirmed' | 'cleared' }
export interface Alert { id: string; rid?: string; pid: string; level: Level; info: L; ts: number; actions: L[]; closed: boolean; escalated: boolean; ambulance: boolean; symptoms?: boolean; visit?: string }
export interface Msg { id: string; pid: string; kind: 'sms' | 'voice' | 'reply'; text: L; ts: number }
export interface Pack { id: string; pid: string; drug: L; by: L; status: 'topack' | 'packed' | 'short' }
export interface Toast { id: number; tone: Level | 'info'; text: L }
export interface Auth { step: 'password' | 'face' | 'in'; pwTries: number; faceTries: number; locked: null | 'password' | 'face'; resetAsked: boolean }
export interface Active { pid: string; source: 'visitor' | 'family'; method: Method | null; until: number; rid?: string }

export interface State extends Platform, Places, MasterState, Modules {
  lang: Lang; screen: Screen; sim: Sim; auth: Auth
  patients: Patient[]; todo: string[]; done: string[]; postponed: Record<string, L>
  active: Active | null; readings: Reading[]; queue: string[]
  sessions: PhysioSession[]; claims: Claim[]; cases: Case[]; alerts: Alert[]; msgs: Msg[]; missedCalls: number
  packs: Pack[]
  log: { ts: number; who: L; what: L }[]; supervisor: L[]; /** Priorities already turned into a letter. */ recs: string[]
  filePid: string; fileFrom: Screen; views: { pid: string; who: L; ts: number; as?: L; why?: string }[]; big: boolean
  /** The request a search asked to start. */
  want?: string
  org: string; rank: Rank; letterId: string | null
  touched: string[]; toast: Toast | null; story: { id: string; step: number } | null; seq: number
}

import './care'
import './clinical'
import { U } from './profile/main/units'
import { deep } from './profile/words'
export type Action =
  | PlatformAction | MasterAction | ModuleAction
  | { t: 'nav'; to: Screen } | { t: 'lang'; lang: Lang } | { t: 'sim'; patch: Partial<Sim> } | { t: 'toast'; toast: Omit<Toast, 'id'> | null }
  | { t: 'reset' } | { t: 'loginPw'; ok: boolean } | { t: 'loginFace'; ok: boolean } | { t: 'askReset' } | { t: 'unlock' } | { t: 'sessionEnd' }
  | { t: 'openVisit'; pid: string } | { t: 'postpone'; pid: string; why: L } | { t: 'addPatient'; name: string; age: number; sex: Sex; nid: string; consent: boolean }
  | { t: 'familyStart'; pid: string } | { t: 'verified'; method: Method } | { t: 'windowExpired' }
  | { t: 'measure' } | { t: 'repeat' } | { t: 'symptom'; id: string } | { t: 'callDoctor' } | { t: 'ambulance' } | { t: 'phoned' } | { t: 'finish' }
  | { t: 'docContact'; aid: string; how: 'video' | 'phone' | 'videoFailed' } | { t: 'docDose'; aid: string; drug: L; why?: string } | { t: 'docRefer'; aid: string; slot: string }
  | { t: 'docAmbulance'; aid: string } | { t: 'docClose'; aid: string } | { t: 'docLate'; aid: string }
  | { t: 'voice'; pid: string } | { t: 'reminder'; pid: string } | { t: 'reply'; pid: string } | { t: 'noReply'; pid: string } | { t: 'sevenDays'; pid: string }
  | { t: 'pack'; id: string } | { t: 'short'; id: string } | { t: 'alternative'; id: string } | { t: 'reorder'; id: string }
  | { t: 'tryPay'; id: string } | { t: 'ask'; id: string; q: string } | { t: 'answer'; id: string; ok: boolean } | { t: 'examine'; id: string } | { t: 'examined'; id: string; outcome: 'pay' | 'refuse' | 'suspect' }
  | ({ t: 'physioSave' } & Omit<PhysioSession, 'ts'>) | { t: 'noSymptoms' } | { t: 'meds'; v: 'yes' | 'missed' | 'out' } | { t: 'openFile'; pid: string; who: L } | { t: 'consent'; pid: string; on: boolean } | { t: 'big'; on: boolean }
  | { t: 'drawSample' } | { t: 'tip' } | { t: 'caseResult'; id: string; confirmed: boolean }
  | { t: 'fraudBatch' } | { t: 'rec'; id: string } | { t: 'story'; id: string | null; step?: number } | { t: 'filmDay' }
  | { t: 'seat'; org?: string; rank?: Rank; letter?: string }

export const WHO = {
  soad: l('الرائدة سعاد محمود', 'Visitor Soad Mahmoud'), amal: l('الرائدة أمل', 'Visitor Amal R.'), nadia: l('الرائدة نادية', 'Visitor Nadia S.'),
  mona: l('د. منى حسن', 'Dr. Mona Hassan'), unit: l('وحدة الزهور التوضيحية', 'Al-Zohour sample unit'), insurer: l('مراجع المطالبات · {body.ins}', 'Claims reviewer, {body.ins}'),
  audit: dep(U.audit), ministry: l('{ministry}', '{ministry.a}'), system: l('النظام', 'System'), physio: l('العلاج الطبيعي', 'Physiotherapy'),
}
export const PLACE = { tuna: l('قرية النور', 'Al-Nour village'), ash: l('قرية الزهور', 'Al-Zohour village'), delga: l('قرية الوادي', 'Al-Wadi village'), ps: l('مدينة الشاطئ', 'Al-Shatea town'), minya: l('مدينة الأمل', 'Al-Amal town') }
/** The health unit each sample village is registered with. */
export const UNIT_OF: Record<string, string> = { [PLACE.tuna.en]: 'tun', [PLACE.ash.en]: 'ash', [PLACE.delga.en]: 'del', [PLACE.ps.en]: 'psu', [PLACE.minya.en]: 'ash' }
export const OK: Stamps = { face: 'face', gps: 'in', time: 'ok', device: 'ok' }
export const freshAuth = (): Auth => ({ step: 'password', pwTries: 0, faceTries: 0, locked: null, resetAsked: false })

const P = (id: string, name: L, sex: Sex, age: number, place: L, tag: L, tone: Patient['tone'], nid: string, history: number[], pregnant = false): Patient => ({ id, name, sex, age, born: 0, place, tag, tone, nid, history, pregnant, fac: UNIT_OF[place.en] })
const C = (id: string, site: L, by: string, p: Partial<Stamps>, status: ClaimStatus): Omit<HomeClaim, 'ts'> => ({ kind: 'home', amount: priceOf('bpvisit'), id, site, by, stamps: { ...OK, ...p }, status, reason: reasonFor({ ...OK, ...p }) })
const A = (id: string, pid: string, level: Level, info: L, ts: number): Alert => ({ id, pid, level, info, ts, actions: [], closed: false, escalated: false, ambulance: false })

export function initial(lang: Lang = 'both', now = Date.now()): State {
  const MIN = 60_000, seeded = seedPlatform(now)
  return linkAll(deep({
    lang, screen: 'home', seq: 100, toast: null, story: null, touched: [],
    sim: { face: 'match', gps: 'in', device: 'ok', reading: 'red', repeat: 'still', online: true, camera: false },
    auth: freshAuth(),
    patients: [
      P('p1', l('الحاج محمد حسن إدريس', 'Mohamed Hassan Idris'), 'm', 67, PLACE.tuna, l('أولوية: ضغطه يرتفع', 'Priority: BP rising'), 'red', '0517', [152, 160, 172]),
      P('p2', l('فاطمة عبد الرحيم', 'Fatma Abdel Rahim'), 'f', 58, PLACE.tuna, l('متأخرة 9 أيام', '9 days overdue'), 'yellow', '2204', [138, 144, 141]),
      P('p3', l('هند صالح', 'Hend Saleh'), 'f', 27, PLACE.ash, l('حامل · أسبوع 32', 'Pregnant, week 32'), 'info', '9310', [118, 131, 142], true),
      P('p4', l('عثمان جابر', 'Othman Gaber'), 'm', 71, PLACE.delga, l('زيارة شهرية', 'Monthly visit'), 'green', '7741', [136, 133, 134]),
      P('p5', l('زينب علي', 'Zeinab Ali'), 'f', 59, PLACE.delga, l('سكر مرتفع', 'High glucose'), 'red', '6120', [130, 134, 132]),
      P('f1', l('الحاج حسن', 'Hajj Hassan'), 'm', 64, PLACE.ps, l('ملف أسرة', 'Family file'), 'green', '1190', [134, 131, 128]),
      P('f2', l('الحاجة سعاد', 'Hajja Soad'), 'f', 60, PLACE.ps, l('ملف أسرة', 'Family file'), 'green', '4471', [126, 127, 125]),
      P('g1', l('كريم محمد', 'Karim Mohamed'), 'm', 28, PLACE.tuna, l('مقبل على الزواج', 'Getting married'), 'green', '8032', []),
      P('c1', l('عمر هشام', 'Omar Hesham'), 'm', 4, PLACE.ash, l('طفل · ملف أسرة', 'Child, family file'), 'green', '0084', []),
      ...INPATIENTS,
    ].map((p) => ({ ...p, born: p.id === 'h4' ? now - 1.8 * 1440 * MIN : p.id === 'h5' ? now - 368 * 1440 * MIN : p.id === 'r6' ? now - 9 * 1440 * MIN : bornAt(p.age, now), ...(p.id === 'r8' ? { pregnant: true } : {}) })),
    todo: ['p1', 'p2', 'p3', 'p4'], done: [], postponed: {}, active: null, readings: [], queue: [],
    claims: [C('C-104233', PLACE.minya, 'V-014', {}, 'pay'), C('C-104235', PLACE.ps, 'F-2210', {}, 'pay'), C('C-104234', PLACE.minya, 'V-061', { gps: 'out' }, 'hold'), C('C-104236', PLACE.minya, 'V-061', { time: 'pattern' }, 'hold'), C('C-104237', PLACE.minya, 'V-018', { face: 'fingerprint' }, 'payLogged')].map((c, i) => ({ ...c, fac: UNIT_OF[c.site.en], ts: now - (i + 3) * 1440 * MIN })).concat(seedBills(now) as never[]) as Claim[],
    cases: [], filePid: 'p1', fileFrom: 'home', views: [], big: false,
    sessions: [[21, 128, 6, 5], [14, 136, 8, 4], [7, 143, 9, 3]].map(([ago, best, reps, pain]) => ({ pid: 'p4', ts: now - ago * 1440 * MIN, ex: 'knee', side: 'right', best, reps, pain, real: false })),
    alerts: [
      { ...A('a5', 'p5', 'red', l('سكر 342 · عطش وإرهاق', 'Glucose 342 · thirst, fatigue'), now - 2 * MIN), symptoms: true },
      A('a3', 'p3', 'yellow', l('ضغط 142/91 · ثاني قراءة هذا الأسبوع', 'BP 142/91 · second this week'), now - 90 * MIN),
      A('a2', 'p2', 'yellow', l('سكر صائم 168', 'Fasting glucose 168'), now - 180 * MIN),
    ],
    msgs: [], missedCalls: 0,
    packs: [{ id: 'k1', pid: 'p5', drug: l('ميتفورمين 500 مجم', 'Metformin 500 mg'), by: WHO.amal, status: 'topack' }],
    log: [], supervisor: [],
    recs: [],
    ...seeded, ...seedModules(now), charts: withRx(seeded.charts, now),
    org: 'dirA', rank: 'manager', letterId: null,
  }), now)
}
