import { expect, it } from 'vitest'
import { DEMO_ALL } from './accounts'
import { SCREENS } from './access'
import { TYPES } from './catalog'
import { CONTROLS } from './controls'
import { ITEMS } from './hospital'
import { POSTS } from './posts'
import { DOORS5, AFFAIRS, SERVICES5 } from './profile/main/doors'
import { STORIES } from './profile/sample/stories'
import { WORKS } from './work'
import stateText from './state.ts?raw'

// What the platform held before it was made simpler. It may show less at first, and it never holds less.
const MAIN = import.meta.env.VITE_PROFILE !== 'second'
const COUNTS = { doors: DOORS5.length, services: SERVICES5.length, works: WORKS.length, posts: POSTS.length, accounts: DEMO_ALL.length, pages: new Set((/export type Screen =([\s\S]*?)export type Lang/.exec(stateText)![1].match(/'[\w-]+'/g))).size, guarded: Object.keys(SCREENS).length, stories: STORIES.length, controls: CONTROLS.length, affairs: AFFAIRS.length, types: TYPES.length, items: Object.keys(ITEMS).length }
const BEFORE: typeof COUNTS = MAIN
  ? { doors: 5, services: 166, works: 506, posts: 193, accounts: 134, pages: 76, guarded: 57, stories: 31, controls: 55, affairs: 48, types: 662, items: 183 }
  : { doors: 5, services: 166, works: 406, posts: 193, accounts: 65, pages: 76, guarded: 57, stories: 29, controls: 55, affairs: 48, types: 562, items: 183 }
it('never loses a service, a role, a page, a story or a control', () => {
  for (const k of Object.keys(BEFORE) as (keyof typeof COUNTS)[]) expect(COUNTS[k], k).toBeGreaterThanOrEqual(BEFORE[k])
})
it('adds no service, role or page either', () => { for (const k of ['doors', 'services', 'posts', 'accounts', 'pages'] as const) expect(COUNTS[k], k).toBe(BEFORE[k]) })
