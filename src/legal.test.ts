import { describe, expect, it } from 'vitest'
import { CUTS, TYPES } from './catalog'
import { CONTROLS } from './controls'
import { VIEW } from './App'
import { BY_CONTROL, BY_CUT, BY_SCREEN, BY_STEP, BY_TYPE, LEGAL, settled, sourcesText, STATES } from './legal'
import { usesOf } from './screensLegal'
import { PROFILE } from './profile/id'

const MAPS = [BY_SCREEN, BY_TYPE, BY_STEP, BY_CONTROL, BY_CUT]
describe('legal basis', () => {
  it.runIf(PROFILE === 'main')('gives every rule a known state, once, and leaves it unconfirmed', () => {
    expect(new Set(LEGAL.map((x) => x.id)).size).toBe(LEGAL.length)
    expect((['existing', 'amend', 'new'] as const).map((k) => LEGAL.filter((x) => x.state === k).length)).toEqual([14, 9, 12])
    for (const x of LEGAL) { expect(STATES[x.state], x.id).toBeDefined(); expect(x.checked, x.id).toBe(false) }
  })
  it.runIf(PROFILE === 'main')('names a proposed article for what is proposed and a source for what is in force', () => {
    for (const x of LEGAL) { if (x.state === 'existing') expect(x.src.length, x.id).toBeGreaterThan(0); else expect(x.proposed.length, x.id).toBeGreaterThan(0); if (x.state === 'amend') expect(x.src.length, x.id).toBeGreaterThan(0) }
    expect(sourcesText(LEGAL.find((x) => x.id === 'secrecy')!)).toEqual({ ar: 'القانون 13 لسنة 2025، م6 وم27؛ القانون 151 لسنة 2020، م41', en: 'Law 13 of 2025, arts. 6, 27; Law 151 of 2020, art. 41' })
  })
  it('points every tag to a real rule, and every rule to something that uses it', () => {
    for (const m of MAPS) for (const [k, ids] of Object.entries(m)) for (const id of ids) expect(LEGAL.some((x) => x.id === id), `${k} ${id}`).toBe(true)
    const ok = (ids: string[], all: string[]) => expect(ids.filter((x) => !all.includes(x))).toEqual([])
    ok(Object.keys(BY_SCREEN), Object.keys(VIEW)); ok(Object.keys(BY_TYPE), TYPES.map((x) => x.id)); ok(Object.keys(BY_CONTROL), CONTROLS.map((x) => x.id)); ok(Object.keys(BY_CUT), Object.keys(CUTS))
    for (const x of LEGAL) { expect(usesOf(x.id).length, x.id).toBeGreaterThan(0); expect(usesOf(x.id).every((u) => u?.ar), x.id).toBe(true) }
  })
  it('shows the least settled rule first', () => { expect(settled(['record', 'sharing', 'glass']).map((x) => x.state)).toEqual(['new', 'amend', 'existing']); expect(settled(['record', 'sharing'])[0].id).toBe('sharing') })
  it('never lets a legal state decide what is allowed', () => {
    const src = import.meta.glob(['./*.{ts,tsx}', './profile/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const users = Object.keys(src).filter((f) => !f.includes('.test.') && /from '\.\/legal'/.test(src[f])).sort()
    expect(users).toEqual(['./App.tsx', './screensCard.tsx', './screensExtra.tsx', './screensFlows.tsx', './screensHub.tsx', './screensLegal.tsx'])
    for (const f of ['./legal.ts', './screensLegal.tsx']) expect(src[f]).not.toMatch(/عوار|خلل|قصور/)
  })
})
