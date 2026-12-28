import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { GROUPS, MERGED, SAME_PAGE, tabsOf } from './groups'
import { LEGAL } from './legal'
import { usesOf } from './screensLegal'
import { initial } from './state'

const s = initial('both', Date.now())
describe('merged pages', () => {
  it('folds sixteen pages into the ones that stay', () => { expect(new Set(MERGED).size).toBe(16); expect(GROUPS.map((g) => g[0][0]).concat(Object.values(SAME_PAGE)).some((x) => MERGED.includes(x))).toBe(false) })
  it('names every page and service that a rule is used by', () => { for (const x of LEGAL) for (const u of usesOf(x.id)) expect(u?.ar && u.en, x.id).toBeTruthy() })
  it('shows a tab only to someone who may open it', () => { expect(tabsOf(null, 'rollout').map(([x]) => x)).toEqual(['rollout', 'pilot', 'connect', 'before']); expect(tabsOf(capOf(s, 'desk@f:mal'), 'cover').map(([x]) => x)).not.toContain('claims') })
})
