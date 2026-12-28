import { fits } from './person'
import type { Cap } from './accounts'
import type { Stop } from './controls'
import { facilityStop, isPriv } from './facility'
import type { ActInput, StartInput, Tx } from './flow'
import { no } from './kit'
import { liabFill, liabStop } from './liability'
import { payerFill, payerStop } from './payer'
import { trackStart, trackStop } from './track'
import { fillStart as fillPrac, NEEDS_PRAC, practiceStop } from './practice'
import { fieldsOf, startFields } from './fields'
import { DEPTS } from './hospital'
import { leaveStop } from './leave'
import { AT_HOME } from './life'
import { limitOf } from './people'
import { cleaned, limitStop } from './values'
import { aroundOf, firstStop, stepAt, workStop } from './work'
import { setRules } from './workRules'
import type { State } from './state'

// The registers speak before a request moves. Each one answers for its own records, and the first refusal is shown.
setRules()
type Guard = (s: State, x: Tx, c: Cap | null, p: ActInput, now: number) => Stop | null
/** No number or date is kept that cannot be true. An unusual one needs its reason in the note. */
const valueStop: Guard = (s, x, c, p, now) => {
  const near = p.expiry !== undefined && p.expiry < now + 90 * 86_400_000
  if (p.expiry !== undefined && p.expiry <= now) return no('evidence', 'انتهت صلاحية هذا الصنف. لا يُستلم', 'This item has expired. It is not received')
  if (near && !p.note?.trim()) return no('reason', 'تنتهي صلاحيته خلال أقل من 90 يومًا. اكتب سبب استلامه', 'It expires in less than 90 days. Write why it is received')
  return !p.data || stepAt(x)?.many ? null : limitStop(fieldsOf(s, x), { ...x.data, ...cleaned(fieldsOf(s, x), p.data) }, aroundOf(s, x.pid, now, undefined, c && !c.pid ? limitOf(c.id) || undefined : undefined), p.note)
}
const GUARDS: Guard[] = [workStop, valueStop, facilityStop, practiceStop, trackStop, payerStop, liabStop]
export const recordStop: Guard = (s, x, c, p, now) => { for (const g of GUARDS) { const r = g(s, x, c, p, now); if (r) return r } return null }

/** What the platform already knows is filled in, so nobody types it. */
export function fillStart(s: State, type: string, p: StartInput): StartInput {
  const b = type === 'expback' ? s.ledger.find((x) => x.id === p.data?.batch) : undefined
  return payerFill(s, type, liabFill(type, fillPrac(s, type, { ...p, ...(b ? { data: { ...p.data, qty: b.qty } } : {}), ...(p.data?.dev ? { on: `dev:${p.data.dev}` } : {}) })), Date.now())
}
/** Requests about one facility, which must name it when the person asking does not work there. */
export const NEEDS_SITE = ['licclinic', 'lichosp', 'liclab', 'licrad', 'pharmlic', 'pvclose', 'violation', 'accvisit', 'accdecide', 'accfollow', 'accevent', 'contract', 'exclude']
export function startStop(s: State, type: string, p: StartInput, now: number): Stop | null {
  // Whoever asks, and from whichever link: the service has to suit the person it is for.
  const suit = p.pid && s.patients.some((x) => x.id === p.pid) ? [fits(s, p.pid, { svc: type }, now), ...(p.item ? [fits(s, p.pid, { item: p.item }, now)] : [])].filter((x) => x.v !== 'ok').sort((a, b) => +(b.v === 'no') - +(a.v === 'no'))[0] : undefined
  if (suit && (suit.v === 'no' || !p.unusual?.trim())) return { control: 'fit', msg: suit.why! }
  if (p.pid && AT_HOME.includes(type) && s.charts[p.pid]?.at && DEPTS[s.charts[p.pid].at!].site === 'hosp') return no('evidence', 'هو في المستشفى الآن. تُطلب خدمة المنزل بعد الخروج.', 'The person is in hospital now. Ask for a home service after they leave.')
  const fs = startFields(s, type), odd = limitStop(fs, cleaned(fs, p.data ?? {}), aroundOf(s, p.pid, now), p.unusual) ?? (type === 'leave' ? leaveStop(s, s.acct, p.data, now) : null)
  if (odd) return odd
  const t = trackStart(s, type, p, now) ?? firstStop(type, p)
  if (t) return t
  if (type === 'tele' && !s.siteOpts.tele) return no('access', 'الاستشارة عن بعد مغلقة بقرار', 'Remote consultation is closed by decision')
  if (type === 'deliver' && !s.siteOpts.deliver) return no('access', 'توصيل الدواء مغلق بقرار', 'Home delivery is closed by decision')
  const at = s.acct?.split('@')[1] ?? ''
  if (NEEDS_SITE.includes(type) && s.acct && !/^[pf]:/.test(at) && !p.on) return no('reason', 'اختر المنشأة أولًا', 'Choose the facility first')
  if (type === 'mederr' && s.acct?.startsWith('pt:') && !s.visits.some((v) => v.id === p.data?.visit && v.pid === (p.pid ?? s.acct!.slice(3)))) return no('evidence', 'اختر الزيارة التي تشتكي منها', 'Choose the visit you complain about')
  if (NEEDS_PRAC.includes(type) && s.acct && !p.on) return no('reason', 'اختر الممارس أولًا', 'Choose the practitioner first')
  if (type === 'violation' && p.on && !isPriv(p.on.slice(5))) return no('reason', 'اختر منشأة خاصة', 'Choose a private facility')
  return null
}
