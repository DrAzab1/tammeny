import { ALLERGY_TYPES, DONE_ON_FILE, ITEMS, blank, type Chart, type Entry, type EntryKind, type Med, type Order, type Site } from '../../hospital'
import { l, type L } from '../../rules'

// Invented charts.
export function seedCharts(now: number): Record<string, Chart> {
  const ago = (d: number) => now - d * 86_400_000
  const e = (d: number, site: Site, dept: string, kind: EntryKind, ar: string, en: string, p: Partial<Entry> = {}): Entry => ({ ts: ago(d), site, dept, kind, text: l(ar, en), ...p })
  const m = (id: string, d: number, site: Site, stopped?: number, dose?: L): Med => ({ id, name: ITEMS[id].name, dose: dose ?? ITEMS[id].dose!, from: ago(d), site, stopped: stopped === undefined ? undefined : ago(stopped) })
  const aml = (d: number): Med => ({ id: 'amlodipine', name: l('أملوديبين', 'Amlodipine'), dose: l('5 مجم يوميًا', '5 mg daily'), from: ago(d), site: 'unit' })
  const o = (item: string, d: number, from = 'unit', res: L = DONE_ON_FILE): Order => ({ id: `h${item}${d}`, item, from, ts: ago(d), status: 'done', checks: [], result: res })
  const HTN = l('ضغط مرتفع', 'Hypertension'), DM = l('سكري من النوع الثاني', 'Type 2 diabetes')
  return {
    p1: { ...blank, blood: 'A+', creatinine: 1.7, tags: ['htn'], orders: [o('kidney', 30, 'unit', l('كرياتينين 1.7', 'Creatinine 1.7')), o('bpvisit', 12), o('bloodtype', 2900, 'er', l('A+', 'A+'))], problems: [HTN, l('قصور بسيط في الكلى', 'Mild kidney impairment')], family: [l('الأب: جلطة قلب في سن 58', 'Father: heart attack at 58')],
      allergies: [{ id: 'penicillin', type: 'drug', name: l('البنسلين', 'Penicillin'), reaction: l('طفح وضيق نفس', 'Rash, short of breath') }, { id: 'egg', type: 'food', name: l('البيض', 'Egg'), reaction: l('طفح بسيط', 'Mild rash') }],
      meds: [m('losartan', 420, 'unit'), m('aspirin', 900, 'clinic', 300)], delegates: [l('ابنه كريم', 'His son Karim')],
      entries: [e(7200, 'old', 'records', 'op', 'استئصال الزائدة الدودية', 'Appendix removed', { old: true }), e(2900, 'hosp', 'or', 'op', 'استئصال المرارة', 'Gallbladder removed'), e(700, 'clinic', 'clinic', 'note', 'طفح بعد أموكسيسيللين، وسُجّلت الحساسية', 'Rash after amoxicillin. Allergy recorded'), e(200, 'hosp', 'psych', 'visit', 'جلسة متابعة', 'Follow-up session', { secret: true }),
        e(95, 'clinic', 'clinic', 'img', 'أشعة صدر: سليمة', 'Chest X-ray: clear'), e(30, 'unit', 'unit', 'lab', 'كرياتينين 1.7', 'Creatinine 1.7'), e(12, 'home', 'unit', 'visit', 'ضغط في المنزل 160/98', 'Home BP 160/98')] },
    p2: { ...blank, blood: 'B+', at: 'unit', female: true, tags: ['dm', 'htn'], problems: [DM, HTN], allergies: [{ id: 'contrast', type: 'contrast', name: ALLERGY_TYPES.contrast, reaction: l('هبوط في الضغط', 'Drop in blood pressure') }], meds: [m('metformin', 800, 'unit')], orders: [o('hba1c', 3, 'unit', l('8.1%', '8.1%')), o('eyes', 40, 'clinic', l('بداية تأثر من السكر', 'Early diabetic changes')), o('flu', 365), o('bpvisit', 22), o('kidney', 350)],
      entries: [e(365, 'unit', 'unit', 'vacc', 'تطعيم الأنفلونزا', 'Flu vaccine'), e(40, 'clinic', 'clinic', 'visit', 'كشف عيون: بداية تأثر من السكر', 'Eye check: early diabetic changes'), e(3, 'unit', 'lab', 'lab', 'سكر تراكمي: 8.1%', 'HbA1c: 8.1%')] },
    p3: { ...blank, blood: 'O-', at: 'obgyn', female: true, tags: ['preg'], orders: [o('anc', 16), o('fetal', 60, 'obgyn'), o('tetanus', 20), o('bloodtype', 200, 'obgyn', l('O-', 'O-'))], problems: [l('حامل أسبوع 32', 'Pregnant, week 32'), l('ضغط الحمل', 'High BP in pregnancy')], allergies: [{ id: 'latex', type: 'latex', name: ALLERGY_TYPES.latex, reaction: l('حكة وتورم', 'Itching and swelling') }], meds: [{ id: 'methyldopa', name: l('ميثيل دوبا', 'Methyldopa'), dose: l('250 مجم', '250 mg'), from: ago(30), site: 'hosp' }],
      entries: [e(1470, 'hosp', 'obgyn', 'visit', 'ولادة طبيعية لطفلها الأول', 'Normal birth of her first child'), e(190, 'unit', 'unit', 'visit', 'بداية متابعة الحمل', 'Antenatal care began'), e(60, 'hosp', 'obgyn', 'img', 'موجات صوتية: الجنين طبيعي', 'Ultrasound: baby is well'), e(20, 'unit', 'unit', 'vacc', 'تطعيم التيتانوس', 'Tetanus vaccine')] },
    p4: { ...blank, blood: 'AB+', tags: ['htn'], orders: [o('bpvisit', 5), o('kidney', 120)], problems: [HTN, l('خشونة ركبة', 'Knee osteoarthritis')], meds: [aml(500)], entries: [e(50, 'clinic', 'clinic', 'img', 'أشعة ركبة: خشونة متوسطة', 'Knee X-ray: moderate arthritis'), e(21, 'hosp', 'physio', 'visit', 'بداية برنامج تمارين الركبة', 'Knee exercise programme started')] },
    p5: { ...blank, blood: 'A-', at: 'clinic', female: true, tags: ['dm'], orders: [o('hba1c', 130)], problems: [DM], allergies: [{ id: 'bee', type: 'env', name: l('لسع النحل', 'Bee stings'), reaction: l('تورم شديد', 'Severe swelling') }], meds: [m('metformin', 600, 'unit')], entries: [e(90, 'hosp', 'diet', 'visit', 'خطة تغذية لمريض سكر', 'Diabetic meal plan')] },
    f1: { ...blank, blood: 'O+', tags: ['htn'], orders: [o('bpvisit', 33)], problems: [HTN], meds: [aml(700)], delegates: [l('ابنته هالة', 'His daughter Hala')], entries: [e(33, 'unit', 'unit', 'visit', 'زيارة متابعة', 'Follow-up visit')] },
    g1: { ...blank, blood: 'B+', tags: ['premarital'], orders: [o('bloodtype', 1500, 'unit', l('B+', 'B+')), o('cbc', 40), o('hcv', 40), o('hbv', 40), o('thalassemia', 900)], entries: [e(40, 'unit', 'unit', 'visit', 'كشف عمل', 'Work check')] },
    f2: { ...blank, blood: 'O+', female: true, tags: ['dm'], problems: [DM], meds: [m('metformin', 900, 'unit')], entries: [e(33, 'unit', 'lab', 'lab', 'سكر تراكمي: 6.9%', 'HbA1c: 6.9%')] },
  }
}
