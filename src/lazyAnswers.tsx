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
const LateTasks = lazy(() => import('./screensReports').then((m) => ({ default: m.Tasks })))
export const FigureTasks = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateTasks c={c} /></Suspense>
const LateFigures = lazy(() => import('./screensFigures').then((m) => ({ default: m.Decide })))
export const Figures3 = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateFigures c={c} /></Suspense>
const LateDay = lazy(() => import('./screensAhead').then((m) => ({ default: m.StaffAhead })))
export const StaffAhead = ({ c }: { c: Cap }) => <Suspense fallback={null}><LateDay c={c} /></Suspense>
