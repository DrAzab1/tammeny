import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { opens } from './access'
import { capNow, DEMO_ALL } from './accounts'
import { reduce } from './engine'
import { isMine } from './duty'
import { Bodies } from './screensBodies'
import { Dashboard } from './screensDash'
import { Hub } from './screensHub'
import { StockScreen } from './screensMoney'
import { NowBoard } from './screensNow'
import { Payer } from './screensPayer'
import { Pracs } from './screensPrac'
import { Ambulance, Liability } from './screensRights'
import { Roles } from './screensRoles'
import { Sites } from './screensSites'
import { Track } from './screensTrack'
import { resolve, STORIES } from './profile/sample/stories'
import { initial, type Screen, type State } from './state'
import { Ctx } from './ui'

// Draws what each account may open and reads the page itself: a name that should not be there fails the test.
const T0 = Date.now(), base = initial('both', T0), as = (id: string, s = base): State => ({ ...reduce(s, { t: 'sign', id }, T0), via: 'roles' })
const html = (s: State, x: () => unknown) => renderToString(createElement(Ctx.Provider, { value: { s, d: () => {}, play: () => {} } }, createElement(x as never)))
const PAGES: [Screen, () => unknown][] = [['roles', Roles], ['hub', Hub], ['bodies', Bodies], ['sites', Sites], ['pracs', Pracs], ['track', Track], ['payer', Payer], ['amb', Ambulance], ['liab', Liability], ['dash', Dashboard], ['now', NowBoard], ['stock', StockScreen]]
const NAMES = base.patients.filter((p) => p.name.ar && p.id !== 'u0').flatMap((p) => [p.name.ar, p.name.en])
/** Every page the account may open, and every request it may open on the requests page. */
const seen = (id: string) => { const s = as(id), c = capNow(s)!, out: [string, string][] = []; for (const [k, x] of PAGES) if (opens(c, k)) try { out.push([k, html({ ...s, screen: k }, x)]) } catch (e) { throw new Error(id + ' ' + k + ' ' + e) } if (opens(c, 'hub')) for (const x of s.tx.filter((y) => isMine(c, y))) out.push([`hub ${x.type}`, html({ ...s, screen: 'hub', sel: x.id }, Hub)]); return out }

describe('what each party sees', () => {
  it('shows no patient name to bodies, private care, the governor and the Minister', { timeout: 300_000 }, () => {
    const ids = [...new Set([...DEMO_ALL.filter((x) => /@(b:(acc|drug|proc|eha|council|synd|uhia)|st:)/.test(x)), 'minister@top', 'governor@gov:dma', 'pcare@gov:dma', 'inspector@gov:dma', 'examiner@gov:dma'])], bad: string[] = []
    expect(ids.length).toBeGreaterThan(15)
    for (const id of ids) for (const [k, h] of seen(id)) for (const n of NAMES) if (h.includes(n)) bad.push(`${id} ${k} ${n}`)
    expect([...new Set(bad)]).toEqual([])
  })
})
describe('every story in the browser', () => {
  it('draws the page of each step', { timeout: 300_000 }, () => {
    const at = new Map<Screen, () => unknown>(PAGES), bad: string[] = []
    for (const st of STORIES) { let s = initial('both', T0); for (const [i, x] of st.steps.entries()) { for (const a of x.run) s = reduce(s, resolve(a, s), T0); const page = at.get(s.screen); if (page) try { html({ ...s, story: { id: st.id, step: i } } as State, page) } catch (e) { bad.push(`${st.id} ${i + 1} ${s.screen} ${s.acct} ${(e as Error).stack!.split('\n').slice(0, 4).join(' ')}`) } } }
    expect(bad).toEqual([])
  })
})
