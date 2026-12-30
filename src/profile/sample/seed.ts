import { dayText } from '../../values'
import { typeOf } from '../../catalog'
import { isStop } from '../../controls'
import { act, holder, start, type Role, type StartInput, type Tx } from '../../flow'
import { seedCharts } from '../../hospital'
import { isCommitted, seedBuys } from '../../money'
import { seedMaster, type MasterState } from '../../master'
import { affiliationAt, facOf, gives, isSample, nearest, seedPlaces, type Places } from '../../places'
import { seedPlan } from '../../plan'
import type { Platform } from '../../platform'
import { freshWorkforce } from '../../workforce'
import { l } from '../../rules'
import { headFor } from '../../duty'
import { stepAt, tryData } from '../../work'
import { bodySamples } from './bodywork'
import { workSamples } from './work'

/** Moves a request forward with complete, honest inputs. Used for sample data and for tests. */
export function advance(x: Tx, steps: number, all: Tx[], now: number): Tx {
  let y = x
  for (let i = 0; i < steps && holder(y); i++) {
    const form = stepAt(y)
    if (form) { const data = tryData(form.asks, now), n = form.many ? 3 : 0; y = { ...y, data: { ...y.data, ...data }, ...(n ? { rows: [...(y.rows ?? []), ...Array.from({ length: n }, (_, k) => ({ ts: now + k * 3_600_000, at: y.at, by: headFor(y) ?? '', data }))] } : {}) } }
    const who = form ? headFor(y) ?? (holder(y) === 'citizen' && y.pid ? `pt:${y.pid}` : null) : null, at = y.at, r0 = act(y, holder(y)!, 'ok', { file: { name: 'محضر', hash: `${y.id}-${y.at}` }, invoice: `INV-${y.id}`, coi: 'none' }, all, now), r = isStop(r0) || !who ? r0 : { ...r0, did: { ...y.did, [at]: who } }
    if (isStop(r)) throw new Error(`${x.type}: ${r.msg.en}`)
    y = r
  }
  return y
}
export function seedPlatform(now: number): Platform & Places & MasterState {
  const tx: Tx[] = [], places = seedPlaces(now), fund = { ...seedPlan(now), buys: seedBuys() }
  const mk = (type: string, by: Role, p: StartInput, steps: number, ago: number, where?: { fac?: string; unit?: string }) => {
    const at = now - ago * 86_400_000, r = start(typeOf(type), by, p, tx, `s${tx.length}`, `M-2026/${String(101 + tx.length).padStart(4, '0')}`, at, fund)
    if (isStop(r)) throw new Error(r.msg.en)
    const f = p.pid ? nearest(places.facs, { p1: 'tun', f1: 'psu', h5: 'tun', h7: 'tun' }[p.pid], typeOf(type)) ?? facOf(places, 'mal')! : facOf(places, 'mal')!
    tx.unshift({ ...advance(where ? { ...r, fac: where.fac, unit: where.unit } : r, steps, tx, at), fac: f.id, body: affiliationAt(f, at).body })
  }
  mk('purchase', 'emp', { title: 'أجهزة ضغط للعيادات الخارجية', amount: 85_000, vendor: 'المورد أ', line: 'ln17', buy: 'b6', qty: 50 }, 99, 20)
  mk('facility', 'emp', { title: 'ترخيص مركز أشعة خاص' }, 1, 4)
  tx[0].unit = 'n42'
  mk('state', 'citizen', { title: 'علاج أمراض الكلى', pid: 'p1' }, 1, 2)
  mk('incident', 'emp', { title: 'سقوط مريض في القسم الداخلي' }, 1, 1)
  mk('leave', 'emp', { title: 'إجازة 5 أيام', data: { from: dayText(now + 7 * 86_400_000), to: dayText(now + 11 * 86_400_000) } }, 0, 3)
  tx[0].owner = 'desk@f:mal'
  mk('purchase', 'emp', { title: 'جهاز رسم قلب', amount: 240_000, vendor: 'المورد ب', line: 'ln17', buy: 'b7', qty: 2 }, 1, 1)
  mk('childvacc', 'citizen', { title: 'تطعيم عمر سنة', pid: 'h5' }, 0, 0)
  // One request for each post that handles requests, so every desk opens on its own work. They follow the first ones.
  const own = (type: string, by: Role, p: StartInput, steps: number, ago: number, at: { fac?: string; unit?: string }) => { const n = tx.length; mk(type, by, p, steps, ago, at); const x = tx.shift()!; tx.push({ ...x, id: `s${n}`, about: p.about, fac: at.fac, unit: at.unit, body: at.fac ? affiliationAt(facOf(places, at.fac)!, now).body : undefined }) }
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
  own('leave', 'emp', { title: 'إجازة 3 أيام', data: { from: dayText(now + 9 * 86_400_000), to: dayText(now + 11 * 86_400_000) } }, 0, 1, { fac: 'tun' })
  tx[tx.length - 1].owner = 'dentist@f:tun'
  own('auditrec', 'emp', { title: 'توصية جرد المخازن كل 3 شهور' }, 1, 5, { fac: 'mal' })
  own('change', 'emp', { title: 'إضافة خانة سبب الإجازة' }, 1, 2, { unit: 'n27' })
  own('homevisit', 'citizen', { title: 'متابعة بعد الخروج', pid: 'p1' }, 1, 1, { fac: 'tun' })
  own('dental', 'citizen', { title: 'خلع ضرس', pid: 'h7' }, 0, 0, { fac: 'tun' })
  own('refill', 'citizen', { title: 'علاج الضغط الشهري', pid: 'p1' }, 0, 0, { fac: 'tun' })
  own('oplist', 'citizen', { title: 'عملية مياه بيضاء', pid: 'f1' }, 0, 1, { fac: 'mal' })
  own('clinic', 'citizen', { title: 'عيادة القلب', pid: 'p1' }, 0, 0, { fac: 'mal' })
  own('estimate', 'citizen', { title: 'تكلفة عملية', pid: 'f1' }, 0, 0, { fac: 'mal' })
  own('scan', 'citizen', { title: 'أشعة على الصدر', pid: 'f1' }, 1, 0, { fac: 'min' })
  own('copy', 'citizen', { title: 'نسخة من الملف', pid: 'p1' }, 0, 0, { fac: 'mal' })
  own('complaint', 'citizen', { title: 'انتظار طويل في العيادة', pid: 'h7', about: 'clinic' }, 0, 9, { fac: 'min' })
  own('complaint', 'citizen', { title: 'تأخر صرف العلاج', pid: 'h5', about: 'refill' }, 0, 1, { fac: 'pss' })
  own('purchase', 'emp', { title: 'مضخة مياه', amount: 60_000, vendor: 'المورد د', line: 'ln17', qty: 1, why: 'عطل المضخة القديمة' }, 1, 1, { fac: 'min' })
  own('facility', 'emp', { title: 'ترخيص معمل تحاليل خاص' }, 0, 1, { unit: 'gov:dma' })
  own('facility', 'emp', { title: 'ترخيص عيادة خاصة' }, 1, 3, { unit: 'gov:dma' })
  own('renew', 'emp', { title: 'تجديد ترخيص مركز علاج طبيعي خاص' }, 2, 6, { unit: 'gov:dma' })
  // Two purchases that are approved and not paid yet, so money is committed on their lines.
  for (const [title, amount, vendor, line, buy, qty, unit, ago] of [['أجهزة تحليل السكر التراكمي للوحدات', 900_000, 'المورد هـ', 'ln4', 'b8', 10, 'n106', 2], ['ثلاجات تطعيمات للوحدات', 1_500_000, 'المورد و', 'ln8', 'b9', 60, 'n81', 1]] as const) {
    own('purchase', 'emp', { title, amount, vendor, line, buy, qty }, 0, ago, { unit })
    while (!isCommitted(tx[tx.length - 1])) tx.push(advance(tx.pop()!, 1, tx, now - ago * 86_400_000))
  }
  // Complaints in every sample area: one for each service in a place, with different endings. They name no patient.
  const SAID: [string, string, string][] = [['clinic', 'الموعد بعيد عن الحاجة', 'إلغاء الموعد دون إبلاغ'], ['refill', 'الصنف غير متوفر عند الزيارة', 'صرف نصف الكمية فقط'], ['homevisit', 'الزيارة لم تتم في وقتها', 'لم يصل اتصال قبل الزيارة'], ['childvacc', 'الانتظار طويل يوم التطعيم', 'تأجيل التطعيم إلى يوم آخر'], ['report', 'التقرير تأخر عن موعده', 'التقرير ينقصه تاريخ الدخول'], ['dental', 'جهاز الأسنان متوقف', 'لا يوجد طبيب أسنان في اليوم المحدد'], ['scan', 'موعد الأشعة بعيد', 'نتيجة الأشعة تأخرت']]
  const spots = SAID.flatMap(([about, ...say]) => places.facs.filter((f) => isSample(f.gov) && f.id !== 'mal' && gives(f, typeOf(about)) && !tx.some((x) => x.about === about && x.fac === f.id)).map((f, i) => ({ about, title: say[i % 2], fac: f.id })))
  const picked = spots.map((x, i) => ({ x, k: (i * 17) % spots.length })).sort((a, b) => a.k - b.k).map((y) => y.x).slice(0, 44), titles = new Set<string>()
  // Twelve are still open, each about something different: four new ones and eight that are being answered. The rest ended.
  const open = picked.filter((x) => !titles.has(x.title) && titles.add(x.title)).slice(0, 12), done = picked.filter((x) => !open.includes(x)), all = typeOf('complaint').steps.length
  done.forEach((x, i) => { own('complaint', 'citizen', { title: x.title, about: x.about }, all, 10 + ((i * 7) % 75), { fac: x.fac }); if (i % 3) tx[tx.length - 1].solved = true })
  open.forEach((x, i) => own('complaint', 'citizen', { title: x.title, about: x.about }, i < 4 ? 0 : 1, i < 4 ? 0 : 1, { fac: x.fac }))
  // Every desk in the bodies around the Ministry. They come last, so the first ones keep their numbers.
  for (const x of bodySamples()) {
    own(x.type, x.by, x.p, x.steps, x.ago, x.at)
    const y = tx[tx.length - 1]
    tx[tx.length - 1] = { ...y, ...(x.at.owner ? { owner: x.at.owner } : {}), ...(x.at.on ? { on: x.at.on } : {}), ...(x.back ? { status: 'returned' as const, trail: [...y.trail, { ts: y.ts + 86_400_000, role: y.steps[0].role, what: l('إرجاع للاستكمال: عقد المكان غير مرفق', 'Returned for completion: the lease is missing') }] } : {}) }
  }
  // Work of the departments, the specialties and the bodies: something is waiting for every post, and something has ended in every department.
  for (const x of workSamples()) {
    own(x.type, x.by, x.p, x.steps, x.ago, x.at)
    if (x.at.owner) tx[tx.length - 1].owner = x.at.owner
  }
  // One question that a doctor answers by phone, so the first patient waiting is real work.
  own('tele', 'citizen', { title: 'متابعة التهاب اللثة', pid: 'h7' }, 0, 0, { fac: 'tun' })
  { const y = tx[tx.length - 1]; tx[tx.length - 1] = { ...y, steps: y.steps.map((z) => ({ ...z, role: 'unit' as const })) } }
  return { ...places, ...seedMaster(), charts: seedCharts(now), dept: 'obgyn', hospPid: 'p3', person: 1, tx, role: 'head', tab: 'mine', sel: null, stop: null, blocked: [], flows: {}, wf: freshWorkforce(), rights: [], me: 'g1', meTab: 'home', hospTab: 'sum' }
}
