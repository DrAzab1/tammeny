// The unit that plays each part the engine needs. A new structure changes the numbers here.
export const U = { curative: 1, prevention: 2, primary: 3, professions: 4, permanent: 5, office: 6, centres: 9, mental: 10, quality: 12, digital: 24, staff: 27, audit: 28, stats: 99, infra: 97, legal: 29, world: 36, plan: 38, follow: 39, licensing: 42, councils: 57, training: 92, placement: 94, budget: 100, contracts: 101, funding: 102, projects: 104, structure: 107, benefits: 109 } as const
export type UnitKey = keyof typeof U
export const UN = Object.fromEntries(Object.entries(U).map(([k, n]) => [k, `n${n}`])) as Record<UnitKey, string>
