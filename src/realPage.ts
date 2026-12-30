import { opens } from './access'
import { capNow } from './accounts'
import { reduce } from './engine'
import type { Story } from './profile/sample/stories'
import { resolve } from './profile/sample/stories'
import { initial, type Lang, type Screen } from './state'

/** The last working page of a story, and who had it open. The closing page is not a service. */
export function realPage(x: Story, lang: Lang, now = Date.now()): { id: string | null; to: Screen } | null {
  let s = reduce(initial(lang, now), { t: 'story', id: x.id, step: 0 }, now), got: { id: string | null; to: Screen } | null = null
  for (const a of x.steps.flatMap((y) => y.run)) { const was = s.screen; s = reduce(s, resolve(a, s), now); if ((a.t === 'nav' || s.screen !== was) && !['finale', 'home', 'roles', 'log'].includes(s.screen) && opens(capNow(s), s.screen)) got = { id: s.acct ?? null, to: s.screen } }
  return got
}
