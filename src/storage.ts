import { register, settle } from './master'
import { syncSites } from './people'
import { syncLadder } from './seats'
import { initial, type Lang, type State } from './state'
import { PROFILE } from './profile/id'

// Bump when the State shape changes, so an old save is dropped instead of crashing the app.
const KEY = `tammeny-demo-v22${PROFILE === 'main' ? '' : `-${PROFILE}`}`

/** Where the data is kept. The demo uses the browser; a real deployment gives a server version of the same three calls. */
export interface Store { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void }
const browser: Store = { get: (k) => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v), remove: (k) => localStorage.removeItem(k) }
let store: Store = browser
export const setStore = (x: Store) => { store = x }

/** Arabic on a first visit, or English when the browser is set to another language. */
export const firstLang = (nav: string | undefined): Lang => (!nav || nav.toLowerCase().startsWith('ar') ? 'ar' : 'en')
export function load(): State {
  const fresh = initial(firstLang(globalThis.navigator?.language))
  try {
    const raw = store.get(KEY)
    if (!raw) return fresh
    const saved = JSON.parse(raw) as State
    // A restart always needs a new sign-in, but readings, queue and letters survive.
    register(saved); syncSites(saved.facs); syncLadder(saved)
    return settle({ ...fresh, ...saved, auth: fresh.auth, screen: 'home', acct: null, job: null, group: null, door: null, pass: null, active: saved.active?.rid ? saved.active : null, toast: null, story: null, next: null, see: null, via: null }, Date.now())
  } catch { return fresh }
}
export function clear() { try { store.remove(KEY) } catch { /* nothing to clear */ } }
export function save(s: State) {
  if (s.story) return // stories are a show, not the user's own data
  try { store.set(KEY, JSON.stringify(s)) } catch { /* storage full or blocked: the demo still runs */ }
}
