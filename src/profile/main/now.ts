import { l, type L } from '../../rules'

// Limits of the top board. Proposed values.
export const LEAST = 5, MONTH = 30, YEAR_DAYS = 365
export const NOW_RULES: { name: L }[] = [
  { name: l('أقل من شهر: دون صرف 30 يومًا أو دون 5 عبوات', 'Under a month: below 30 days of dispensing or 5 packs') },
  { name: l('المطلوب اعتمادها: المسجلة أو المتعاقدة أو المعتمدة سابقًا', 'Accreditation required: registered, contracted or once accredited facilities') },
]
