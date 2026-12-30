import { homeClaims } from './claims'
import { describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { canSee, ccFor, ORGS } from './letters'
import { bpLevel, decide, finalLevel, hasPattern, type Method, type Stamps } from './rules'
import { initial, type Action, type Sim, type State } from './state'
import { resolve, STORIES } from './profile/sample/stories'

const run = (s: State, ...as: Action[]) => as.reduce((x, a) => reduce(x, a), s)
const signIn: Action[] = [{ t: 'loginPw', ok: true }, { t: 'loginFace', ok: true }]
const visit = (sim: Partial<Sim>, method: Method = 'face') => run(initial(), ...signIn, { t: 'sim', patch: sim }, { t: 'openVisit', pid: 'p1' }, { t: 'verified', method }, { t: 'measure' })
const ok: Stamps = { face: 'face', gps: 'in', time: 'ok', device: 'ok' }

describe('colour rules', () => {
  it.each([[128, 82, 'green'], [139, 89, 'green'], [140, 80, 'yellow'], [130, 90, 'yellow'], [179, 109, 'yellow'], [180, 80, 'red'], [150, 110, 'red'], [85, 60, 'yellow']] as const)('%i/%i is %s', (a, b, c) => expect(bpLevel(a, b)).toBe(c))
  it('a red that settles is still reviewed', () => {
    const red = { sys: 186, dia: 112, glu: 110, ox: 98 }, fine = { sys: 120, dia: 80, glu: 110, ox: 98 }
    expect(finalLevel({ first: red, repeat: fine })).toBe('yellow')
    expect(finalLevel({ first: red, repeat: red })).toBe('red')
  })
})

describe('four stamps', () => {
  it.each([[{}, 'pay'], [{ face: 'fingerprint' }, 'payLogged'], [{ face: 'otp' }, 'payLogged'], [{ face: 'none' }, 'reject'], [{ device: 'expired' }, 'reject'], [{ gps: 'out' }, 'hold'], [{ gps: 'off' }, 'hold'], [{ time: 'pattern' }, 'hold'], [{ face: 'none', gps: 'out' }, 'hold']] as [Partial<Stamps>, string][])('%j -> %s', (p, d) => expect(decide({ ...ok, ...p })).toBe(d))
  it('spots bursts of readings only', () => {
    expect(hasPattern([0, 1, 2, 3, 4, 5, 6].map((x) => x * 60_000))).toBe(true)
    expect(hasPattern([0, 30, 60, 90, 120, 150, 180].map((x) => x * 60_000))).toBe(false)
  })
})

describe('login', () => {
  it('needs both password and face', () => {
    expect(run(initial(), { t: 'loginFace', ok: true }).auth.step).toBe('password')
    expect(run(initial(), { t: 'loginPw', ok: true }, { t: 'nav', to: 'visits' }).screen).toBe('login')
    expect(run(initial(), ...signIn).screen).toBe('visits')
  })
  it('locks after three wrong passwords, and stays locked', () => {
    const bad: Action = { t: 'loginPw', ok: false }, s = run(initial(), bad, bad, bad, { t: 'loginPw', ok: true })
    expect([s.auth.locked, s.auth.step, s.supervisor.length]).toEqual(['password', 'password', 1])
  })
  it('tells the supervisor about a right password with a wrong face', () => {
    const bad: Action = { t: 'loginFace', ok: false }, s = run(initial(), { t: 'loginPw', ok: true }, bad, bad, bad)
    expect(s.supervisor[0].en).toMatch(/different face/)
    expect(run(s, { t: 'unlock' }, ...signIn).auth.step).toBe('in')
  })
})

describe('visit', () => {
  it('green: paid, no alert, message sent', () => {
    const s = run(visit({ reading: 'green' }), { t: 'noSymptoms' }, { t: 'finish' })
    expect([s.claims[0].status, s.alerts.length, s.msgs.length, s.done]).toEqual(['pay', initial().alerts.length, 1, ['p1']])
  })
  it('red cannot be finished without a repeat or an ambulance', () => {
    const s = run(visit({ reading: 'red' }), { t: 'finish' })
    expect(s.active).not.toBeNull()
    expect(run(s, { t: 'repeat' }, { t: 'noSymptoms' }, { t: 'finish' }).active).toBeNull()
    expect(run(s, { t: 'ambulance' }, { t: 'finish' }).active).toBeNull()
  })
  it('a danger symptom cannot be finished without an ambulance', () => {
    const s = run(visit({ reading: 'red' }), { t: 'symptom', id: 'chest' }, { t: 'repeat' }, { t: 'finish' })
    expect(s.active).not.toBeNull()
  })
  it('outside the village: care goes on, money is held', () => {
    const s = run(visit({ reading: 'yellow', gps: 'out' }), { t: 'noSymptoms' }, { t: 'finish' })
    expect([s.claims[0].status, s.alerts[0].pid]).toEqual(['hold', 'p1'])
  })
  it('unverified patient: care goes on, nothing is paid', () => {
    const s = run(visit({ reading: 'yellow' }, 'none'), { t: 'noSymptoms' }, { t: 'finish' })
    expect([s.claims[0].status, s.alerts[0].pid]).toEqual(['reject', 'p1'])
  })
  it('no reading without verification or a connected device', () => {
    expect(run(initial(), ...signIn, { t: 'openVisit', pid: 'p1' }, { t: 'measure' }).readings).toHaveLength(0)
    expect(visit({ device: 'disconnected' }).readings).toHaveLength(0)
  })
  it('offline readings reach the doctor once, after sync', () => {
    const off = run(visit({ reading: 'yellow', online: false }), { t: 'noSymptoms' }, { t: 'finish' })
    expect([off.queue.length, off.alerts[0].pid]).toEqual([1, 'p5'])
    const on = run(off, { t: 'sim', patch: { online: true } }, { t: 'sim', patch: { online: true } })
    expect([on.queue.length, on.alerts.filter((a) => a.rid).length, homeClaims(on).filter((c) => c.rid).length]).toEqual([0, 1, 1])
  })
  it('refused consent stores no patient', () => expect(run(initial(), { t: 'addPatient', name: 'x', age: 40, sex: 'm', nid: '1', consent: false }).patients).toHaveLength(initial().patients.length))
  it('four normal visits in a row are not called fraud', () => {
    let s = run(initial(), ...signIn, { t: 'sim', patch: { reading: 'green' } })
    for (const pid of ['p1', 'p2', 'p3', 'p4']) s = run(s, { t: 'openVisit', pid }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'noSymptoms' }, { t: 'finish' })
    expect(homeClaims(s).filter((c) => c.rid).every((c) => c.status === 'pay')).toBe(true)
  })
})

