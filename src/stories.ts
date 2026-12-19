import { l, type L } from './rules'
import type { Action, Sim } from './state'

export interface Step { cap: L; run: Action[] }
export interface Story { id: string; title: L; sub: L; steps: Step[] }

const start = (sim: Partial<Sim>): Action[] => [
  { t: 'sim', patch: { face: 'match', gps: 'in', device: 'ok', online: true, ...sim } }, { t: 'loginPw', ok: true }, { t: 'loginFace', ok: true },
]
const LOGIN = l('الرائدة سعاد دخلت بكلمة السر ووشها. الأخطر ظاهر الأول.', 'Soad signs in with her password and face. The most urgent patient is first.')
const VERIFY = l('قبل أي قياس: الحاج محمد يرمش مرتين. لا رمش، لا قراءة موثّقة.', 'Before measuring, Hajj Mohamed blinks twice. No blink, no verified reading.')
const END: Step = { cap: l('اللي شفتوه ده خدمة واحدة. تخيّلوا الباقي.', 'What you just saw is one service. Imagine the rest.'), run: [{ t: 'nav', to: 'finale' }] }

export const STORIES: Story[] = [
  {
    id: 'rescue', title: l('الإنقاذ', 'The rescue'), sub: l('قراءة من بيت في المنيا توصل لحد الوزارة', 'One reading travels from a home in Minya to the Ministry'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('القراءة جاية من الجهاز مباشرة: 186/112. أحمر.', 'The reading comes straight from the device: 186/112. Red.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }] },
      { cap: l('قراءة واحدة لا تكفي. بعد 5 دقايق الإعادة لسه حمراء.', 'One reading is not enough. After five minutes it is still red.'), run: [{ t: 'repeat' }, { t: 'noSymptoms' }, { t: 'meds', v: 'yes' }, { t: 'callDoctor' }] },
      { cap: l('التنبيه وصل للدكتورة منى في أول القائمة، ومعاه الملف كله.', "The alert reaches the top of Dr. Mona's queue, with the whole file."), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      { cap: l('اتصلت بيه، وعدّلت الجرعة، وقفلت التنبيه بإجراء مسجل.', 'She calls, raises the dose and closes the alert with a recorded action.'), run: [{ t: 'docContact', aid: 'al-@', how: 'video' }, { t: 'docDose', aid: 'al-@', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg') }, { t: 'docClose', aid: 'al-@' }] },
      { cap: l('الحاج محمد وصله الكلام برسالة بسيطة، من غير إنترنت.', 'Hajj Mohamed gets it in a simple SMS, no internet needed.'), run: [{ t: 'nav', to: 'sms' }, { t: 'reply', pid: 'p1' }] },
      { cap: l('الصيدلية شايفة الجرعة الجديدة وبتجهزها لخط الرائدة.', 'The pharmacy sees the new dose and packs it for the visitor.'), run: [{ t: 'nav', to: 'unit' }] },
      { cap: l('أربع أختام سليمة: الوش والمكان والوقت والجهاز. التأمين يدفع تلقائياً.', 'Four good stamps: face, place, time and device. Insurance pays automatically.'), run: [{ t: 'nav', to: 'claims' }] },
      { cap: l('والوزارة شايفة الصورة كلها، وعارفة تتدخل فين.', 'And the Ministry sees the whole picture, and where to act next.'), run: [{ t: 'nav', to: 'ministry' }] },
      END,
    ],
  },
  {
    id: 'fraud', title: l('محاولة التلاعب', 'The fraud attempt'), sub: l('9 قراءات في 12 دقيقة. النظام يكشفها', '9 readings in 12 minutes. The system catches it'),
    steps: [
      { cap: l('رائدة سجلت 9 قراءات في 12 دقيقة، سبعة منهم 120/80 بالظبط، واتنين بره القرية.', 'A visitor files 9 readings in 12 minutes: seven are exactly 120/80 and two are outside the village.'), run: [{ t: 'fraudBatch' }, { t: 'nav', to: 'claims' }] },
      { cap: l('المراجع حاول يدفع. النظام رفض: لا تحقق، لا دفع.', 'The reviewer tries to pay. The system refuses: no verification, no payment.'), run: [{ t: 'tryPay', id: 'C-104238' }] },
      { cap: l('مراجع هيئة التأمين الصحي الشامل فتح الفحص، والأدلة جاهزة قدامه.', 'The reviewer at the Universal Health Insurance Authority opens a full review, with the evidence ready.'), run: [{ t: 'examine', id: 'C-104238' }] },
      { cap: l('المطالبة اترفضت. ولأن فيها شبهة تلفيق، راح بلاغ للمراجعة الداخلية.', 'The claim is refused. Because fabrication is suspected, a report goes to Internal Audit.'), run: [{ t: 'examined', id: 'C-104238', outcome: 'suspect' }] },
      { cap: l('المراجعة الداخلية جهة تانية: بتحقق في البلاغ، وبتسحب عينات عشوائية من اللي اتدفع.', 'Internal Audit is a separate body: it looks into the report and draws random samples of what was paid.'), run: [{ t: 'drawSample' }, { t: 'nav', to: 'audit' }] },
      END,
    ],
  },
  {
    id: 'emergency', title: l('الطوارئ', 'The emergency'), sub: l('ألم في الصدر: الإسعاف يتحرك والملف يسبق', 'Chest pain: the ambulance moves and the file gets there first'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('قراءة حمراء، والحاج محمد بيشتكي من ألم في الصدر.', 'A red reading, and Hajj Mohamed reports chest pain.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'symptom', id: 'chest' }] },
      { cap: l('مفيش انتظار: الإسعاف اتطلب بالمكان، والملف سبق للمستشفى.', 'No waiting: the ambulance is called with the location, and the file reaches the hospital first.'), run: [{ t: 'ambulance' }] },
      { cap: l('الدكتورة منى شايفة الحالة والإسعاف في نفس اللحظة.', 'Dr. Mona sees the case and the ambulance at the same moment.'), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      END,
    ],
  },
  {
    id: 'offline', title: l('قرية من غير نت', 'A village with no network'), sub: l('القراءات ما تضيعش', 'No reading is ever lost'),
    steps: [
      { cap: l('مفيش شبكة في تونا الجبل. التطبيق شغال عادي.', 'No signal in Tuna El-Gebel. The app still works.'), run: start({ reading: 'yellow', online: false }) },
      { cap: l('القياس اتاخد واتحفظ على الجهاز بالأختام الأربعة.', 'The reading is taken and kept on the device with its four stamps.'), run: [{ t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'finish' }] },
      { cap: l('الطبيب لسه ما وصلوش حاجة.', 'The doctor has received nothing yet.'), run: [{ t: 'nav', to: 'doctor' }] },
      { cap: l('النت رجع، والقراءة ظهرت عند الطبيب لوحدها.', 'The network returns and the reading appears for the doctor by itself.'), run: [{ t: 'sim', patch: { online: true } }] },
      END,
    ],
  },
  {
    id: 'physio', title: l('رجوع الحركة', 'Moving again'), sub: l('تمارين الركبة في البيت، والطبيب متابع', 'Knee exercises at home, with the doctor following'),
    steps: [
      { cap: l('الحاج عثمان بيعمل تمارين ركبته في البيت، ومداه بيتحسن من جلسة للتانية.', 'Othman does his knee exercises at home, and his range improves from session to session.'), run: [{ t: 'nav', to: 'physio' }] },
      { cap: l('النهارده حس بألم شديد: 8 من 10. الجلسة اتحفظت، والطبيب اتنبّه.', 'Today he felt strong pain: 8 out of 10. The session is saved and the doctor is alerted.'), run: [{ t: 'physioSave', ex: 'knee', side: 'right', reps: 4, best: 139, pain: 8, real: false }, { t: 'nav', to: 'doctor' }] },
      { cap: l('كل حاجة في ملف واحد: الضغط والحركة والدوا، ومين فتح الملف.', 'Everything is in one file: pressure, movement, medicine, and who opened it.'), run: [{ t: 'openFile', pid: 'p4', who: l('د. منى حسن', 'Dr. Mona Hassan') }] },
      END,
    ],
  },
  {
    id: 'letter', title: l('خطاب من غير ورق', 'A letter with no paper'), sub: l('من مؤشر على الشاشة لقرار في دير مواس', 'From an indicator on screen to action in Deir Mawas'),
    steps: [
      { cap: l('الوزارة شايفة 6 قرى في دير مواس ما اتزاروش من 30 يوم.', 'The Ministry sees 6 villages in Deir Mawas with no visit for 30 days.'), run: [{ t: 'nav', to: 'ministry' }] },
      { cap: l('ضغطة واحدة: التوصية بقت خطاب رسمي برقم ومهلة، ونسخة للمديرية.', 'One tap: the recommendation is now an official letter with a number, a deadline and a copy to the directorate.'), run: [{ t: 'rec', id: 'visitors' }, { t: 'seat', org: 'deirmawas', rank: 'manager' }, { t: 'nav', to: 'letters' }] },
      { cap: l('الإدارة استلمت، ومدير الإدارة كلّف موظف بالرد.', 'The district receives it and the manager assigns it to staff.'), run: [{ t: 'letterOp', id: '@', op: 'receive' }, { t: 'letterOp', id: '@', op: 'assign' }] },
      { cap: l('لو المهلة فاتت، الخطاب يتصعّد للمديرية لوحده.', 'If the deadline passes, the letter climbs to the directorate by itself.'), run: [{ t: 'letterLate', id: '@' }] },
      { cap: l('الرد وصل، والقطاع قفل الموضوع. كل خطوة متسجلة بالاسم والوقت.', 'The answer arrives and the sector closes it. Every step is recorded with who and when.'), run: [{ t: 'letterOp', id: '@', op: 'reply', text: 'تم تكليف 4 رائدات' }, { t: 'seat', org: 'primary', rank: 'manager' }, { t: 'letterOp', id: '@', op: 'close' }] },
      END,
    ],
  },
  {
    id: 'chest', title: l('ملف واحد ينقذ حياة', 'One record saves a life'), sub: l('طوارئ ومعمل وقسطرة على ملف واحد', 'Emergency, lab and cath lab on one record'),
    steps: [
      { cap: l('الحاج محمد وصل الطوارئ. قبل ما يتكلم، حساسيته وأدويته وتاريخه قدام الطبيب.', 'Hajj Mohamed reaches emergency. Before he speaks, his allergies, medicines and history are in front of the doctor.'), run: [{ t: 'hosp', dept: 'er', pid: 'p1' }, { t: 'nav', to: 'hospital' }] },
      { cap: l('الطبيب كتب أموكسيسيللين. المنصة وقفته: المريض عنده حساسية بنسلين.', 'The doctor orders amoxicillin. The platform stops it: the patient is allergic to penicillin.'), run: [{ t: 'order', item: 'amox', why: 'التهاب' }] },
      { cap: l('تحليل القلب اتطلب، والمعمل رجّعه حرج في نفس اللحظة.', 'A heart test is ordered, and the laboratory reports it as critical at once.'), run: [{ t: 'order', item: 'troponin', why: '' }, { t: 'hosp', dept: 'lab', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'critical' }] },
      { cap: l('الطبيب لازم يأكد إنه شافها. النتيجة الحرجة ما بتضيعش.', 'The doctor must confirm seeing it. A critical result never gets lost.'), run: [{ t: 'hosp', dept: 'er', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'ack' }] },
      { cap: l('قسم الحسابات فاتح نفس الملف: شايف بيانات إدارية بس.', 'Billing opens the same record and sees administrative data only.'), run: [{ t: 'hosp', dept: 'finance', tab: 'sum' }] },
      END,
    ],
  },
  {
    id: 'wedding', title: l('شهادة من غير مشاوير', 'A certificate with no trips'), sub: l('كريم داخل على جواز، وملفه فيه نص المطلوب', 'Karim is getting married, and his record already holds most of it'),
    steps: [
      { cap: l('كريم محتاج شهادة المقبلين على الزواج. المنصة لقت 5 فحوصات سارية في ملفه.', 'Karim needs the premarital certificate. The platform finds 5 valid tests already on his record.'), run: [{ t: 'me', pid: 'g1', tab: 'home' }, { t: 'nav', to: 'me' }] },
      { cap: l('طلب الناقص بس بضغطة واحدة. مش هيعيد تحليل ولا يدفع مرتين.', 'He requests only what is missing, in one tap. No repeated test, no second payment.'), run: [{ t: 'docMissing', pid: 'g1', doc: 'marriage' }] },
      { cap: l('الوحدة والمستشفى خلصوا التلات خدمات، وكل خدمة نزلت في ملفه لوحدها.', 'The unit and hospital finish the three services, and each one lands on his record by itself.'), run: [{ t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }] },
      { cap: l('الشهادة طلعت من الملف بكود تحقق. من غير شباك ولا ختم ولا مشوار.', 'The certificate comes out of the record with a verification code. No window, no stamp, no trip.'), run: [{ t: 'docIssue', pid: 'g1', doc: 'marriage' }] },
      END,
    ],
  },
  {
    id: 'placement', title: l('تكليف من غير واسطة', 'Placement without favours'), sub: l('عجز معلن، وقاعدة معلنة، وسبب لكل نتيجة', 'Published need, published rule, a reason for each result'),
    steps: [
      { cap: l('كل منشأة ظاهر فيها العجز والزيادة، محسوبين من حجم الشغل.', 'Every facility shows its shortage or surplus, worked out from workload.'), run: [{ t: 'nav', to: 'staff' }] },
      { cap: l('شئون التكليف شغّلت التوزيع. كل طبيب يعرف راح فين وليه.', 'Assignment affairs runs the placement. Every doctor knows where and why.'), run: [{ t: 'hub', role: 'takleef' }, { t: 'wfRun' }] },
      { cap: l('حاولوا يعتمدوا لنفسهم. المنصة رفضت: اللي وزّع ما يعتمدش.', 'They try to approve it themselves. The platform refuses: whoever placed cannot approve.'), run: [{ t: 'wfApprove' }] },
      { cap: l('رئيس القطاع اعتمد، والنتيجة اتنشرت بأسبابها، والعجز قل.', 'The sector head approves, results are published with reasons, and the shortage falls.'), run: [{ t: 'hub', role: 'profs' }, { t: 'wfApprove' }] },
      END,
    ],
  },
]

/** '@' stands for the latest visitor reading or the latest letter. */
export function resolve(a: Action, s: { readings: { id: string; by: string }[]; letters: { id: string }[] }): Action {
  if ('aid' in a && a.aid === 'al-@') return { ...a, aid: 'al-' + s.readings.filter((r) => r.by === 'V-014').at(-1)?.id }
  if ((a.t === 'letterOp' || a.t === 'letterLate') && a.id === '@') return { ...a, id: s.letters[0].id }
  return a
}
