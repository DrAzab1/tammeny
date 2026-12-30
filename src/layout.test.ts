import { expect, it } from 'vitest'
import { layout, MOST } from './layout'
import { DOORS5, SERVICES5 } from './profile/main/doors'
import { FOLDS, JOINED, TOP } from './profile/main/doorsMap'
import { initial } from './state'

const nos = (k: string) => (k.startsWith('@') ? JOINED.find((x) => x.id === k.slice(1))!.nos : [+k])
it('every service is in one place, and none is lost', () => {
  const all = DOORS5.flatMap((d) => [TOP[d.id], ...FOLDS[d.id].map(([, x]) => x)].flatMap((x) => x.split(' ')).flatMap(nos)).sort((a, b) => a - b)
  expect(all).toEqual(SERVICES5.map((x) => x.no).sort((a, b) => a - b))
})
it('a door never shows more than six before the folds, for anyone and any filter', () => {
  const s = initial('ar', Date.now())
  for (const me of ['p1', 'p3', 'c1', 'r7', 'f1']) for (const d of DOORS5) for (const w of ['all', 'phone', 'remote', 'place', 'home'] as const) { const x = layout({ ...s, me }, d.id, Date.now(), w); expect(x.top.length).toBeLessThanOrEqual(MOST); if (w === 'all') expect(x.top.length, me + d.id).toBeGreaterThan(2) }
  expect(layout({ ...s, me: 'p3' }, 'keep', Date.now()).top[0].no).toBe(17); expect(layout({ ...s, me: 'c1' }, 'keep', Date.now()).top[0].no).toBe(20)
})
it('opens the illness that is on the record', () => { const s = initial('ar', Date.now()); expect(layout({ ...s, me: 'p1' }, 'file', Date.now()).top.find((x) => x.key === '@ill')!.no).toBe(96); expect(layout({ ...s, me: 'p2' }, 'file', Date.now()).top.find((x) => x.key === '@ill')!.no).toBe(41) })
