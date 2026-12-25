import type { IconName } from './Icon'
import type { JobId } from './profile/main/roles'
import { type L } from './rules'
export { TIERS, CLASSES, FAMILIES, POSTS } from './profile/posts'
import { POSTS } from './profile/posts'

// Every post in the structure: its tier, its legal class, what it sees, what it does and how much it may approve.
// A post is a seat. A person holds it from one date to another, and the permissions stay with the seat.
// Leading posts head a sector, a central administration or a general department; supervisory posts head a department (Civil Service Law 81 of 2016).
// Classes below headquarters, limits and rights are our proposal, and the structure administrator can edit them.
export type Tier = 'state' | 'authority' | 'aides' | 'upper' | 'middle' | 'exec' | 'staff'
export type Cls = 'authority' | 'advisory' | 'leading' | 'supervisory' | 'none'
/** Where the post sits. It decides which lists the sign-in shows. */
export type Seat = 'state' | 'top' | 'node' | 'gov' | 'dist' | 'hosp' | 'unit' | 'body' | 'priv'
export type Family = 'lead' | 'doctor' | 'nursing' | 'pharmacy' | 'support' | 'admin' | 'control'
export interface Post { id: string; seat: Seat; tier: Tier; cls: Cls; family: Family; i: IconName; name: L; sees: L; does: L; limit: number; job: JobId; dept?: string; care?: 'doctor' | 'nurse' | 'result' | 'dispense'; only?: number; /** For a body around the Ministry: which one, and the unit inside it. */ at?: string; unit?: string }

const BY = new Map(POSTS.map((p) => [p.id, p]))
export const postById = (id: string) => BY.get(id)!
