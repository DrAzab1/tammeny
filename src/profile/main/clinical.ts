
// Clinical and safety limits.
// PROVISIONAL: must be confirmed by a clinician before any real use.
export const CLINICAL = {
  bp: { redSys: 180, redDia: 110, yellowSys: 140, yellowDia: 90, lowSys: 90, redLowSys: 80 },
  // Pregnancy: severe from 160/110, and anything from 140/90 is looked at the same day.
  bpPregnant: { redSys: 160, redDia: 110, yellowSys: 140, yellowDia: 90, lowSys: 90, redLowSys: 80 },
  glucose: { red: 300, yellow: 140, low: 70, veryLow: 54 },
  oxygen: { red: 90, yellow: 95 },
}

// PROVISIONAL: a rule of thumb for the demo, to be confirmed by a clinical pharmacist.
// When the dose of an ARB or an ACE inhibitor goes up, potassium and creatinine are checked within 1 to 2 weeks.
export const FOLLOW_UP = {
  drug: /(sartan|pril)$/i, // on the English generic name: losartan, valsartan, enalapril, ramipril...
  item: 'kidney', // creatinine and potassium
  fromDays: 7, toDays: 14,
}

/** Opening a record in an emergency: how long it lasts, and how soon it must be reviewed. */
export const EMERGENCY = { hours: 4, reviewHours: 48 }

/** PROVISIONAL: days a blood test stays good before a chemotherapy cycle. A medical committee must approve it. */
export const WORK_LIMITS = { chemoLab: 3 }
export const RULES = {
  maxTries: 3,
  measureWindowSec: 120,
  repeatAfterSec: 300,
  geofenceKm: 2,
  patternCount: 7, // this many readings by one visitor...
  patternMinutes: 12, // ...inside this window is suspicious
  letterDays: { normal: 7, urgent: 2 },
}

/** Critical values, by age group, beside the early warning score and independent of it: at or below the first number, at or above the second.
 *  Children and newborns have no row: any sign outside their limits calls the doctor. PROVISIONAL. */
type Edge = [number | null, number | null]
const EVERY: Record<string, Edge> = { rr: [8, 25], ox: [91, null], hr: [40, 131], temp: [35, null] }
export const CRITICAL: Record<string, Record<string, Edge>> = {
  adult: { ...EVERY, sys: [CLINICAL.bp.lowSys, CLINICAL.bp.redSys], dia: [null, CLINICAL.bp.redDia] },
  pregnant: { ...EVERY, sys: [CLINICAL.bpPregnant.lowSys, CLINICAL.bpPregnant.redSys], dia: [null, CLINICAL.bpPregnant.redDia] },
}
/** Minutes. `settle` is in milliseconds: a number still being typed is not judged before it. */
export const CRITICAL_TIME = { settle: 900, confirm: 5, ack: 15 }

/** Medicine doses, in minutes: first reminder, when a dose counts as late, how early it may be given, and the first dose of a new medicine. */
export const DOSE_TIME = { before: 30, late: 60, early: 60, first: 20 }

/** Review by the clinical pharmacist. `wards` need it for every medicine; elsewhere only high-risk medicines and those with a warning. */
export const REVIEW = { wards: ['ward', 'icu', 'obgyn', 'nicu', 'or', 'cardio', 'onco', 'dialysis', 'psych'], hours: 2, afterHours: 4 }

/** Hours to answer a consultation, by urgency. */
export const CONSULT_HOURS = { now: 1, today: 12, two: 48 }
/** PROVISIONAL: the usual adult range of the body mass index. It only suggests a visit. A medical committee must approve it. */
export const BMI = { low: 18.5, high: 25 }
