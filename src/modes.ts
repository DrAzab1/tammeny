import { SERVICES5, type Service5 } from './profile/main/doors'
import { GIVEN, GIVEN_MORE, MODES, QUIET, type Mode } from './profile/main/modes'
import type { Tx } from './flow'
import { l, type L } from './rules'

// The badge of a service and the way of each step, from the one table of ways.
const BY_NO = new Map<number, Mode[]>(GIVEN.flatMap(([ways, nos]) => nos.split(' ').map((n) => [+n, ways] as [number, Mode[]])))
const BY_TYPE = new Map<string, Mode[]>([...Object.entries(GIVEN_MORE), ...SERVICES5.filter((x) => x.way === 'ask').map((x) => [x.to, BY_NO.get(x.no)!] as [string, Mode[]])])
export const modeOf = (x: Service5): Mode[] => BY_NO.get(x.no)!
/** How a request of the citizen is given. A visit is the usual way when the table says nothing. */
export const waysOf = (type: string): Mode[] => BY_TYPE.get(type) ?? ['place']
/** The way of one step. The last way holds for the steps after it. */
export const modeAt = (type: string, i: number): Mode => { const w = waysOf(type); return w[Math.min(i, w.length - 1)] }
/** A service that starts from afar stays there until the clinician says that a visit is needed. */
export const modeNow = (x: Pick<Tx, 'type' | 'at' | 'met'>): Mode => { const w = waysOf(x.type); return x.met === 'place' ? 'place' : x.met === 'far' ? 'remote' : w[0] === 'remote' && w[1] === 'place' ? 'remote' : modeAt(x.type, x.at) }
/** Starts from afar and may end in a visit, so a clinician decides. */
export const decides = (type: string) => { const w = waysOf(type); return w[0] === 'remote' && w[1] === 'place' || type === 'tele' }
export const isUrgent = (type: string) => waysOf(type)[0] === 'urgent'
export const isQuiet = (type: string) => QUIET.includes(type)
/** "Remote, then in person". */
export const wayName = (w: Mode[]): L => w.length === 1 ? MODES[w[0]].name : l(w.map((m) => MODES[m].name.ar).join(' ثم '), w.map((m, i) => (i ? MODES[m].name.en.toLowerCase() : MODES[m].name.en)).join(', then '))
