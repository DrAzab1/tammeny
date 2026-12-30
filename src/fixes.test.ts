import { describe, expect, it } from 'vitest'
import { DOCS } from './care'
import { typesOf } from './catalog'
import { CLINICAL, FOLLOW_UP } from './config'
import { count, NOUNS, type NounId } from './count'
import { reduce } from './engine'
import { activeMeds, isOpenOrder } from './hospital'
import { sampleDay, stampsUnder } from './kpi'
import { ORGS, partyOf } from './letters'
import { fromUrl } from './link'
import { affiliationAt, crumb, DISTRICTS, districtLabel, facOf, facsByBody, GOVS , districtsOf, isSample, kindOfType } from './places'
import { loadRef } from './ref'
import { chartOf, docCode } from './platform'
import { bpPoints, conditionsOf, latestTests, medsOf, QUEUE_RULE, reachedTarget, sortAlerts } from './record'
import { initial, type Action, type State } from './state'
import { resolve, STORIES } from './profile/sample/stories'
import { PROFILE } from './profile/id'
import { pick } from './profile/id'

const NOW = 1_800_000_000_000, DAY = 86_400_000
const run = (s: State, ...a: Action[]) => a.reduce((x, y) => reduce(x, y, NOW), s)
const fresh = () => initial('both', NOW)
/** Exactly what the app does when a step is shown: reset, then every step up to it, `later` ms after the last time. */
const show = (id: string, step: number, now: number, from = fresh()) => {
  const st = STORIES.find((x) => x.id === id)!
  return ([{ t: 'reset' }, { t: 'story', id, step }, ...st.steps.slice(0, step + 1).flatMap((x) => x.run)] as Action[]).reduce((s, a) => reduce(s, resolve(a, s), now), from)
}
const fits = (s: State, pid: string) => DOCS.filter((d) => d.fits(s.patients.find((p) => p.id === pid)!, chartOf(s, pid))).map((d) => d.id)

describe('part 1: visible errors', () => {
  it('each document is offered only to the people it is for', () => {
    const s = fresh()
    expect(s.patients.filter((p) => fits(s, p.id).includes('marriage')).map((p) => p.id)).toEqual(['g1'])
    expect(fits(s, 'p1')).toEqual(['bloodcard', 'vaccard'])
    expect(fits(s, 'p3')).toEqual(expect.arrayContaining(['preg', 'birthdoc']))
    expect(fits(s, 'g1')).not.toContain('birthdoc')
    const r = run(s, { t: 'docIssue', pid: 'p1', doc: 'marriage' })
    expect([r.stop?.control, r.charts.p1.docs.length]).toEqual(['derived', 0])
    expect(run(s, { t: 'docMissing', pid: 'p1', doc: 'marriage' }).tx).toEqual(s.tx)
  })
  it('the patient file and the chart are one record', () => {
    const s = fresh()
    for (const p of s.patients) expect(p).not.toHaveProperty('drug')
    expect(conditionsOf(s.charts.p1).en).toMatch(/Hypertension.*kidney/)
    expect(medsOf(s.charts.p1).en).toBe('Losartan 50 mg daily')
    expect(latestTests(s.charts.p1)[0].result.en).toBe('Creatinine 1.7')
    const t = run(s, { t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }), aid = t.alerts[0].id
    const u = run(t, { t: 'docDose', aid, drug: { ar: 'لوسارتان 100 مجم', en: 'Losartan 100 mg' } })
    expect([medsOf(u.charts.p1).en, activeMeds(u.charts.p1).length]).toEqual(['Losartan 100 mg', 1])
  })
  it('p1 is at home until the chest pain story brings him in', () => {
    const s = fresh()
    expect(s.charts.p1.at).toBeNull()
    expect(s.charts.p1.entries.some((e) => /chest pain/i.test(e.text.en))).toBe(false)
    expect(s.charts[s.hospPid].at).toBe(s.dept)
    const c = show('chest', 0, NOW)
    expect([c.charts.p1.at, c.screen, c.stop]).toEqual(['er', 'hospital', null])
    expect(c.charts.p1.entries.at(-1)!.text.en).toMatch(/chest pain/)
  })
  it('a document keeps its code from one step to the next, and a new issue gets a new one', () => {
    const code = (s: State, pid: string) => s.charts[pid].docs[0].code, last = STORIES.find((x) => x.id === 'tourlog')!.steps.length - 1
    const a = show('tourlog', 4, NOW), b = show('tourlog', last, NOW + 45_000, a), c = show('tourlog', 4, NOW + 90_000, b)
    expect([code(b, 'p1'), code(c, 'p1')]).toEqual([code(a, 'p1'), code(a, 'p1')])
    expect(code(run(a, { t: 'docIssue', pid: 'p1', doc: 'bloodcard' }), 'p1')).not.toBe(code(a, 'p1'))
    const all = fresh().patients.flatMap((p) => DOCS.map((d) => docCode(p.id, d.id)))
    expect(new Set(all).size).toBe(all.length)
  })
  it('no earlier reading is red without an alert behind it', () => {
    for (const p of fresh().patients) for (const v of p.history) expect(v, p.id).toBeLessThan(p.pregnant ? CLINICAL.bpPregnant.redSys : CLINICAL.bp.redSys)
  })
  it('the chart shows the first reading and the repeat, each labelled', () => {
    const s = show('tourlog', 2, NOW), r = s.readings.at(-1)!, pts = bpPoints([152, 160, 172], [r])
    expect(pts.map((x) => x.text ?? x.v)).toEqual([152, 160, 172, '186/112', '184/110'])
    expect(pts.slice(-2).map((x) => x.tag!.en)).toEqual(['First', 'Repeat'])
  })
  it('the tour: nobody acts before signing in, and the doctor opens the file after the alert', () => {
    const s = show('tourlog', 2, NOW), at = (re: RegExp) => s.log.findIndex((x) => re.test(`${x.who.en}: ${x.what.en}`))
    expect(show('tourlog', 0, NOW).log.map((x) => x.who.en)).not.toContain('Dr. Mona Hassan')
    expect(at(/Soad.*Signed in/)).toBe(0)
    expect(at(/Soad.*Opened the file/)).toBe(1)
    expect(at(/Mona.*Opened the file/)).toBeGreaterThan(at(/Reading saved/))
    expect(show('tourlog', 0, NOW).screen).toBe('file')
  })
})

