import { describe, expect, it } from 'vitest'
import { initial } from './state'
import { nodeOf, NODES, OWNER } from './org'
import { TYPES } from './catalog'
import { count } from './count'
import { LEGAL } from './legal'
import { PROFILE, pick } from './profile/id'
import { LIMITS } from './profile/limits'
import { UN } from './profile/main/units'
import * as mainTree from './profile/main/structure'
import * as secondTree from './profile/second/structure'
import * as mainLaw from './profile/main/legal'
import * as secondLaw from './profile/second/legal'
import { l } from './rules'
import { fill } from './profile/words'
import { CHECKERS, DESK } from './profile/main/desks'
import { STORIES } from './profile/sample/stories'
import { JOB_GROUPS } from './profile/main/roles'

const src = import.meta.glob('./*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ENGINE = Object.entries(src).filter(([f]) => !f.includes('.test.')).map(([f, x]) => [f, x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '').replace(/^(import|export) .* from .*$/gm, '')] as const)
const find = (re: RegExp, ok: (m: string) => boolean = () => false) => ENGINE.flatMap(([f, x]) => [...x.matchAll(re)].filter((m) => !ok(m[0])).map((m) => `${f}: ${x.slice(Math.max(0, m.index - 25), m.index + 35).replace(/\n/g, ' ')}`))

describe('the engine holds no local value', () => {
  it('names no country, office, body or place', () => {
    expect(find(/مصر|وزير|وزارة|الوزار|محافظ[ةا]|مديري[ةا]|(?<!\p{L})(?:ال)?قطاع(?!\p{L})|جنيه|القاهرة|الإسكندرية|المنيا|الجمعة|هيئة (?:التأمين|الدواء|الشراء|الرعاية|الاعتماد)/gu)).toEqual([])
    expect(find(/\bEgypt|\bCairo|\bEGP\b|GAHAR|Universal Health|\bthe Minist|Minister['’ ]|Ministry['’ ](?!Of)|Governorates?['’ ]|\bgovernorates?\b(?!\.[a-z]| ?[:'}])|\bpounds?\b(?=[ .,])|Friday/g, (m) => /^Ministry $/.test(m))).toEqual([])
  })
  it('fills every word of the profile in the language it is written in', () => {
    const files = import.meta.glob('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>, bad: string[] = []
    // A string is Arabic when it holds an Arabic letter. What ${...} puts in is left out.
    for (const [f, text] of Object.entries(files)) if (!f.includes('.test.') && !f.endsWith('words.ts')) for (const m of text.matchAll(/\bl\((['`])((?:(?!\1).)*)\1, (['`])((?:(?!\3).)*)\3\)/g)) { const cut = (x: string) => x.replace(/\$\{[^}]*\}/g, ''), got = fill(cut(m[2]), cut(m[4])); if (/\{[A-Za-z]/.test(got.ar + got.en)) bad.push(`${f}: ${m[0].slice(0, 120)}`) }
    expect(bad).toEqual([])
  })
  it('names no law', () => { expect(find(/لسنة \d{4}|القانون \d|\bLaw \d|\bAct \d| of 20\d\d\b/g)).toEqual([]) })
  it('sets no amount or approval limit', () => {
    // What is left counts time, turns millions into units, makes a file number, or says that there is no limit.
    const FINE = ['86_400_000', '3_600_000', '60_000', '10_000', '1_000_000', '1_000_000_000', '900_000', '100_000']
    expect(find(/\b\d{1,3}(?:_000)+\b/g, (m) => FINE.includes(m))).toEqual([])
    expect(find(/limit: ?[1-9]|LIMIT\w* ?= ?[1-9]|[<>]=? ?\d{5,}/g)).toEqual([])
    expect(find(/\b100_000\b/g).every((x) => x.startsWith('./accounts.ts'))).toBe(true)
  })
  it('calls every unit by its part, never by its number', () => {
    expect(find(/\b(?:dep|sectorName|nodeOf)\(\d+\)|@n\d+|'n\d+'/g)).toEqual([])
    for (const n of Object.values(UN)) expect(nodeOf(+n.slice(1)), n).toBeDefined()
  })
})

describe(`the same build on the ${PROFILE} profile`, () => {
  it('leaves no unfilled word in the data', () => {
    const s = initial(), left = new Set<string>(), seen = new Set<unknown>()
    const walk = (x: unknown) => { if (typeof x === 'string') { for (const m of x.matchAll(/\{[A-Za-z]+[\w.]*\}/g)) left.add(`${m[0]} in ${x.slice(0, 60)}`) } else if (x && typeof x === 'object' && !seen.has(x)) { seen.add(x); Object.values(x).forEach(walk) } }
    walk(s); walk(TYPES); walk(NODES); walk(LEGAL); walk(STORIES); walk(JOB_GROUPS)
    expect([...left]).toEqual([])
  })
  it('finds every unit that the records and settings name', () => {
    const miss = new Set<string>(), seen = new Set<unknown>(), has = (n: number) => NODES.some((x) => x.n === n)
    // A unit is written as n13, as head@n13, or as a number under one of these names.
    const walk = (x: unknown, key: string) => {
      if (typeof x === 'string') { for (const m of x.matchAll(/(?:^|@)n(\d+)$/g)) if (!has(+m[1])) miss.add(`${key}: ${x}`) }
      else if (typeof x === 'number') { if (['owner', 'node', 'dept', 'to', 'from', 'by', 'unit'].includes(key) && x > 0 && x < 200 && Number.isInteger(x) && !has(x)) miss.add(`${key}: ${x}`) }
      else if (x && typeof x === 'object' && !seen.has(x)) { seen.add(x); for (const [k, y] of Object.entries(x)) walk(y, Array.isArray(x) ? key : k) }
    }
    const { rep: _periods, ...s } = initial(); void _periods; walk(s, ''); walk(CHECKERS, 'node'); walk(Object.values(DESK), 'to')
    expect([...miss]).toEqual([])
  })
  it('takes its words, structure, limits and laws from its own profile', () => {
    expect(l('{leader}', '{leader}')).toEqual(pick({ ar: 'الوزير', en: 'the Minister' }, { ar: 'رئيس الوكالة', en: 'the Agency Head' }))
    expect(count(3, 'pound').en).toBe(pick('3 pounds', '3 currency units'))
    expect([NODES.length, LIMITS.head]).toEqual(pick([112, 100_000], [NODES.length, 40_000]))
    expect(new Set(NODES.map((x) => x.level)).size).toBe(pick(4, 2))
    for (const x of TYPES) expect(nodeOf(OWNER[x.id]), x.id).toBeDefined()
  })
  it('differs from the other profile in structure and in law', () => {
    expect(secondTree.TREE).not.toBe(mainTree.TREE)
    const names = new Set(mainTree.TREE.split('\n').map((x) => x.split('|')[1])); expect(secondTree.TREE.trim().split('\n').filter((x) => names.has(x.split('|')[1])).length).toBeLessThan(8)
    for (const x of secondLaw.LEGAL) for (const y of x.src) expect(mainLaw.LEGAL.some((z) => z.src.some((q) => q.law.en === y.law.en)), x.id).toBe(false)
  })
})
