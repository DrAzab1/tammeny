import { opens } from './access'
import type { Cap } from './accounts'
import { l, type L } from './rules'
import type { Screen } from './state'

// Pages that say one thing are one page with tabs. Each tab keeps its old address, so shared links and stories still open it.
export const GROUPS: [Screen, L][][] = [
  [['hospital', l('الملف والأقسام', 'Record and departments')], ['file', l('الملخص للقراءة', 'Summary, read only')]],
  [['cover', l('التغطية والمطالبات', 'Cover and claims')], ['claims', l('مطالبات الزيارات', 'Home visit claims')]],
  [['now', l('الآن', 'Now')], ['dash', l('الأجهزة والعاملون والأداء', 'Devices, staff, performance')], ['ministry', l('أولويات التدخل', 'Where to act')]],
  [['about', l('عن المنصة', 'About')], ['built', l('كيف بُنيت', 'How it is built')], ['questions', l('أسئلة المسئولين', 'Officials’ questions')], ['overview', l('أرقام التجربة', 'Demo figures')]],
  [['reports', l('اسأل والتقارير', 'Ask and reports')], ['kpis', l('زمن الخدمة والدليل', 'Service times and evidence')], ['views', l('أرقام كل طرف', 'Each party’s figures')], ['brief', l('الموجز', 'Brief')], ['published', l('ما ننشره للناس', 'What we publish')]],
  [['audit', l('الخطة والبلاغات', 'Plan and reports')], ['checks', l('الفحوص المستمرة', 'Standing checks')]],
  [['rollout', l('الخطة', 'Plan')], ['pilot', l('التجربة الأولى', 'First pilot')], ['connect', l('الأنظمة المتصلة', 'Connected systems')], ['before', l('قبل وبعد', 'Before and after')]],
]
/** Old addresses that open the page which took their place. */
export const SAME_PAGE: Partial<Record<Screen, Screen>> = { 'svc-hospital': 'hospital', 'svc-rx': 'rx', 'svc-claims': 'cover', 'svc-supply': 'stock', 'svc-map': 'healthmap' }
/** The pages that no longer stand alone. */
export const MERGED: Screen[] = [...GROUPS.flatMap((g) => g.slice(1).map(([x]) => x)), ...(Object.keys(SAME_PAGE) as Screen[])]
/** The tabs this person may open, when there is more than one. */
export function tabsOf(c: Cap | null, at: Screen): [Screen, L][] { const xs = (GROUPS.find((g) => g.some(([x]) => x === at)) ?? []).filter(([x]) => opens(c, x)); return xs.length > 1 ? xs : [] }
