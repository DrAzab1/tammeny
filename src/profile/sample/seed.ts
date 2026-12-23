import { typeOf } from '../../catalog'
import { isStop } from '../../controls'
import { act, holder, start, type Role, type StartInput, type Tx } from '../../flow'
import { seedCharts } from '../../hospital'
import { seedBuys } from '../../money'
import { seedMaster, type MasterState } from '../../master'
import { affiliationAt, facOf, nearest, seedPlaces, type Places } from '../../places'
import { seedPlan } from '../../plan'
import type { Platform } from '../../platform'
import { freshWorkforce } from '../../workforce'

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
  const tx: Tx[] = [], places = seedPlaces(now), fund = { ...seedPlan(now), buys: seedBuys() }
  const mk = (type: string, by: Role, p: StartInput, steps: number, ago: number) => {
    const at = now - ago * 86_400_000, r = start(typeOf(type), by, p, tx, `s${tx.length}`, `M-2026/${String(101 + tx.length).padStart(4, '0')}`, at, fund)
    if (isStop(r)) throw new Error(r.msg.en)
    const f = p.pid ? nearest(places.facs, { p1: 'tun', f1: 'psu', h5: 'tun', h7: 'tun' }[p.pid], typeOf(type))! : facOf(places, 'mal')!
    tx.unshift({ ...advance(r, steps, tx, at), fac: f.id, body: affiliationAt(f, at).body })
  }
  mk('purchase', 'emp', { title: 'أجهزة ضغط للعيادات الخارجية', amount: 85_000, vendor: 'المورد أ', line: 'ln17', buy: 'b6', qty: 50 }, 99, 20)
  mk('facility', 'emp', { title: 'ترخيص مركز أشعة خاص' }, 1, 4)
  tx[0].unit = 'n42'
  mk('state', 'citizen', { title: 'علاج كلى', pid: 'p1' }, 1, 2)
  mk('incident', 'emp', { title: 'سقوط مريض في القسم الداخلي' }, 1, 1)
  mk('leave', 'emp', { title: 'إجازة 5 أيام' }, 0, 3)
  tx[0].owner = 'desk@f:mal'
  mk('purchase', 'emp', { title: 'جهاز رسم قلب', amount: 240_000, vendor: 'المورد ب', line: 'ln17', buy: 'b7', qty: 2 }, 1, 1)
  mk('childvacc', 'citizen', { title: 'تطعيم عمر سنة', pid: 'h5' }, 0, 0)
  // One request for each post that handles requests, so every desk opens on its own work. They follow the first ones.
  const own = (type: string, by: Role, p: StartInput, steps: number, ago: number, at: { fac?: string; unit?: string }) => { const n = tx.length; mk(type, by, p, steps, ago); const x = tx.shift()!; tx.push({ ...x, id: `s${n}`, fac: at.fac, unit: at.unit, body: at.fac ? affiliationAt(facOf(places, at.fac)!, now).body : undefined }) }
  own('decision', 'emp', { title: 'تنظيم حجز أسرّة الرعاية المركزة' }, 2, 2, { unit: 'n1' })
  own('protocol', 'emp', { title: 'تدريب الأطباء بالمستشفيات الجامعية' }, 2, 3, { unit: 'n4' })
  own('second2', 'emp', { title: 'ندب طبيب تخدير إلى مستشفى الأمل التوضيحي' }, 2, 2, { fac: 'mal' })
  own('second2', 'emp', { title: 'نقل ممرضة بين مستشفيين' }, 1, 1, { fac: 'mal' })
  own('gap', 'emp', { title: 'سد عجز أطباء التخدير {governorate.by}' }, 0, 1, { unit: 'gov:dma' })
  own('grant', 'emp', { title: 'منحة لتدريب فرق الطوارئ' }, 0, 1, { unit: 'n36' })
  own('appraise', 'emp', { title: 'تقييم مديري الإدارات التابعة' }, 0, 2, { unit: 'n13' })
  own('train', 'emp', { title: 'تدريب العاملين على صرف الاستحقاقات' }, 0, 1, { unit: 'n109' })
  own('train', 'emp', { title: 'تدريب على تغذية مرضى الكلى' }, 0, 1, { unit: 'n112' })
  own('field', 'emp', { title: 'زيارة متابعة لوحدة النور التوضيحية' }, 0, 1, { unit: 'ds:a1' })
  own('meeting', 'emp', { title: 'اجتماع رؤساء {sectors}' }, 0, 1, { unit: 'n5' })
  own('leave', 'emp', { title: 'إجازة 3 أيام' }, 0, 1, { fac: 'tun' })
  tx[tx.length - 1].owner = 'dentist@f:tun'
  own('auditrec', 'emp', { title: 'توصية جرد المخازن كل 3 شهور' }, 1, 5, { fac: 'mal' })
  own('change', 'emp', { title: 'إضافة خانة سبب الإجازة' }, 1, 2, { unit: 'n27' })
  own('homevisit', 'citizen', { title: 'متابعة بعد الخروج', pid: 'p1' }, 1, 1, { fac: 'tun' })
  own('dental', 'citizen', { title: 'خلع ضرس', pid: 'h7' }, 0, 0, { fac: 'tun' })
  own('refill', 'citizen', { title: 'علاج الضغط الشهري', pid: 'p1' }, 0, 0, { fac: 'tun' })
  own('oplist', 'citizen', { title: 'عملية فتق', pid: 'p1' }, 0, 1, { fac: 'mal' })
  own('clinic', 'citizen', { title: 'عيادة القلب', pid: 'p1' }, 0, 0, { fac: 'mal' })
  own('estimate', 'citizen', { title: 'تكلفة عملية', pid: 'f1' }, 0, 0, { fac: 'mal' })
  own('scan', 'citizen', { title: 'أشعة على الصدر', pid: 'f1' }, 1, 0, { fac: 'min' })
  own('copy', 'citizen', { title: 'نسخة من الملف', pid: 'p1' }, 0, 0, { fac: 'mal' })
  own('complaint', 'citizen', { title: 'انتظار طويل في العيادة', pid: 'h7', about: 'clinic' }, 0, 9, { fac: 'min' })
  own('complaint', 'citizen', { title: 'تأخر صرف العلاج', pid: 'h5', about: 'refill' }, 0, 1, { fac: 'pss' })
  own('purchase', 'emp', { title: 'مضخة مياه', amount: 60_000, vendor: 'المورد د', line: 'ln17', qty: 1, why: 'عطل المضخة القديمة' }, 1, 4, { fac: 'min' })
  return { ...places, ...seedMaster(), charts: seedCharts(now), dept: 'obgyn', hospPid: 'p3', person: 1, tx, role: 'head', tab: 'mine', sel: null, stop: null, blocked: [], flows: {}, wf: freshWorkforce(), rights: [], me: 'g1', meTab: 'home', hospTab: 'sum' }
}
