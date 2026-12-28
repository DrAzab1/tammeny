import { accounts, seedAccounts, type AccountAction, type AccountState } from './accounts'
import { agree, reqTick, seedAgree, type AgreeAction, type AgreeState } from './agree'
import { assure, seedAssure, seedReview, type AssureAction, type AssureState } from './assure'
import { decide, seedDecide, type DecideAction, type DecideState } from './decide'
import { cards, cardTick, type CardAction } from './cards'
import { care2, refTick, seedCare2, type Care2Action, type Care2State } from './care2'
import { billNew, cover, seedCover, type CoverAction, type CoverState } from './cover'
import { behalf, family, guard, seedFamily, type FamilyAction, type FamilyState } from './family'
import { emr, emrAfter, emrTick, type EmrAction, type EmrState } from './emr'
import { seedEmr, seedInpatients } from './profile/sample/emrSeed'
import { seedCharts, type Chart, type Order } from './hospital'
import { mail, mailTick, seedMail, type MailAction, type MailState } from './mail'
import { hr, seedHr, type HrAction, type HrState } from './hr'
import { planning, seedPlan, type PlanAction, type PlanState } from './plan'
import { areaTick, seedAreas, type AreaState } from './areas'
import { money, seedMoney, stockTick, type MoneyAction, type MoneyState } from './money'
import { linkTick, seedLinks, type LinkState } from './links'
import { seedNow, type NowState } from './now'
import { liability, liabTick, seedLiab, type LiabAction, type LiabState } from './liability'
import { payer, payerTick, seedPayer, type PayerAction, type PayerState } from './payer'
import { seedTrack, track, trackTick, type TrackAction, type TrackState } from './track'
import { practice, practiceTick, seedPractice, type PracticeAction, type PracticeState } from './practice'
import { facility, facilityTick, seedFacility, type FacilityAction, type FacilityState } from './facility'
import type { NearState } from './near'
import { network, seedNet, type NetAction, type NetState } from './relations'
import { journey, roles, seedRoles, type RoleAction, type RoleState } from './profile/main/roles'
import { seats, seedSeats, type SeatAction, type SeatState } from './seats'
import { alerts, seedAlerts, type AlertAction, type AlertState } from './alerts'
import { dash, seedDash, type DashAction, type DashState } from './dash'
import { consult, seedCons, type ConsAction, type ConsState } from './consult'
import { review, seedRv, type RvAction, type RvState } from './review'
import { rx, seedRx, type RxAction, type RxState } from './rx'
import type { State } from './state'
import { citizen, seedCitizen, type CitizenAction, type CitizenState } from './citizen'
import { meets, type MeetAction, type MeetState } from './meets'
import { seedMeets } from './profile/sample/meets'
import { BODY_DEFS } from './profile/main/bodies'
import { seedStamps, stampTick, type StampState } from './stamps'
import { ageTick, lifeTick } from './life'
import { seedStudies, studies, type StudyAction, type StudyState } from './study'
import { checks, seedChecks, type CheckAction, type CheckState } from './checks'
import { reports, seedReports, type RepAction, type RepState } from './reports'
import { ahead, seedAhead, type AheadAction, type AheadState } from './ahead'
import { seedTurns, turnStop, turnTick, type TurnState } from './turns'
import { proof, proofTick, seedProofs, type ProofAction, type ProofState } from './proof'
import { suggest, type Idea, type IdeaAction } from './suggest'

// The parts that sit on the shared foundation: each one keeps its own data and answers its own actions.
export interface Modules extends StudyState, CheckState, NowState, LiabState, PayerState, TrackState, PracticeState, FacilityState, CoverState, RxState, Care2State, FamilyState, HrState, NetState, PlanState, RoleState, SeatState, AccountState, MailState, EmrState, NearState, AreaState, StampState, MoneyState, AgreeState, AssureState, DecideState, RvState, ConsState, AlertState, DashState, LinkState, MeetState, CitizenState, ProofState, TurnState, AheadState, RepState { ideas: Idea[] }
export type ModuleAction = StudyAction | CheckAction | RepAction | AheadAction | ProofAction | CitizenAction | MeetAction | LiabAction | PayerAction | TrackAction | PracticeAction | FacilityAction | CoverAction | RxAction | Care2Action | FamilyAction | HrAction | IdeaAction | NetAction | PlanAction | RoleAction | SeatAction | AccountAction | MailAction | EmrAction | MoneyAction | CardAction | AgreeAction | AssureAction | DecideAction | RvAction | ConsAction | AlertAction | DashAction

