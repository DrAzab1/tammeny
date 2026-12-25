import { describe, expect, it } from 'vitest'
import { opens } from './access'
import { capOf } from './accounts'
import { reduce } from './engine'
import { DAY } from './kit'
import { stockOf } from './money'
import { BACK_DAYS } from './profile/main/track'
import { initial, type Action, type State } from './state'
import { checkPack, devEnded, devOf, lotAt, orderStop, shortOf, takers, tracked, trackTick, usedOf } from './track'

const T0 = Date.now(), F = { file: { name: 'محضر', hash: 'h' }, coi: 'none' as const }, date = (n: number) => new Date(T0 + n * DAY).toISOString().slice(0, 10)
const run = (s: State, ...xs: (Action | string)[]) => xs.reduce<State>((y, a) => reduce(y, typeof a === 'string' ? { t: 'sign', id: a } : a, T0), s), fresh = () => initial('both', T0)
const ok = (id: string, p = {}): Action => ({ t: 'txAct', id, op: 'ok', p })
const ask = (s: State, who: string, type: string, data = {}, p = {}): [State, string] => { const r = run(s, who, { t: 'txStart', type, p: { title: `ط-${type}`, data, ...p } }); return [r, r.tx.find((x) => x.title === `ط-${type}`)?.id ?? ''] }
const at = (s: State, id: string) => s.tx.find((x) => x.id === id)!
/** Takes the open step as an account allowed to take it. */
const recalled = (lot = 'L-777') => { let s = fresh(), id: string; [s, id] = ask(s, 'dvigil@b:drug', 'recall', { lot }); return { s: run(s, 'bodyhead@b:drug', ok(id)), id } }
const free = (s: State, place: string, item = 'amox') => s.boxes.find((b) => b.item === item && b.st === 'in' && s.ledger.some((y) => y.id === b.batch && y.place === place))!

