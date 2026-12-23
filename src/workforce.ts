import type { Stop } from './controls'
import { l, type L } from './rules'

// Need is worked out from workload (the idea behind WHO's WISN method). All numbers are illustrative.
export const SPECS: Record<string, { name: L; minutes: number }> = {
  family: { name: l('طب أسرة', 'Family medicine'), minutes: 15 }, em: { name: l('طوارئ', 'Emergency'), minutes: 30 }, icu: { name: l('رعاية مركزة', 'Intensive care'), minutes: 240 }, an: { name: l('تخدير', 'Anaesthesia'), minutes: 120 }, ob: { name: l('نساء وتوليد', 'Obstetrics'), minutes: 35 }, nurse: { name: l('تمريض', 'Nursing'), minutes: 25 },
}
export interface Facility { id: string; name: L; gov: L; load: Record<string, number>; have: Record<string, number> }
const MINYA = l('محافظة توضيحية', 'Sample governorate'), PS = l('محافظة توضيحية ثانية', 'Second sample governorate')
const f = (id: string, ar: string, en: string, gov: L, load: number[], have: number[]): Facility => { const k = Object.keys(SPECS); return { id, name: l(ar, en), gov, load: Object.fromEntries(k.map((x, i) => [x, load[i]])), have: Object.fromEntries(k.map((x, i) => [x, have[i]])) } }
export const FACILITIES: Facility[] = [
  f('mal', 'مستشفى الأمل التوضيحي', 'Al-Amal Sample Hospital', MINYA, [0, 42000, 2400, 5200, 14000, 98000], [0, 9, 4, 5, 6, 31]),
  f('dei', 'مستشفى الرجاء التوضيحي', 'Al-Ragaa Sample Hospital', MINYA, [0, 26000, 1200, 2100, 8200, 52000], [0, 4, 1, 2, 4, 12]),
  f('min', 'مستشفى الشفاء التوضيحي', 'Al-Shifa Sample Hospital', MINYA, [0, 51000, 4100, 8800, 12000, 130000], [0, 22, 14, 13, 9, 44]),
  f('ash', 'وحدة الزهور التوضيحية', 'Al-Zohour sample unit', MINYA, [21000, 0, 0, 0, 2400, 11000], [2, 0, 0, 0, 1, 4]),
  f('del', 'وحدة الوادي التوضيحية', 'Al-Wadi sample unit', MINYA, [26000, 0, 0, 0, 3000, 13000], [1, 0, 0, 0, 0, 3]),
  f('pss', 'مستشفى البحر التوضيحي', 'Al-Bahr Sample Hospital', PS, [0, 30000, 2200, 4400, 7600, 76000], [0, 12, 7, 7, 6, 27]),
  f('psu', 'وحدة الشاطئ التوضيحية', 'Al-Shatea sample unit', PS, [12000, 0, 0, 0, 1300, 6000], [5, 0, 0, 0, 1, 4]),
]
export const HOURS = 1500, ALLOWANCE = 1.15
export const need = (x: Facility, spec: string) => (x.load[spec] ? Math.max(1, Math.round(((x.load[spec] * SPECS[spec].minutes) / 60 / HOURS) * ALLOWANCE)) : 0)
export type Fit = 'none' | 'short' | 'ok' | 'extra'
export function fit(have: number, want: number): Fit { return !want ? 'none' : have / want < 0.9 ? 'short' : have / want > 1.1 ? 'extra' : 'ok' }

export interface Candidate { id: string; spec: string; score: number; wishes: string[]; special?: L }
const c = (id: number, spec: string, score: number, wishes: string, special?: L): Candidate => ({ id: `D-${String(id).padStart(2, '0')}`, spec, score, wishes: wishes.split(' '), special })
export const CANDIDATES: Candidate[] = [
  c(1, 'family', 91.2, 'psu ash del'), c(2, 'family', 88.4, 'ash del'), c(3, 'family', 86.1, 'ash psu'), c(4, 'family', 79.5, 'ash del'), c(5, 'em', 90.3, 'min mal'), c(6, 'em', 85.7, 'mal dei'), c(7, 'em', 81.9, 'pss min'), c(8, 'icu', 89.0, 'min pss mal'),
  c(9, 'icu', 84.6, 'mal dei'), c(10, 'an', 87.7, 'min mal'), c(11, 'an', 80.2, 'mal dei'), c(12, 'ob', 92.5, 'pss del'), c(13, 'ob', 83.3, 'del ash'), c(14, 'family', 77.0, 'del', l('ظرف صحي موثق', 'Documented health condition')),
]
export interface Placed { id: string; to: string | null; wish: number; why: L[]; offer?: string; moved?: string }
export interface Workforce { status: 'open' | 'proposed' | 'approved'; placed: Placed[]; have: Record<string, Record<string, number>> }
export const freshWorkforce = (): Workforce => ({ status: 'open', placed: [], have: Object.fromEntries(FACILITIES.map((x) => [x.id, { ...x.have }])) })
export const facility = (id: string) => FACILITIES.find((x) => x.id === id)!
export const vacancies = (have: Workforce['have'], fac: string, spec: string) => Math.max(0, need(facility(fac), spec) - have[fac][spec])

