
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

export const RULES = {
  maxTries: 3,
  measureWindowSec: 120,
  repeatAfterSec: 300,
  geofenceKm: 2,
  patternCount: 7, // this many readings by one visitor...
  patternMinutes: 12, // ...inside this window is suspicious
  letterDays: { normal: 7, urgent: 2 },
}
