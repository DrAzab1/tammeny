import { plainCell } from './sheet'
import { capNow } from './accounts'
import { count } from './count'
import { typeOf } from './catalog'
import { CARDS, cardDays, hearDays, postName, stepsOf } from './cards'
import { CONTROLS } from './controls'
import { areaWaits, decisions, dueReview, FEW, lateComplaints, measureOf, progress, shortAreas, still, stopped, value, VERDICTS, waitingFor, waits, type Decision } from './decide'
import { holder, isLateTx, ROLES, type Role, type Tx } from './flow'
import { DAY } from './kit'
import { KPIS } from './kpi'
import { amounts, amountsOf, costOf, DUE_L, total, type Amounts } from './money'
import { leadOf, limitOf, titleOf } from './people'
import { districtName, facOf } from './places'
import { type Order } from './relations'
import { l, type L } from './rules'
import { say } from './profile/sample/say'
import type { Action, State } from './state'
import { areaName } from './areas'
import { U, UN } from './profile/main/units'

// The four questions of the brief: the patient, the service, public money and the decisions. Nothing here is typed in:
// each figure is counted from the records listed under it, and a figure with no records says so.
export interface BriefRow { x: L; sub?: L; bad?: boolean; run?: Action[] }
/** `mine` when the person reading is the one who decides it. Otherwise it is there to follow up. */
export interface Ask { what: L; who: L; by: number; mine?: boolean }
export interface Fig { id: string; name: L; v: L | null; parts?: { name: L; v: L }[]; red: boolean; rows: BriefRow[]; m?: string; ask?: Ask }
export interface Block { id: 'patient' | 'service' | 'money' | 'decision'; name: L; figs: Fig[]; ask: Ask | null }
/** Days given to a figure that carries no date of its own. An assumed value. */
export const WITHIN = 7
const num = (n: number): L => l(n.toLocaleString('en'), n.toLocaleString('en')), mil = (n: number): L => l(`${(n / 1_000_000).toFixed(1)} مليون`, `${(n / 1_000_000).toFixed(1)} million`), egp = (n: number) => count(n, 'pound')
const fac = (s: State, id?: string): L => facOf(s, id)?.name ?? l('ديوان {ministry}', '{ministry.a} headquarters')
const open = (x: Tx): Action[] => [{ t: 'hub', sel: x.id }, { t: 'nav', to: 'hub' }], see = (o: Order): Action[] => [{ t: 'net', tab: 'orders', sel: o.id }, { t: 'nav', to: 'between' }]
const headOf = (body: string) => titleOf(leadOf(body.startsWith('dr-') ? `gov:${body.slice(3)}` : body))
const txRow = (s: State, x: Tx, now: number): BriefRow => ({ x: l(`${x.no} · ${typeOf(x.type).name.ar}`, `${x.no} · ${typeOf(x.type).name.en}`), sub: l(`${fac(s, x.fac).ar} · لدى ${ROLES[holder(x) ?? 'head'].ar}`, `${fac(s, x.fac).en} · with ${ROLES[holder(x) ?? 'head'].en}`), bad: isLateTx(x, now), run: open(x) })
/** Who asked for it, and so who owns it: the head of the facility or of the department. */
const ownerLimit = (x: Tx) => limitOf(leadOf(x.fac ? `f:${x.fac}` : x.unit ?? `n${U.projects}`))
/** A small purchase stays with its owner. It reaches the brief when it is late or above what the owner may approve. */
export const reaches = (x: Tx, now: number) => isLateTx(x, now) || (x.amount ?? 0) > ownerLimit(x)