describe('doctor, unit and claims', () => {
  it('an alert needs an action before closing', () => {
    const closed = (s: State) => s.alerts.find((a) => a.id === 'a5')!.closed, s = run(initial(), { t: 'docClose', aid: 'a5' })
    expect(closed(s)).toBe(false)
    expect(closed(run(s, { t: 'docContact', aid: 'a5', how: 'phone' }, { t: 'docClose', aid: 'a5' }))).toBe(true)
  })
  it('a held claim is paid only after an answer or a full review', () => {
    const id = 'C-104236', st = (...a: Action[]) => run(initial(), ...a).claims.find((c) => c.id === id)!.status
    expect(st({ t: 'tryPay', id })).toBe('hold')
    expect(st({ t: 'answer', id, ok: true })).toBe('hold')
    expect(st({ t: 'examined', id, outcome: 'pay' })).toBe('hold')
    expect(st({ t: 'ask', id, q: '?' }, { t: 'answer', id, ok: true })).toBe('paidAfter')
    expect(st({ t: 'ask', id, q: '?' }, { t: 'answer', id, ok: false })).toBe('review')
    expect(st({ t: 'examine', id }, { t: 'examined', id, outcome: 'pay' })).toBe('paidAfter')
    expect(st({ t: 'examine', id }, { t: 'examined', id, outcome: 'refuse' })).toBe('refused')
  })
  it('the insurer decides payment; Internal Audit only gets suspicions, reports and samples', () => {
    const id = 'C-104236', plain = run(initial(), { t: 'examine', id }, { t: 'examined', id, outcome: 'refuse' })
    expect(plain.cases).toEqual([])
    const s = run(initial(), { t: 'examine', id }, { t: 'examined', id, outcome: 'suspect' }), k = s.cases[0], of = (x: State) => x.claims.find((c) => c.id === id)!.status
    expect([of(s), k.kind, k.claim]).toEqual(['refused', 'referral', id])
    expect(of(run(s, { t: 'caseResult', id: k.id, confirmed: true }))).toBe('refused')
    const cleared = run(s, { t: 'caseResult', id: k.id, confirmed: false })
    expect(of(cleared)).toBe('review') // back to the insurer, never paid by audit
    const twice = run(cleared, { t: 'examined', id, outcome: 'suspect' })
    expect([of(twice), twice.cases.length]).toEqual(['refused', 1])
  })
  it('samples come from paid claims only, never twice', () => {
    const s = run(initial(), { t: 'drawSample' }, { t: 'drawSample' }, { t: 'drawSample' }), ids = s.cases.map((c) => c.claim)
    expect([...ids].sort()).toEqual(['C-104233', 'C-104235', 'C-104237'])
    expect(s.toast!.tone).toBe('info')
  })
  it('a confirmed case widens to the same person, not to others', () => {
    const id = 'C-104234', s = run(initial(), { t: 'ask', id, q: '?' }, { t: 'answer', id, ok: true }, { t: 'tip' }), w = run(s, { t: 'caseResult', id: s.cases[0].id, confirmed: true })
    expect(w.cases.filter((c) => c.kind === 'sample').map((c) => c.claim)).toEqual([id])
    expect(run(w, { t: 'caseResult', id: s.cases[0].id, confirmed: false }).cases).toEqual(w.cases)
  })
  it('a letter from the separate insurance authority copies the line above the receiver', () => expect([ccFor('uhia', 'disA1'), ccFor('uhia', 'dirA')]).toEqual([['dirA'], ['minister']]))
  it('a no-show and two missed calls go back to the visitor', () => {
    const s = run(visit({ reading: 'green' }), { t: 'noSymptoms' }, { t: 'finish' }, { t: 'noReply', pid: 'p1' })
    expect(s.todo).not.toContain('p1')
    expect(run(s, { t: 'noReply', pid: 'p1' }).todo[0]).toBe('p1')
    expect(run(initial(), { t: 'refPass', id: 'r2' }).todo[0]).toBe('p2')
  })
})

