// Tamper-evident log: every row's seal covers its own text and the seal before it,
// so editing or deleting an old row breaks the chain from that point on.
export interface Entry { ts: number; who: string; what: string }
export interface Sealed extends Entry { seal: string }

async function sealOf(prev: string, e: Entry) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([prev, e.ts, e.who, e.what]))))
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sealAll(rows: Entry[]): Promise<Sealed[]> {
  const out: Sealed[] = []
  for (const { ts, who, what } of rows) out.push({ ts, who, what, seal: await sealOf(out.at(-1)?.seal ?? '', { ts, who, what }) })
  return out
}
/** Index of the first row that no longer matches, or -1 when the log is intact. */
export async function firstBroken(rows: Sealed[]): Promise<number> {
  let prev = ''
  for (const [i, row] of rows.entries()) {
    const expected = await sealOf(prev, row)
    if (expected !== row.seal) return i
    prev = expected
  }
  return -1
}