const PARTS = [cover, rx, care2, family, hr, suggest, network, planning, roles, seats, accounts, mail, emr, money, cards, agree, assure, decide, review, consult, alerts, dash, facility, practice, track, payer, liability, meets, citizen, proof, ahead, reports, checks, studies]
export const before = (s: State, now: number): State => reqTick(emrTick(mailTick(refTick(ageTick(s, now), now), now), now), now)
export const refused = (s: State, a: Parameters<typeof guard>[1], now: number): State | null => turnStop(s, a, now) ?? guard(s, a, now)
export function extra(s: State, a: { t: string }, now: number): State | null {
  for (const f of PARTS) { const r = f(s, a, now); if (r) return r }
  return null
}
/** What follows from any action, wherever it was handled. */
export const after = (prev: State, next0: State, a: { t: string }, now: number): State => { const next = ['sign', 'signOut', 'whom'].includes(a.t) && next0.door5.no ? { ...next0, door5: {} } : next0; return proofTick(prev, turnTick(prev, lifeTick(prev, liabTick(prev, payerTick(prev, trackTick(prev, practiceTick(prev, facilityTick(prev, cardTick(prev, linkTick(prev, stampTick(prev, areaTick(prev, journey(prev, behalf(prev, billNew(prev, stockTick(prev, emrAfter(prev, next, a as { t: string } & Record<string, unknown>, now), a, now), now), a, now), a), now), now), now), now), now), now), now), now), now), now), now), a as { t: string } & Record<string, unknown>, now) }

/** The sample people, by the numbers the records use. */
const PEOPLE = ['p1', 'p2', 'p3', 'p4', 'p5', 'f1', 'f2', 'g1', 'c1', ...Object.keys(seedInpatients(0))]
export const seedModules = (now: number): Modules => { const net = seedNet(now), m = seedMoney(now), cv = seedCover(now); return { meets: seedMeets(now, BODY_DEFS), ...seedCitizen(now, { p2: ['metformin'], f2: ['metformin'] }), ...seedProofs(now), ...seedTurns(), ...seedAhead(now), ...seedReports(), ...seedChecks(), ...seedStudies(now), ...seedNow(), ...seedLiab(now), ...seedPayer(now, cv.covers, PEOPLE), ...seedTrack(now, m), ...seedPractice(now), ...seedFacility(now), ...cv, ...seedRx(), ...seedRv(), ...seedCons(), ...seedAlerts(), ...seedDash(now), ...seedCare2(now), ...seedLinks(), ...seedFamily(), ...seedHr(now), ...net, reviews: [...net.reviews, seedReview(now)], ...seedAssure(now), ...seedDecide(now), ...seedPlan(now), ...m, ...seedAgree(), ideas: [], away: {}, areas: seedAreas(now), ...seedStamps(now), ...seedRoles(), ...seedSeats(now), ...seedAccounts(), ...seedMail(now), ...seedEmr(now, { ...seedCharts(now), ...seedInpatients(now) }) } }
/** Sample prescriptions, as the doctor's orders they are. */
export function withRx(charts: Record<string, Chart>, now: number): Record<string, Chart> {
  const o = (id: string, item: string, days: number, done: boolean, dx: string): Order => ({ id, item, from: 'unit', ts: now - days * 86_400_000, status: done ? 'done' : 'new', checks: [], dx, ...(done ? { result: { ar: 'تم الصرف', en: 'Dispensed' } } : {}) }), add = (pid: string, ...xs: Order[]) => ({ ...charts[pid], orders: [...xs, ...charts[pid].orders] })
  return { ...charts, ...seedInpatients(now), p2: add('p2', o('rxs4', 'metformin', 1, false, 'E11')), p3: add('p3', { ...o('lab1', 'kidney', 0, false, 'O13'), from: 'obgyn' }, { ...o('rad1', 'us', 0, false, 'O13'), from: 'obgyn' }), g1: add('g1', o('rxs5', 'para', 0, false, 'R51')), p5: add('p5', o('hrx3', 'para', 20, true, 'R51')), f1: add('f1', o('rxs1', 'para', 33, true, 'I10')), f2: add('f2', o('rxs2', 'metformin', 33, true, 'E11')) }
}
