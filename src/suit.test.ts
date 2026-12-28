import { leaveOf } from './testkit'
import { workOf } from './work'
import { describe, expect, it } from 'vitest'
import { capNow, DEMO, DEMO_ALL } from './accounts'
import { typeOf } from './catalog'
import { isMine, mayAsk, nearMe } from './duty'
import { reduce } from './engine'
import { holder } from './flow'
import { ORGS } from './letters'
import { actorOf, mailOf, waiting } from './mail'
import { near } from './near'
import { isSample } from './places'
import { menuOf, stepsOf } from './profile/main/roles'
import { blocks } from './screensRoles'
import { initial, type State } from './state'

const T0 = Date.now(), as = (id: string): State => reduce(initial('ar', T0), { t: 'sign', id }, T0)
const work = (id: string) => { const s = as(id), c = capNow(s)!; return s.tx.filter((x) => isMine(c, x) && !workOf(x.type)).map((x) => typeOf(x.type).id) }

describe('examples fit the post', () => {
  it('shows the Minister only letters to or from a unit directly under the office, or an outside body', () => {
    const s = as('minister@top')
    for (const x of mailOf(s, actorOf(s, T0))) for (const p of [x.from, x.to]) expect(p === 'minister' || !/^(f:|ds:|disA)/.test(p), `${x.id} ${p}`).toBe(true)
    expect(mailOf(s, actorOf(s, T0)).some((x) => x.id === 'm2')).toBe(false)
    expect(waiting(s, actorOf(s, T0)).length).toBeGreaterThan(1); expect(ORGS.minister).toBeDefined()
  })
  it('gives everyone who works here a letter or a request of their own', () => {
    for (const id of DEMO_ALL.filter((x) => !x.startsWith('pt:') && !x.startsWith('watch@'))) { const s = as(id), c = capNow(s)!; expect(waiting(s, actorOf(s, T0)).length + s.tx.filter((x) => isMine(c, x)).length, id).toBeGreaterThan(0) }
    for (const id of DEMO.lead) expect(blocks(as(id), capNow(as(id))!).some((b) => typeof b.n === 'number' && b.n > 0), id).toBe(true)
  })
  it('keeps each clinical request with the profession that does it', () => {
    expect(work('dentist@f:tun')).toContain('dental'); expect(work('famdoc@f:tun')).not.toContain('childvacc'); expect(work('unurse@f:tun')).toContain('childvacc'); expect(work('visitor@f:tun')).toContain('homevisit')
    expect(work('nurse@f:mal/obgyn')).toEqual([]); expect(work('radtech@f:min')).toEqual(['scan']); expect(work('desk@f:mal')).toEqual(['clinic']); expect(work('accounts@f:mal')).toEqual(['estimate'])
    const s = as('dentist@f:tun'), v = s.tx.find((x) => x.type === 'childvacc' && holder(x))!, r = reduce(s, { t: 'txAct', id: v.id, op: 'ok', p: {} }, T0); expect([r.stop?.control, r.pass]).toEqual(['access', 'unurse@f:tun'])
  })
  it('sends leave to the direct manager only', () => {
    expect([work('uhead@f:tun').filter((x) => x === 'leave'), work('hhead@f:mal').includes('leave'), work('head@n36').includes('leave'), work('under@gov:dma').includes('leave')]).toEqual([['leave'], true, false, false])
  })
  it('names the steps after the post', () => {
    const say = (id: string) => [...stepsOf(as(id)).map((x) => x.name.ar), ...menuOf(as(id)).map((x) => x.name.ar)].join(' ')
    expect(say('dentist@f:tun')).toMatch(/الأسنان/); expect(say('dentist@f:tun')).not.toMatch(/تطعيم|الوحدة|عن بعد/); expect(say('consult@f:mal')).not.toMatch(/مرضى الوحدة/); expect(say('stat@ds:a1')).toMatch(/التقرير الشهري/)
  })
  it('leaves the demo user on Home, and keeps every record', () => {
    const s = reduce(as('minister@top'), { t: 'nav', to: 'letters' }, T0), h = reduce(s, { t: 'nav', to: 'home' }, T0)
    expect([h.screen, h.acct, h.job, h.door, h.letters.length]).toEqual(['home', null, null, null, s.letters.length])
  })
  it('hides daily clinical requests from the Minister', () => { const s = as('minister@top'), c = capNow(s)!; expect(s.tx.filter((x) => nearMe(c, x) || isMine(c, x)).some((x) => x.pid)).toBe(false) })
  it('shows a receptionist only their own leave, with no way to decide it', () => {
    const s = as('desk@f:mal'), c = capNow(s)!, seen = s.tx.filter((x) => x.type === 'leave' && (isMine(c, x) || nearMe(c, x)))
    expect(seen.map((x) => [x.owner, isMine(c, x)])).toEqual([['desk@f:mal', false]])
    const r = reduce(s, { t: 'txAct', id: seen[0].id, op: 'ok', p: {} }, T0); expect([r.stop?.control, r.tx.find((x) => x.id === seen[0].id)!.at]).toEqual(['access', 0])
    const other = as('nurse@f:mal/obgyn'); expect(other.tx.some((x) => x.type === 'leave' && nearMe(capNow(other)!, x))).toBe(false)
  })
  it('lets each post start only requests that fit it', () => {
    const may = (id: string, type: string) => mayAsk(capNow(as(id))!, typeOf(type))
    expect([may('desk@f:mal', 'leave'), may('desk@f:mal', 'purchase'), may('desk@f:mal', 'decision'), may('hhead@f:mal', 'purchase'), may('minister@top', 'decision'), may('minister@top', 'leave')]).toEqual([true, false, false, true, true, false])
    const s = as('desk@f:mal'), r = reduce(s, { t: 'txStart', type: 'purchase', p: { title: 'x', amount: 5, vendor: 'y' } }, T0); expect([r.stop?.control, r.tx.length]).toEqual(['access', s.tx.length])
    const mine = reduce(s, { t: 'txStart', type: 'leave', p: { title: 'إجازة يومين', fac: 'mal', data: leaveOf(2, T0) } }, T0); expect(mine.tx[0].owner).toBe('desk@f:mal')
  })
})
describe('nearest place', () => {
  const me = (pid: string) => reduce(as(`pt:${pid}`), { t: 'me', pid, tab: 'where' }, T0), D = 86_400_000
  it('starts from the registered unit, and skips units without the service', () => {
    const s = me('g1'); expect(near(s, 'g1', typeOf('dental'), T0)[0].fac.id).toBe('tun'); expect(near(s, 'p3', typeOf('dental'), T0)[0].fac.id).not.toBe('ash'); expect(near(s, 'p3', typeOf('childvacc'), T0)[0]).toMatchObject({ own: true })
    for (const x of near(s, 'g1', typeOf('clinic'), T0)) expect(isSample(x.fac.gov) && x.km <= 100).toBe(true)
  })
  it('follows the person while away, and comes back by itself', () => {
    const s = reduce(me('g1'), { t: 'away', to: { district: 'b2', why: 'holiday', until: T0 + 7 * D } }, T0), r = reduce(s, { t: 'txStart', type: 'dental', p: { title: 'خلع', pid: 'g1' } }, T0)
    expect(near(s, 'g1', typeOf('dental'), T0)[0].fac.id).toBe('c'); expect(r.tx[0]).toMatchObject({ fac: 'c', away: { why: 'holiday', home: 'tun' } }); expect(r.patients.find((p) => p.id === 'g1')!.fac).toBe('tun')
    expect(near(s, 'g1', typeOf('dental'), T0 + 8 * D)[0].fac.id).toBe('tun'); expect(reduce(s, { t: 'away', to: null }, T0).away).toEqual({})
    expect(reduce(me('g1'), { t: 'away', to: { district: 'b2', why: 'holiday', until: T0 + 200 * D } }, T0).stop?.control).toBe('access')
  })
})
