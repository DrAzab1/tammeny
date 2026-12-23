import { CAPITAL, RUN } from '../main/plan'
import { DAY } from '../../kit'
import type { Act, ActSt, Deal, Goal, Line, PlanState, Source, Stage, Sub, Tool } from '../../plan'
import { PROGRAM, STAGES } from '../../profile/main/plan'
import { l } from '../../rules'

// Invented plan, lines and agreements.
export function seedPlan(now: number): PlanState {
  const y = new Date(now).getFullYear(), g = (id: string, rank: number, ar: string, en: string): Goal => ({ id, rank, name: l(ar, en) }), u = (id: string, goal: string, area: string, ar: string, en: string): Sub => ({ id, goal, area, name: l(ar, en) })
  const a = (id: string, sub: string, ar: string, en: string, owner: number, govs: string[], iar: string, ien: string, base: number, target: number, at: number, cost: number, capital = false, st: ActSt = 'approved'): Act => ({ id, sub, name: l(ar, en), owner, govs, ind: { name: l(iar, ien), base, target, at }, from: y, to: y + 4, cost, capital, st })
  const f = (id: string, act: string, amount: number, source: Source, spent: number, deal?: string): Line => ({ id, act, year: y, amount, program: PROGRAM, chapter: ['ac3', 'ac5', 'ac8'].includes(act) || id === 'ln17' ? CAPITAL : RUN, source, deal, spent })
  const d = (id: string, no: string, donor: string, act: string, tool: Tool, amount: number, stage: Stage, days: number, p: Partial<Deal> = {}): Deal => ({ id, no, donor, act, tool, amount, stage, due: now + days * DAY, ext: tool === 'loan' ? { 'x-plan': true, 'x-fin': false } : {}, repay: tool === 'loan' ? [1, 2, 3, 4, 5].map((i) => ({ year: y + 4 + i, amount: amount / 5 })) : [], got: 0, trail: STAGES.slice(0, STAGES.findIndex((z) => z.id === stage) + 1).map((z, i) => ({ ts: now - (200 - i * 20) * DAY, stage: z.id, by: z.by })), ...p })
  return {
    plan: { name: l(`خطة توضيحية ${y} – ${y + 4}`, `Sample plan ${y} – ${y + 4}`), from: y, to: y + 4, sent: false },
    goals: [g('g1', 1, 'رعاية أولية أقرب للمواطن', 'Primary care closer to people'), g('g2', 2, 'وقاية وكشف مبكر', 'Prevention and early detection'), g('g3', 3, 'خدمة مستشفيات آمنة وسريعة', 'Safe and timely hospital care')],
    subs: [u('s11', 'g1', 'primary', 'متابعة الأمراض المزمنة في المنزل', 'Chronic disease follow-up at home'), u('s12', 'g1', 'primary', 'تجهيز الوحدات الصحية', 'Equipped health units'), u('s21', 'g2', 'prevention', 'كشف مبكر عن الأورام', 'Early cancer detection'), u('s22', 'g2', 'prevention', 'تطعيمات مكتملة', 'Complete vaccination'), u('s31', 'g3', 'hospital', 'تقليل انتظار الجراحة', 'Shorter surgery waits'), u('s32', 'g3', 'training', 'تدريب فرق الطوارئ', 'Emergency team training')],
    acts: [
      a('ac1', 's11', 'زيارات منزلية لمرضى الضغط والسكر', 'Home visits for blood pressure and diabetes', 87, ['dma'], 'مرضى تحت المتابعة (بالألف)', 'Patients followed (thousands)', 10, 60, 18, 40), a('ac2', 's11', 'تدريب الزائرات الصحيات', 'Community health visitor training', 86, ['dma', 'dmb'], 'زائرات مدرَّبات', 'Visitors trained', 200, 1000, 520, 12),
      a('ac3', 's12', 'أجهزة تحاليل للوحدات', 'Lab devices for units', 106, ['dma'], 'وحدات مجهزة', 'Units equipped', 5, 45, 9, 60, true), a('ac4', 's21', 'كشف مبكر عن أورام الثدي', 'Breast cancer screening', 83, [], 'سيدات خضعن للفحص (بالألف)', 'Women screened (thousands)', 50, 300, 140, 75),
      a('ac5', 's21', 'وحدات أشعة ثدي متنقلة', 'Mobile mammography units', 58, ['dma', 'dmb'], 'وحدات عاملة', 'Units working', 2, 10, 2, 90, true), a('ac6', 's22', 'سلسلة تبريد التطعيمات', 'Vaccine cold chain', 81, ['dmb'], 'ثلاجات مراقبة إلكترونيًا', 'Fridges monitored', 100, 600, 350, 25),
      a('ac7', 's31', 'تشغيل غرف عمليات مسائية', 'Evening operating lists', 60, ['dma'], 'أيام الانتظار', 'Waiting days', 90, 30, 72, 50), a('ac8', 's31', 'تجهيز غرف عمليات', 'Operating room equipment', 106, ['dmb'], 'غرف مجهزة', 'Rooms equipped', 4, 16, 6, 120, true),
      a('ac9', 's32', 'تدريب محاكاة للطوارئ', 'Emergency simulation training', 67, [], 'متدربون', 'People trained', 300, 2400, 700, 18), a('ac10', '', 'عيادة أسنان مدرسية متنقلة', 'Mobile school dental clinic', 84, ['dma'], 'مدارس مشمولة', 'Schools covered', 0, 120, 0, 0, false, 'proposed'),
      { ...a('ac11', 's11', 'أدوية الضغط والسكر في الوحدات', 'Blood pressure and diabetes medicines in units', 87, [], 'روشتات صُرفت من هذا النشاط', 'Prescriptions dispensed under this activity', 0, 120_000, 0, 12), auto: true },
      a('ac12', 's31', 'تشغيل وصيانة المنشآت', 'Running and maintaining facilities', 106, [], 'أيام توقف الأجهزة', 'Days devices are down', 20, 5, 14, 40), a('ac13', 's31', 'استرداد مصروفات العلاج', 'Refund of treatment expenses', 57, [], 'أيام الرد على الطلب', 'Days to answer a request', 40, 15, 26, 10),
    ],
    lines: [f('ln15', 'ac11', 12, 'state', 0), f('ln16', 'ac12', 30, 'state', 11), f('ln17', 'ac12', 10, 'state', 2), f('ln18', 'ac13', 10, 'state', 3), f('ln1', 'ac1', 16, 'state', 6), f('ln2', 'ac2', 9, 'state', 5), f('ln3', 'ac2', 3, 'grant', 2, 'dls1'), f('ln4', 'ac3', 25, 'state', 8), f('ln5', 'ac4', 45, 'state', 20), f('ln6', 'ac4', 5, 'own', 3), f('ln7', 'ac5', 20, 'state', 0), f('ln8', 'ac6', 20, 'state', 12), f('ln9', 'ac6', 5, 'own', 2), f('ln10', 'ac7', 30, 'state', 9), f('ln11', 'ac7', 8, 'own', 4), f('ln12', 'ac8', 40, 'state', 10), f('ln13', 'ac8', 50, 'loan', 15, 'dls2'), f('ln14', 'ac9', 10, 'state', 4)],
    donors: [{ id: 'x-d1', areas: ['primary', 'prevention'], tools: ['grant'], cycle: l('كل يناير ويوليو', 'Every January and July') }, { id: 'x-d2', areas: ['hospital', 'prevention'], tools: ['loan'], cycle: l('كل أكتوبر', 'Every October') }, { id: 'x-d3', areas: ['training'], tools: ['support'], cycle: l('طوال العام', 'All year') }],
    deals: [d('dls3', 'G-33', 'x-d2', 'ac5', 'loan', 50, 'approvals', 12), d('dls4', 'G-34', 'x-d3', 'ac9', 'support', 0, 'legal', 5), d('dls2', 'G-32', 'x-d2', 'ac8', 'loan', 50, 'disbursing', 200, { got: 25, ext: { 'x-plan': true, 'x-fin': true } }), d('dls1', 'G-31', 'x-d1', 'ac2', 'grant', 3, 'disbursing', 90, { got: 3 })],
    pl: { tab: 'tree', sel: null, donor: 'x-d1' },
  }
}
