import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { TYPES } from './catalog'
import { PROFILE } from './profile/id'
import { PAGE_WORK } from './profile/main/pages'
import { GROUPS, MERGED, SAME_PAGE, tabsOf } from './groups'
import { LEGAL } from './legal'
import { usesOf } from './screensLegal'
import { initial } from './state'

describe.runIf(PROFILE === 'main')('work on a page', () => { it('names only services that exist', () => { const ids = new Set(TYPES.map((x) => x.id)); for (const [k, xs] of Object.entries(PAGE_WORK)) expect(xs.filter((x) => !ids.has(x)), k).toEqual([]) }) })
const s = initial('both', Date.now())
describe('merged pages', () => {
  it('folds nineteen pages into the ones that stay', () => { expect(new Set(MERGED).size).toBe(19); expect(GROUPS.map((g) => g[0][0]).concat(Object.values(SAME_PAGE)).some((x) => MERGED.includes(x))).toBe(false) })
  it('names every page and service that a rule is used by', () => { for (const x of LEGAL) for (const u of usesOf(x.id)) expect(u?.ar && u.en, x.id).toBeTruthy() })
  it('shows a tab only to someone who may open it', () => { expect(tabsOf(null, 'rollout').map(([x]) => x)).toEqual(['rollout', 'pilot', 'connect', 'before']); expect(tabsOf(capOf(s, 'desk@f:mal'), 'cover').map(([x]) => x)).not.toContain('claims') })
})