/** One public rule: higher score chooses first, and only places with a real shortage are open. Every result says why. */
export function allocate(have: Workforce['have'], people = CANDIDATES): Placed[] {
  const left: Record<string, number> = {}, cut: Record<string, number> = {}, key = (fac: string, spec: string) => `${fac}:${spec}`
  for (const x of FACILITIES) for (const s of Object.keys(SPECS)) left[key(x.id, s)] = vacancies(have, x.id, s)
  const order = people.filter((p) => !p.special).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  const out = order.map((p): Placed => {
    const why: L[] = []
    for (const [i, w] of p.wishes.entries()) {
      const k = key(w, p.spec), nm = facility(w).name
      if (left[k] > 0) { left[k]--; cut[k] = p.score; why.push(l(`الرغبة ${i + 1}: ${nm.ar}، بها عجز ودرجتك تسمح`, `Choice ${i + 1}: ${nm.en} has a shortage and your score allows it`)); return { id: p.id, to: w, wish: i + 1, why } }
      why.push(cut[k] ? l(`الرغبة ${i + 1}: ${nm.ar} اكتملت، وآخر درجة مقبولة ${cut[k]}`, `Choice ${i + 1}: ${nm.en} is full; the last accepted score was ${cut[k]}`) : l(`الرغبة ${i + 1}: ${nm.ar} لا عجز فيها في تخصصك`, `Choice ${i + 1}: ${nm.en} has no shortage in your specialty`))
    }
    return { id: p.id, to: null, wish: 0, why }
  })
  // Anyone left over sees the open places in their specialty. It is an offer, never a forced posting.
  for (const r of out.filter((x) => !x.to)) {
    const spec = people.find((p) => p.id === r.id)!.spec, best = FACILITIES.filter((x) => left[key(x.id, spec)] > 0).sort((a, b) => left[key(b.id, spec)] - left[key(a.id, spec)])[0]
    if (best) { r.offer = best.id; left[key(best.id, spec)]-- }
  }
  return [...out, ...people.filter((p) => p.special).map((p): Placed => ({ id: p.id, to: null, wish: 0, why: [l(`حالة خاصة (${p.special!.ar}): تقررها لجنة معلنة، لا الترتيب`, `Special case (${p.special!.en}): decided by a declared committee, not the ranking`)] }))]
}
/** A manual change is possible, but never silent and never into a place without need. */
export function movePlaced(w: Workforce, id: string, to: string, why: string): Workforce | Stop {
  const p = CANDIDATES.find((x) => x.id === id), r = w.placed.find((x) => x.id === id)
  if (w.status !== 'proposed' || !p || !r) return { control: 'access', msg: l('التعديل متاح على المقترح فقط', 'Only a proposal can be changed') }
  if (!why.trim()) return { control: 'fair', msg: l('يلزم لأي استثناء سبب مكتوب يُنشر مع النتيجة', 'Any exception needs a written reason, published with the result') }
  const taken = w.placed.filter((x) => x.to === to && x.id !== id && CANDIDATES.find((y) => y.id === x.id)!.spec === p.spec).length
  if (vacancies(w.have, to, p.spec) - taken <= 0) return { control: 'fair', msg: l(`${facility(to).name.ar} لا يوجد بها مكان شاغر في هذا التخصص`, `${facility(to).name.en} has no open place in this specialty`) }
  return { ...w, placed: w.placed.map((x) => (x === r ? { ...r, to, wish: p.wishes.indexOf(to) + 1, moved: why.trim(), offer: undefined, why: [...r.why, l(`استثناء معلن: ${why.trim()}`, `Published exception: ${why.trim()}`)] } : x)) }
}
export function approvePlaced(w: Workforce): Workforce {
  const have = Object.fromEntries(Object.entries(w.have).map(([k, v]) => [k, { ...v }]))
  for (const r of w.placed) if (r.to) have[r.to][CANDIDATES.find((x) => x.id === r.id)!.spec]++
  return { ...w, status: 'approved', have }
}
/** Places with more staff than work, matched to a shortage in the same specialty. Same governorate first. */
export function moves(have: Workforce['have']) {
  const out: { spec: string; from: string; to: string; n: number }[] = []
  for (const spec of Object.keys(SPECS)) {
    const at = (x: Facility) => have[x.id][spec], spare = new Map(FACILITIES.filter((x) => fit(at(x), need(x, spec)) === 'extra').map((x) => [x.id, at(x) - need(x, spec)]))
    for (const to of FACILITIES.filter((x) => fit(at(x), need(x, spec)) === 'short')) {
      let gap = need(to, spec) - at(to)
      for (const from of [...spare.keys()].sort((a, b) => +(facility(b).gov.en === to.gov.en) - +(facility(a).gov.en === to.gov.en))) {
        const k = Math.min(gap, spare.get(from)!)
        if (k > 0) { out.push({ spec, from, to: to.id, n: k }); gap -= k; spare.set(from, spare.get(from)! - k) }
      }
    }
  }
  return out
}
