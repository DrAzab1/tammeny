import { register, settle } from './master'
import { initial, type State } from './state'

// Bump when the State shape changes, so an old save is dropped instead of crashing the app.
const KEY = 'tammeny-demo-v7'

export function load(): State {
  const fresh = initial()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh
    const saved = JSON.parse(raw) as State
    // A restart always needs a new sign-in, but readings, queue and letters survive.
    register(saved)
    return settle({ ...fresh, ...saved, auth: fresh.auth, screen: 'home', active: saved.active?.rid ? saved.active : null, toast: null, story: null }, Date.now())
  } catch { return fresh }
}
export function clear() { try { localStorage.removeItem(KEY) } catch { /* nothing to clear */ } }
export function save(s: State) {
  if (s.story) return // stories are a show, not the user's own data
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage full or blocked: the demo still runs */ }
}
