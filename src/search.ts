import type { L } from './rules'

/** Search that forgives spelling: other forms of a letter, a missing "al-", and up to two wrong letters in a long word. */
export const plain = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064b-\u0652]/g, '').trim()
const SAME: string[][] = [['روشته', 'وصفه', 'prescription', 'prescriptions', 'روشتات'], ['دكتور', 'طبيب', 'doctor'], ['تحليل', 'تحاليل', 'عينه', 'عينات', 'lab', 'test', 'sample', 'samples'], ['شكوي', 'شكاوي', 'complaint', 'صوتك'], ['ميعاد', 'موعد', 'حجز', 'booking', 'appointment'], ['دوا', 'دواء', 'ادويه', 'علاج', 'medicine', 'medicines'], ['فلوس', 'مال', 'money'], ['جواب', 'خطاب', 'بريد', 'mail', 'letter', 'letters'], ['موظف', 'العاملون', 'staff', 'hr']]
function far(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next }
  return row[b.length]
}
const bare = (w: string) => w.replace(/^ال(?=.{3})/, '')
const near = (q: string, w: string) => { const max = q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0; return max > 0 && (far(q, w) <= max || far(q, w.slice(0, q.length)) <= max) }
export function found(q: string, ...xs: L[]): boolean {
  const text = plain(xs.map((x) => `${x.ar} ${x.en}`).join(' ')), words = text.split(/[^\p{L}\p{N}]+/u).map(bare)
  return plain(q).split(/\s+/).filter(Boolean).map(bare).every((k) => text.includes(k) || words.some((w) => near(k, w)) || SAME.some((g) => (g.includes(k) || g.some((y) => near(k, y))) && g.some((y) => words.includes(y))))
}
