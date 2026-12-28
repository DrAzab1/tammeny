import { lazy, Suspense } from 'react'
import type { Cap } from './accounts'

// The five answers are loaded when a citizen signs in, so the first page stays small.
const Late = lazy(() => import('./screensAnswers').then((m) => ({ default: m.Answers })))
export const Answers = () => <Suspense fallback={null}><Late /></Suspense>
const LateDoors = lazy(() => import('./screensCitizen').then((m) => ({ default: m.Doors5 })))
export const CitizenDoors = () => <Suspense fallback={null}><LateDoors /></Suspense>
const LateFront = lazy(() => import('./screensFront').then((m) => ({ default: m.Front })))
export const LeaderFront = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateFront c={c} /></Suspense>
const LateAsks = lazy(() => import('./screensChecks').then((m) => ({ default: m.AuditAsks })))
export const AuditAsks = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateAsks c={c} /></Suspense>
const LateReport = lazy(() => import('./screensReports').then((m) => ({ default: m.ReportFront })))
export const ReportFront = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateReport c={c} /></Suspense>
const LateDay = lazy(() => import('./screensAhead').then((m) => ({ default: m.StaffAhead })))
export const StaffAhead = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateDay c={c} /></Suspense>
