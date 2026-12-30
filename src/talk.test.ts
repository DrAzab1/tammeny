import { expect, it } from 'vitest'
import { PROFILE } from './profile/id'
import { SERVICES5 } from './profile/main/doors'
import { TALK_ROWS } from './profile/main/talk'
import { nearest, searched, understand } from './talk'

// What people type, and the service that answers it. "red" is emergency care at once.
const SAID: Record<string, string> = {
  red: 'بلعت سم|ألم في صدري|مش قادر أتنفس|أبويا فقد الوعي|ابني عنده تشنج|بينزف جامد|عنده جلطة|مراتي بتنزف|ابني شرب كلور|عملت حادثة|I took poison|chest pain',
  30: 'عايز دكتور يكلمني|عايزة دكتورة تكلمني|ممكن الدكتور يكلمني|عايز استشارة|محتاج أكلم دكتور|I want a doctor to call me',
  20: 'عايز اطعم ابني|تطعيم بنتي امتى|عايزة أطعّم الواد|تطعيم البيبي|ميعاد تطعيم الطفل', dental: 'ضرسي بيوجعني|عايز أخلع ضرس|سناني وجعاني|حشو أسنان|my tooth hurts',
  clinic: 'بنتي سخنة|ابني عنده حرارة|عندي كحة وبرد|بطني بتوجعني|عندي صداع|ابني بيرجع', 37: 'الدوا خلص|عايز أصرف العلاج|علاجي خلص|محتاج أجدد الروشتة|I need a refill',
  17: 'أنا حامل|عايزة متابعة حمل|انا حامل في الشهر التالت', 70: 'عايز أشتكي|عندي شكوى|الدكتور ما جاش وعايز اشتكي', 40: 'النتيجة طلعت ولا لأ|نتيجة التحليل|التحاليل طلعت؟|عايز نتيجة الأشعة',
  27: 'عايز أحجز|عايزة ميعاد عند دكتور|احجزلي كشف|book an appointment', 77: 'عايز أعمل تحليل|تحليل دم|صورة دم', 78: 'محتاج أشعة|أشعة مقطعية|عايز اعمل رنين', 81: 'عايز إجازة مرضية|محتاج إجازة من الشغل', 67: 'عايز شهادة|كارت فصيلة الدم',
  60: 'الدوا ناقص|مش لاقي الدوا|الدوا مش موجود', 61: 'عايز توصيل الدوا|وصلولي الدوا|ابعتولي الدوا', homevisit: 'عايز زيارة منزلية|عايز دكتور يجي البيت|مش قادر أروح', 103: 'عايز نظارة|كشف نظر|عيني بتوجعني', 63: 'الكشف بكام|هدفع كام|كام تكلفة العملية',
  where: 'طلبي فين|فين طلبي|طلبي وصل لفين|أين طلبي', 7: 'تطعيم الانفلونزا|عايز اتطعم', 8: 'عايز أبطل سجاير|أبطل تدخين', 9: 'أنا مخنوق ومكتئب|محتاج دكتور نفسي|عندي قلق', 11: 'عايز أتبرع بالدم', 15: 'هتجوز وعايز اكشف|فحص الجواز', 16: 'عايزة وسيلة منع الحمل',
  41: 'السكر عالي عندي|متابعة السكر', 96: 'الضغط عالي|عندي ضغط', 52: 'محتاج علاج طبيعي', 47: 'ميعاد العملية امتى', 82: 'عايز أشترك في التأمين', 64: 'علاج على نفقة الدولة', 80: 'محتاج تقرير طبي', 68: 'شهادة ميلاد ابني', 79: 'أبويا مات|والدي اتوفى', 72: 'الموظف طلب مني فلوس',
  59: 'ألاقي الدوا فين|صيدلية قريبة', 135: 'الدوا مغشوش', 95: 'عايز كشف شامل', 127: 'محتاج ممرضة في البيت', 128: 'عايز تحليل من البيت', 105: 'عندي طفح جلدي', 115: 'كلب عضني', 116: 'إيدي اتحرقت|رجلي اتكسرت', 109: 'جوزي بيضربني', 74: 'محتاج حضانة للمولود', 140: 'كشف رخصة القيادة', 31: 'عايز رأي دكتور تاني', 32: 'عايز تحويل لمستشفى', 35: 'بنسى الدوا', 90: 'ابني اتأخر في الكلام', 145: 'مسافر عمرة', 65: 'عايز فلوسي ترجع', 71: 'حصل خطأ طبي', 39: 'أسأل الصيدلي', 26: 'أروح فين',
}
it.runIf(PROFILE === 'main')('finds the right service for at least a hundred things people say', () => {
  const all = Object.entries(SAID).flatMap(([id, xs]) => xs.split('|').map((x) => [x, id])), wrong = all.map(([x, id]) => { const r = understand(x); return [x, id, r ? (r.red ? 'red' : r.best.id) : null] }).filter(([, id, got]) => id !== got)
  expect(all.length).toBeGreaterThanOrEqual(100); expect(wrong).toEqual([])
})
it('one spelling for every way to write it', () => { for (const [a, b] of [['إجازة مرضية', 'اجازه مرضيه'], ['أشعّة', 'اشعه'], ['عايز أحجززززز', 'عايز احجز']]) expect(understand(a), a).toEqual(understand(b)) })
it('knows forty services in five ways or more, and every target exists', () => {
  const rows = TALK_ROWS.trim().split('\n').map((r) => r.split(' | ')); expect(rows.filter(([, xs]) => xs.split(', ').length >= 5).length).toBeGreaterThanOrEqual(40)
  for (const [id] of rows) if (/^\d+$/.test(id)) expect(SERVICES5.some((x) => String(x.no) === id), id).toBe(true)
  for (const y of SERVICES5) expect(searched(y.name.ar).length + nearest(y.name.ar).length, y.name.ar).toBeGreaterThan(0)
})
it('offers three near services when it does not understand', () => { expect(understand('زعبوط قلنسوة')).toBeNull(); expect(nearest('زعبوط قلنسوة')).toHaveLength(3); expect(nearest('تطعييم').map((x) => x.id)).toContain('20') })