describe('letters', () => {
  const write = (org: string, to: string) => run(initial(), { t: 'seat', org, rank: 'staff' }, { t: 'letterNew', to, subject: 'a', body: 'b', urgent: true })
  it('copies everyone in the reporting line', () => {
    expect(ccFor('disA2', 'primary')).toEqual(['dirA'])
    expect(ccFor('disA1', 'disA2')).toEqual([])
    expect(ccFor('dirA', 'dirB')).toEqual([])
    expect(ccFor('disA1', 'dirB')).toEqual(['dirA'])
  })
  it('staff cannot approve, and nobody else sees a draft', () => {
    const s = write('disA1', 'primary'), id = s.letters[0].id
    expect(canSee(s.letters[0], 'primary')).toBe(false)
    expect(run(s, { t: 'letterOp', id, op: 'approve' }).letters[0].status).toBe('approval')
    const sent = run(s, { t: 'seat', rank: 'manager' }, { t: 'letterOp', id, op: 'approve' }).letters[0]
    expect([sent.status, !!sent.no, canSee(sent, 'primary'), canSee(sent, 'dirA'), canSee(sent, 'dirB')]).toEqual(['sent', true, true, true, false])
  })
  it('full path, with an empty reply refused', () => {
    const s = write('primary', 'dirA'), id = s.letters[0].id
    const got = run(s, { t: 'seat', rank: 'manager' }, { t: 'letterOp', id, op: 'approve' }, { t: 'letterOp', id, op: 'receive' }, { t: 'seat', org: 'dirA' }, { t: 'letterOp', id, op: 'receive' }, { t: 'letterOp', id, op: 'reply', text: ' ' })
    expect(got.letters[0].status).toBe('received')
    expect(run(got, { t: 'letterOp', id, op: 'reply', text: 'ok' }, { t: 'seat', org: 'primary' }, { t: 'letterOp', id, op: 'close' }).letters[0].status).toBe('closed')
  })
  it('escalates once, only when open', () => {
    const s = run(initial(), { t: 'letterLate', id: 'm2' }, { t: 'letterLate', id: 'm2' }), x = s.letters.find((y) => y.id === 'm2')!
    expect([x.escalated, x.trail.filter((t) => /Escalated/.test(t.what.en)).length]).toEqual([true, 1])
    expect(run(initial(), { t: 'letterLate', id: 'm3' }).letters.find((y) => y.id === 'm3')!.escalated).toBe(false)
  })
  it('has no orphan parents', () => Object.values(ORGS).forEach((o) => expect(o.parent === null || o.parent in ORGS).toBe(true)))
})

