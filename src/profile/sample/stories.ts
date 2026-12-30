import { resolveFilm } from './films'
import { l, type L } from '../../rules'
import type { Action, Sim, State } from '../../state'
import { deep } from '../words'
import { NEW_STORIES, resolveWork } from './stories2'
import { REPORT_STORIES } from './stories3'

/** `demo` asks the screen to act by itself once the step is shown. */
export interface Step { cap: L; run: Action[]; demo?: 'tamper' }
export interface Story { id: string; title: L; sub: L; steps: Step[] }

const start = (sim: Partial<Sim>): Action[] => [
  { t: 'sim', patch: { face: 'match', gps: 'in', device: 'ok', online: true, ...sim } }, { t: 'loginPw', ok: true }, { t: 'loginFace', ok: true },
]
const LOGIN = l('دخلت الرائدة سعاد. الحالة الأخطر تظهر أولًا.', 'Visitor Soad signs in. The most urgent patient is first.')
const VERIFY = l('يرمش الحاج محمد مرتين، فيتأكد حضوره.', 'Hajj Mohamed blinks twice to confirm he is present.')
const END: Step = { cap: l('انتهت القصة. جرّب الخدمة بنفسك.', 'End of the story. Try the service yourself.'), run: [{ t: 'nav', to: 'finale' }] }

