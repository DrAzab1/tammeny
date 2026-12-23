import { l, type L } from './rules'

// Where each rule of the platform stands in law. This is an initial research review: a rule turns `checked`
// only when the author confirms the official text. A rule works in the same way whatever its state is.
export type LegalState = 'existing' | 'amend' | 'new'
export interface Source { law: L; no?: number; year?: number; art: string[] }
export interface LegalRule { id: string; state: LegalState; rule: L; src: Source[]; link: string; proposed: string[]; checked: boolean }

export const STATES: Record<LegalState, { tone: string; name: L }> = {
  existing: { tone: 'green', name: l('سند قائم', 'In force') },
  amend: { tone: 'yellow', name: l('تعديل تشريعي مقترح', 'Proposed amendment') },
  new: { tone: 'blue', name: l('تشريع جديد مقترح', 'Proposed new law') },
}
const LAW = (no: number, year: number, ...art: string[]): Source => ({ law: l('القانون', 'Law'), no, year, art })
const RULE2 = (no: number, year: number, ...art: string[]): Source => ({ law: l('لائحة القانون', 'Regulations of Law'), no, year, art })
const R = (state: LegalState, id: string, ar: string, en: string, src: Source[], proposed: string[] = []): LegalRule => ({ id, state, rule: l(ar, en), src, link: '', proposed, checked: false })

export const LEGAL: LegalRule[] = [
  R('existing', 'record', 'يُدوَّن كل إجراء في ملف المريض', 'Every procedure is written in the patient’s record', [LAW(13, 2025, '5')]),
  R('existing', 'secrecy', 'ملف المريض سري', 'The patient’s record is confidential', [LAW(13, 2025, '6', '27'), LAW(151, 2020, '41')]),
  R('existing', 'emergencyCare', 'علاج الطوارئ لا ينتظر موافقة', 'Emergency care does not wait for approval', [{ law: l('الدستور', 'The Constitution'), art: ['18'] }, LAW(13, 2025, '6')]),
  R('existing', 'esign', 'للتوقيع الإلكتروني حجية', 'An electronic signature has legal force', [LAW(15, 2004, '14', '15', '18')]),
  R('existing', 'breach', 'مسئول لحماية البيانات، وإبلاغ خلال 72 ساعة', 'A data protection officer, and notice within 72 hours', [LAW(151, 2020, '7', '8')]),
  R('existing', 'referral', 'الإحالة بالتدرج إلا في الطوارئ', 'Referral goes level by level, except in emergencies', [RULE2(2, 2018, '2')]),
  R('existing', 'falseClaim', 'لا دفع لخدمة لم تُقدَّم', 'No payment for a service that was not provided', [LAW(2, 2018, '64')]),
  R('existing', 'buying', 'خطة شراء سنوية، ولا تجزئة، والأسباب منشورة', 'A yearly purchase plan, no splitting, and published reasons', [LAW(182, 2018, '9', '10', '39', '84')]),
  R('existing', 'commit', 'لا ارتباط قبل التأكد من البند', 'No commitment before the line is checked', [LAW(6, 2022, '35')]),
  R('existing', 'chapter', 'لا تجاوز لاعتمادات الباب', 'No spending above the chapter’s allocation', [LAW(6, 2022, '36')]),
  R('existing', 'marriage', 'شهادة فحص الزواج برمز تحقق', 'A premarital certificate with a check code', [LAW(143, 1994, '31 مكررًا')]),
  R('existing', 'posts', 'الصلاحية بحسب المنصب', 'Authority follows the post', [LAW(81, 2016, '2')]),
  R('existing', 'publish', 'تقارير الأداء تُنشر دوريًا', 'Performance reports are published regularly', [LAW(6, 2022, '4')]),
  R('existing', 'perform', 'تقرير أداء سنوي عن الأهداف', 'A yearly performance report on the goals', [LAW(6, 2022, '64')]),

  R('amend', 'careData', 'بيانات العلاج تُستخدم للعلاج دون ورقة في كل مرة', 'Care data is used for care without a form each time', [LAW(151, 2020, '12')], ['2', '4']),
  R('amend', 'sharing', 'الطبيب المعالج يرى الملف في أي منشأة', 'The treating doctor sees the record in any facility', [LAW(13, 2025, '6')], ['5']),
  R('amend', 'placement', 'تكليف بقاعدة معلنة ونتيجة بأسبابها', 'Placement by a published rule, with reasons for each result', [LAW(29, 1974)], ['15']),
  R('amend', 'stateCare', 'طلب العلاج على نفقة الدولة يُستخرج من الملف', 'A state-funded treatment request is drawn from the record', [{ law: l('القرار المنظم (يُحدَّد لاحقًا)', 'The governing decision (to be identified)'), art: [] }], ['16']),
  R('amend', 'oneId', 'رقم قومي واحد لكل مريض', 'One national number for each patient', [RULE2(2, 2018, '63')], ['1']),
  R('amend', 'correction', 'التصحيح بإضافة مؤرخة، دون محو', 'Corrections are dated additions, with nothing erased', [LAW(151, 2020, '2')], ['9']),
  R('amend', 'auditFree', 'المراجعة الداخلية مستقلة ولا تنفّذ', 'Internal audit is independent and never operates', [{ law: l('قرار الجهاز المركزي للتنظيم والإدارة رقم 54', 'Central Agency for Organisation and Administration decision 54'), year: 2020, art: [] }], ['20']),
  R('amend', 'research', 'البحث والتخطيط ببيانات بلا هوية', 'Research and planning use data without identities', [LAW(214, 2020)], ['8']),
  R('amend', 'remote', 'المتابعة عن بُعد جزء من الملف', 'Remote follow-up is part of the record', [{ law: l('إرشادات وزارة الصحة', 'Ministry of Health guidelines'), year: 2023, art: [] }], ['12']),

  R('new', 'oneRecord', 'سجل صحي واحد في كل المنشآت', 'One health record in every facility', [], ['1']),
  R('new', 'glass', 'الفتح الطارئ يُراجع خلال 48 ساعة', 'An emergency opening is reviewed within 48 hours', [], ['7']),
  R('new', 'retention', 'مدة معلنة لحفظ السجل', 'A published period for keeping the record', [], ['9']),
  R('new', 'whoOpened', 'المريض يعرف من فتح ملفه', 'The patient knows who opened their record', [], ['10']),
  R('new', 'claimTime', 'مهلة للرد على المطالبة', 'A time limit for answering a claim', [], ['11']),
  R('new', 'council', 'مجلس لحوكمة البيانات الصحية', 'A council for health data governance', [], ['13']),
  R('new', 'once', 'لا يُطلب مستند موجود لدى الدولة', 'No request for a document the state already holds', [], ['17']),
  R('new', 'deadline', 'لكل طلب مدة ومسئول وتصعيد', 'Every request has a time limit, an owner and an escalation', [], ['18']),
  R('new', 'agreement', 'لكل علاقة بين جهتين اتفاق معلن', 'Every relation between two bodies has a published agreement', [], ['21']),
  R('new', 'review', 'لكل قرار مستهدف وموعد مراجعة', 'Every decision has a target and a review date', [], ['22']),
  R('new', 'paperless', 'الوثيقة الإلكترونية تكفي وحدها', 'The electronic document is enough on its own', [], ['19']),
]
export const legalOf = (id: string): LegalRule => LEGAL.find((x) => x.id === id)!

