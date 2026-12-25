import { capNow } from './accounts'
import { DOSE_TIME } from './config'
import { conLate } from './consult'
import { clinOf, lateDose, openDoses } from './emr'
import { DEPTS } from './hospital'
import { nameOf } from './kit'
import { parse } from './people'
import { chartOf } from './platform'
import { rvLate, rvRows } from './review'
import { count } from './count'
import { band, dueSoon, leftDays, mayWork, pracOfAcct } from './practice'
import { l, type L } from './rules'
import type { Action, State } from './state'

// What must not wait for someone to open the right page. It works while the platform is open, and nowhere else.
export interface AlertState { opened: string[]; sound: boolean }
export type AlertAction = { t: 'alertOpen'; id: string } | { t: 'sound'; on: boolean } | { t: 'tick' }
export const seedAlerts = (): AlertState => ({ opened: [], sound: false })
export interface Alert { id: string; tone: 'red' | 'yellow'; x: L; run: Action[] }
const file = (pid: string, tab: 'meds' | 'sum'): Action[] => [{ t: 'nav', to: 'hospital' }, { t: 'emr', pid, tab, view: 'file' }]

/** Everything waiting for the person signed in, most urgent first. Doses due together for one patient are one reminder. */
export function alertsOf(s: State, now: number): Alert[] {
  const c = capNow(s), out: Alert[] = []
  if (!c || c.pid) return out
  const post = parse(c.id).post.id, add = (id: string, tone: Alert['tone'], x: L, run: Action[]) => out.push({ id: `${c.id}|${id}`, tone, x, run })
  for (const k of s.crits) {
    if (k.st !== 'sent') continue
    if (c.kind === 'doctor' && k.dept === s.dept) { const n = nameOf(s, k.pid); add(k.id, 'red', l(`قيمة حرجة: ${n.ar} · ${k.x.ar}`, `Critical value: ${n.en} · ${k.x.en}`), file(k.pid, 'sum')) }
    else if (k.up === c.id) add(k.id, 'red', l(`قيمة حرجة لم يطّلع عليها الطبيب: ${DEPTS[k.dept].name.ar}`, `Critical value no doctor has opened: ${DEPTS[k.dept].name.en}`), [])
  }
  const own = pracOfAcct(s, c.id), left = own ? band(own, now) : null
  if (own && left !== null) add(`lic-${left}`, left <= 15 ? 'red' : 'yellow', l(`ترخيصك ينتهي بعد ${leftDays(own, now)} يومًا`, `Your licence ends in ${leftDays(own, now)} days`), [{ t: 'prac', id: null }, { t: 'nav', to: 'pracs' }])
  if (own && !mayWork(own, now)) add('lic-off', 'red', l('ترخيصك غير سارٍ', 'Your licence is not valid'), [{ t: 'prac', id: null }, { t: 'nav', to: 'pracs' }])
  if (c.kind === 'exec' && c.lead && /^[fp]:/.test(c.place)) { const xs = dueSoon(s, c, now), n = Math.min(...xs.map((p) => band(p, now) ?? 0)); if (xs.length) add(`staff-${n}-${xs.length}`, 'yellow', l(`تراخيص تنتهي قريبًا: ${xs.length}`, `Licences ending soon: ${xs.length}`), [{ t: 'prac', id: null }, { t: 'nav', to: 'pracs' }]) }
  if (c.kind === 'nurse' && c.dept) for (const p of s.patients) {
    if (s.charts[p.id]?.at !== s.dept) continue
    const by = new Map<string, { due: number; late: boolean; meds: L[] }>()
    for (const d of openDoses(clinOf(s, p.id), chartOf(s, p.id))) {
      const late = lateDose(d, now), left = d.due - now
      // The supervisor hears only about what is already late.
      if (post === 'charge' ? !late : left > DOSE_TIME.before * 60_000) continue
      const id = `${p.id}-${d.due}-${late ? 'late' : left <= 0 ? 'now' : 'soon'}`, g = by.get(id) ?? { due: d.due, late, meds: [] }
      by.set(id, { ...g, meds: [...g.meds, chartOf(s, p.id).meds.find((m) => m.id === d.med)!.name] })
    }
    for (const [id, g] of by) {
      const n = count(g.meds.length, 'dose'), at = new Date(g.due).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), [ar, en] = g.late ? ['متأخرة', 'Late'] : g.due <= now ? ['موعدها الآن', 'Due now'] : ['قريبة', 'Due soon']
      add(id, g.late ? 'red' : 'yellow', l(`${ar}: ${p.name.ar} · ${n.ar} · ${at}`, `${en}: ${p.name.en} · ${n.en} · ${at}`), file(p.id, 'meds'))
    }
  }
  if (post === 'hpharm') for (const r of rvRows(s, now)) if (rvLate(r.r, now)) add(`rv-${r.pid}-${r.o.id}`, 'red', l('مراجعة صيدلية تأخرت عن موعدها', 'A pharmacy review is past its time'), [{ t: 'nav', to: 'review' }])
  if (post === 'ward') for (const x of s.cons) if (x.dept === c.dept && conLate(x, now)) add(`cn-${x.id}`, 'red', l(`استشارة متأخرة في قسمك: ${nameOf(s, x.pid).ar}`, `A consultation is late in your department: ${nameOf(s, x.pid).en}`), [{ t: 'nav', to: 'hospital' }, { t: 'emr', view: 'cons' }])
  return out.sort((a, b) => +(b.tone === 'red') - +(a.tone === 'red'))
}
/** Stays on screen until it is opened. */
export const unopened = (s: State, now: number) => alertsOf(s, now).filter((x) => !s.opened.includes(x.id))
export function alerts(s: State, a: { t: string }): State | null {
  const x = a as AlertAction
  return x.t === 'alertOpen' ? { ...s, opened: [...s.opened.filter((y) => y !== x.id), x.id].slice(-200) } : x.t === 'sound' ? { ...s, sound: x.on } : x.t === 'tick' ? s : null
}
