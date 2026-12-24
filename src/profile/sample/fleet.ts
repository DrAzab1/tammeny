import { DAY } from '../../kit'
import { l, type L } from '../../rules'
import type { Fault } from '../../dash'

// Invented equipment, faults and dates, in sample places only.
export const GROUPS: Record<string, L> = {
  icu: l('الرعاية المركزة والحضّانات', 'Intensive care and incubators'), er: l('الطوارئ', 'Emergency'), kidney: l('الغسيل الكلوي', 'Dialysis'), or: l('العمليات وبنك الدم', 'Operations and blood bank'),
  opd: l('العيادات الخارجية', 'Outpatient clinics'), img: l('الأشعة التشخيصية', 'Imaging'), dent: l('الأسنان والعلاج الطبيعي', 'Dentistry and physiotherapy'),
}
export const DEVICES: Record<string, { group: string; name: L; code: string }> = {
  vent: { group: 'icu', code: 'VEN', name: l('أجهزة تنفس صناعي', 'Ventilators') }, mon: { group: 'icu', code: 'MON', name: l('أجهزة مراقبة العلامات', 'Patient monitors') }, incu: { group: 'icu', code: 'INC', name: l('حضّانات', 'Incubators') },
  defib: { group: 'er', code: 'DEF', name: l('أجهزة صدمات القلب', 'Defibrillators') }, ecg: { group: 'er', code: 'ECG', name: l('أجهزة رسم القلب', 'ECG machines') },
  dial: { group: 'kidney', code: 'DIA', name: l('ماكينات غسيل كلوي', 'Dialysis machines') },
  anae: { group: 'or', code: 'ANA', name: l('أجهزة تخدير', 'Anaesthesia machines') }, blood: { group: 'or', code: 'BLD', name: l('ثلاجات حفظ الدم', 'Blood fridges') },
  sono: { group: 'opd', code: 'SON', name: l('أجهزة موجات صوتية', 'Ultrasound machines') }, bpm: { group: 'opd', code: 'BPM', name: l('أجهزة قياس ضغط', 'Blood pressure monitors') },
  xray: { group: 'img', code: 'XRY', name: l('أجهزة أشعة عادية', 'X-ray machines') }, ct: { group: 'img', code: 'CTS', name: l('أجهزة أشعة مقطعية', 'CT scanners') },
  chair: { group: 'dent', code: 'DEN', name: l('وحدات أسنان', 'Dental units') }, phys: { group: 'dent', code: 'PHY', name: l('أجهزة علاج طبيعي', 'Physiotherapy devices') },
}
const K = Object.keys(DEVICES), q = (...n: number[]) => Object.fromEntries(K.map((k, i) => [k, n[i]]).filter(([, n]) => n)) as Record<string, number>
/** How many of each device every facility holds. */
export const FLEET: Record<string, Record<string, number>> = {
  //        vent mon incu defib ecg dial anae blood sono bpm xray ct chair phys
  mal: q(8, 24, 6, 4, 6, 16, 5, 3, 5, 18, 3, 1, 3, 4), min: q(12, 36, 10, 6, 8, 22, 8, 4, 7, 24, 4, 2, 4, 6), dei: q(4, 12, 3, 2, 3, 8, 2, 2, 2, 10, 2, 0, 2, 2),
  pss: q(10, 28, 8, 5, 7, 18, 6, 3, 6, 20, 3, 1, 4, 5), a: q(9, 26, 7, 4, 6, 14, 6, 3, 5, 16, 3, 2, 3, 4), b: q(5, 14, 0, 3, 4, 10, 3, 2, 3, 12, 2, 1, 2, 2),
  tun: q(0, 0, 0, 1, 1, 0, 0, 0, 1, 6, 0, 0, 1, 0), ash: q(0, 0, 0, 1, 1, 0, 0, 0, 1, 5, 0, 0, 1, 0), del: q(0, 0, 0, 1, 1, 0, 0, 0, 1, 5, 0, 0, 1, 0), psu: q(0, 0, 0, 1, 1, 0, 0, 0, 1, 6, 0, 0, 1, 0), c: q(0, 0, 0, 1, 2, 0, 0, 0, 2, 8, 1, 0, 2, 1), ax2: q(0, 4, 0, 1, 2, 0, 0, 0, 0, 8, 0, 0, 0, 0),
}
/** Days since each facility last reported. One has not reported at all. */
const SENT: Record<string, number> = { mal: 1, min: 1, dei: 2, pss: 1, a: 3, b: 6, tun: 1, ash: 2, del: 4, psu: 1, c: 2, ax2: 5 }
export const seedReports = (now: number): Record<string, number> => Object.fromEntries(Object.entries(SENT).map(([k, d]) => [k, now - d * DAY]))
export const WHY: Record<string, L> = { part: l('تنتظر قطعة غيار', 'Waiting for a spare part'), power: l('عطل كهربائي', 'Electrical fault'), cal: l('تحتاج إلى معايرة', 'Needs calibration'), water: l('عطل في وحدة المياه', 'Water unit fault') }
/** place kind numbers | days off, asked, due (0 = no request) | days since it came back | cause. A negative due date is still ahead. */
const F = `dei dial 1,2,3 38,36,15 0 water|dei dial 5 21,20,-4 0 part|mal dial 4,9 12,11,-8 0 part|min dial 3 50,49,30 0 part|min dial 7,8 70,68,55 41 water|pss dial 2 9,8,-6 0 power|a dial 6 44,40,28 20 part
mal vent 2 25,24,6 0 part|min vent 5 8,7,-9 0 cal|a vent 1,4 16,15,-3 0 part|mal mon 3,8,11 33,30,-2 0 power|min mon 2,15 14,12,-7 0 cal|pss mon 6,7,9,20 60,58,40 34 power|b mon 1,5 19,0,0 0 power|dei mon 4 47,45,25 0 part|dei incu 2 11,10,-5 0 cal|min incu 1 62,60,45 38 part
a defib 2 13,12,-4 0 part|del ecg 1 27,26,9 0 part|mal ecg 4 6,5,-10 0 cal|mal anae 3 18,17,-1 0 part|pss anae 1 55,53,35 33 part|b blood 2 5,4,-6 0 power|ash sono 1 31,29,10 0 part|min sono 4 9,0,0 0 cal
mal bpm 2,5,7 40,38,20 16 cal|tun bpm 4 10,9,-5 0 cal|c bpm 3 34,33,12 0 cal|psu bpm 1,2 15,14,-2 0 cal|dei xray 1 23,22,4 0 part|min ct 2 17,16,-3 0 part|a ct 1 48,46,30 27 power|mal chair 1 20,19,-1 0 part|del chair 1 42,40,22 0 power|pss phys 3 26,0,0 0 power`
export const seedFaults = (now: number): Fault[] => F.split(/[|\n]/).flatMap((x) => { const [place, kind, ns, days, back, why] = x.trim().split(' '), [off, asked, due] = days.split(',').map(Number); return ns.split(',').map((n): Fault => ({ id: `ft-${place}-${kind}-${n}`, place, kind, n: +n, off: now - off * DAY, why, ...(asked ? { asked: now - asked * DAY, due: now - due * DAY } : {}), ...(+back ? { back: now - +back * DAY } : {}) })) })
