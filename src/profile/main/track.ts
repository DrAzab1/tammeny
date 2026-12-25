import { l, type L } from '../../rules'

// Tracking of medicines and devices. Periods of the return come from the decision on expired medicines.
export const BACK_DAYS = [15, 15, 15, 30], SHOW_FROM = 3, NEED_GAP = 0.2, NEED_YEARS = 1
export const BACK_WHO: L[] = [l('الصيدلية تسلّم', 'The pharmacy hands over'), l('الموزع يستلم', 'The distributor receives'), l('الموزع يسلّم', 'The distributor hands over'), l('المنتج يستلم', 'The maker receives')]
export const TRACK_RULES: { name: L; src: L }[] = [
  { name: l('المنع يبدأ بعد موعد المستحضر في الجدول', 'Blocking starts after the product’s date in the schedule'), src: l('قرار 612/2026', 'Decision 612/2026') },
  { name: l('مرتجع المنتهي: 15 ثم 15 ثم 15 ثم 30 يومًا', 'Expired returns: 15, 15, 15, then 30 days'), src: l('قرار 715/2026', 'Decision 715/2026') },
  { name: l('الشراء خارج الشراء الموحد بسند ضرورة', 'Buying outside unified procurement needs a necessity document'), src: l('مادة 10', 'Article 10') },
  { name: l('فرق الاحتياج عن الاستهلاك فوق 20% يُشرح', 'Needs over 20% from use are explained'), src: l('مقترح', 'Proposed') },
]
