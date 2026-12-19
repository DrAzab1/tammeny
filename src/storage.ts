import { initial, type State } from './state'

// Bump when the State shape changes, so an old save is dropped instead of crashing the app.
const KEY = 'tammeny-demo-v3'

export function load(): State {
  const fresh = initial()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh
    // A restart always needs a new sign-in, but readings, queue and letters survive.
    return { ...fresh, ...(JSON.parse(raw) as State), auth: fresh.auth, screen: 'home', active: null, toast: null, story: null }
  } catch { return fresh }
}
export function save(s: State) {
  if (s.story) return // stories are a show, not the user's own data
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage full or blocked: the demo still runs */ }
}
