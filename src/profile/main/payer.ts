import { l, type L } from '../../rules'

// Who pays, and the steps of a governorate that joins the universal system.
export type Sys = 'uhi' | 'hio' | 'state' | 'work' | 'cash'
export const SYS: Record<Sys, L> = { uhi: l('التأمين الصحي الشامل', 'Universal health insurance'), hio: l('التأمين الصحي', 'Health insurance'), state: l('العلاج على نفقة الدولة', 'State-funded treatment'), work: l('جهة العمل', 'The employer'), cash: l('دفع مباشر بالسعر المعلن', 'Direct payment at the published price') }
/** Types of facility that stay outside a move: health offices and preventive work. */
export const STAYS = ['office'], STATE_DAYS = 180
export const PAYER_RULES: { name: L; src: L }[] = [
  { name: l('نظام تأمين واحد للمواطن في اليوم الواحد', 'One system for each citizen on each date'), src: l('مادة 3 إصدار، قانون 2/2018', 'Article 3 of issue, Law 2/2018') },
  { name: l('الوقائي والإسعاف وتنظيم الأسرة خارج المطالبات', 'Preventive care, ambulance and family planning open no claim'), src: l('مادة 2 إصدار، قانون 2/2018', 'Article 2 of issue, Law 2/2018') },
  { name: l('مكاتب الصحة ومنافذ الوقائي لا تنتقل', 'Health offices and preventive outlets do not move'), src: l('مادة 16', 'Article 16') },
  { name: l('مدة قرار نفقة الدولة 180 يومًا', 'A state-funded decision lasts 180 days'), src: l('مقترح', 'Proposed') },
]