export function brief(s: State, now: number): Block[] {
  const soon = now + WITHIN * DAY, w = waits(s), limit = KPIS[0].target, slow = w.filter((x) => x.r.median > limit), inc = s.tx.filter((x) => x.type === 'incident'), openInc = inc.filter((x) => holder(x)), cmp = s.tx.filter((x) => x.type === 'complaint'), lateCmp = lateComplaints(s, now)
  const work = s.tx.filter((x) => !['complaint', 'leave'].includes(x.type)), late = work.filter((x) => isLateTx(x, now)), short = shortAreas(s), stops = stopped(s)
  const bought = s.tx.filter((x) => x.type === 'purchase' && x.status !== 'refused'), out = bought.filter((x) => !x.buy), costs = s.acts.flatMap((a) => { const c = costOf(s, a.id); return c ? [{ a, c }] : [] }), sum = (k: keyof Amounts) => total(s, k)
  // The decisions of the person signed in come first. With nobody signed in, the brief is the leader's.
  const cap = capNow(s), roles: Role[] = cap ? cap.roles : ['minister'], own = (x: Tx) => roles.includes(holder(x)!)
  /** What the reader holds first, then the most overdue, and who holds it. */
  const askTx = (xs: Tx[], ar: string, en: string): Ask | undefined => { const x = [...xs].sort((a, b) => +own(b) - +own(a) || a.due - b.due)[0]; return x ? { what: l(`${ar} (${x.no})`, `${en} (${x.no})`), who: ROLES[holder(x)!], by: x.due, mine: own(x) } : undefined }
  const big = out.filter((x) => reaches(x, now)), all = decisions(s), wait = waitingFor(s, 'minister'), past = all.filter((o) => dueReview(o.card, now)), stuck = all.filter((o) => still(s, o, now))
  const decRow = (o: Order & { card: Decision }): BriefRow => { const m = measureOf(s, o.card.ind)!, p = progress(s, o.card, now); return { x: l(`${o.no} · ${o.text.ar}`, `${o.no} · ${o.text.en}`), sub: l(`${m.name.ar}: كان ${value(m, o.card.was)}، والآن ${value(m, p.at)}`, `${m.name.en}: was ${value(m, o.card.was)}, now ${value(m, p.at)}`), bad: true, run: see(o) } }
  const block = (id: Block['id'], ar: string, en: string, figs: Fig[]): Block => ({ id, name: l(ar, en), figs, ask: figs.flatMap((f) => (f.ask?.mine ? [f.ask] : [])).sort((a, b) => a.by - b.by)[0] ?? figs.find((f) => f.red && f.ask)?.ask ?? null })
  return [
    block('patient', 'المريض', 'The patient', [
      { id: 'wait', name: l('أطول انتظار حتى التشخيص', 'Longest wait until diagnosis'), v: w.length ? count(w[0].r.median, 'minute') : null, red: slow.length > 0, m: 'wait', rows: w.map((x) => ({ x: fac(s, x.fac), sub: l(`نصف المرضى انتظروا ${count(x.r.median, 'minute').ar} أو أقل · ${count(x.r.n, 'visit').ar}`, `Half waited ${count(x.r.median, 'minute').en} or less · ${count(x.r.n, 'visit').en}`), bad: x.r.median > limit, run: [{ t: 'nav', to: 'kpis' }] })), ask: slow.length ? { what: l(`خفض الانتظار في ${fac(s, slow[0].fac).ar} إلى ${count(limit, 'minute', true).ar}`, `Bring the wait at ${fac(s, slow[0].fac).en} down to ${count(limit, 'minute').en}`), who: titleOf(leadOf(`f:${slow[0].fac}`)), by: soon } : undefined },
      { id: 'safety', name: l('بلاغات سلامة مفتوحة', 'Open safety incidents'), v: inc.length ? num(openInc.length) : null, red: openInc.length > 0, rows: openInc.map((x) => txRow(s, x, now)), ask: askTx(openInc, 'إغلاق بلاغ السلامة بإجراء مكتوب', 'Close the safety incident with a written action') },
      { id: 'cmp', name: l('شكاوى تجاوزت موعدها', 'Complaints past their date'), v: cmp.length ? num(lateCmp.length) : null, red: lateCmp.length > 0, m: 'late', rows: lateCmp.map((x) => txRow(s, x, now)), ask: askTx(lateCmp, 'الرد على شكوى تجاوزت موعدها', 'Answer a complaint past its date') },
    ]),
    block('service', 'الخدمة', 'The service', [
      { id: 'short', name: l('مناطق تنقصها شرائط السكر', 'Areas short of glucose strips'), v: num(short.length), red: short.length > 0, m: 'strips', rows: short.map((x) => ({ x: l(`${areaName(x.id).ar} · ${districtName(x.dist).ar}`, `${areaName(x.id).en} · ${districtName(x.dist).en}`), sub: fac(s, x.fac), bad: true, run: [{ t: 'nav', to: 'stock' }] })), ask: short.length ? { what: l(`توفير الشرائط في ${count(short.length, 'place', true).ar}`, `Supply strips in ${count(short.length, 'place').en}`), who: headOf(`dr-${short[0].gov}`), by: soon } : undefined },
      { id: 'late', name: l('معاملات تجاوزت وقتها', 'Services outside their time'), v: num(late.length), red: late.length > 0, rows: late.map((x) => txRow(s, x, now)), ask: askTx(late, 'إنهاء معاملة تجاوزت وقتها', 'Finish a request past its time') },
      { id: 'stops', name: l('خدمات متوقفة', 'Services stopped'), v: num(stops.length), red: stops.length > 0, m: 'stops', rows: stops.map((x) => ({ x: l(`${typeOf(x.type).name.ar} · ${fac(s, x.fac).ar}`, `${typeOf(x.type).name.en} · ${fac(s, x.fac).en}`), sub: say(x.why), bad: true, run: [{ t: 'nav', to: 'stock' }] })), ask: stops.length ? { what: l(`إعادة خدمة متوقفة في ${fac(s, stops[0].fac).ar}`, `Restore a stopped service at ${fac(s, stops[0].fac).en}`), who: titleOf(leadOf(`f:${stops[0].fac}`)), by: soon } : undefined },
    ]),
    block('money', 'المال العام', 'Public money', [
      { id: 'lines', name: l('بنود الخطة ({money.a})', 'Plan lines ({pounds})'), v: mil(sum('left')), parts: [{ name: l('معتمد', 'Approved'), v: mil(sum('approved')) }, { name: DUE_L, v: mil(sum('due')) }, { name: l('مرتبط به', 'Committed'), v: mil(sum('committed')) }, { name: l('مدفوع', 'Paid'), v: mil(sum('paid')) }, { name: l('المتاح', 'Left'), v: mil(sum('left')) }], red: sum('left') < 0, rows: s.lines.map((y) => { const a = amountsOf(s, y.id); return { x: s.acts.find((z) => z.id === y.act)!.name, sub: l(`معتمد ${mil(a.approved).ar}، والمتاح ${mil(a.left).ar}`, `Approved ${mil(a.approved).en}, left ${mil(a.left).en}`), run: [{ t: 'mo', k: 'line', id: y.id }, { t: 'nav', to: 'money' }] } }) },
      { id: 'out', name: l('خارج الخطة: كبيرة أو متأخرة', 'Outside the plan: large or late'), v: bought.length ? num(big.length) : null, red: big.length > 0, rows: big.map((x) => ({ x: l(`${x.no} · ${say(x.title).ar} · ${egp(x.amount ?? 0).ar}`, `${x.no} · ${say(x.title).en} · ${egp(x.amount ?? 0).en}`), sub: x.why ? say(x.why) : undefined, bad: true, run: open(x) })), ask: askTx(big.filter((x) => holder(x)), 'البت في شراء خارج الخطة', 'Decide on a purchase outside the plan') },
      { id: 'cost', name: l('تكلفة الخدمة الواحدة', 'Cost of one service'), v: costs.length ? egp(costs[0].c.each) : null, parts: costs.map(({ a, c }) => ({ name: a.name, v: egp(c.each) })), red: false, rows: costs.map(({ a, c }) => ({ x: a.name, sub: l(`${mil(c.used).ar} على ${count(c.n, 'service').ar}`, `${mil(c.used).en} over ${count(c.n, 'service').en}`), run: [{ t: 'mo', k: 'act', id: a.id }, { t: 'nav', to: 'money' }] })) },
    ]),
    block('decision', 'القرار', 'The decision', [
      { id: 'past', name: l('قرارات حان موعد مراجعتها', 'Decisions past their review date'), v: all.length ? num(past.length) : null, red: past.length > 0, rows: past.map(decRow), ask: past.length ? { what: l(`مراجعة القرار ${past[0].no}: استمرار أو تعديل أو إيقاف`, `Review decision ${past[0].no}: continue, amend or stop`), who: titleOf(leadOf(past[0].from === UN.office ? 'top' : past[0].from)), by: past[0].card.review, mine: past[0].from === UN.office && roles.includes('minister') } : undefined },
      { id: 'wait', name: l('قرارات تنتظر {leader}', 'Decisions waiting for {leader}'), v: num(wait.length), red: wait.some((x) => isLateTx(x, now)), rows: wait.map((x) => txRow(s, x, now)), ask: askTx(wait, 'البت في معاملة تنتظر القرار', 'Decide on a waiting request') },
      { id: 'still', name: l('قرارات لم يتحرك مؤشرها', 'Decisions whose indicator did not move'), v: all.length ? num(stuck.length) : null, red: stuck.length > 0, rows: stuck.map(decRow) },
    ]),
  ]
}

