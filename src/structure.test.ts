import { beforeAll, describe, expect, it } from 'vitest'
import REFERENCE from './profile/main/data/reference.json'
import LISTS from './profile/main/data/lists.json'
import { reduce } from './engine'
import { NODES } from './org'
import { AUTHORITIES, underTop, bossOf, chainOf, leadOf, named, nameOfPerson, parse, peopleAt, rung, RUNGS, teamOf, titleOf, unitAbove, unitsUnder, userOf } from './people'
import { BODIES, FAC_TYPES, GOVS, isSample, SAMPLE_GOVS } from './places'
import { loadRef, REF } from './ref'
import { grantFor, holderOf, mayApprove } from './seats'
import { initial, type Action, type State } from './state'
import { PROFILE } from './profile/id'

const T0 = Date.now(), DAY = 86_400_000
const fresh = () => initial('both', T0), run = (s: State, ...xs: Action[]) => xs.reduce((x, a) => reduce(x, a, T0), s), admin = () => run(fresh(), { t: 'hub', role: 'master' })
const walk = (at: string): string[] => [at, ...unitsUnder(at).flatMap(walk)]
beforeAll(async () => { await loadRef() })

describe('places from the reference list', () => {
  it('keeps the short lists equal to the reference file', () => { for (const [k, v] of Object.entries(LISTS)) expect(v, k).toEqual((REFERENCE as unknown as Record<string, unknown>)[k]) })
  it.runIf(PROFILE === 'main')('knows every type, body and district of every facility', () => {
    expect(REF.now!.facs).toHaveLength(REFERENCE.facilities.length)
    for (const f of REF.now!.facs) { expect(FAC_TYPES.some((x) => x.id === f.type) && BODIES.some((x) => x.id === f.body), f.name).toBe(true); expect(REF.now!.districts.some((d) => d.id === f.district && d.gov === f.gov), f.name).toBe(true) }
  })
  it('never holds a private, military or police facility', () => { for (const f of REF.now!.facs) expect(f.name).not.toMatch(/شرطة|عسكري|القوات المسلحة|استثماري/) })
  it('leaves every real place without invented data', () => {
    const real = GOVS.filter((g) => !isSample(g.id)), saved = JSON.stringify({ ...fresh(), rels: [], facTypes: [], bodies: [] })
    for (const f of fresh().facs) expect(isSample(f.gov), f.id).toBe(true)
    for (const g of real) { if (g.id !== 'red') expect(saved, g.id).not.toContain(`"${g.id}"`); expect(saved, g.id).not.toMatch(new RegExp(`d[rs]-${g.id}\\b`)); if (g.name.ar.length > 3) expect(saved, g.id).not.toContain(g.name.ar) }
    for (const f of REF.now!.facs) if (f.type.startsWith('hospital') && f.name.length > 14) expect(saved.includes(f.name), f.name).toBe(false)
  })
})

