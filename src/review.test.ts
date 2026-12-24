import { beforeEach, describe, expect, it } from 'vitest'
import { reduce } from './engine'
import { hostOf } from './access'
import { found } from './search'
import { english, say } from './profile/sample/say'
import { l } from './rules'
import { initial, type Action } from './state'
import { JOBS_ALL } from './profile/main/roles'

const NOW = 1_770_000_000_000
const code = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const src = (f: string) => code[f]

describe('two tabs on one device', () => {
  const box = new Map<string, string>()
  beforeEach(() => { box.clear(); globalThis.localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } as unknown as Storage })
  it('the older tab does not write over the newer one, and takes its records', async () => {
    const { vi } = await import('vitest')
    vi.resetModules(); const A = await import('./storage'); vi.resetModules(); const B = await import('./storage')
    const a = A.load(), b = B.load()
    expect(A.save({ ...a, seq: a.seq + 50 })).toBe(true)
    expect(B.save({ ...b, big: true })).toBe(false)
    const next = B.adopt({ ...b, screen: 'about' })
    expect([next.seq, next.screen]).toEqual([a.seq + 50, 'about'])
    expect(B.save(next)).toBe(true); expect(A.save(a)).toBe(false)
  })
})

describe('search forgives spelling', () => {
  const rx = l('الروشتات', 'Prescriptions'), map = l('الخريطة الصحية', 'Health map')
  it.each(['perscription', 'prescriptions', 'روشته', 'روشتة', 'وصفة'])('finds prescriptions by %s', (q) => expect(found(q, rx)).toBe(true))
  it('does not find what was not asked for', () => { expect(found('perscription', map)).toBe(false); expect(found('ماء', map)).toBe(false) })
})

describe('what a leader sees', () => {
  it('no bad waiting time is tied to a real body', () => { expect(src('./screensKpi.tsx')).not.toMatch(/affiliationAt|stampsUnder/) })
  it('the step "Issue a decision" opens a new decision', () => { const xs = JOBS_ALL.flatMap((x) => x.start).filter((x) => x.name.en === 'Issue a decision'); expect(xs.length).toBeGreaterThan(0); expect(xs.every((x) => x.run?.some((a) => a.t === 'net' && a.sel?.startsWith('new:')))).toBe(true) })
  it('the about page has no broken sentence', () => { expect(src('./screensAbout.tsx')).not.toContain('}a}') })
})

describe('warnings are kept until read', () => {
  it('only good news leaves by itself', () => { expect(src('./App.tsx')).toMatch(/tone === 'red' \|\| s\.toast\.tone === 'yellow'\) return/) })
  it('physiotherapy opens for a patient who has a programme', () => { const s = initial('ar', NOW); expect(s.sessions.some((x) => `pt:${x.pid}` === hostOf(s, 'physio'))).toBe(true) })
  it('starts clean', () => { expect(reduce(initial('ar', NOW), { t: 'nav', to: 'about' } as Action, NOW).screen).toBe('about') })
})

describe('the English version', () => {
  it('has English for every sample text, except file names', () => {
    const left: string[] = [], has = (x: string) => /[\u0621-\u064a]{2}/.test(x)
    const walk = (v: unknown, key: string): void => {
      if (typeof v === 'string') { if (has(v) && has(say(v).en) && !/\.(pdf|xlsx)$/.test(v) && !['no', 'name', 'id'].includes(key)) left.push(`${key}: ${v}`) }
      else if (v && typeof v === 'object') { if ('ar' in v && 'en' in v) { const e = english(v as { ar: string; en: string }); if (has(e)) left.push(e) } else for (const [k, x] of Object.entries(v)) walk(x, /^\d+$/.test(k) ? key : k) }
    }
    walk({ ...initial('en', NOW), patients: [] }, ''); expect([...new Set(left)]).toEqual([])
  })
  it('keeps what a visitor typed', () => expect(english({ ar: 'طلب: كلام جديد', en: 'Request: كلام جديد' })).toBe('Request: كلام جديد'))
})
