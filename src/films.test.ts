import { afterEach, describe, expect, it, vi } from 'vitest'
import { opens } from './access'
import { capNow } from './accounts'
import { realPage } from './realPage'
import { reduce } from './engine'
import { BETWEEN, FILMS, lengthOf } from './profile/sample/films'
import { resolve, STORIES } from './profile/sample/stories'
import { initial, type Action, type State } from './state'

const words = (x: string) => x.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
/** Morning, evening and just before midnight: a film may be watched at any hour. */
const HOURS = [9, 17, 23].map((h) => new Date(2026, 11, 30, h, 50).getTime())

describe('two films over the real screens', () => {
  afterEach(() => { vi.useRealTimers() })
  it.each(FILMS.map((x) => [x.id, x] as const))('%s: every action is accepted, and only the allergy stops one', (_id, film) => {
    for (const hour of HOURS) for (const lang of ['ar', 'en'] as const) {
      vi.useFakeTimers({ now: hour })
      let s: State = reduce(initial(lang, Date.now()), { t: 'story', id: film.id, step: 0 }, Date.now()); const stops: string[] = []
      for (const step of film.steps) for (const a of step.run as Action[]) { const y = resolve(a, s), was = s.stop; s = reduce(s, y, Date.now()); if (s.stop && s.stop !== was) stops.push(`${a.t}:${s.stop.control}`); if ('id' in y && typeof y.id === 'string') expect(y.id, a.t).not.toMatch(/^@/) }
      expect(stops).toEqual(film.id === 'tour' ? [] : ['order:allergy'])
      expect(s.appts.find((x) => x.tx && x.pid === 'p1')!.st).toBe(film.id === 'tour' ? 'here' : 'done')
      if (film.id === 'tour') expect(s.sent.at(-1)).toMatchObject({ pid: 'p1', sys: 128 })
    }
  })
  it.each(FILMS)('$id: at most six words a line, and never from one person to another without a scene between them', ({ steps }) => {
    for (const x of steps) for (const t of [x.cap.ar, x.cap.en]) expect(words(t), t).toBeLessThanOrEqual(6)
    for (let i = 1; i < steps.length; i++) { const a = steps[i - 1].film, b = steps[i].film, left = BETWEEN.includes(a.move) && a.to ? [a.who, a.to] : [a.who]; expect(left, `step ${i}`).toContain(b.who); if (BETWEEN.includes(b.move)) expect(b.hold).toBeGreaterThanOrEqual(1500) }
    expect(steps.at(-1)!.film.move).toBe('end')
  })
  it('runs for 75 to 100 seconds, with nine and ten scenes', () => {
    expect(FILMS.map((x) => new Set(x.steps.map((y) => y.film.scene)).size)).toEqual([9, 10])
    for (const x of FILMS) for (const en of [false, true]) { const n = lengthOf(x, en) / 1000; expect(n, x.id).toBeGreaterThan(74); expect(n, x.id).toBeLessThan(100) }
  })
})

it('every story ends with a real page to open, for someone who may open it', () => {
  for (const x of STORIES) { const y = realPage(x, 'ar'); expect(y, x.id).not.toBeNull(); expect(y!.to, x.id).not.toBe('finale'); let s = initial('ar', Date.now()); if (y!.id) s = reduce(s, { t: 'sign', id: y!.id }, Date.now()); expect(opens(capNow(s), y!.to), x.id).toBe(true) }
})