describe('part 2: clinical rules (provisional)', () => {
  const alert = (s: State) => s.alerts.find((x) => x.rid)!.id
  const red = () => run(fresh(), { t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' })
  const plan = (s: State, pid = 'p1') => s.charts[pid].orders.filter((o) => isOpenOrder(o) && o.due)
  const dose = (ar: string, en: string, aid: string): Action => ({ t: 'docDose', aid, drug: { ar, en } })
  it('a higher ARB dose orders potassium and creatinine within 1 to 2 weeks, once', () => {
    let s = red(); const aid = alert(s)
    s = run(s, dose('لوسارتان 100 مجم', 'Losartan 100 mg', aid))
    expect(plan(s).map((o) => [o.item, (o.notBefore! - NOW) / DAY, (o.due! - NOW) / DAY])).toEqual([['kidney', FOLLOW_UP.fromDays, FOLLOW_UP.toDays]])
    expect(s.alerts.find((x) => x.id === aid)!.actions.at(-1)!.en).toMatch(/potassium and creatinine/)
    expect(plan(run(s, dose('لوسارتان 150 مجم', 'Losartan 150 mg', aid))).length).toBe(1)
  })
  it('a lower dose or another medicine orders nothing', () => {
    const s = red(), aid = alert(s)
    expect(plan(run(s, dose('لوسارتان 25 مجم', 'Losartan 25 mg', aid)))).toEqual([])
    expect(plan(run(s, dose('أملوديبين 10 مجم', 'Amlodipine 10 mg', aid)))).toEqual([])
    expect(plan(run(fresh(), dose('ميتفورمين 1000 مجم', 'Metformin 1000 mg', 'a5')), 'p5')).toEqual([])
    for (const x of ['Valsartan', 'Enalapril', 'Ramipril']) expect(FOLLOW_UP.drug.test(x), x).toBe(true)
  })
  it('red with symptoms comes before red without, and an ambulance before both', () => {
    const s = show('tourlog', 2, NOW), q = sortAlerts(s.alerts, s.patients).map((x) => x.pid)
    expect(q.slice(0, 2)).toEqual(['p5', 'p1'])
    expect(sortAlerts(show('emergency', 4, NOW).alerts, s.patients)[0].pid).toBe('p1')
    expect(QUEUE_RULE.en).toMatch(/symptoms/)
  })
})

describe('part 3: language', () => {
  const src = import.meta.glob(['./*.{ts,tsx}', './profile/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
  const code = Object.entries(src).filter(([f]) => !f.includes('.test.'))
  it('numbers agree with their nouns', () => {
    const ar = (n: number, id: NounId, obl = false) => count(n, id, obl).ar
    expect([1, 2, 7, 10, 11, 99, 100, 103, 111].map((n) => ar(n, 'row'))).toEqual(['سطر واحد', 'سطران', '7 أسطر', '10 أسطر', '11 سطرًا', '99 سطرًا', '100 سطر', '103 أسطر', '111 سطرًا'])
    expect([ar(2, 'day', true), ar(2, 'reading'), ar(3, 'reading'), ar(12, 'reading')]).toEqual(['يومين', 'قراءتان', '3 قراءات', '12 قراءة'])
    expect([count(1, 'row').en, count(2, 'row').en]).toEqual(['1 row', '2 rows'])
    for (const [id, n] of Object.entries(NOUNS)) for (const v of [n.one, n.two, n.obl, n.few, n.many, n.all, ...n.en]) expect(v, id).toBeTruthy()
  })
  it('one spelling, and no colloquial words in the interface', () => {
    const bad = /مسؤول|شؤون|الوش['"\s]|كارت|ميعاد|قرّب|رجّعه|مرجّع|دلوقتي|عشان|إزاي/
    // The search file lists words that people type, colloquial ones included. It shows none of them.
    for (const [f, s] of code) if (!/(search|talk)\.ts$/.test(f)) expect(bad.exec(s)?.[0], f).toBeUndefined()
  })
  it('a number and its noun always go through the helper', () => {
    const raw = /\$\{[^{}]*\}\)? (سطر|أسطر|قراءة|قراءات|عدات|تذكير|معاملة|خدمة|خطوات|خطوة|يوم|دقيقة|محاولة|ضابطًا|ملفات|جهة|إجراء|حق|منشأة|خطابات)[ `(،]/
    for (const [f, s] of code) expect(raw.exec(s)?.[0], f).toBeUndefined()
  })
})

describe('part 4: a shared link', () => {
  it('opens the tour in Arabic only, and ignores anything unknown', () => {
    expect(fromUrl('?lang=ar&story=tour')).toEqual({ lang: 'ar', story: 'tour' })
    expect(fromUrl('?page=rollout')).toEqual({ page: 'rollout' }); expect(fromUrl('?page=log')).toEqual({})
    expect(fromUrl('?lang=en')).toEqual({ lang: 'en' })
    expect(fromUrl('?lang=fr&story=nothing')).toEqual({})
  })
})

describe('part 5: place of service', () => {
  it.runIf(PROFILE === 'main')('covers the 27 governorates, with one stored level under two names', async () => {
    expect([GOVS.length, new Set(GOVS.map((g) => g.id)).size]).toEqual([29, 29])
    expect(GOVS.slice(0, 2).map((g) => isSample(g.id))).toEqual([true, true])
    await loadRef()
    for (const g of GOVS) expect(districtsOf(g.id).length, g.id).toBeGreaterThan(0)
    expect(['cai', 'alx', 'dma'].map((g) => districtLabel(g).ar)).toEqual(['المنطقة الطبية', 'المنطقة الطبية', 'الإدارة الصحية'])
  })
  it('every facility points to ids that exist', () => {
    const s = fresh()
    for (const f of s.facs) {
      expect(DISTRICTS.find((d) => d.id === f.district)?.gov, f.id).toBe(f.gov)
      expect(s.facTypes.some((x) => x.id === f.type) && f.aff.every((a) => s.bodies.some((b) => b.id === a.body)), f.id).toBe(true)
    }
    for (const b of s.bodies) expect(ORGS[b.id], b.id).toBeDefined()
    for (const p of s.patients) expect(facOf(s, p.fac), p.id).toBeDefined()
  })
  it('every request carries a facility that gives the service, and the wrong one is refused', () => {
    const s = fresh(), clinic: Action = { t: 'txStart', type: 'clinic', p: { title: 'باطنة', pid: 'g1' } }, r = run(s, clinic)
    expect([r.tx[0].fac, r.tx[0].body]).toEqual(['mal', 'curative'])
    expect(crumb(r, r.tx[0].fac, NOW)!.en).toBe(pick('Sample governorate › Sample health district › Al-Amal Sample Hospital · Curative medicine sector', 'Sample North Province › Sample health district › Al-Amal Sample Hospital · Hospitals branch'))
    expect(run(s, { ...clinic, p: { ...clinic.p, fac: 'ash' } } as Action).stop?.control).toBe('access')
    for (const x of [...s.tx.filter((y) => !y.unit), ...s.claims]) expect(facOf(s, x.fac), x.id).toBeDefined()
    for (const x of s.tx.filter((y) => y.unit)) expect(partyOf(x.unit!), x.id).toBeTruthy()
  })
})

describe('part 6: master data', () => {
  const unit = () => run(fresh(), { t: 'hub', role: 'master' }, { t: 'hosp', person: 1 })
  const move = (p: Partial<{ facs: string[]; to: string; at: number; no: string }> = {}): Action => ({ t: 'mdDraft', draft: { kind: 'transfer', p: { facs: ['min', 'mal', 'dei'], to: 'smc', at: NOW, no: '45/2026', ...p } } })
  const ok = (person: number): Action[] => [{ t: 'hosp', person }, { t: 'mdRule', id: '@', ok: true }]
  const service: Action = { t: 'mdDraft', draft: { kind: 'service', p: { ar: 'فحص نظر لرخصة القيادة', en: 'Eye test for a driving licence', side: 'patient', group: 'test', owner: 56, offers: ['hospital'], days: 3, doc: true } } }

  it('only the master data role enters, and only a different person approves', () => {
    expect(run(fresh(), service).stop?.control).toBe('access')
    const s = run(unit(), service)
    expect([s.stop, s.drafts[0].status, typesOf(s).length]).toEqual([null, 'review', typesOf(fresh()).length])
    const self = run(s, ...ok(1))
    expect([self.stop?.control, self.services.length, self.drafts[0].status]).toEqual(['sod', 0, 'review'])
    const r = run(s, ...ok(2))
    expect([r.stop, r.services.length, r.drafts[0].checked]).toEqual([null, 1, 2])
    expect(r.log.slice(-2).map((x) => x.who.en)).toEqual(['Master data unit (proposed) · employee 1', 'Master data unit (proposed) · employee 2'])
    expect(run(s, { t: 'hosp', person: 2 }, { t: 'mdRule', id: '@', ok: false }).stop?.control).toBe('reason')
  })
  it('an approved service can be requested, runs to the end and issues its document', () => {
    let s = run(unit(), service, ...ok(2)); const type = typesOf(s).at(-1)!
    expect(type.steps.reduce((n, x) => n + x.days, 0)).toBe(3)
    s = run(s, { t: 'txStart', type: type.id, p: { title: 'رخصة', pid: 'g1' } })
    expect([s.stop, kindOfType(facOf(s, s.tx[0].fac)!.type)]).toEqual([null, 'hospital'])
    s = run(s, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: s.tx[0].id, op: 'ok', p: {} }, { t: 'txAct', id: s.tx[0].id, op: 'ok', p: {} })
    expect([s.tx[0].status, s.charts.g1.docs[0].name?.en]).toEqual(['done', 'Eye test for a driving licence'])
    expect(run(unit(), service, ...ok(2), service).stop?.control).toBe('dup')
  })
  it('an approved facility appears in the lists under its body', () => {
    const p = { ar: 'مركز توضيحي', en: 'Sample centre', type: 'family-centre', gov: 'dmb', district: 'b1', body: 'eha', services: ['visit'] }
    const s = run(unit(), { t: 'mdDraft', draft: { kind: 'facility', p } }, ...ok(2))
    expect(crumb(s, s.facs.at(-1)!.id, NOW)!.en).toBe(pick('Second sample governorate › Fourth sample health district › Sample centre · Healthcare Authority', 'Sample South Province › Fourth sample health district › Sample centre · Sample Care Network'))
    expect(run(unit(), { t: 'mdDraft', draft: { kind: 'facility', p: { ...p, gov: 'dma', district: 'a1' } } }).stop?.control).toBe('access')
  })
  it('a transfer keeps the full history and leaves past records as they were', () => {
    const s0 = unit(), s = run(s0, move(), ...ok(2)), mal = facOf(s, 'mal')!
    expect(mal.aff.map((a) => [a.body, a.no])).toEqual([['curative', undefined], ['smc', '45/2026']])
    expect([affiliationAt(mal, NOW - DAY).body, affiliationAt(mal, NOW).body]).toEqual(['curative', 'smc'])
    expect(s.claims).toEqual(s0.claims)
    expect(s.letters.find((x) => x.id === 'm0')).toEqual(s0.letters.find((x) => x.id === 'm0'))
    const closed = (x: State) => x.tx.filter((y) => y.status === 'done')
    expect(closed(s).length).toBeGreaterThan(0)
    expect(closed(s)).toEqual(closed(s0))
    expect(facOf(s, 'ash')).toEqual(facOf(s0, 'ash'))
  })
  it('open letters and requests move to the new body, each with a log line', () => {
    const s0 = unit(), s = run(s0, move(), ...ok(2)), moved = s0.tx.filter((x) => x.fac === 'mal' && ['open', 'returned'].includes(x.status))
    expect(moved.length).toBeGreaterThan(0)
    for (const x of moved) {
      const y = s.tx.find((z) => z.id === x.id)!
      expect([y.body, /Moved from/.test(y.trail.at(-1)!.what.en), s.log.some((z) => z.what.en.startsWith(`Request ${x.no}:`))]).toEqual(['smc', true, true])
    }
    const m5 = s.letters.find((x) => x.id === 'm5')!
    expect([m5.to, m5.status, /Moved from/.test(m5.trail.at(-1)!.what.en), s.log.some((z) => z.what.en.startsWith(`Letter ${m5.no}:`))]).toEqual(['smc', 'sent', true, true])
    expect(s.tx.filter((x) => x.fac === 'psu')).toEqual(s0.tx.filter((x) => x.fac === 'psu'))
  })
  it('a future transfer waits for its date, then applies by itself', () => {
    const at = NOW + 10 * DAY, s = run(unit(), move({ at }), ...ok(2))
    expect([affiliationAt(facOf(s, 'mal')!, NOW).body, s.letters.find((x) => x.id === 'm5')!.to]).toEqual(['curative', 'curative'])
    const later = reduce(s, { t: 'nav', to: 'home' }, at + 1000)
    expect([affiliationAt(facOf(later, 'mal')!, at + 1000).body, later.letters.find((x) => x.id === 'm5')!.to]).toEqual(['smc', 'smc'])
    expect(run(s, { t: 'mdDue', id: '@' }).letters.find((x) => x.id === 'm5')!.to).toBe('smc')
    expect(run(s, { t: 'hub', role: 'master' }, move({ facs: ['mal'], to: 'gothi' })).stop?.control).toBe('dup')
  })
  it('refuses a transfer with no decision number, in the past, or to the same body', () => {
    expect([move({ no: ' ' }), move({ at: NOW - 3 * DAY }), move({ to: 'curative' }), move({ facs: [] }), move({ to: 'eha' })].map((a) => run(unit(), a).stop?.control)).toEqual(['reason', 'reason', 'dup', 'reason', 'access'])
  })
  it('indicators and the map count a facility under its body for that period', () => {
    const day = sampleDay(NOW - DAY), before = fresh(), s = run(unit(), move({ facs: ['b'], to: 'gothi' }), ...ok(2))
    expect(stampsUnder(day, s.facs, 'cco')).toEqual(stampsUnder(day, before.facs, 'cco'))
    expect(stampsUnder(sampleDay(NOW), s.facs, 'cco')).toEqual([])
    expect(facsByBody(s.facs, 'dmb', NOW - DAY)).toMatchObject({ gothi: 1, cco: 1, smc: 1 })
    expect(facsByBody(s.facs, 'dmb', NOW)).toMatchObject({ gothi: 2, smc: 1 })
  })
  it('the transfer story shows the old letter under the old body and the new one under the new body', () => {
    const at = (n: number) => { const s = show('transfer', n, NOW); return s.letters.find((x) => x.id === s.letterId) ?? s.letters[0] }
    expect([show('transfer', 2, NOW).stop?.control, at(4).to, at(5).to, at(6).to, at(6).status]).toEqual(['sod', 'curative', 'smc', 'smc', 'sent'])
  })
})

describe('part 7: honest figures', () => {
  it('the site speaks formal Arabic only', () => {
    const all = import.meta.glob(['./*.ts', './*.tsx', './profile/**/*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const said = /(?<![\u0621-\u0652])(ده|اللي|عشان|علشان|مش|إزاي|ازاي|كده|دلوقتي|عاوز|عايز|مفيش|برضه|لسه)(?![\u0621-\u0652])/
    expect(Object.keys(all).length).toBeGreaterThan(20)
    // The words people type to be understood are colloquial. None of them is shown.
    for (const [f, x] of Object.entries(all)) if (!/(main\/talk|sample\/heard)\.ts$/.test(f)) expect(said.exec(x)?.[0], f).toBeUndefined()
  })
  it('the dashboard works its figures out from the demo data', () => {
    const s = fresh()
    expect(reachedTarget(s.patients, s.readings)).toEqual({ ok: 4, n: 7 })
    const all = import.meta.glob('./screens*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    for (const [f, x] of Object.entries(all)) expect(/16480|16,480|v="58%"|v="96%"|412 \+/.exec(x)?.[0], f).toBeUndefined()
  })
})
