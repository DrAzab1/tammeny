import { expect, it } from 'vitest'
import { CONTROLS } from './controls'

const src = import.meta.glob(['./*.{ts,tsx}', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
it('names a real control in every refusal, so a refusal never breaks the page', () => {
  const ids = new Set(CONTROLS.map((c) => c.id)), bad: string[] = []
  for (const [f, x] of Object.entries(src)) for (const m of [...x.matchAll(/\b(?:no|refuse|refused)\('(\w+)', [`']/g), ...x.matchAll(/control: '(\w+)'/g)]) if (!ids.has(m[1])) bad.push(`${f} ${m[1]}`)
  expect(bad).toEqual([])
})
