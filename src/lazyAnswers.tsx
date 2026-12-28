import { lazy, Suspense } from 'react'

// The five answers are loaded when a citizen signs in, so the first page stays small.
const Late = lazy(() => import('./screensAnswers').then((m) => ({ default: m.Answers })))
export const Answers = () => <Suspense fallback={null}><Late /></Suspense>
const LateDoors = lazy(() => import('./screensCitizen').then((m) => ({ default: m.Doors5 })))
export const CitizenDoors = () => <Suspense fallback={null}><LateDoors /></Suspense>