describe('stories', () => {
  const play = (id: string) => STORIES.find((x) => x.id === id)!.steps.flatMap((x) => x.run).reduce((s, a) => reduce(s, resolve(a, s)), initial())
  it.each(STORIES.filter((x) => x.id !== 'tourlog').map((x) => x.id))('%s reaches the finale', (id) => expect(play(id).screen).toBe('finale'))
  it('tour: one patient from record to the sealed log, every step real', () => {
    const s = play('tourlog')
    expect(s.screen).toBe('log')
    expect(STORIES.find((x) => x.id === 'tourlog')!.steps.at(-1)!.demo).toBe('tamper')
    expect(s.views.some((v) => v.pid === 'p1')).toBe(true)
    expect(s.readings.some((r) => r.pid === 'p1' && r.done)).toBe(true)
    expect(s.alerts.filter((a) => a.pid === 'p1').every((a) => a.closed)).toBe(true)
    expect(s.charts.p1.docs.some((d) => d.id === 'bloodcard')).toBe(true)
    expect(s.stop).toBeNull()
  })
  it('leaving a story leaves no old message behind', () => expect(reduce(play('letter'), { t: 'story', id: null }).toast).toBeNull())
  it('rescue: dose to pharmacy, alert closed, claim paid', () => {
    const s = play('rescue')
    expect([s.packs[0].drug.en, s.alerts.find((a) => a.rid)!.closed, s.claims[0].status]).toEqual(['Losartan 100 mg', true, 'pay'])
  })
  it('fraud: all nine stopped, the reviewed one refused and reported', () => {
    const c = homeClaims(play('fraud')).filter((x) => x.rid)
    expect([c.length, c.filter((x) => x.status === 'hold').length, c.find((x) => x.id === 'C-104238')!.status]).toEqual([9, 8, 'refused'])
    expect(play('fraud').cases.some((x) => x.kind === 'referral' && x.claim === 'C-104238')).toBe(true)
  })
  it('emergency: ambulance reaches the doctor', () => expect(play('emergency').alerts.find((a) => a.rid)!.ambulance).toBe(true))
  it('offline: alert arrives after sync', () => expect(play('offline').alerts[0].pid).toBe('p1'))
  it('letter: answered, escalated and closed', () => { const x = play('letter').letters[0]; expect([x.status, x.escalated]).toEqual(['closed', true]) })
})
