import { describe, expect, it } from 'vitest'
import { holder } from './flow'
import { reduce } from './engine'
import { NEW_STORIES } from './profile/sample/stories2'
import { resolve } from './profile/sample/stories'
import { initial, type Action, type State } from './state'

const MAIN = import.meta.env.VITE_PROFILE !== 'second', T0 = Date.now()
/** The one step each of these stories stops at on purpose. */
const STOPS: Record<string, number> = { oncology: 2 }
describe.runIf(MAIN)('the new paths, end to end', () => {
  it.each(NEW_STORIES.map((x) => x.id))('%s ends, and every step is accepted', (id) => {
    const st = NEW_STORIES.find((x) => x.id === id)!, before = initial('both', T0).tx.length; let s: State = reduce(initial('both', T0), { t: 'story', id, step: 0 } as Action, T0)
    for (const [n, step] of st.steps.entries()) {
      for (const a of step.run) { const b = resolve(a, s); s = reduce(s, b, T0); if (STOPS[id] !== n) expect(s.stop?.msg.en ?? null, `${id} ${n} ${JSON.stringify(b)}`).toBeNull() }
      if (STOPS[id] === n) expect(s.stop, `${id} ${n}`).not.toBeNull()
    }
    expect(s.screen).toBe('finale'); const mine = s.tx.length - before; expect(mine).toBeGreaterThan(0)
    expect((s.tx.slice(0, mine).every((x) => !holder(x)) || s.tx.slice(-mine).every((x) => !holder(x))), 'every request of the story is finished').toBe(true)
  })
})