describe('one batch is stopped', () => {
  it('stops dispensing at once in a hospital, a private pharmacy and a unit', () => {
    const a = fresh(), { s, id } = recalled(); expect([s.stop, at(s, id).at]).toEqual([null, 1])
    for (const [place, who] of [['mal', 'pharm@f:mal'], ['pv6', 'pvmgr@p:pv6'], ['tun', 'upharm@f:tun']] as const) {
      const pack = a.boxes.find((b) => b.lot === 'L-777' && b.st === 'in' && a.ledger.some((y) => y.id === b.batch && y.place === place))!.id
      expect(run(a, who, { t: 'packGive', pack, pid: 'p1' }).stop, place).toBeNull()
      const r = run(s, who, { t: 'packGive', pack, pid: 'p1' }); expect(r.stop?.control, place).toBe('pack'); expect(r.boxes.find((b) => b.id === pack)!.st).toBe('in')
    }
    expect([stockOf(a, 'tun', 'amox', T0) > 0, stockOf(s, 'tun', 'amox', T0)]).toEqual([true, 0])
  })
  it('gives the drug authority a count, and names to the facility only', () => {
    const { s } = recalled(), n = lotAt(s, 'L-777'); expect(n.gave).toBe(7); expect(JSON.stringify(n)).not.toContain('pid')
    expect(takers(s, capOf(s, 'bodyhead@b:drug'), 'L-777')).toEqual([]); expect(takers(s, capOf(s, 'pharm@f:mal'), 'L-777')).toEqual(['p3', 'p5']); expect(takers(s, capOf(s, 'upharm@f:tun'), 'L-777')).toEqual(['p1', 'p2', 'g1'])
  })
  it('lets the facility tell its patients once, and the drug authority never', () => {
    const { s } = recalled(), r = run(s, 'pharm@f:mal', { t: 'lotTell', lot: 'L-777' }); expect(r.msgs.filter((m) => m.id.startsWith('lot-')).map((m) => m.pid)).toEqual(['p3', 'p5'])
    expect(run(r, { t: 'lotTell', lot: 'L-777' }).stop?.control).toBe('dup'); expect(run(s, 'bodyhead@b:drug', { t: 'lotTell', lot: 'L-777' }).msgs.length).toBe(s.msgs.length)
  })
  it('needs a batch that is in the ledger', () => { let s = fresh(), id: string; [s, id] = ask(s, 'dvigil@b:drug', 'recall', { lot: 'L-000' }); expect(run(s, 'bodyhead@b:drug', ok(id)).stop?.control).toBe('evidence') })
})
describe('path C: a pack from the maker to the patient', () => {
  it('registers a product, then numbers it from its date', () => {
    let s = fresh(), id: string; s = { ...s, products: s.products.filter((p) => p.item !== 'para') }; expect(orderStop(s, { t: 'order', item: 'para' })?.control).toBe('pack'); expect(orderStop(s, { t: 'order', item: 'para', why: 'لا بديل' })).toBeNull()
    ;[s, id] = ask(s, 'dreg@b:drug', 'drugreg', { item: 'para', price: 20 }); for (const who of ['dreg@b:drug', 'dinspect@b:drug', 'dprice@b:drug', 'dreg@b:drug']) s = run(s, who, ok(id, F))
    expect([s.stop, at(s, id).status]).toEqual([null, 'done']); expect(s.products.some((p) => p.item === 'para')).toBe(true); expect(tracked(s, 'para', T0)).toBe(false)
    ;[s, id] = ask(s, 'dtrack@b:drug', 'trackreg', { item: 'para', until: date(10) }); s = run(s, 'dtrack@b:drug', ok(id), 'dreg@b:drug', ok(id)); expect([s.stop, at(s, id).status]).toEqual([null, 'done'])
    expect([tracked(s, 'para', T0), tracked(s, 'para', T0 + 11 * DAY)]).toEqual([false, true])
  })
  it('travels maker, store, hospital and patient, in one place at a time', () => {
    let s = run(fresh(), 'pstore@b:proc', { t: 'shipGot', id: 'sh-1', qty: 60 }); expect(s.stop?.control).toBe('evidence')
    s = run(s, { t: 'shipGot', id: 'sh-1', qty: 60, temp: 5 }); expect(s.stop).toBeNull(); const lot = s.ledger.find((b) => b.id === 'bt-sh-1')!, box = s.boxes.find((b) => b.batch === lot.id)!; expect(box.st).toBe('in')
    expect(run(s, 'pharm@f:mal', { t: 'packGive', pack: box.id, pid: 'p3' }).flags.at(-1)?.k).toBe('two')
    s = run(s, 'pstore@b:proc', { t: 'shipNew', batch: lot.id, qty: 10, to: 'mal' }); const y = s.ships.at(-1)!; expect([s.stop, s.boxes.find((b) => b.id === box.id)!.st]).toEqual([null, 'way'])
    expect(run(s, { t: 'packGive', pack: box.id, pid: 'p3' }).flags.at(-1)?.k).toBe('off')
    s = run(s, 'pharm@f:mal', { t: 'shipGot', id: y.id, qty: 10, temp: 4 }, { t: 'packGive', pack: box.id, pid: 'p3' }); expect([s.stop, s.boxes.find((b) => b.id === box.id)!.st]).toEqual([null, 'given'])
    expect(checkPack(s, box.id.toLowerCase(), T0).ok).toBe(true); s = run(s, { t: 'packGive', pack: box.id, pid: 'p5' }); expect([s.stop?.control, s.flags.at(-1)?.k]).toEqual(['pack', 'twice'])
    const total = (z: State) => lotAt(z, lot.no).left + lotAt(z, lot.no).gave; expect(total(s)).toBe(60)
  })
  it('isolates a shipment that arrived warm, and asks why a count is short', () => {
    const s = run(fresh(), 'pstore@b:proc', { t: 'shipGot', id: 'sh-1', qty: 60, temp: 14 }); expect(s.ledger.find((b) => b.id === 'bt-sh-1')!.held).toBe(true)
    let t = run(fresh(), 'upharm@f:tun', { t: 'shipGot', id: 'sh-2', qty: 18 }); expect(t.stop?.control).toBe('pack'); t = run(t, { t: 'shipGot', id: 'sh-2', qty: 18, note: 'عبوتان تالفتان' }); expect([t.stop, t.ships.find((x) => x.id === 'sh-2')!.got!.qty]).toEqual([null, 18])
  })
  it('keeps other bodies away from packs, shipments and devices', () => {
    const s = fresh(), hold = (who: string, a: Action) => { const x = run(s, who), y = run(x, a); return y.ships === x.ships && y.devs === x.devs && y.boxes === x.boxes }
    for (const who of ['hroll@b:council', 'bodyhead@b:synd']) { expect(opens(capOf(s, who), 'track'), who).toBe(false); expect(hold(who, { t: 'shipNew', batch: s.ledger.find((b) => b.place === 'depot')!.id, qty: 1, to: 'mal' }), who).toBe(true) }
    expect([opens(capOf(s, 'dshort@b:drug'), 'track'), opens(capOf(s, 'pstore@b:proc'), 'track'), opens(capOf(s, 'pharm@f:mal'), 'track')]).toEqual([true, true, true])
    expect(hold('bodyhead@b:drug', { t: 'devMove', no: 'DN-60012', to: 'ax1', why: 'x' })).toBe(true)
  })
  it('lets only the receiving place take a shipment', () => expect(run(fresh(), 'pharm@f:mal', { t: 'shipGot', id: 'sh-2', qty: 20 }).stop?.control).toBe('access'))
  it('gives the prescription the number of the pack that left', () => {
    let s = fresh(); const pack = free(s, 'tun').id; s = run(s, 'upharm@f:tun', { t: 'packGive', pack, pid: 'p1' }); expect(s.moves.at(-1)).toMatchObject({ kind: 'give', pack, pid: 'p1' })
  })
  it('says a stopped, unknown or sound pack in one line', () => {
    const { s } = recalled(), k = s.boxes.find((b) => b.lot === 'L-777')!.id; expect([checkPack(s, k, T0).ok, checkPack(s, 'P-XX', T0).ok, checkPack(fresh(), k, T0).ok]).toEqual([false, false, true])
  })
  it('handles a product whose date has not come by its batch only', () => { const s = fresh(); expect(tracked(s, 'metformin', T0)).toBe(false); expect(s.boxes.some((b) => b.item === 'metformin')).toBe(false); expect(stockOf(s, 'mal', 'metformin', T0)).toBeGreaterThan(0) })
})
describe('shortage, returns and buying', () => {
  it('tells a real shortage from a badly spread one, and moves stock before buying', () => {
    const a = fresh(); expect(shortOf(a, 'metformin', T0)).toMatchObject({ kind: 'spread', from: 'depot' })
    let s = a, id: string; [s, id] = ask(s, 'upharm@f:tun', 'shortage', { item: 'metformin' }, { fac: 'tun' }); s = run(s, 'dshort@b:drug', ok(id), 'pstore@b:proc', ok(id)); expect(s.stop).toBeNull(); expect(s.ships.at(-1)).toMatchObject({ item: 'metformin', from: 'depot', to: at(s, id).fac })
    let t: State = { ...a, ledger: a.ledger.filter((b) => b.item !== 'metformin') }; [t, id] = ask(t, 'upharm@f:tun', 'shortage', { item: 'metformin' }); t = run(t, 'dshort@b:drug', ok(id), 'pstore@b:proc', ok(id)); expect(t.stop?.control).toBe('reason')
  })
  it('returns an expired batch with one matched quantity and an owner for each period', () => {
    let s = fresh(), id: string; const b = s.ledger.find((x) => x.expiry < T0 && x.qty > 0)!
    expect(ask(s, 'pharm@f:mal', 'expback', { batch: s.ledger[0].id })[0].stop?.control).toBe('evidence')
    ;[s, id] = ask(s, 'pharm@f:mal', 'expback', { batch: b.id }); expect(at(s, id).data?.qty).toBe(b.qty); expect(at(s, id).steps.map((y) => y.days)).toEqual(BACK_DAYS)
    s = run(s, 'pharm@f:mal', ok(id, { data: { qty: b.qty } })); expect(s.stop).toBeNull()
    s = run(s, 'pstore@b:proc', ok(id, { ...F, data: { qty: b.qty - 1 } })); expect(s.stop?.control).toBe('pack')
    s = run(s, 'pstore@b:proc', ok(id, { ...F, data: { qty: b.qty } })); s = run(s, 'pstore@b:proc', ok(id, { data: { qty: b.qty } })); s = run(s, 'drecall@b:drug', ok(id, { data: { qty: b.qty } }))
    expect([s.stop, at(s, id).status, s.ledger.find((x) => x.id === b.id)!.qty]).toEqual([null, 'done', 0])
  })
  it('explains a yearly need far from actual use', () => {
    let s = fresh(), id: string; const used = usedOf(s, 'amox', T0); expect(used).toBe(7); [s, id] = ask(s, 'hhead@f:mal', 'need', { item: 'amox', qty: 500 }); s = run(s, 'pplan@b:proc', ok(id)); expect(s.stop?.control).toBe('reason'); s = run(s, ok(id, { note: 'قسم جديد' })); expect(s.stop).toBeNull()
  })
  it('stops an order outside unified procurement until the necessity document is there', () => {
    let s = fresh(), id: string, doc: string; [s, doc] = ask(s, 'hhead@f:mal', 'necessity'); s = run(s, 'pplan@b:proc', ok(doc), 'bodyhead@b:proc', ok(doc), 'pcontract@b:proc', ok(doc, F)); expect(s.stop?.control).toBe('necessity')
    s = run(s, 'pcontract@b:proc', ok(doc, { ...F, note: 'لا بديل', data: { until: date(60) } })); expect([s.stop, at(s, doc).status]).toEqual([null, 'done'])
    const x = { ...s.tx.find((y) => y.type === 'purchase' && y.status === 'open')! }, i = x.steps.findIndex((y) => y.role === 'buy'); id = x.id
    s = { ...s, tx: s.tx.map((y) => (y.id === id ? { ...y, at: i, data: { via: 'out' } } : y)) }; const step = (p = {}) => reduce({ ...s, acct: null, role: 'buy' }, ok(id, p), T0)
    expect(step().stop?.control).toBe('necessity'); expect(step({ data: { doc } }).stop?.control).not.toBe('necessity')
  })
  it('refuses a grant with no registration or past its date', () => {
    let s = fresh(), id: string; [s, id] = ask(s, 'pcontract@b:proc', 'grantkind'); s = run(s, 'pcontract@b:proc', ok(id), 'dreg@b:drug', ok(id)); expect(s.stop?.control).toBe('evidence')
    s = run(s, 'dreg@b:drug', ok(id, { data: { regno: 'REG-1', until: date(-1) } })); expect(s.stop?.control).toBe('evidence'); s = run(s, 'dreg@b:drug', ok(id, { data: { regno: 'REG-1', until: date(300) } })); expect(s.stop).toBeNull()
  })
})
describe('path G: one number for a device’s life', () => {
  it('keeps its history when it moves to another body, and ends at the write-off', () => {
    let s = fresh(), id: string; const no = 'DN-60012', n = () => devOf(s, no)!
    ;[s, id] = ask(s, 'hhead@f:mal', 'devfix', { dev: no }); expect(at(s, id).on).toBe(`dev:${no}`); s = run(s, 'ptech@b:proc', ok(id)); expect(n().rows.at(-1)!.k).toBe('fault')
    s = run(s, 'pservice@b:proc', ok(id)); s = reduce({ ...s, acct: null, role: 'hospital' }, ok(id, F), T0); expect([at(s, id).status, n().rows.at(-1)!.k]).toEqual(['done', 'fix'])
    s = run(s, 'bodyhead@b:proc', { t: 'devMove', no, to: 'ax1', why: 'سد عجز' }); expect([n().place, n().rows.map((r) => r.k)]).toEqual(['ax1', ['buy', 'got', 'fault', 'fix', 'move']])
    s = { ...s, devs: s.devs.map((x) => (x.no === no ? { ...x, rows: [...x.rows, { ts: T0, k: 'scrap', at: 'ax1' }] } : x)) }; expect(devEnded(n())).toBe(true); expect(run(s, 'bodyhead@b:proc', { t: 'devMove', no, to: 'mal', why: 'x' })).toMatchObject({ devs: s.devs })
  })
  it('gives each bought device its own number on receipt', () => {
    const s = fresh(), next = { ...s, assets: [...s.assets, { ...s.assets[0], id: 'as-z', qty: 3 }] }, r = trackTick(s, next, T0), more = r.devs.slice(s.devs.length)
    expect(more.length).toBe(3); expect(new Set(r.devs.map((x) => x.no)).size).toBe(r.devs.length); expect(more[0].rows.map((x) => x.k)).toEqual(['buy', 'got'])
  })
  it('receives a cooled shipment only with its temperature', () => expect(run(fresh(), 'pstore@b:proc', { t: 'shipGot', id: 'sh-1', qty: 60 }).stop?.control).toBe('evidence'))
})
