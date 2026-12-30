import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { capNow, DEMO_ALL } from './accounts'
import { opens } from './access'
import { reduce } from './engine'
import { Letters } from './screensMail'
import { Roles } from './screensRoles'
import { Tree } from './screensTree'
import { initial, type State } from './state'
import { Ctx } from './ui'

// Opens the real screens as every demo user, before the place list has loaded: the state in which a crash once hid.
const T = Date.now(), show = (s: State, x: () => unknown) => renderToString(createElement(Ctx.Provider, { value: { s, d: () => {}, play: () => {} } }, createElement(x as never)))
// Two neighbours with one key leave an old copy of the page above the new one, so every list of children is read as it is made.
const twice = vi.hoisted(() => new Set<string>())
vi.mock('react/jsx-dev-runtime', async (real) => {
  const m = await real<typeof import('react/jsx-dev-runtime')>(), jsxDEV = m.jsxDEV as (...a: unknown[]) => unknown
  return { ...m, jsxDEV: (type: unknown, props: { children?: unknown }, ...rest: unknown[]) => {
    const keys = (Array.isArray(props?.children) ? props.children : []).flatMap((x: { key?: string | null } | null) => (x?.key == null ? [] : [x.key]))
    keys.forEach((k, i) => { if (keys.indexOf(k) !== i) twice.add(k) })
    return jsxDEV(type, props, ...rest)
  } }
})
afterEach(() => { const xs = [...twice]; twice.clear(); expect(xs).toEqual([]) })
it('opens the desk, the mail and the structure for every demo user', { timeout: 300_000 }, () => {
  for (const id of DEMO_ALL) {
    const s = reduce(initial('ar', T), { t: 'sign', id }, T), c = capNow(s)
    expect(show({ ...s, screen: 'roles' }, Roles).length, id).toBeGreaterThan(400)
    if (opens(c, 'letters')) expect(show({ ...s, screen: 'letters' }, Letters).length, id).toBeGreaterThan(400)
    if (opens(c, 'tree')) for (const tab of ['tree', 'places', 'posts', 'levels'] as const) expect(show({ ...s, tree: { ...s.tree, tab } }, Tree).length, `${id} ${tab}`).toBeGreaterThan(100)
  }
})
it('gives every sample letter its full shape', () => { for (const x of initial('ar', T).letters) for (const k of ['files', 'items', 'hold', 'ins', 'cc', 'trail'] as const) expect(Array.isArray(x[k]), `${x.id} ${k}`).toBe(true) })
