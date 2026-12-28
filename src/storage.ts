import { yearsAt } from './fit'
import { linkAll } from './links'
import { register, settle } from './master'
import { syncSites } from './people'
import { syncLadder } from './seats'
import { initial, type Lang, type State } from './state'
import { PROFILE } from './profile/id'

// Bump when the State shape changes, so an old save is dropped instead of crashing the app.
const KEY = `tammeny-demo-v26${PROFILE === 'main' ? '' : `-${PROFILE}`}`

/** Where the data is kept. The demo uses the browser; a real deployment gives a server version of the same three calls. */
export interface Store { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void }
const browser: Store = { get: (k) => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v), remove: (k) => localStorage.removeItem(k) }
let store: Store = browser
export const setStore = (x: Store) => { store = x }

/** Arabic on a first visit, or English when the browser is set to another language. */
export const firstLang = (nav: string | undefined): Lang => (!nav || nav.toLowerCase().startsWith('ar') ? 'ar' : 'en')
/** Counts the saves, so a tab that is behind another one never writes over it. */
let seen = 0
const stored = () => Number(store.get(`${KEY}-rev`) ?? 0)
export const isSave = (key: string | null) => key === `${KEY}-rev`
/** Four bodies had a short id before they became bodies with staff. An older save keeps its records under the new one. */
const OLD: Record<string, string> = { 'x-ins': 'b-uhia', 'x-acc': 'b-acc', 'x-drug': 'b-drug', 'x-proc': 'b-proc' }
export const renamed = (raw: string) => raw.replace(/x-(?:ins|acc|drug|proc)(?=["|:,>])/g, (k) => OLD[k])
export function load(): State {
  const fresh = initial(firstLang(globalThis.navigator?.language))
  try {
    const raw = store.get(KEY)
    seen = stored()
    if (!raw) return fresh
    const saved = JSON.parse(renamed(raw)) as State
    // A restart always needs a new sign-in, but readings, queue and letters survive.
    register(saved); syncSites(saved.facs); saved.ext = saved.ext.filter((b) => !Object.values(OLD).includes(b.id)); syncLadder(saved)
    // The age is worked out from the birth date, so an old save never shows last year’s.
    saved.patients = saved.patients.map((p) => (p.id.startsWith('u') ? p : { ...p, age: yearsAt(p.born, Date.now()) }))
    // A save made before the records were linked gets its links here.
    // A sample patient saved without a visit gets the one that says when and why they came.
    return linkAll(settle({ ...fresh, ...saved, clin: { ...fresh.clin, ...saved.clin }, auth: fresh.auth, screen: 'home', acct: null, job: null, group: null, door: null, pass: null, active: saved.active?.rid ? saved.active : null, toast: null, story: null, next: null, see: null, via: null }, Date.now()), Date.now())
  } catch { return fresh }
}
export function clear() { try { store.remove(KEY) } catch { /* nothing to clear */ } }
/** The records another tab saved, on the page this tab is showing. */
export function adopt(s: State): State {
  const x = load(), open = s.active?.rid && x.readings.some((r) => r.id === s.active!.rid && !r.done) ? s.active : null
  return { ...x, lang: s.lang, big: s.big, screen: s.screen, acct: s.acct, job: s.job, group: s.group, door: s.door, role: s.role, auth: s.auth, user: s.user, me: s.me, meTab: s.meTab, whom: s.whom, need: s.need, dept: s.dept, person: s.person, hospPid: x.charts[s.hospPid] ? s.hospPid : x.hospPid, hospTab: s.hospTab, tab: s.tab, filePid: s.filePid, emr: s.emr, net: s.net, md: s.md, sim: s.sim, active: open }
}
/** False when another tab has saved since this one last read: its records are newer and are kept. */
export function save(s: State): boolean {
  if (s.story) return true // stories are a show, not the user's own data
  try {
    if (stored() > seen) return false
    store.set(KEY, JSON.stringify(s)); seen += 1; store.set(`${KEY}-rev`, String(seen))
  } catch { /* storage full or blocked: the demo still runs */ }
  return true
}
