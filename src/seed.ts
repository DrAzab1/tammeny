import { seedDirectives, seedReports, typeOf } from './catalog'
import { isStop } from './controls'
import { act, holder, start, type Role, type StartInput, type Tx } from './flow'
import { seedCharts } from './hospital'
import { seedMaster, type MasterState } from './master'
import { affiliationAt, facOf, nearest, seedPlaces, type Places } from './places'
import type { Platform } from './platform'
import { freshWorkforce } from './workforce'

/** Moves a request forward with complete, honest inputs. Used for sample data and for tests. */
export function advance(x: Tx, steps: number, all: Tx[], now: number): Tx {
  let y = x
  for (let i = 0; i < steps && holder(y); i++) {
    const r = act(y, holder(y)!, 'ok', { file: { name: 'محضر', hash: `${y.id}-${y.at}` }, invoice: `INV-${y.id}`, coi: 'none' }, all, now)
    if (isStop(r)) throw new Error(`${x.type}: ${r.msg.en}`)
    y = r
  }
  return y
}
export function seedPlatform(now: number): Platform & Places & MasterState {
  const tx: Tx[] = [], places = seedPlaces(now)
  const mk = (type: string, by: Role, p: StartInput, steps: number, ago: number) => {
    const at = now - ago * 86_400_000, r = start(typeOf(type), by, p, tx, `s${tx.length}`, `M-2026/${String(101 + tx.length).padStart(4, '0')}`, at)
    if (isStop(r)) throw new Error(r.msg.en)
    const f = p.pid ? nearest(places.facs, { p1: 'tun', f1: 'psu' }[p.pid], typeOf(type))! : facOf(places, 'mal')!
    tx.unshift({ ...advance(r, steps, tx, at), fac: f.id, body: affiliationAt(f, at).body })
  }
  mk('purchase', 'emp', { title: 'أجهزة ضغط لوحدات توضيحية', amount: 85_000, vendor: 'المورد أ' }, 99, 20)
  mk('facility', 'emp', { title: 'ترخيص مركز أشعة خاص' }, 1, 4)
  mk('state', 'citizen', { title: 'علاج كلى', pid: 'p1' }, 1, 2)
  mk('incident', 'emp', { title: 'سقوط مريض في القسم الداخلي' }, 1, 1)
  mk('leave', 'emp', { title: 'إجازة 5 أيام' }, 0, 3)
  mk('purchase', 'emp', { title: 'جهاز رسم قلب', amount: 240_000, vendor: 'المورد ب' }, 1, 1)
  mk('childvacc', 'citizen', { title: 'تطعيم عمر سنة ونصف', pid: 'f1' }, 0, 0)
  return { ...places, ...seedMaster(), charts: seedCharts(now), dept: 'obgyn', hospPid: 'p3', person: 1, tx, role: 'head', tab: 'mine', sel: null, reports: seedReports(now), directives: seedDirectives(now), stop: null, blocked: [], flows: {}, wf: freshWorkforce(), rights: [], me: 'g1', meTab: 'home', hospTab: 'sum' }
}
