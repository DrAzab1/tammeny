import type { Refusal } from './cover'
import type { Decision, L, Stamps } from './rules'
import type { State } from './state'

// One claim for every service the insurer pays for: a home visit or a service at a facility. Both share the four stamps and one list of statuses.
export type ClaimStatus = Decision | 'draft' | 'sent' | 'back' | 'asked' | 'review' | 'paidAfter' | 'refused'
interface Base { id: string; status: ClaimStatus; stamps: Stamps; amount: number; ts: number; fac?: string; visit?: string; /** The cover on the day of the service. */ plan?: string }
export interface HomeClaim extends Base { kind: 'home'; rid?: string; site: L; by: string; reason?: L; question?: string }
export interface Bill extends Base { kind: 'facility'; pid: string; item: string; oid: string; pre?: string; dx?: string; why?: string; tries: number; refusal?: Refusal; note?: string; due?: number }
export type Claim = HomeClaim | Bill

export const PAID: ClaimStatus[] = ['pay', 'payLogged', 'paidAfter']
/** With the insurer, and no decision yet. */
export const WAITING: ClaimStatus[] = ['sent', 'hold', 'asked', 'review']
export const TURNED: ClaimStatus[] = ['reject', 'refused', 'back']
export const homeClaims = (s: Pick<State, 'claims'>) => s.claims.filter((c): c is HomeClaim => c.kind === 'home')
export const facClaims = (s: Pick<State, 'claims'>) => s.claims.filter((c): c is Bill => c.kind === 'facility')
export const claimsIn = (s: Pick<State, 'claims'>, xs: ClaimStatus[]) => s.claims.filter((c) => xs.includes(c.status))
