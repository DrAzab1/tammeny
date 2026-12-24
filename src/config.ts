export { CLINICAL, FOLLOW_UP, EMERGENCY, RULES, CRITICAL, CRITICAL_TIME, DOSE_TIME, REVIEW, CONSULT_HOURS } from './profile/main/clinical'
// Everything the owner may want to change lives here.
export const APP = {
  platform: { ar: 'المنصة الطبية الموحدة', en: 'Unified Medical Platform' },
  service: { ar: 'طمّني', en: 'Tammeny' },
  tagline: { ar: 'متابعة صحتك في بيتك', en: 'Verified home follow-up' },
}

/** The author's name appears on every page, in both languages. */
export const AUTHOR = {
  name: { ar: 'د/ أحمد محمود العزب', en: 'Dr. Ahmed Mahmoud ElAzab' },
  role: { ar: 'متخصص في الحوكمة ومكافحة الفساد', en: 'Governance and anti-corruption specialist' },
  year: 2026,
  // Published at the author's own request. A phone number is given only in reply to an email, so it is never stored here.
  email: 'drahmedelazab1@gmail.com',
}

// Demo-only login, not a real account.
export const DEMO_LOGIN = { user: 'V-014', password: 'demo1234' }