/** The rules each part of the platform depends on. Nothing here is read by a permission or a control. */
export const BY_SCREEN: Record<string, string[]> = {
  me: ['whoOpened', 'secrecy', 'once'], hospital: ['record', 'secrecy', 'emergencyCare', 'sharing', 'careData'], visits: ['record', 'remote'], doctor: ['remote'], family: ['remote'], physio: ['remote'],
  rx: ['record'], refer: ['referral', 'sharing'], samples: ['record'], cover: ['falseClaim', 'claimTime'], claims: ['falseClaim', 'claimTime'],
  staff: ['placement'], hub: ['deadline'], flows: ['posts', 'deadline'], tree: ['posts'], log: ['correction', 'retention', 'whoOpened'], audit: ['auditFree', 'glass'], checkdoc: ['esign', 'marriage', 'paperless'],
  between: ['agreement', 'review'], brief: ['perform', 'review'], published: ['publish'], healthmap: ['research'], kpis: ['research'], plan: ['commit', 'chapter'], money: ['commit', 'chapter'], stock: ['buying'], security: ['breach', 'council', 'retention'],
}
export const BY_TYPE: Record<string, string[]> = {
  bed: ['emergencyCare'], tele: ['remote'], refer: ['referral', 'sharing'], second: ['sharing'], mental: ['secrecy'], addiction: ['secrecy'], delegate: ['secrecy'], fix: ['correction'], report: ['record', 'esign'], copy: ['record'],
  enrol: ['oneId'], approval: ['emergencyCare'], state: ['stateCare'], refund: ['falseClaim'], purchase: ['buying'], repair: ['buying'], service: ['buying'], grievance: ['placement'], accessreq: ['posts'], accessoff: ['posts'], share: ['research'], research: ['research'],
}
/** By the kind of step: approving follows the post, paying needs a service that took place. */
export const BY_STEP: Record<string, string[]> = { approve: ['posts'], pay: ['falseClaim'] }
export const BY_CONTROL: Record<string, string[]> = {
  access: ['posts', 'secrecy'], limit: ['posts'], budget: ['commit', 'chapter'], inplan: ['buying'], split: ['buying'], dup: ['oneId'], invoice: ['falseClaim'], deadline: ['deadline'], repeat: ['oneRecord'], consent: ['emergencyCare'], glass: ['glass'], derived: ['paperless'], fair: ['placement'], preauth: ['claimTime'], log: ['correction'],
}
export const BY_CUT: Record<string, string[]> = { id: ['once'], retype: ['once'], stamp: ['paperless'], carry: ['oneRecord'] }

const ORDER: LegalState[] = ['new', 'amend', 'existing']
/** The rules of one card, the least settled first. The first one is what the tag shows. */
export const settled = (ids: string[] = []): LegalRule[] => [...new Set(ids)].map(legalOf).sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))
export const sourceText = (x: Source): L => {
  const no = x.no ? [` ${x.no} لسنة ${x.year}`, ` ${x.no} of ${x.year}`] : x.year ? [` ${x.year}`, ` ${x.year}`] : ['', '']
  return l(`${x.law.ar}${no[0]}${x.art.length ? `، ${x.art.map((a) => `م${a}`).join(' و')}` : ''}`, `${x.law.en}${no[1]}${x.art.length ? `, ${x.art.length > 1 ? 'arts.' : 'art.'} ${x.art.map((a) => a.replace(' مكررًا', ' bis')).join(', ')}` : ''}`)
}
export const sourcesText = (x: LegalRule): L => l(x.src.map((y) => sourceText(y).ar).join('؛ '), x.src.map((y) => sourceText(y).en).join('; '))
