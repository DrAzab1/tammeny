// Which profile this copy runs on. Everything local is in this folder; the engine only reads it.
// Main: the approved structure used in the prototype. Second: a small invented country, to prove that the same build moves.
export type ProfileId = 'main' | 'second'
export const PROFILES: ProfileId[] = ['main', 'second']
function read(): ProfileId {
  const set = import.meta.env?.VITE_PROFILE as string | undefined
  if (set) return set as ProfileId
  try {
    const asked = new URLSearchParams(location.search).get('profile')
    if (asked && PROFILES.includes(asked as ProfileId)) sessionStorage.setItem('profile', asked)
    return (sessionStorage.getItem('profile') as ProfileId | null) ?? 'main'
  } catch { return 'main' }
}
export const PROFILE: ProfileId = read()
export const pick = <X,>(main: X, second: X): X => (PROFILE === 'second' ? second : main)
