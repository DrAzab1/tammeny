import type { Prac, PracticeState, Rota } from '../../practice'
import { l } from '../../rules'

// Invented practitioners. Numbers are made up, and every place is a sample facility.
const DAY = 86_400_000, Y = 365 * DAY
export function seedPractice(now: number): PracticeState {
  const day0 = new Date(now).setHours(0, 0, 0, 0) + DAY, S = { doc: l('طب الأسرة', 'Family medicine'), surg: l('جراحة عامة', 'General surgery'), obg: l('نساء وتوليد', 'Obstetrics and gynaecology'), er: l('طوارئ', 'Emergency medicine'), nur: l('تمريض', 'Nursing'), ph: l('صيدلة', 'Pharmacy'), cph: l('صيدلة إكلينيكية', 'Clinical pharmacy'), dent: l('أسنان', 'Dentistry'), lab: l('تحاليل', 'Laboratory'), rad: l('أشعة', 'Radiography'), anaes: l('تخدير', 'Anaesthesia') }
  const p = (id: string, ar: string, en: string, job: Prac['job'], spec: Prac['spec'], works: string[], years: number, left: number, x: Partial<Prac> = {}): Prac => {
    const reg = now + left * DAY - Math.ceil((years * Y + left * DAY) / (5 * Y)) * 5 * Y
    return { id, name: l(ar, en), job, spec, works, accts: [], reg, roll: reg, first: reg, until: now + left * DAY, exam: reg, fund: now + 200 * DAY, stops: [], cpd: [{ act: 'old1', n: 120, ts: now - 500 * DAY }, { act: 'old2', n: 140, ts: now - 200 * DAY }], ...x }
  }
  const pracs: Prac[] = [
    p('MP-10021', 'د. شادي عطية', 'Dr. Shady Attia', 'doctor', S.surg, ['mal', 'ax1', 'pv1'], 11, 900),
    p('MP-10022', 'د. مروة الجندي', 'Dr. Marwa El-Gendy', 'doctor', S.surg, ['mal', 'ax1', 'pv3'], 14, 700),
    p('MP-10023', 'د. طارق نصار', 'Dr. Tarek Nassar', 'doctor', S.anaes, ['pv8', 'dei'], 9, -40),
    p('MP-10024', 'د. نجلاء رمزي', 'Dr. Naglaa Ramzy', 'doctor', S.anaes, ['mal', 'dei'], 3, 150, { cpd: [{ act: 'cpr26', n: 20, ts: now - 90 * DAY }, { act: 'old1', n: 90, ts: now - 400 * DAY }] }),
    p('MP-10025', 'د. يوسف حلمي', 'Dr. Youssef Helmy', 'doctor', S.doc, ['tun'], 0, 0, { reg: undefined, roll: undefined, first: undefined, until: undefined, exam: undefined, foreign: true, cpd: [] }),
    p('MP-10026', 'رشا مجدي', 'Rasha Magdy', 'nurse', S.nur, ['mal'], 6, 800, { roll: now - 5 * Y + 760 * DAY }),
    p('pr1', 'د. عصام البنا', 'Dr. Essam El-Banna', 'doctor', S.surg, ['pv1'], 20, 1000, { accts: ['pvmgr@p:pv1'] }),
    p('pr2', 'د. رانيا صادق', 'Dr. Rania Sadek', 'doctor', S.surg, ['pv3'], 16, 600, { accts: ['pvmgr@p:pv3'] }),
    p('pr3', 'د. وليد حنا', 'Dr. Walid Hanna', 'pharm', S.ph, ['pv6'], 12, 400, { accts: ['pvmgr@p:pv6'] }),
    p('pr4', 'د. سهير لطفي', 'Dr. Soheir Lotfy', 'doctor', S.doc, ['pv7'], 18, 300, { accts: ['pvmgr@p:pv7'] }),
    ...([['famdoc@f:tun', 'doctor', S.doc, 820], ['famdoc@f:del', 'doctor', S.doc, 500, 'W-06'], ['ward@f:mal/obgyn', 'doctor', S.obg, 1100], ['consult@f:mal', 'doctor', S.surg, 640], ['doctor@f:mal/er', 'doctor', S.er, 1300], ['dentist@f:tun', 'doctor', S.dent, 900], ['unurse@f:tun', 'nurse', S.nur, 730], ['nurse@f:mal/obgyn', 'nurse', S.nur, 41, 'W-02'], ['charge@f:mal/obgyn', 'nurse', S.nur, 950, 'W-03'], ['pharm@f:mal', 'pharm', S.ph, 12, 'W-05'], ['cpharm@f:mal', 'pharm', S.cph, 1000], ['hpharm@f:mal', 'pharm', S.ph, 1200], ['chemist@f:mal', 'tech', S.lab, 860, 'W-11'], ['radtech@f:min', 'tech', S.rad, 760, 'W-07'], ['charge@f:pss', 'nurse', S.nur, -9, 'W-10']] as [string, Prac['job'], Prac['spec'], number, string?][])
      .map(([a, job, spec, left, emp], i) => p(`MP-2${String(i + 101)}`, '', '', job, spec, [a.split('f:')[1].split('/')[0]], 7, left, { accts: [a], ...(emp ? { emp } : {}) })),
  ]
  const rota: Rota[] = ([['MP-10021', 'mal', 0], ['MP-10021', 'ax1', 2], ['MP-10021', 'pv1', 4], ['MP-10022', 'mal', 1], ['MP-10022', 'ax1', 3], ['MP-10023', 'dei', 1], ['MP-10024', 'dei', 2], ['MP-10024', 'mal', 3], ['MP-10026', 'mal', 1]] as [string, string, number][]).map(([prac, place, d], i) => ({ id: `r${i + 1}`, prac, place, day: day0 + d * DAY }))
  return { pracs, rota, pracPass: [], pracAt: null }
}