// ---- What anyone may read, with no names and no group small enough to point at a person ----
export interface Table { id: string; name: L; heads: L[]; rows: L[][] }
const FEW_L = l('أقل من 10', 'Fewer than 10'), date = (ts: number) => { const x = new Date(ts).toISOString().slice(0, 10); return l(x, x) }
export function published(s: State, now: number): Table[] {
  const cmp = s.tx.filter((x) => x.type === 'complaint'), done = cmp.filter((x) => x.status === 'done'), few = (n: number) => (n < FEW ? FEW_L : num(n))
  return [
    { id: 'services', name: l('الخدمات ومواعيدها', 'Services and their times'), heads: [l('الخدمة', 'Service'), l('المدة المقترحة', 'Proposed time'), l('الرسم', 'Fee'), l('المسئول', 'Who answers')], rows: Object.entries(CARDS).filter(([id]) => typeOf(id).side === 'patient').map(([id, c]) => [typeOf(id).name, cardDays(stepsOf(s, id)) ? count(cardDays(stepsOf(s, id)), 'day') : l('في اليوم نفسه', 'The same day'), c.fee === null ? l('لم يُحدد بعد', 'Not decided yet') : c.fee ? egp(c.fee) : l('مجانًا', 'Free'), postName(c.posts[0])]) },
    { id: 'waits', name: l('الانتظار حتى التشخيص في كل منطقة', 'Wait until diagnosis in each area'), heads: [l('المنطقة', 'Area'), l('نصف المرضى انتظروا', 'Half the patients waited'), l('عدد الزيارات', 'Visits')], rows: areaWaits(s).map((x) => [districtName(x.district), l(`${count(x.r.median, 'minute').ar} أو أقل`, `${count(x.r.median, 'minute').en} or less`), num(x.r.n)]) },
    { id: 'money', name: l('المال حسب البرنامج', 'Money by programme'), heads: [l('البرنامج', 'Programme'), l('معتمد', 'Approved'), DUE_L, l('مرتبط به', 'Committed'), l('مدفوع', 'Paid'), l('المتاح', 'Left')], rows: s.goals.map((g) => { const ls = s.lines.filter((y) => s.subs.find((u) => u.id === s.acts.find((a) => a.id === y.act)?.sub)?.goal === g.id).map((y) => amounts(s, y, s.tx)), add = (k: keyof Amounts) => mil(ls.reduce((n, y) => n + y[k], 0)); return [g.name, add('approved'), add('due'), add('committed'), add('paid'), add('left')] }) },
    { id: 'buys', name: l('المشتريات وأسبابها', 'Purchases and their reasons'), heads: [l('الرقم', 'Number'), l('الصنف', 'Item'), l('القيمة', 'Value'), l('السبب', 'Reason')], rows: s.tx.filter((x) => x.type === 'purchase' && x.status !== 'refused').map((x) => [l(x.no, x.no), x.goods?.name ?? say(x.title), egp(x.amount ?? 0), x.buy ? l('ضمن خطة الشراء', 'In the purchase plan') : x.why ? say(x.why) : l('لم يُكتب', 'Not written')]) },
    { id: 'complaints', name: l('الشكاوى وكيف انتهت', 'Complaints and how they ended'), heads: [l('البيان', 'Measure'), l('العدد', 'Number')], rows: [[l('شكاوى مسجلة', 'Complaints recorded'), few(cmp.length)], [l('انتهت بإجراء مكتوب', 'Ended with a written action'), few(done.length)], [l('قال أصحابها إنها حُلّت', 'Said to be solved by the person'), few(done.filter((x) => x.solved).length)], [l('المهلة المقترحة للرد', 'Proposed time to answer'), count(hearDays(s), 'day')]] },
    { id: 'placement', name: l('قاعدة توزيع التكليف', 'The placement rule'), heads: [l('الترتيب', 'Order'), l('القاعدة', 'Rule')], rows: [l('الأماكن المفتوحة هي التي بها عجز فقط', 'Only places with a shortage are open'), l('الأعلى درجة يختار أولًا', 'The higher score chooses first'), l('كل نتيجة معها سببها', 'Every result carries its reason'), l('التظلم تنظره جهة لم توزّع', 'An appeal goes to a body that did not place')].map((x, i) => [num(i + 1), x]) },
    { id: 'decisions', name: l('قرارات لها مستهدف', 'Decisions with a target'), heads: [l('القرار', 'Decision'), l('المؤشر', 'Indicator'), l('كان', 'Was'), l('الآن', 'Now'), l('المستهدف', 'Target'), l('الموقف', 'Status')], rows: decisions(s).map((o) => { const m = measureOf(s, o.card.ind)!, p = progress(s, o.card, now), v = o.card.judged.at(-1), t = (n: number) => l(value(m, n), value(m, n)); return [o.text, m.name, t(o.card.was), t(p.at), t(o.card.target), p.met ? l('تحقق المستهدف', 'Target reached') : v ? VERDICTS[v.say] : l('قيد المتابعة', 'Being followed')] }) },
    { id: 'controls', name: l('الضوابط وآخر اختبار', 'Controls and their latest test'), heads: [l('الضابط', 'Control'), l('المسئول', 'Owner'), l('آخر اختبار', 'Latest test'), l('النتيجة', 'Result')], rows: CONTROLS.map((c) => { const x = s.tests[c.id]; return [c.name, c.owner, x ? date(x.ts) : l('لم يُختبر بعد', 'Not tested yet'), x ? (x.ok ? l('ناجح', 'Passed') : l('فاشل', 'Failed')) : l('—', '—')] }) },
  ]
}
/** The table as a file that a spreadsheet opens. */
export const csv = (x: Table, lang: 'ar' | 'en'): string => `\uFEFF${[x.heads, ...x.rows].map((r) => r.map((c) => `"${plainCell(c[lang]).replace(/"/g, '""')}"`).join(',')).join('\r\n')}`
