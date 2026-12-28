import { DAY } from '../../kit'
import type { Meet } from '../../meets'
import { peopleAt } from '../../people'
import { NODES } from '../../org'
import { l, type L } from '../../rules'

const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
// id | place | committee | what it rests on | items, with the first one already decided
const ROWS = `
drugs | f:mal | لجنة الأدوية/Medicines committee | قرار تشكيل داخلي/Internal formation decision | إضافة دواء إلى القائمة/Add a medicine to the list ; بديل لدواء ناقص/An alternative for a short medicine
infc | f:mal | لجنة مكافحة العدوى/Infection control committee | قرار تشكيل داخلي/Internal formation decision | خطة نظافة الأيدي/Hand hygiene plan ; أعداد العزل هذا الشهر/Isolation numbers this month
tumour | f:mal | لجنة الأورام/Tumour board | قرار تشكيل داخلي/Internal formation decision | خطة حالة توضيحية/Plan for a sample case ; مراجعة نتائج الدورات/Review of cycle results
board | f:mal | مجلس إدارة المستشفى/Hospital board | قرار تشكيل المجلس/Board formation decision | صيانة الطوارئ/Emergency department maintenance ; فترة مسائية للأشعة/Evening imaging session
morgue | f:mal | لجنة مراجعة الوفيات/Mortality review committee | قرار تشكيل داخلي/Internal formation decision | درس من حالة دون اسم/A lesson from a case, without a name ; طلب الرأي المبكر/Asking for advice early
leaders | n95 | لجنة اختيار القيادات/Leadership selection committee | قرار تشكيل اللجنة/Committee formation decision | مرشحو إدارة مستشفى/Candidates for a hospital manager ; موعد المقابلات/Interview dates
grieve | n110 | لجنة التظلمات/Appeals committee | قرار تشكيل اللجنة/Committee formation decision | تظلم من تقييم/Appeal of an assessment ; تظلم من توزيع/Appeal of a placement
panel | n57 | اللجنة الثلاثية/Three-doctor panel | قرار تشكيل اللجنة/Committee formation decision | تجديد علاج غسيل/Renew a dialysis decision ; حالة تحتاج رأيًا/A case that needs an opinion
`
const BOARD = l('مناقشة خطة العام', 'Discuss the yearly plan'), BOARD2 = l('موقف التنفيذ هذا الشهر', 'Progress this month')
export function seedMeets(now: number, bodies: { id: string; name: L }[]): Meet[] {
  const make = (id: string, place: string, name: L, basis: L, items: L[], skip: number): Meet | null => {
    const all = peopleAt(place), members = [all[0], ...all.slice(1 + skip), ...all.slice(1, 1 + skip)].slice(0, 5)
    if (members.length < 3) return null
    return { id, place, name, basis, members, until: now + 300 * DAY, on: now + 2 * DAY, items: items.map((title, i) => ({ id: `${id}${i}`, title, out: [], votes: Object.fromEntries(members.slice(1, i ? 3 : 5).map((m) => [m, 'yes' as const])), ...(i ? {} : { res: { no: `${id.toUpperCase()}-0${i + 1}`, ok: true, ts: now - 9 * DAY } }) })) }
  }
  const nodes = new Set(NODES.map((n) => `n${n.n}`))
  return [...ROWS.trim().split('\n').map((r, i) => { const [id, place, name, basis, items] = r.split('|').map((x) => x.trim()); return place[0] === 'n' && !nodes.has(place) ? null : make(id, place, two(name), two(basis), items.split(' ; ').map(two), i) }),
    ...bodies.map((b) => make(`b${b.id}`, `b:${b.id}`, l(`مجلس إدارة: ${b.name.ar}`, `Board: ${b.name.en}`), l('قانون إنشاء الجهة', 'The law that set it up'), [BOARD, BOARD2], 0))].filter((x): x is Meet => !!x)
}
