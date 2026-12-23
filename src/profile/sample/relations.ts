import { seedCards } from '../../decide'
import { DAY } from '../../kit'
import { SAMPLE_GOVS } from '../../places'
import { N, REQS, type Body, type BodyType, type Flow, type NetState, type Rel, type RelType, type Req, type ReqKind, type Roll, type Row, type RowSt } from '../../relations'
import { l } from '../../rules'

// Invented relations, directives, reports and reviews.
export function seedNet(now: number): NetState {
  const start = now - 900 * DAY, ago = (d: number) => now - d * DAY
  const r = (id: string, a: string, b: string, type: RelType, flows: Flow[], days: number, from = start, to?: number): Rel => ({ id, a, b, type, from, to, basis: '', flows, days })
  const e = (id: string, type: BodyType, ar: string, en: string): Body => ({ id, type, name: l(ar, en) })
  const q = (no: number, kind: ReqKind, from: string, to: string, text: string, days: number, p: Partial<Req> = {}): Req => ({ id: `rqs${no}`, no: `R-${no}`, kind, from, to, text, ts: ago(days), due: ago(days) + REQS[kind].days * DAY, hold: to, since: ago(days), st: 'open', trail: [{ ts: ago(days), who: l('مقدم الطلب', 'Requester'), what: l('أرسل الطلب', 'Sent the request') }], ...p })
  const w = (body: string, up: string, st: RowSt, days: number, proof?: string): Row => ({ body, up, st, ts: ago(days), proof })
  const sent = (d: number, ...xs: string[]) => Object.fromEntries(xs.map((x) => [x, ago(d)]))
  const roll = (id: string, def: string, ends: number, fields: string[], rows: Record<string, number[]>, p: Partial<Roll>): Roll => { const only = Object.keys(rows).map((k) => `f-${k}`); return { id, def, ends: now + ends * DAY, only, vals: Object.fromEntries(Object.entries(rows).map(([k, v]) => [`f-${k}`, Object.fromEntries(v.map((y, i) => [fields[i], y]))])), last: {}, ok: {}, back: {}, why: {}, files: {}, flags: {}, ...p, sent: { ...sent(1, ...only), ...p.sent } } }
  return {
    ext: [e('x-ins', 'authority', '{body.ins}', '{body.ins}'), e('x-acc', 'authority', '{body.acc2}', '{body.acc2}'), e('x-drug', 'authority', '{body.drug2}', '{body.drug2}'), e('x-proc', 'authority', '{body.proc2}', '{body.proc2}'),
      e('x-fin', 'state', 'المالية', 'Finance'), e('x-plan', 'state', 'التخطيط والتعاون الدولي', 'Planning and international cooperation'), e('x-local', 'state', 'الإدارة المحلية ({governorate})', 'Local administration ({governorate})'), e('x-adm', 'oversight', 'الرقابة الإدارية', 'Administrative control'), e('x-aud', 'oversight', 'المحاسبات', 'Central auditing'),
      e('x-d1', 'donor', 'مانح توضيحي (أ)', 'Sample donor (A)'), e('x-d2', 'donor', 'بنك تنموي توضيحي (ب)', 'Sample development bank (B)'), e('x-d3', 'donor', 'شريك فني توضيحي (ج)', 'Sample technical partner (C)')],
    rels: [
      ...SAMPLE_GOVS.flatMap((g) => [...[1, 2, 3].map((n) => r(`te-${n}-${g.id}`, N(n), `dr-${g.id}`, 'technical', ['orders', 'reports'], 7)), r(`ad-${g.id}`, 'x-local', `dr-${g.id}`, 'admin', ['requests', 'money', 'data'], 7)]),
      r('cd1', 'dr-dma', 'dr-dmb', 'coord', ['requests', 'data'], 3), r('cd2', N(55), 'x-drug', 'coord', ['requests', 'data'], 3), r('cd3', N(52), 'x-acc', 'coord', ['requests', 'reports'], 20), r('cd4', N(38), 'x-plan', 'coord', ['requests', 'reports'], 30), r('cd5', N(36), 'x-plan', 'coord', ['requests'], 30), r('cd6', N(54), 'x-local', 'coord', ['requests', 'data'], 7),
      r('fu1', 'x-fin', N(100), 'funding', ['money', 'requests', 'reports'], 30), r('fu2', 'x-ins', N(60), 'funding', ['money', 'data'], 14), r('fu3', 'x-d1', N(36), 'funding', ['money', 'reports'], 30), r('fu4', 'x-d2', N(36), 'funding', ['money', 'reports'], 30), r('fu5', 'x-d3', N(36), 'coord', ['data', 'reports'], 30),
      r('ct1', 'x-proc', N(101), 'contract', ['requests', 'data'], 10), r('ov1', 'x-adm', N(101), 'oversight', ['requests', 'reports'], 5), r('ov2', 'x-aud', N(100), 'oversight', ['requests', 'reports'], 5),
      r('old1', N(54), 'dr-dmb', 'admin', ['requests', 'data'], 7, now - 1500 * DAY, start),
    ],
    orders: seedCards([{ id: 'ors1', no: 'D-21', from: N(79), text: l('مراجعة مخزون مستلزمات مكافحة العدوى', 'Check infection control supplies'), ts: ago(5), due: now + 2 * DAY, rows: [
      w('dr-dma', N(79), 'given', 4), w('dr-dmb', N(79), 'done', 1, 'محضر جرد 12'), w('ds-b1', 'dr-dmb', 'ok', 2, 'محضر جرد 2'), w('ds-a3', 'dr-dma', 'ack', 3), w('ds-a1', 'dr-dma', 'given', 3), w('ds-a2', 'dr-dma', 'new', 4),
      w('f-mal', 'ds-a1', 'done', 1, 'صورة الجرد وتوقيع المخزن'), w('f-tun', 'ds-a1', 'ok', 2, 'محضر جرد 3'), w('f-ash', 'ds-a1', 'ack', 2), w('f-mlo', 'ds-a1', 'ok', 2, 'محضر جرد 5')] },
      { id: 'ors2', no: 'D-20', from: N(6), text: l('مراجعة أرصدة أدوية الطوارئ في كل المستشفيات', 'Check emergency medicine stock in every hospital'), ts: ago(5), due: now + 2 * DAY, rows: [
        w('dr-dma', N(6), 'done', 1, 'محضر جرد 14 مستشفى'), w('dr-dmb', N(6), 'given', 4), w('ds-a1', 'dr-dma', 'ok', 2, 'محضر جرد 2'), w('ds-a2', 'dr-dma', 'ok', 2, 'محضر جرد 3'), w('ds-a3', 'dr-dma', 'ok', 2, 'محضر جرد 5'), w('ds-b1', 'dr-dmb', 'ack', 3), w('ds-b2', 'dr-dmb', 'new', 4)] }], now),
    rolls: [
      roll('rl1', 'visits', -5, ['visits'], { min: [5120], mal: [3860], tun: [940], ash: [1015], mlo: [310], del: [720], dei: [1480], pss: [4100], psu: [1130], a: [6900], b: [3300], c: [1250], ax1: [2800] }, { sent: { ...sent(2, 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') } }),
      roll('rl2', 'primary', -3, [], { tun: [], ash: [], del: [], min: [], pss: [], psu: [], c: [], b: [] }, { last: { 'dr-dma': { ok: 5110 }, 'dr-dmb': { ok: 3300 } }, sent: { ...sent(2, 'ds-a1', 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') }, ok: sent(1, 'ds-a1', 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2') }),
      roll('rl3', 'stock', -6, ['items', 'out', 'exp'], { mal: [90, 6, 4], tun: [30, 2, 2], ash: [30, 3, 2], mlo: [30, 2, 1], del: [80, 9, 2], dei: [100, 8, 3], min: [120, 5, 3], pss: [120, 4, 3], a: [140, 5, 2], b: [110, 4, 4], psu: [40, 2, 1], c: [40, 1, 1], ax1: [90, 5, 2] }, { last: { 'ds-a1': { out: 12, exp: 9 }, 'ds-a2': { out: 20, exp: 4 }, 'dr-dmb': { out: 24, exp: 12 } }, sent: { ...sent(2, 'ds-a2', 'ds-a3', 'ds-b1', 'ds-b2'), ...sent(1, 'dr-dmb') }, ok: sent(1, 'ds-a2', 'ds-b1', 'ds-b2', 'dr-dmb') }),
      roll('rl4', 'safety', 0, ['adm', 'inf', 'inc'], { mal: [760, 5, 4], dei: [310, 2, 1], min: [980, 6, 3], pss: [640, 4, 3], a: [820, 5, 3], b: [430, 3, 1], ax1: [320, 2, 1] }, { last: { 'dr-dma': { inf: 12, inc: 9 }, 'dr-dmb': { inf: 14, inc: 8 } } }),
      roll('rl5', 'risk', 6, ['risks', 'plan', 'late'], { mal: [6, 5, 1], tun: [2, 2, 0], ash: [2, 2, 0], mlo: [1, 1, 0], del: [2, 1, 1], dei: [4, 3, 0], min: [9, 6, 2], pss: [5, 4, 0], a: [6, 6, 1], b: [4, 3, 1], psu: [2, 2, 0], c: [2, 2, 0], ax1: [4, 3, 0] }, { last: { 'dr-dma': { plan: 20, late: 4 } } }),
    ],
    reqs: [q(105, 'transfer', 'dr-dma', 'dr-dmb', 'حالة قلب تحتاج إلى قسطرة', 0), q(104, 'loan', 'dr-dmb', 'dr-dma', 'فريق تمريض رعاية مركزة لمدة أسبوعين', 2), q(103, 'short', N(55), 'x-drug', 'نقص ميتفورمين في 3 منشآت', 4, { hold: N(6), since: ago(1), due: now + 4 * DAY, arb: { body: N(6), ts: ago(1) }, trail: [{ ts: ago(4), who: l('مقدم الطلب', 'Requester'), what: l('أرسل الطلب', 'Sent the request') }, { ts: ago(1), who: l('النظام', 'System'), what: l('فات الموعد. انتقل إلى الجهة الفاصلة ومعه سجل الطرفين', 'The time passed. It went to the arbiter with both sides’ record'), arb: true }] }), q(102, 'visit', N(52), 'x-acc', 'زيارة اعتماد لمستشفى الشفاء التوضيحي', 6, { hold: N(52), since: ago(1) }), q(101, 'supply', N(101), 'x-proc', 'مستلزمات تعقيم', 12, { st: 'done' })],
    reviews: [
      { id: 'rvs1', no: 'A-11', by: 'x-aud', dept: N(100), title: l('صرف مستحقات الموردين', 'Supplier payments'), ts: ago(12), docs: [{ id: 'dcs1', name: 'كشف المدفوعات', due: ago(6), given: 'كشف 214' }, { id: 'dcs2', name: 'محاضر الاستلام', due: ago(1) }], finds: [{ id: 'fds1', text: 'فاتورتان دون محضر استلام', ts: ago(4), st: 'open' }, { id: 'fds2', text: 'تأخر تسجيل ثلاث دفعات', ts: ago(4), plan: { act: 'تسجيل الدفعة في يومها', owner: 'مدير الحسابات', due: now + 9 * DAY }, st: 'plan' }] },
      { id: 'rvs2', no: 'A-12', by: 'x-adm', dept: N(101), title: l('إجراءات الشراء المباشر', 'Direct purchase steps'), ts: ago(7), docs: [{ id: 'dcs3', name: 'سجل عروض الأسعار', due: now + 2 * DAY }], finds: [{ id: 'fds3', text: 'عرض سعر واحد في عملية شراء', ts: ago(2), plan: { act: 'ثلاثة عروض على الأقل', owner: 'مدير التعاقدات', due: now + 5 * DAY }, proof: 'نموذج معدل رقم 7', st: 'fixed' }] },
    ],
    net: { tab: 'map', body: 'dr-dma', rel: null, sel: null },
  }
}