describe('one structure', () => {
  const units = () => [...walk('top'), ...REF.now!.facs.map((f) => `f:${f.id}`)]
  it('gives every unit one leading post, a name and a way up', () => {
    for (const u of new Set(units())) {
      const lead = leadOf(u); expect(titleOf(lead).ar, u).toBeTruthy(); expect(peopleAt(u).filter((x) => x === lead), u).toHaveLength(1)
      const seen = new Set<string>(); for (let x: string | null = u; x; x = unitAbove(x)) { expect(seen.has(x), `loop at ${x}`).toBe(false); seen.add(x) }
    }
  })
  it('has no loop in the line of command', () => {
    for (const u of units()) { const up = chainOf(leadOf(u)); expect(new Set(up).size, u).toBe(up.length); const end = up.at(-1) ?? 'minister@top'; if (!u.startsWith('f:') || bossOf(leadOf(u))) expect(end === 'minister@top' || (end.startsWith('bodyhead@b:') && !underTop(end.slice(11))), u).toBe(true) }
  })
  it('shows a team exactly as its members see their superior', () => {
    const go = (id: string): string[] => [id, ...teamOf(id).flatMap(go)], all = [...go('minister@top')]
    // One comparison for everyone: thousands of separate ones take seconds.
    expect(all.flatMap((id) => teamOf(id).filter((x) => bossOf(x) !== id).map((x) => `${x} is not under ${id}`))).toEqual([])
    const own = all.filter((x) => named(parse(x).place)); expect(new Set(own.map(userOf)).size).toBe(own.length)
  })
  it.runIf(PROFILE === 'main')('names nobody in a real place', () => {
    expect(nameOfPerson('under@gov:cai').ar).toBe('شاغل الوظيفة غير مسجل'); expect(nameOfPerson(`hhead@f:${REF.now!.facs.find((f) => f.type.startsWith('hospital'))!.id}`).ar).toBe('شاغل الوظيفة غير مسجل')
    expect(nameOfPerson(`under@gov:${SAMPLE_GOVS[0].id}`).ar).not.toBe('شاغل الوظيفة غير مسجل')
  })
  it.runIf(PROFILE === 'main')('follows the law: leading posts head a sector, a central administration or a general department', () => {
    expect(['head.sector', 'head.central', 'head.general', 'head.unit', 'vice', 'minister'].map((x) => rung(x).cls)).toEqual(['leading', 'leading', 'leading', 'supervisory', 'advisory', 'authority'])
    expect(RUNGS.every((x) => rung(x.id).tier)).toBe(true); expect(Object.keys(AUTHORITIES)).toContain('uhia')
  })
  it.runIf(PROFILE === 'main')('takes department names from the approved structure only', () => {
    const src = import.meta.glob(['./*.{ts,tsx}', './profile/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    // Words that also name a clinical service or a subject keep their everyday meaning.
    const care = ['العلاج الطبيعي', 'التغذية العلاجية', 'مكافحة العدوى', 'الأشعة', 'التمريض', 'المنح والبعثات', 'الأمن', 'الصحة الواحدة', 'سلامة المرضى'], titles = NODES.flatMap((n) => [n.name.ar, `قطاع ${n.name.ar}`, `الإدارة العامة ل${n.name.ar}`]).filter((x) => !care.includes(x))
    for (const [f, t] of Object.entries(src)) if (!f.includes('.test.') && !f.endsWith('/structure.ts')) for (const x of titles) expect(t.includes(`'${x}'`), `${f}: ${x}`).toBe(false)
  })
})

describe('posts, holders and delegation', () => {
  it('blocks an adviser who approves without a delegation, and allows it with one', () => {
    const s = admin(); expect(mayApprove(s, 'advisor@top', 'head@n13', 'spec@n13', T0)?.control).toBe('access')
    const y = run(s, { t: 'grant', from: 'head@n1', to: 'advisor@top', scope: 'n13', days: 10, no: '7/2026' }); expect(y.stop).toBeNull()
    expect(mayApprove(y, 'advisor@top', 'head@n13', 'spec@n13', T0)).toBeNull(); expect(mayApprove(y, 'advisor@top', 'head@n14', 'spec@n14', T0)?.control).toBe('access')
    expect(grantFor(y, 'advisor@top', 'n13', T0 + 11 * DAY)).toBeUndefined()
  })
  it('never lets a person approve their own request, even when acting for someone else', () => {
    const y = run(admin(), { t: 'grant', from: 'head@n1', to: 'head@n13', scope: 'n1', days: 10, no: '8/2026' }); expect(mayApprove(y, 'head@n13', 'head@n1', 'head@n13', T0)?.control).toBe('sod')
  })
  it('refuses a delegation outside the giver’s own scope', () => expect(run(admin(), { t: 'grant', from: 'head@n1', to: 'advisor@top', scope: 'n22', days: 10, no: '9/2026' }).stop?.control).toBe('access'))
  it('records a vacant post, an acting holder and a return', () => {
    const seat = 'hhead@f:mal'; let s = run(admin(), { t: 'seatState', seat, kind: 'vacant' }); expect(holderOf(s, seat, T0)).toBeNull()
    s = run(s, { t: 'seatState', seat, kind: 'acting', by: 'hdep@f:mal', no: '3/2026' }); expect(holderOf(s, seat, T0 + 1)?.kind).toBe('acting')
    s = run(s, { t: 'seatState', seat, kind: 'back' }); expect(holderOf(s, seat, T0 + 1)?.kind).toBe('holder'); expect(s.holds.filter((h) => h.seat === seat)).toHaveLength(2)
  })
  it('keeps the structure for its administrator', () => expect(run(fresh(), { t: 'rung', id: 'ward', tier: 'exec', cls: 'none' }).stop?.control).toBe('access'))
  it('keeps spreadsheets and scans out of the repository', () => expect(Object.keys(import.meta.glob(['/**/*.{xls,xlsx,pdf}', '!/node_modules/**']))).toEqual([]))
})