export const STORIES: Story[] = deep([
  ...NEW_STORIES, ...REPORT_STORIES,
  {
    id: 'tourlog', title: l('قراءة وسجل مختوم', 'A reading and a sealed log'), sub: l('من قراءة في المنزل إلى رد الطبيب والوثيقة', 'From a home reading to the doctor and a document'),
    steps: [
      { cap: l('فتحت الرائدة سعاد ملف الحاج محمد قبل زيارته. فيه تشخيصه وحساسيته وأدويته وتحاليله.', 'Visitor Soad opens Hajj Mohamed’s record before the visit. It holds his diagnoses, allergies, medicines and tests.'), run: [...start({ reading: 'red', repeat: 'still' }), { t: 'openFile', pid: 'p1', who: l('الرائدة سعاد محمود', 'Visitor Soad Mahmoud') }] },
      { cap: l('قاست الرائدة الضغط في المنزل: 186/112. بعد 5 دقائق ما زالت حمراء.', 'The visitor measures at home: 186/112. After five minutes it is still red.'), run: [{ t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'repeat' }, { t: 'noSymptoms' }, { t: 'meds', v: 'yes' }] },
      { cap: l('وصل التنبيه إلى الدكتورة منى. فتحت الملف كاملًا.', 'The alert reaches Dr. Mona. She opens the whole record.'), run: [{ t: 'callDoctor' }, { t: 'finish' }, { t: 'openFile', pid: 'p1', who: l('د. منى حسن', 'Dr. Mona Hassan') }, { t: 'nav', to: 'doctor' }] },
      { cap: l('اتصلت به ورفعت الجرعة. طُلب تحليل متابعة تلقائيًا، وفق قاعدة مبدئية.', 'She calls and raises the dose. A follow-up test is ordered, under a provisional rule.'), run: [{ t: 'docContact', aid: 'al-@', how: 'video' }, { t: 'docDose', aid: 'al-@', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg') }, { t: 'docClose', aid: 'al-@' }] },
      { cap: l('طلب بطاقة فصيلة الدم. صدرت من ملفه برمز تحقق.', 'He asks for a blood group card. It is issued with a verification code.'), run: [{ t: 'me', pid: 'p1', tab: 'home' }, { t: 'nav', to: 'me' }, { t: 'docIssue', pid: 'p1', doc: 'bloodcard' }] },
      { cap: l('كل خطوة في السجل المختوم بالاسم والوقت.', 'Every step is in the sealed log with who and when.'), run: [{ t: 'nav', to: 'log' }] },
      { cap: l('يتغيّر الآن سطر قديم. ينكسر الختم ويظهر موضع التغيير.', 'An old row is now changed. The seal breaks and shows where.'), run: [{ t: 'nav', to: 'log' }], demo: 'tamper' },
    ],
  },
  {
    id: 'rescue', title: l('قراءة خطرة من المنزل', 'A dangerous reading at home'), sub: l('قراءة من منزل في قرية تصل حتى {ministry}', 'One reading travels from a village home to {ministry}'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('وصلت القراءة من الجهاز: 186/112، أحمر.', 'The reading comes from the device: 186/112, red.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }] },
      { cap: l('أُعيد القياس بعد 5 دقائق، وما زال أحمر.', 'The reading is repeated after five minutes and is still red.'), run: [{ t: 'repeat' }, { t: 'noSymptoms' }, { t: 'meds', v: 'yes' }, { t: 'callDoctor' }] },
      { cap: l('وصل التنبيه إلى الدكتورة منى، ومعه الملف كاملًا.', 'The alert reaches Dr. Mona with the whole record.'), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      { cap: l('اتصلت به ورفعت الجرعة. طُلب تحليل متابعة، وأُغلق التنبيه.', 'She calls and raises the dose. A follow-up test is ordered and the alert closes.'), run: [{ t: 'docContact', aid: 'al-@', how: 'video' }, { t: 'docDose', aid: 'al-@', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg') }, { t: 'docClose', aid: 'al-@' }] },
      { cap: l('وصلت التعليمات إلى الحاج محمد برسالة قصيرة.', 'Hajj Mohamed receives the instructions by SMS.'), run: [{ t: 'nav', to: 'sms' }, { t: 'reply', pid: 'p1' }] },
      { cap: l('ترى الصيدلية الجرعة الجديدة وتجهّزها لخط سير الرائدة.', 'The pharmacy sees the new dose and packs it for the visitor.'), run: [{ t: 'nav', to: 'unit' }] },
      { cap: l('الأختام الأربعة سليمة، فدُفعت المطالبة تلقائيًا.', 'All four stamps are good, so the claim is paid automatically.'), run: [{ t: 'nav', to: 'claims' }] },
      { cap: l('ترى {ministry} المراكز التي تحتاج إلى تدخل.', '{Ministry} sees which districts need action.'), run: [{ t: 'nav', to: 'ministry' }] },
      END,
    ],
  },
  {
    id: 'fraud', title: l('كشف قراءات مشبوهة', 'Catching suspicious readings'), sub: l('9 قراءات في 12 دقيقة، ثم مراجعة وبلاغ', '9 readings in 12 minutes, then a review and a report'),
    steps: [
      { cap: l('سجّلت رائدة 9 قراءات في 12 دقيقة. سبع منها بالقيمة نفسها، واثنتان خارج القرية.', 'A visitor files 9 readings in 12 minutes. Seven are identical and two are outside the village.'), run: [{ t: 'fraudBatch' }, { t: 'nav', to: 'claims' }] },
      { cap: l('حاول المراجع الدفع، فأُوقف لعدم اكتمال التحقق.', 'The reviewer tries to pay and is stopped: verification is incomplete.'), run: [{ t: 'tryPay', id: 'C-104238' }] },
      { cap: l('فتح مراجع {body.ins} فحصًا تفصيليًا.', 'The Universal Health Insurance reviewer opens a full review.'), run: [{ t: 'examine', id: 'C-104238' }] },
      { cap: l('رُفضت المطالبة، وأُحيل بلاغ إلى المراجعة الداخلية.', 'The claim is refused and a report goes to Internal Audit.'), run: [{ t: 'examined', id: 'C-104238', outcome: 'suspect' }] },
      { cap: l('تحقق المراجعة الداخلية في البلاغ، وتسحب عينات عشوائية.', 'Internal Audit looks into the report and draws random samples.'), run: [{ t: 'drawSample' }, { t: 'nav', to: 'audit' }] },
      END,
    ],
  },
  {
    id: 'emergency', title: l('الطوارئ', 'The emergency'), sub: l('ألم في الصدر: الإسعاف يتحرك والملف يسبقه', 'Chest pain: the ambulance moves and the file gets there first'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('قراءة حمراء، والحاج محمد يشكو من ألم في الصدر.', 'A red reading, and Hajj Mohamed reports chest pain.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'symptom', id: 'chest' }] },
      { cap: l('طُلب الإسعاف مع الموقع. وصل الملف إلى المستشفى قبله.', 'The ambulance is called with the location. The record reaches the hospital first.'), run: [{ t: 'ambulance' }] },
      { cap: l('ترى الدكتورة منى الحالة والإسعاف في اللحظة نفسها.', 'Dr. Mona sees the case and the ambulance at the same moment.'), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      END,
    ],
  },
  {
    id: 'offline', title: l('قرية دون إنترنت', 'A village with no network'), sub: l('تُحفظ القراءة وتُرسل عند عودة الشبكة', 'Readings are saved and sent when the network returns'),
    steps: [
      { cap: l('لا توجد شبكة في قرية النور، والتطبيق يعمل.', 'There is no signal in Al-Nour village, and the app works.'), run: start({ reading: 'yellow', online: false }) },
      { cap: l('حُفظت القراءة على الجهاز بالأختام الأربعة.', 'The reading is kept on the device with its four stamps.'), run: [{ t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'noSymptoms' }, { t: 'finish' }] },
      { cap: l('لم يصل الطبيبَ شيء بعد.', 'The doctor has received nothing yet.'), run: [{ t: 'nav', to: 'doctor' }] },
      { cap: l('عاد الإنترنت، فظهرت القراءة لدى الطبيب تلقائيًا.', 'The network returns and the reading appears for the doctor by itself.'), run: [{ t: 'sim', patch: { online: true } }] },
      END,
    ],
  },
  {
    id: 'physio', title: l('العلاج الطبيعي في المنزل', 'Physiotherapy at home'), sub: l('تمارين الركبة في المنزل، والطبيب يتابع', 'Knee exercises at home, with the doctor following'),
    steps: [
      { cap: l('يؤدي الحاج عثمان تمارين ركبته في المنزل، ومدى حركته يتحسن.', 'Othman does his knee exercises at home, and his range improves.'), run: [{ t: 'nav', to: 'physio' }] },
      { cap: l('شعر اليوم بألم شديد: 8 من 10. حُفظت الجلسة ونُبّه الطبيب.', 'Today he feels strong pain: 8 of 10. The session is saved and the doctor alerted.'), run: [{ t: 'physioSave', pid: 'p4', ex: 'knee', side: 'right', reps: 4, best: 139, pain: 8, real: false }, { t: 'nav', to: 'doctor' }] },
      { cap: l('في ملفه: الضغط والحركة والدواء، ومن فتح الملف.', 'His record shows pressure, movement, medicine, and who opened it.'), run: [{ t: 'openFile', pid: 'p4', who: l('د. منى حسن', 'Dr. Mona Hassan') }] },
      END,
    ],
  },
  {
    id: 'letter', title: l('من مؤشر إلى خطاب', 'From an indicator to a letter'), sub: l('من مؤشر على الشاشة إلى قرار في إدارة صحية', 'From an indicator on screen to action in a health district'),
    steps: [
      { cap: l('ترى {ministry} 6 قرى في إدارة توضيحية لم تُزر منذ 30 يومًا.', '{Ministry} sees 6 sample villages with no visit for 30 days.'), run: [{ t: 'nav', to: 'ministry' }] },
      { cap: l('أصبحت التوصية خطابًا رسميًا برقم ومهلة، ونسخة {directorate.to}.', 'The recommendation becomes an official letter with a number and deadline.'), run: [{ t: 'rec', id: 'visitors' }, { t: 'seat', org: 'disA2', rank: 'manager' }, { t: 'nav', to: 'letters' }] },
      { cap: l('استلمت الإدارة، وكلّف مديرها موظفًا بالرد.', 'The district receives it and the manager assigns it to staff.'), run: [{ t: 'letterOp', id: '@', op: 'receive' }, { t: 'letterOp', id: '@', op: 'assign' }] },
      { cap: l('انقضت المهلة، فصُعّد الخطاب إلى {directorate} تلقائيًا.', 'The deadline passes, so the letter goes up to the {directorate}.'), run: [{ t: 'letterLate', id: '@' }] },
      { cap: l('وصل الرد، وأغلق {sector} الموضوع.', 'The answer arrives and the {sector} closes it.'), run: [{ t: 'letterOp', id: '@', op: 'reply', text: 'تم تكليف 4 رائدات' }, { t: 'seat', org: 'primary', rank: 'manager' }, { t: 'letterOp', id: '@', op: 'close' }] },
      END,
    ],
  },
  {
    id: 'chest', title: l('ألم في الصدر: من الطوارئ إلى المعمل', 'Chest pain: from emergency to the lab'), sub: l('طوارئ ومعمل وقسطرة على ملف واحد', 'Emergency, lab and cath lab on one record'),
    steps: [
      { cap: l('وصل الحاج محمد إلى الطوارئ بألم في الصدر. حساسيته وأدويته وتاريخه أمام الطبيب.', 'Hajj Mohamed reaches emergency with chest pain. His allergies, medicines and history are in front of the doctor.'), run: [{ t: 'arriveHosp', pid: 'p1', to: 'er', why: l('ألم في الصدر', 'chest pain') }, { t: 'hosp', dept: 'er', pid: 'p1' }, { t: 'nav', to: 'hospital' }] },
      { cap: l('كتب الطبيب أموكسيسيللين، فأُوقف: المريض لديه حساسية بنسلين.', 'The doctor orders amoxicillin and is stopped: penicillin allergy.'), run: [{ t: 'order', item: 'amox', why: 'التهاب' }] },
      { cap: l('طُلب تحليل القلب، وأبلغ المعمل نتيجة حرجة.', 'A heart test is ordered, and the laboratory reports a critical result.'), run: [{ t: 'order', item: 'troponin', why: '' }, { t: 'hosp', dept: 'lab', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'critical' }] },
      { cap: l('أكد الطبيب اطلاعه على النتيجة الحرجة.', 'The doctor confirms seeing the critical result.'), run: [{ t: 'hosp', dept: 'er', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'ack' }] },
      { cap: l('فتح قسم الحسابات الملف نفسه، فرأى بيانات إدارية فقط.', 'Billing opens the same record and sees administrative data only.'), run: [{ t: 'hosp', dept: 'finance', tab: 'sum' }] },
      END,
    ],
  },
  {
    id: 'critical', title: l('قيمة حرجة في القسم', 'A critical value on the ward'), sub: l('من قياس التمريض إلى الاستشارة ثم الجرعة', 'From the nurse’s reading to the consultation and the dose'),
    steps: [
      { cap: l('سجّلت الممرضة ضغط الأستاذ محمود: 200/125. كل علاماته الأخرى طبيعية.', 'The nurse records Mr. Mahmoud’s blood pressure: 200/125. His other signs are normal.'), run: [{ t: 'sign', id: 'nurse@f:mal' }, { t: 'nav', to: 'hospital' }, { t: 'emr', pid: 'h2', tab: 'vit', view: 'file' }, { t: 'vitals', v: { sys: 200, dia: 125, hr: 84, rr: 16, ox: 98, temp: 37, pain: 1, awake: true, air: true } }] },
      { cap: l('أكدت القيمة، فأُبلغ الطبيب المعالج في اللحظة نفسها.', 'She confirms the value, and the treating doctor is told at once.'), run: [{ t: 'critSure', id: '@' }] },
      { cap: l('اطّلع الطبيب عليها، وسُجّل اسمه والوقت.', 'The doctor sees it. The name and time are recorded.'), run: [{ t: 'sign', id: 'doctor@f:mal' }, { t: 'nav', to: 'hospital' }, { t: 'emr', pid: 'h2', tab: 'sum', view: 'file' }, { t: 'critSeen', id: '@' }] },
      { cap: l('طلب استشارة قلب، والسؤال مكتوب والرد مطلوب الآن.', 'The doctor asks cardiology a written question, and needs the answer now.'), run: [{ t: 'conNew', kind: 'other', dept: 'cardio', q: 'ضغط 200/125 بعد جراحة. ما العلاج المناسب؟', sum: 'اليوم الأول بعد استئصال المرارة، ولا تاريخ لضغط مرتفع', urg: 'now' }] },
      { cap: l('أجاب استشاري القلب برأي موقّع وتوصيتين.', 'The cardiology consultant answers with a signed opinion and two recommendations.'), run: [{ t: 'sign', id: 'consult@f:mal/cardio' }, { t: 'nav', to: 'hospital' }, { t: 'emr', view: 'cons' }, { t: 'conTake', id: '@' }, { t: 'conAnswer', id: '@', op: 'ارتفاع ضغط بعد الجراحة دون علامات تأثر بالقلب', adv: ['بدء أملوديبين 5 مجم يوميًا', 'إعادة قياس الضغط كل ساعة'], keep: false }] },
      { cap: l('كتب الطبيب الدواء. أمام الصيدلي الإكلينيكي الحساسية والكلى والأدوية الحالية.', 'The doctor prescribes. The clinical pharmacist sees allergies, kidney function and current medicines.'), run: [{ t: 'sign', id: 'doctor@f:mal' }, { t: 'conDid', id: '@', i: 0, ok: true, why: '' }, { t: 'nav', to: 'hospital' }, { t: 'hosp', dept: 'ward', pid: 'h2' }, { t: 'order', item: 'amlodipine', why: 'ضغط مرتفع' }, { t: 'sign', id: 'cpharm@f:mal' }, { t: 'nav', to: 'review' }] },
      { cap: l('وافق الصيدلي الإكلينيكي، فأصبح التجهيز ممكنًا.', 'The clinical pharmacist approves, so it can be prepared.'), run: [{ t: 'rvOp', pid: 'h2', id: '@', op: 'ok', text: '' }] },
      { cap: l('جهّزت الصيدلية الدواء وصرفته، فظهر للممرضة تذكير بالجرعة.', 'The pharmacy prepares and dispenses it, and the nurse gets a reminder.'), run: [{ t: 'sign', id: 'pharm@f:mal' }, { t: 'rxMake', pid: 'h2', id: '@' }, { t: 'rxGive', pid: 'h2', id: '@' }, { t: 'sign', id: 'nurse@f:mal' }, { t: 'nav', to: 'hospital' }, { t: 'emr', pid: 'h2', tab: 'meds', view: 'file' }] },
      { cap: l('أعطت الجرعة، وظهرت العلامة باسمها والوقت.', 'She gives the dose. The check mark shows her name and the time.'), run: [{ t: 'dose', id: '@amlodipine', five: 5, how: 'give' }] },
      END,
    ],
  },
  {
    id: 'wedding', title: l('شهادة المقبلين على الزواج', 'Premarital certificate'), sub: l('الفحوصات السارية من الملف، والناقص بطلب واحد', 'Valid tests from the record, the rest in one request'),
    steps: [
      { cap: l('يحتاج كريم إلى الشهادة، وفي ملفه 5 فحوصات سارية.', 'Karim needs the certificate, and his record holds 5 valid tests.'), run: [{ t: 'me', pid: 'g1', tab: 'home' }, { t: 'nav', to: 'me' }] },
      { cap: l('طلب الفحوصات الناقصة في طلب واحد.', 'He asks for the missing tests in one request.'), run: [{ t: 'docMissing', pid: 'g1', doc: 'marriage' }] },
      { cap: l('أنجزت الوحدة والمستشفى الخدمات الثلاث، وسُجّلت في ملفه.', 'The unit and hospital finish the three services, and his record updates.'), run: [{ t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'txAct', id: '@', op: 'ok', p: {} }] },
      { cap: l('صدرت الشهادة من الملف برمز تحقق.', 'The certificate is issued with a verification code.'), run: [{ t: 'docIssue', pid: 'g1', doc: 'marriage' }] },
      END,
    ],
  },
  {
    id: 'placement', title: l('تكليف بقاعدة معلنة', 'Placement by a published rule'), sub: l('العجز في كل منشأة، وسبب لكل نتيجة', 'Shortage in every facility, a reason for each result'),
    steps: [
      { cap: l('يظهر العجز والزيادة في كل منشأة.', 'Every facility shows its shortage or surplus.'), run: [{ t: 'nav', to: 'staff' }] },
      { cap: l('شغّلت شئون التكليف التوزيع. لكل طبيب مكان وسبب.', 'Assignment affairs runs the placement. Every doctor gets a place and a reason.'), run: [{ t: 'hub', role: 'takleef' }, { t: 'wfRun' }] },
      { cap: l('حاولت شئون التكليف الاعتماد، فأُوقفت: من وزّع لا يعتمد.', 'They try to approve it and are stopped: whoever placed cannot approve.'), run: [{ t: 'wfApprove' }] },
      { cap: l('اعتمد رئيس {sector}، ونُشرت النتيجة بأسبابها، وانخفض العجز.', 'The {sector} head approves. Results are published and the shortage falls.'), run: [{ t: 'hub', role: 'profs' }, { t: 'wfApprove' }] },
      END,
    ],
  },
  {
    id: 'transfer', title: l('نقل تبعية منشأة', 'Transferring a facility'), sub: l('مستشفيات {governorate.a} تنتقل إلى جهة أخرى بخطاباتها', 'A {governorate}’s hospitals change body, with their letters'),
    steps: [
      { cap: l('مثال توضيحي، لا يعبّر عن قرار فعلي. ستنتقل مستشفيات {governorate.a} توضيحية إلى جهة أخرى.', 'An illustrative example, not a real decision. A sample {governorate}’s hospitals will move to another body.'), run: [{ t: 'hub', role: 'master' }, { t: 'hosp', person: 1 }, { t: 'md', tab: 'facs', sel: 'mal' }, { t: 'nav', to: 'master' }] },
      { cap: l('أدخل الموظف الأول النقل مرة واحدة، بتاريخ السريان ورقم القرار.', 'The first employee enters the transfer, with its date and decision number.'), run: [{ t: 'mdDraft', draft: { kind: 'transfer', p: { facs: ['min', 'mal', 'dei'], to: 'smc', at: 0, no: '45/2026 (توضيحي)' } } }] },
      { cap: l('حاول أن يعتمد ما أدخله، فأُوقف: من أدخل لا يعتمد.', 'They try to approve it and are stopped: whoever enters cannot approve.'), run: [{ t: 'mdRule', id: '@', ok: true }] },
      { cap: l('اعتمده زميل آخر، فسرى النقل. يبقى السجل السابق كما هو.', 'A colleague approves and the transfer takes effect. Earlier records stay unchanged.'), run: [{ t: 'hosp', person: 2 }, { t: 'mdRule', id: '@', ok: true }, { t: 'md', tab: 'facs', sel: 'mal' }] },
      { cap: l('خطاب أُغلق قبل النقل: بقي باسم {sector} العلاجي.', 'A letter closed before the transfer keeps the curative {sector}.'), run: [{ t: 'seat', org: 'dirA', rank: 'manager', letter: 'm0' }, { t: 'nav', to: 'letters' }] },
      { cap: l('خطاب مفتوح عن المستشفى نفسه: انتقل إلى الجهة الجديدة.', 'An open letter about the same hospital moves to the new body.'), run: [{ t: 'seat', letter: 'm5' }] },
      { cap: l('صدر الخطاب الجديد إلى الجهة الجديدة مباشرة.', 'The new letter goes straight to the new body.'), run: [{ t: 'seat' }, { t: 'letterNew', to: 'smc', subject: 'خطة تشغيل مستشفى الأمل التوضيحي', body: 'برجاء موافاتنا بخطة التشغيل بعد نقل التبعية.', urgent: false, fac: 'mal' }, { t: 'letterOp', id: '@', op: 'approve' }] },
      END,
    ],
  },
])

STORIES.push(
  {
    id: 'degree', title: l('علاوة المؤهل بعد التحقق', 'Qualification allowance after verification'), sub: l('شهادة تُراجع، ثم تُصرف العلاوة', 'A document is checked, then the allowance goes through'),
    steps: [
      { cap: l('حصلت نهى على دبلوم بعد التخرج، فقدمته من ملفها الوظيفي.', 'Noha earned a postgraduate diploma and submits it from her employee file.'), run: [{ t: 'hr', me: 'W-02', view: 'me', dept: 109 }, { t: 'qualNew', kind: 'diploma', title: 'دبلوم الرعاية المركزة', issuer: 'معهد توضيحي', no: 'D-377' }, { t: 'nav', to: 'hr' }] },
      { cap: l('حاولت الموارد البشرية اعتماد العلاوة، فأُوقفت. المؤهل لم يُتحقق منه.', 'Human resources tries to approve the allowance and is stopped. The qualification is not verified.'), run: [{ t: 'hrAsk', kind: 'allow', qual: '@' }, { t: 'hr', view: 'verify', dept: 110 }, { t: 'hrRule', id: '@', ok: true }] },
      { cap: l('تحققت إدارة أخرى من المؤهل بتأكيد مكتوب من الجهة المانحة.', 'Another department verifies it with a written confirmation from the issuing body.'), run: [{ t: 'hr', view: 'verify', dept: 109 }, { t: 'qualOp', id: '@', op: 'start' }, { t: 'qualOp', id: '@', op: 'ok', text: 'خ-512' }] },
      { cap: l('مرّت العلاوة الآن، وترى نهى النتيجة في ملفها.', 'The allowance now goes through, and Noha sees it in her file.'), run: [{ t: 'hrRule', id: '@', ok: true }, { t: 'hr', me: 'W-02', view: 'me' }] },
      { cap: l('في السجل: من قدّم، ومن تحقق، ومن اعتمد.', 'The log shows who submitted, who verified and who approved.'), run: [{ t: 'nav', to: 'log' }] },
      END,
    ],
  },
  {
    id: 'money', title: l('من البند إلى المريض', 'From the budget line to the patient'), sub: l('شراء دواء ناقص حتى صرفه', 'A missing medicine, from purchase to patient'),
    steps: [
      { cap: l('حضرت فاطمة لصرف علاج السكر، والدواء غير متوفر في الوحدة.', 'Fatma comes for her diabetes medicine. The unit has run out.'), run: [{ t: 'rxGive', pid: 'p2', id: 'rxs4' }, { t: 'nav', to: 'rx' }] },
      { cap: l('طلب الصيدلي شراءه دون بند، فتوقف الطلب.', 'The pharmacist asks to buy it with no budget line. The request stops.'), run: [{ t: 'hub', role: 'emp', tab: 'new', sel: null }, { t: 'txStart', type: 'purchase', p: { title: 'ميتفورمين للوحدة', amount: 8000, vendor: 'المورد ج', qty: 200, fac: 'tun' } }, { t: 'nav', to: 'hub' }] },
      { cap: l('حدّد البند والصنف من خطة الشراء. اعتمده مدير الوحدة.', 'It now names the line and the planned item. The unit manager approves.'), run: [{ t: 'txStart', type: 'purchase', p: { title: 'ميتفورمين للوحدة', amount: 8000, vendor: 'المورد ج', line: 'ln15', buy: 'b1', qty: 200, fac: 'tun' } }, { t: 'hub', role: 'head' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'mo', k: 'line', id: 'ln15' }, { t: 'nav', to: 'money' }] },
      { cap: l('راجعت الموازنة، ووافقت اللجنة، ثم صدر أمر الشراء.', 'Budget checks it, the committee agrees, and the order goes out.'), run: [{ t: 'hub', role: 'budget' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'tech' }, { t: 'txAct', id: '@', op: 'ok', p: { coi: 'none' } }, { t: 'hub', role: 'buy' }, { t: 'txAct', id: '@', op: 'ok', p: {} }] },
      { cap: l('استُلمت 200 عبوة بتشغيلتها وصلاحيتها، ودخلت رصيد الوحدة.', '200 packs arrive with a batch and expiry, into the unit’s stock.'), run: [{ t: 'hub', role: 'store' }, { t: 'txAct', id: '@', op: 'ok', p: { file: { name: 'محضر استلام', hash: 'story-money' }, qty: 200, batch: 'L-501', expiry: Date.now() + 365 * 86_400_000 } }, { t: 'hub', role: 'pay' }, { t: 'txAct', id: '@', op: 'ok', p: { invoice: 'F-7781', invoiceAmount: 8000 } }, { t: 'nav', to: 'stock' }] },
      { cap: l('صُرف الدواء لفاطمة من هذه التشغيلة.', 'Fatma’s medicine is dispensed from this batch.'), run: [{ t: 'rxGive', pid: 'p2', id: 'rxs4' }, { t: 'nav', to: 'rx' }] },
      { cap: l('السلسلة مكتملة، والمؤشر تحرك من تلقاء نفسه.', 'The chain is complete, and the indicator moved by itself.'), run: [{ t: 'mo', k: 'line', id: 'ln15' }, { t: 'nav', to: 'money' }] },
      END,
    ],
  },
  {
    id: 'state', title: l('من رقم أحمر إلى نتيجة منشورة', 'From a red figure to a published result'), sub: l('قرار له بند ومستهدف وموعد مراجعة', 'A decision with money, a target and a review date'),
    steps: [
      { cap: l('في الموجز التنفيذي رقم أحمر: مناطق تنقصها شرائط السكر.', 'The executive brief shows a red figure: areas short of glucose strips.'), run: [{ t: 'hub', role: 'minister' }, { t: 'nav', to: 'brief' }] },
      { cap: l('قرار {leader} له بند ومسئول ومستهدف وموعد مراجعة.', '{Leader} decides: money, an owner, a target and a review date.'), run: [{ t: 'ordNew', from: 'n6', text: 'توفير شرائط السكر في المناطق الناقصة', to: ['dr-dma'], card: { problem: 'مناطق تنقصها شرائط السكر', ind: 'strips', opts: [{ name: 'تسليم الشرائط من مخازن الوحدات', cost: 4_000 }, { name: 'شراء كمية جديدة', cost: 80_000 }], pick: 0, why: 'الرصيد موجود في المخازن', post: 'dr-dma', line: 'ln1', target: 2, days: 30 } }, { t: 'nav', to: 'between' }] },
      { cap: l('سلّم مخزن الوحدة 100 شريط إلى الرائدة.', 'The unit’s store hands 100 strips to the visitor.'), run: [{ t: 'ordOp', id: '@', body: 'dr-dma', op: 'ack', as: 'dr-dma' }, { t: 'reorder', id: 'tun-strip351' }, { t: 'stripSend', id: 'tun-strip351' }, { t: 'nav', to: 'stock' }] },
      { cap: l('جاء موعد المراجعة. تحرك المؤشر، فاستمر القرار.', 'The review date comes. The indicator moved, so the decision continues.'), run: [{ t: 'ordDue', id: '@' }, { t: 'ordJudge', id: '@', as: 'n6', say: 'go', why: 'تحقق المستهدف' }, { t: 'net', tab: 'orders' }, { t: 'nav', to: 'between' }] },
      { cap: l('النتيجة منشورة للناس دون أسماء.', 'The result is published, with no names.'), run: [{ t: 'nav', to: 'published' }] },
      END,
    ],
  },
  {
    id: 'machines', title: l('جهاز متوقف حتى قرار {leader}', 'From a stopped machine to a decision'), sub: l('من نسبة عالية إلى إصلاح متأخر ثم قرار', 'From a high share to a late repair, then a decision'),
    steps: [
      { cap: l('لوحة القيادة: ماكينات الغسيل الكلوي، ونسبة المتوقف منها في كل {governorate}.', 'The dashboard: dialysis machines, and the share stopped in each {governorate}.'), run: [{ t: 'sign', id: 'minister@top' }, { t: 'nav', to: 'dash' }, { t: 'dash', door: 'dev', item: 'dial', sort: 'share' }] },
      { cap: l('داخل {governorate}، إدارة صغيرة نصف ماكيناتها متوقف. العدد وحده كان يخفيها.', 'Inside it, half the machines of one small district have stopped. Counts alone would hide it.'), run: [{ t: 'dash', gov: 'dma' }] },
      { cap: l('في المستشفى 3 ماكينات تأخر إصلاحها عن موعده.', 'In the hospital, three machines are past their repair date.'), run: [{ t: 'dash', dist: 'a2', fac: 'dei' }] },
      { cap: l('قرار {leader} له مستهدف: ألا يزيد المتوقف على 15%.', '{Leader} decides, with a target: no more than 15% stopped.'), run: [{ t: 'ordNew', from: 'n6', text: 'إصلاح ماكينات الغسيل الكلوي المتوقفة', to: ['dr-dma'], card: { problem: 'نصف ماكينات الغسيل الكلوي لا يعمل', ind: 'dash|dev||dial|dma|a2|dei', opts: [{ name: 'إصلاح وحدة المياه', cost: 60_000 }, { name: 'نقل المرضى إلى مستشفى آخر', cost: 90_000 }], pick: 0, why: 'العطل واحد في 3 ماكينات', post: 'dr-dma', line: 'ln16', target: 15, days: 30 } }, { t: 'nav', to: 'between' }] },
      { cap: l('عادت الماكينات الثلاث إلى العمل، فتحقق المستهدف.', 'The three machines work again, and the target is reached.'), run: [{ t: 'devBack', id: 'ft-dei-dial-1' }, { t: 'devBack', id: 'ft-dei-dial-2' }, { t: 'devBack', id: 'ft-dei-dial-3' }, { t: 'sign', id: 'minister@top' }, { t: 'net', tab: 'orders' }, { t: 'nav', to: 'between' }] },
      END,
    ],
  },
  {
    id: 'shortage', title: l('من نقص دواء إلى أثر القرار', 'From a shortage to its effect'), sub: l('عشر خطوات بين ست جهات', 'Ten steps across six bodies'),
    steps: [
      { cap: l('ستة أرقام أمام {leader}، أحدها أرصدة دواء أقل من شهر.', 'Six figures for {leader}. One is medicine balances under a month.'), run: [{ t: 'sign', id: 'minister@top' }, { t: 'nav', to: 'now' }] },
      { cap: l('أبلغت صيدلية الوحدة عن نقص الميتفورمين.', 'The unit’s pharmacy reports a metformin shortage.'), run: [{ t: 'sign', id: 'upharm@f:tun' }, { t: 'txStart', type: 'shortage', p: { title: 'نقص ميتفورمين بالوحدة', fac: 'tun', data: { item: 'metformin' } } }, { t: 'nav', to: 'hub' }] },
      { cap: l('هيئة الدواء تحدد السبب: الرصيد موجود، والتوزيع غير متوازن.', 'The drug authority finds the cause: stock exists, but is badly spread.'), run: [{ t: 'sign', id: 'dshort@b:drug' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'nav', to: 'track' }] },
      { cap: l('قرار {leader} له بند ومستهدف وموعد مراجعة.', '{Leader} decides, with a budget line, a target and a review date.'), run: [{ t: 'sign', id: 'minister@top' }, { t: 'ordNew', from: 'n6', text: 'توزيع رصيد الميتفورمين على الوحدات الناقصة', to: ['dr-dma'], card: { problem: 'أرصدة دواء أقل من شهر', ind: 'lowmed', opts: [{ name: 'توزيع من المخزن الموحد', cost: 5_000 }, { name: 'شراء كمية جديدة', cost: 80_000 }], pick: 0, why: 'الرصيد موجود في المخزن الموحد', post: 'dr-dma', line: 'ln15', target: 3, days: 30 } }, { t: 'nav', to: 'between' }] },
      { cap: l('الشراء الموحد يرسل شحنة من المخزن إلى الوحدة.', 'Unified procurement ships from its store to the unit.'), run: [{ t: 'sign', id: 'pstore@b:proc' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'nav', to: 'track' }] },
      { cap: l('هيئة الدواء تغلق البلاغ بسببه وبديله.', 'The drug authority closes the report with its cause.'), run: [{ t: 'sign', id: 'dshort@b:drug' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'nav', to: 'hub' }] },
      { cap: l('الوحدة تستلم الشحنة، فيزيد رصيدها.', 'The unit receives the shipment, and its balance rises.'), run: [{ t: 'sign', id: 'upharm@f:tun' }, { t: 'shipGot', id: '@', qty: 200 }, { t: 'nav', to: 'stock' }] },
      { cap: l('صُرف الدواء لفاطمة في اليوم نفسه.', 'Fatma gets her medicine the same day.'), run: [{ t: 'rxGive', pid: 'p2', id: 'rxs4' }, { t: 'nav', to: 'rx' }] },
      { cap: l('هيئة التأمين ترى من يدفع عن كل منتفع، ولا ترى الملف.', 'The insurance authority sees who pays for each member, not the record.'), run: [{ t: 'sign', id: 'uactuary@b:uhia' }, { t: 'nav', to: 'payer' }] },
      { cap: l('رئاسة مجلس الوزراء ترى الأثر: نقص الرقم واحدًا، دون أسماء.', 'The Cabinet presidency sees the effect: one fewer, with no names.'), run: [{ t: 'sign', id: 'watch@st:cab' }, { t: 'nav', to: 'now' }] },
      END,
    ],
  },
  {
    id: 'plan', title: l('من الخطة إلى التمويل', 'From plan to funding'), sub: l('من فجوة التمويل إلى مؤشر يتحرك', 'From a funding gap to an indicator that moves'),
    steps: [
      { cap: l('نشاط في الهدف الأول ينقصه تمويل.', 'An activity under the first goal is short of funds.'), run: [{ t: 'pl', tab: 'gap' }, { t: 'nav', to: 'plan' }] },
      { cap: l('جهة تموّل هذا المجال، وملخص النشاط جاهز من الخطة.', 'A donor funds this area, and the activity brief is ready.'), run: [{ t: 'pl', tab: 'donors', donor: 'x-d1', sel: 'ac1' }] },
      { cap: l('مرّت الاتفاقية بالمراجعة القانونية واعتماد {leader} حتى التوقيع.', 'The agreement passes legal review and {leader}’s approval, up to signing.'), run: [{ t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 24 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 29 }, { t: 'dealStep', id: '@', as: 6 }, { t: 'dealStep', id: '@', as: 36 }] },
      { cap: l('وصل المبلغ، وصُرف من بند النشاط.', 'The money arrives and is spent from the activity’s line.'), run: [{ t: 'dealPay', id: '@', amount: 24 }, { t: 'spend', line: '@', amount: 12 }] },
      { cap: l('تحرك المؤشر من 18 إلى 34 ألف مريض تحت المتابعة.', 'The indicator moves from 18 to 34 thousand patients followed.'), run: [{ t: 'indSet', act: 'ac1', v: 34, as: 39 }, { t: 'pl', tab: 'tree', sel: 'ac1' }] },
      { cap: l('حاولت جهة ثانية تمويل النشاط نفسه، فأُوقف الطلب. التكلفة مدبَّرة بالفعل.', 'A second source tries to fund the same activity and is stopped. The cost is already covered.'), run: [{ t: 'pl', tab: 'deals' }, { t: 'dealNew', donor: 'x-d2', act: 'ac1', tool: 'loan', amount: 40 }] },
      { cap: l('عرضت جهة نشاطًا خارج الخطة. سُجّل العرض، وينتظر اعتماد {leader}.', 'Another body offers an activity outside the plan. It waits for {leader}’s approval.'), run: [{ t: 'dealOffer', donor: 'x-d3', text: 'منصة تدريب عن بعد', tool: 'support', amount: 0 }] },
      END,
    ],
  },
)

/** '@' stands for the latest visitor reading or the latest letter. */
export function resolve(a0: Action, s: State): Action {
  const a = resolveFilm(a0, s)
  if (a.t === 'shipGot' && a.id === '@') return { ...a, id: s.ships.at(-1)!.id }
  if ('aid' in a && a.aid === 'al-@') return { ...a, aid: 'al-' + s.readings.filter((r) => r.by === 'V-014').at(-1)?.id }
  if ((a.t === 'letterOp' || a.t === 'letterLate') && a.id === '@') return { ...a, id: s.letters[0].id }
  return resolveWork(a, s)
}
