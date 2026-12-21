import { l, type L } from './rules'
import type { Action, Sim } from './state'

/** `demo` asks the screen to act by itself once the step is shown. */
export interface Step { cap: L; run: Action[]; demo?: 'tamper' }
export interface Story { id: string; title: L; sub: L; steps: Step[] }

const start = (sim: Partial<Sim>): Action[] => [
  { t: 'sim', patch: { face: 'match', gps: 'in', device: 'ok', online: true, ...sim } }, { t: 'loginPw', ok: true }, { t: 'loginFace', ok: true },
]
const LOGIN = l('دخلت الرائدة سعاد بكلمة السر ووجهها، والحالة الأخطر تظهر أولًا.', 'Soad signs in with her password and face. The most urgent patient is first.')
const VERIFY = l('قبل أي قياس: يرمش الحاج محمد مرتين. لا رمش، لا قراءة موثّقة.', 'Before measuring, Hajj Mohamed blinks twice. No blink, no verified reading.')
const END: Step = { cap: l('ما رأيتموه خدمة واحدة، والبقية على النهج نفسه.', 'What you just saw is one service. Imagine the rest.'), run: [{ t: 'nav', to: 'finale' }] }

export const STORIES: Story[] = [
  {
    id: 'tour', title: l('جولة 3 دقائق: رحلة مريض واحد', 'A 3-minute tour: one patient’s journey'), sub: l('ملف واحد، قراءة منزلية، تنبيه، رد الطبيب، وثيقة، وسجل', 'One record, a home reading, an alert, the doctor, a document and the log'),
    steps: [
      { cap: l('ملف واحد: دخلت الرائدة سعاد وفتحت ملف الحاج محمد قبل زيارته. تشخيصه وحساسيته وأدويته وآخر تحاليله في ملف واحد بالمستشفى والوحدة والعيادة.', 'One record: visitor Soad signs in and opens Hajj Mohamed’s file before the visit. His diagnoses, allergies, medicines and latest tests are in one record across hospital, unit and clinic.'), run: [...start({ reading: 'red', repeat: 'still' }), { t: 'openFile', pid: 'p1', who: l('الرائدة سعاد محمود', 'Visitor Soad Mahmoud') }] },
      { cap: l('قراءة منزلية: قاست الرائدة الضغط في المنزل بجهاز موثّق. 186/112، وبعد 5 دقائق ما زالت حمراء.', 'A home reading: the visitor measures at home with a verified device. 186/112, still red after five minutes.'), run: [{ t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'repeat' }, { t: 'noSymptoms' }, { t: 'meds', v: 'yes' }] },
      { cap: l('تنبيه: وصل إلى الدكتورة منى بين التنبيهات الحمراء، ففتحت الملف كاملًا. والحالة المصحوبة بأعراض تسبقه في القائمة.', 'An alert: it reaches Dr. Mona among the red alerts and she opens the whole record. A red case with symptoms stays ahead of it in the queue.'), run: [{ t: 'callDoctor' }, { t: 'finish' }, { t: 'openFile', pid: 'p1', who: l('د. منى حسن', 'Dr. Mona Hassan') }, { t: 'nav', to: 'doctor' }] },
      { cap: l('رد الطبيبة: اتصلت به، ورفعت الجرعة، فطلبت المنصة تلقائيًا تحليل البوتاسيوم والكرياتينين خلال أسبوع إلى أسبوعين (قاعدة مبدئية)، ثم أُغلق التنبيه.', 'The doctor responds: she calls and raises the dose. The platform orders a potassium and creatinine test within 1 to 2 weeks by itself (a provisional rule), and the alert is closed.'), run: [{ t: 'docContact', aid: 'al-@', how: 'video' }, { t: 'docDose', aid: 'al-@', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg') }, { t: 'docClose', aid: 'al-@' }] },
      { cap: l('وثيقة: طلب بطاقة فصيلة الدم، فصدرت من ملفه برمز تحقق، لأن التحليل موجود فيه.', 'A document: he asks for a blood group card, and it is issued from his record with a verification code, because the test is already there.'), run: [{ t: 'me', pid: 'p1', tab: 'home' }, { t: 'nav', to: 'me' }, { t: 'docIssue', pid: 'p1', doc: 'bloodcard' }] },
      { cap: l('السجل: كل خطوة رأيتها مسجّلة بالاسم والوقت في سجل مختوم، وهو سليم الآن.', 'The log: every step you saw is recorded with who and when in a sealed log. It is intact now.'), run: [{ t: 'nav', to: 'log' }] },
      { cap: l('والآن نعدّل سطرًا قديمًا أمامك: انكسر الختم، وظهر موضع العبث. لا أحد يمحو أثر قراره.', 'Now we edit an old row in front of you: the seal breaks and shows exactly where. Nobody can erase the trace of a decision.'), run: [{ t: 'nav', to: 'log' }], demo: 'tamper' },
    ],
  },
  {
    id: 'rescue', title: l('الإنقاذ', 'The rescue'), sub: l('قراءة من منزل في المنيا تصل حتى الوزارة', 'One reading travels from a home in Minya to the Ministry'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('القراءة من الجهاز مباشرة: 186/112. أحمر.', 'The reading comes straight from the device: 186/112. Red.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }] },
      { cap: l('قراءة واحدة لا تكفي. بعد 5 دقائق ما زالت الإعادة حمراء.', 'One reading is not enough. After five minutes it is still red.'), run: [{ t: 'repeat' }, { t: 'noSymptoms' }, { t: 'meds', v: 'yes' }, { t: 'callDoctor' }] },
      { cap: l('وصل التنبيه إلى الدكتورة منى بين التنبيهات الحمراء، ومعه الملف كاملًا.', 'The alert reaches Dr. Mona among the red alerts, with the whole file.'), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      { cap: l('اتصلت به، ورفعت الجرعة، وطُلب تحليل متابعة تلقائيًا، وأُغلق التنبيه بإجراء مسجّل.', 'She calls and raises the dose, a follow-up test is ordered by itself, and the alert closes with a recorded action.'), run: [{ t: 'docContact', aid: 'al-@', how: 'video' }, { t: 'docDose', aid: 'al-@', drug: l('لوسارتان 100 مجم', 'Losartan 100 mg') }, { t: 'docClose', aid: 'al-@' }] },
      { cap: l('وصل الكلام إلى الحاج محمد برسالة بسيطة، دون إنترنت.', 'Hajj Mohamed gets it in a simple SMS, no internet needed.'), run: [{ t: 'nav', to: 'sms' }, { t: 'reply', pid: 'p1' }] },
      { cap: l('ترى الصيدلية الجرعة الجديدة وتجهّزها لخط سير الرائدة.', 'The pharmacy sees the new dose and packs it for the visitor.'), run: [{ t: 'nav', to: 'unit' }] },
      { cap: l('أربعة أختام سليمة: الوجه والمكان والوقت والجهاز. يدفع التأمين تلقائيًا.', 'Four good stamps: face, place, time and device. Insurance pays automatically.'), run: [{ t: 'nav', to: 'claims' }] },
      { cap: l('والوزارة ترى الصورة كاملة، وتعرف أين تتدخل.', 'And the Ministry sees the whole picture, and where to act next.'), run: [{ t: 'nav', to: 'ministry' }] },
      END,
    ],
  },
  {
    id: 'fraud', title: l('محاولة التلاعب', 'The fraud attempt'), sub: l('9 قراءات في 12 دقيقة يكشفها النظام', '9 readings in 12 minutes. The system catches it'),
    steps: [
      { cap: l('رائدة سجّلت 9 قراءات في 12 دقيقة، سبع منها 120/80 تمامًا، واثنتان خارج القرية.', 'A visitor files 9 readings in 12 minutes: seven are exactly 120/80 and two are outside the village.'), run: [{ t: 'fraudBatch' }, { t: 'nav', to: 'claims' }] },
      { cap: l('حاول المراجع الدفع، فرفض النظام: لا تحقق، لا دفع.', 'The reviewer tries to pay. The system refuses: no verification, no payment.'), run: [{ t: 'tryPay', id: 'C-104238' }] },
      { cap: l('فتح مراجع هيئة التأمين الصحي الشامل الفحص، والأدلة جاهزة أمامه.', 'The reviewer at the Universal Health Insurance Authority opens a full review, with the evidence ready.'), run: [{ t: 'examine', id: 'C-104238' }] },
      { cap: l('رُفضت المطالبة، ولوجود شبهة تلفيق أُحيل بلاغ إلى المراجعة الداخلية.', 'The claim is refused. Because fabrication is suspected, a report goes to Internal Audit.'), run: [{ t: 'examined', id: 'C-104238', outcome: 'suspect' }] },
      { cap: l('المراجعة الداخلية جهة أخرى: تحقق في البلاغ، وتسحب عينات عشوائية مما دُفع.', 'Internal Audit is a separate body: it looks into the report and draws random samples of what was paid.'), run: [{ t: 'drawSample' }, { t: 'nav', to: 'audit' }] },
      END,
    ],
  },
  {
    id: 'emergency', title: l('الطوارئ', 'The emergency'), sub: l('ألم في الصدر: الإسعاف يتحرك والملف يسبقه', 'Chest pain: the ambulance moves and the file gets there first'),
    steps: [
      { cap: LOGIN, run: start({ reading: 'red', repeat: 'still' }) },
      { cap: VERIFY, run: [{ t: 'openVisit', pid: 'p1' }] },
      { cap: l('قراءة حمراء، والحاج محمد يشكو من ألم في الصدر.', 'A red reading, and Hajj Mohamed reports chest pain.'), run: [{ t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'symptom', id: 'chest' }] },
      { cap: l('دون انتظار: طُلب الإسعاف مع الموقع، ووصل الملف إلى المستشفى قبله.', 'No waiting: the ambulance is called with the location, and the file reaches the hospital first.'), run: [{ t: 'ambulance' }] },
      { cap: l('ترى الدكتورة منى الحالة والإسعاف في اللحظة نفسها.', 'Dr. Mona sees the case and the ambulance at the same moment.'), run: [{ t: 'finish' }, { t: 'nav', to: 'doctor' }] },
      END,
    ],
  },
  {
    id: 'offline', title: l('قرية دون إنترنت', 'A village with no network'), sub: l('القراءات لا تضيع', 'No reading is ever lost'),
    steps: [
      { cap: l('لا توجد شبكة في تونا الجبل، والتطبيق يعمل بشكل طبيعي.', 'No signal in Tuna El-Gebel. The app still works.'), run: start({ reading: 'yellow', online: false }) },
      { cap: l('أُخذ القياس وحُفظ على الجهاز بالأختام الأربعة.', 'The reading is taken and kept on the device with its four stamps.'), run: [{ t: 'openVisit', pid: 'p1' }, { t: 'verified', method: 'face' }, { t: 'measure' }, { t: 'finish' }] },
      { cap: l('لم يصل الطبيبَ شيء بعد.', 'The doctor has received nothing yet.'), run: [{ t: 'nav', to: 'doctor' }] },
      { cap: l('عاد الإنترنت، فظهرت القراءة لدى الطبيب تلقائيًا.', 'The network returns and the reading appears for the doctor by itself.'), run: [{ t: 'sim', patch: { online: true } }] },
      END,
    ],
  },
  {
    id: 'physio', title: l('رجوع الحركة', 'Moving again'), sub: l('تمارين الركبة في المنزل، والطبيب يتابع', 'Knee exercises at home, with the doctor following'),
    steps: [
      { cap: l('الحاج عثمان يؤدي تمارين ركبته في المنزل، ومدى حركته يتحسن من جلسة إلى أخرى.', 'Othman does his knee exercises at home, and his range improves from session to session.'), run: [{ t: 'nav', to: 'physio' }] },
      { cap: l('اليوم شعر بألم شديد: 8 من 10. حُفظت الجلسة، ونُبّه الطبيب.', 'Today he felt strong pain: 8 out of 10. The session is saved and the doctor is alerted.'), run: [{ t: 'physioSave', ex: 'knee', side: 'right', reps: 4, best: 139, pain: 8, real: false }, { t: 'nav', to: 'doctor' }] },
      { cap: l('كل شيء في ملف واحد: الضغط والحركة والدواء، ومن فتح الملف.', 'Everything is in one file: pressure, movement, medicine, and who opened it.'), run: [{ t: 'openFile', pid: 'p4', who: l('د. منى حسن', 'Dr. Mona Hassan') }] },
      END,
    ],
  },
  {
    id: 'letter', title: l('خطاب دون ورق', 'A letter with no paper'), sub: l('من مؤشر على الشاشة إلى قرار في دير مواس', 'From an indicator on screen to action in Deir Mawas'),
    steps: [
      { cap: l('ترى الوزارة 6 قرى في دير مواس لم تُزر منذ 30 يومًا.', 'The Ministry sees 6 villages in Deir Mawas with no visit for 30 days.'), run: [{ t: 'nav', to: 'ministry' }] },
      { cap: l('بضغطة واحدة: أصبحت التوصية خطابًا رسميًا برقم ومهلة، مع نسخة للمديرية.', 'One tap: the recommendation is now an official letter with a number, a deadline and a copy to the directorate.'), run: [{ t: 'rec', id: 'visitors' }, { t: 'seat', org: 'deirmawas', rank: 'manager' }, { t: 'nav', to: 'letters' }] },
      { cap: l('استلمت الإدارة، وكلّف مديرها موظفًا بالرد.', 'The district receives it and the manager assigns it to staff.'), run: [{ t: 'letterOp', id: '@', op: 'receive' }, { t: 'letterOp', id: '@', op: 'assign' }] },
      { cap: l('إن انقضت المهلة، يُصعَّد الخطاب إلى المديرية تلقائيًا.', 'If the deadline passes, the letter climbs to the directorate by itself.'), run: [{ t: 'letterLate', id: '@' }] },
      { cap: l('وصل الرد، وأغلق القطاع الموضوع. كل خطوة مسجّلة بالاسم والوقت.', 'The answer arrives and the sector closes it. Every step is recorded with who and when.'), run: [{ t: 'letterOp', id: '@', op: 'reply', text: 'تم تكليف 4 رائدات' }, { t: 'seat', org: 'primary', rank: 'manager' }, { t: 'letterOp', id: '@', op: 'close' }] },
      END,
    ],
  },
  {
    id: 'chest', title: l('ملف واحد ينقذ حياة', 'One record saves a life'), sub: l('طوارئ ومعمل وقسطرة على ملف واحد', 'Emergency, lab and cath lab on one record'),
    steps: [
      { cap: l('وصل الحاج محمد إلى الطوارئ بألم في الصدر. وقبل أن يتكلم، كانت حساسيته وأدويته وتاريخه أمام الطبيب.', 'Hajj Mohamed reaches emergency with chest pain. Before he speaks, his allergies, medicines and history are in front of the doctor.'), run: [{ t: 'arriveHosp', pid: 'p1', to: 'er', why: l('ألم في الصدر', 'chest pain') }, { t: 'hosp', dept: 'er', pid: 'p1' }, { t: 'nav', to: 'hospital' }] },
      { cap: l('كتب الطبيب أموكسيسيللين، فأوقفته المنصة: المريض لديه حساسية بنسلين.', 'The doctor orders amoxicillin. The platform stops it: the patient is allergic to penicillin.'), run: [{ t: 'order', item: 'amox', why: 'التهاب' }] },
      { cap: l('طُلب تحليل القلب، وأعاده المعمل حرجًا في اللحظة نفسها.', 'A heart test is ordered, and the laboratory reports it as critical at once.'), run: [{ t: 'order', item: 'troponin', why: '' }, { t: 'hosp', dept: 'lab', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'accept' }, { t: 'orderOp', id: '@', op: 'critical' }] },
      { cap: l('يجب أن يؤكد الطبيب اطلاعه عليها، فالنتيجة الحرجة لا تضيع.', 'The doctor must confirm seeing it. A critical result never gets lost.'), run: [{ t: 'hosp', dept: 'er', tab: 'ask' }, { t: 'orderOp', id: '@', op: 'ack' }] },
      { cap: l('قسم الحسابات يفتح الملف نفسه، لكنه يرى بيانات إدارية فقط.', 'Billing opens the same record and sees administrative data only.'), run: [{ t: 'hosp', dept: 'finance', tab: 'sum' }] },
      END,
    ],
  },
  {
    id: 'wedding', title: l('شهادة دون مشاوير', 'A certificate with no trips'), sub: l('كريم مقبل على الزواج، وملفه يضم نصف المطلوب', 'Karim is getting married, and his record already holds most of it'),
    steps: [
      { cap: l('يحتاج كريم إلى شهادة المقبلين على الزواج، ووجدت المنصة 5 فحوصات سارية في ملفه.', 'Karim needs the premarital certificate. The platform finds 5 valid tests already on his record.'), run: [{ t: 'me', pid: 'g1', tab: 'home' }, { t: 'nav', to: 'me' }] },
      { cap: l('طلب الناقص فقط بضغطة واحدة، فلن يعيد تحليلًا ولن يدفع مرتين.', 'He requests only what is missing, in one tap. No repeated test, no second payment.'), run: [{ t: 'docMissing', pid: 'g1', doc: 'marriage' }] },
      { cap: l('أنجزت الوحدة والمستشفى الخدمات الثلاث، ونزلت كل خدمة في ملفه تلقائيًا.', 'The unit and hospital finish the three services, and each one lands on his record by itself.'), run: [{ t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'unit' }, { t: 'txAct', id: '@', op: 'ok', p: {} }, { t: 'hub', role: 'hospital' }, { t: 'txAct', id: '@', op: 'ok', p: {} }] },
      { cap: l('صدرت الشهادة من الملف برمز تحقق، دون شباك ولا ختم ولا مشوار.', 'The certificate comes out of the record with a verification code. No window, no stamp, no trip.'), run: [{ t: 'docIssue', pid: 'g1', doc: 'marriage' }] },
      END,
    ],
  },
  {
    id: 'placement', title: l('تكليف دون واسطة', 'Placement without favours'), sub: l('عجز معلن، وقاعدة معلنة، وسبب لكل نتيجة', 'Published need, published rule, a reason for each result'),
    steps: [
      { cap: l('يظهر في كل منشأة العجز والزيادة، محسوبين من حجم العمل.', 'Every facility shows its shortage or surplus, worked out from workload.'), run: [{ t: 'nav', to: 'staff' }] },
      { cap: l('شغّلت شئون التكليف التوزيع، وكل طبيب يعرف أين ذهب ولماذا.', 'Assignment affairs runs the placement. Every doctor knows where and why.'), run: [{ t: 'hub', role: 'takleef' }, { t: 'wfRun' }] },
      { cap: l('حاولوا الاعتماد لأنفسهم، فرفضت المنصة: من وزّع لا يعتمد.', 'They try to approve it themselves. The platform refuses: whoever placed cannot approve.'), run: [{ t: 'wfApprove' }] },
      { cap: l('اعتمد رئيس القطاع، ونُشرت النتيجة بأسبابها، وانخفض العجز.', 'The sector head approves, results are published with reasons, and the shortage falls.'), run: [{ t: 'hub', role: 'profs' }, { t: 'wfApprove' }] },
      END,
    ],
  },
  {
    id: 'transfer', title: l('نقل تبعية دون فوضى', 'Transfer without chaos'), sub: l('منشآت محافظة تنتقل إلى جهة أخرى، ولا يضيع خطاب', 'A governorate’s facilities change body, and no letter is lost'),
    steps: [
      { cap: l('مثال توضيحي، لا يعبّر عن قرار فعلي: مستشفيات القطاع العلاجي في المنيا ستنتقل إلى جهة أخرى. لكل منشأة تاريخ تبعية محفوظ.', 'An illustrative example, not a real decision: Minya’s curative-sector hospitals will move to another body. Each facility keeps its affiliation history.'), run: [{ t: 'hub', role: 'master' }, { t: 'hosp', person: 1 }, { t: 'md', tab: 'facs', sel: 'mal' }, { t: 'nav', to: 'master' }] },
      { cap: l('أدخل الموظف الأول النقل مرة واحدة: كل منشآت الجهة في المحافظة، والجهة الجديدة، وتاريخ السريان، ورقم القرار.', 'The first employee enters the transfer once: every facility of that body in the governorate, the new body, the effective date and the decision number.'), run: [{ t: 'mdDraft', draft: { kind: 'transfer', p: { facs: ['min', 'mal', 'dei'], to: 'smc', at: 0, no: '45/2026 (توضيحي)' } } }] },
      { cap: l('حاول أن يعتمد ما أدخله بنفسه، فأوقفته المنصة: من أدخل لا يعتمد.', 'They try to approve their own entry and are stopped: whoever enters does not approve.'), run: [{ t: 'mdRule', id: '@', ok: true }] },
      { cap: l('اعتمده زميل آخر، فسرى النقل. السطر القديم باقٍ، وتحته الجهة الجديدة برقم القرار وتاريخه.', 'A colleague approves and the transfer takes effect. The old line stays, with the new body, decision number and date below it.'), run: [{ t: 'hosp', person: 2 }, { t: 'mdRule', id: '@', ok: true }, { t: 'md', tab: 'facs', sel: 'mal' }] },
      { cap: l('خطاب قديم أُغلق قبل النقل: ما زال باسم القطاع العلاجي، لأنه كان الصحيح في يومه.', 'An old letter, closed before the transfer: it still carries the curative sector, because that was right on its day.'), run: [{ t: 'seat', org: 'minya', rank: 'manager', letter: 'm0' }, { t: 'nav', to: 'letters' }] },
      { cap: l('وخطاب كان مفتوحًا عن المستشفى نفسه: انتقل وحده إلى الجهة الجديدة، وسطر في خط سيره يقول متى ولماذا.', 'A letter about the same hospital that was still open: it moved to the new body by itself, and its history says when and why.'), run: [{ t: 'seat', letter: 'm5' }] },
      { cap: l('والخطاب الجديد يصدر إلى الجهة الجديدة مباشرة. لا خطاب يضيع بين جهتين.', 'A new letter goes straight to the new body. No letter is lost between the two.'), run: [{ t: 'seat' }, { t: 'letterNew', to: 'smc', subject: 'خطة تشغيل مستشفى ملوي', body: 'برجاء موافاتنا بخطة التشغيل بعد نقل التبعية.', urgent: false, fac: 'mal' }, { t: 'letterOp', id: '@', op: 'approve' }] },
      END,
    ],
  },
]

STORIES.push(
  {
    id: 'degree', title: l('مؤهل موثّق قبل العلاوة', 'Verified before it is paid'), sub: l('شهادة تُراجع، ثم تُصرف العلاوة', 'A document is checked, then the allowance goes through'),
    steps: [
      { cap: l('حصلت نهى على دبلوم بعد التخرج، فقدمته من ملفها الوظيفي.', 'Noha earned a postgraduate diploma and submits it from her employee file.'), run: [{ t: 'hr', me: 'W-02', view: 'me', dept: 109 }, { t: 'qualNew', kind: 'diploma', title: 'دبلوم الرعاية المركزة', issuer: 'معهد توضيحي', no: 'D-377' }, { t: 'nav', to: 'hr' }] },
      { cap: l('طلبت العلاوة، وحاولت الموارد البشرية اعتمادها. فأوقفها النظام: المؤهل لم يُتحقق منه.', 'She asks for the allowance and human resources tries to approve it. It is stopped: the qualification is not verified.'), run: [{ t: 'hrAsk', kind: 'allow', qual: '@' }, { t: 'hr', view: 'verify', dept: 110 }, { t: 'hrRule', id: '@', ok: true }] },
      { cap: l('تحققت إدارة أخرى من المؤهل بتأكيد مكتوب من الجهة المانحة.', 'Another department verifies it with a written confirmation from the issuing body.'), run: [{ t: 'hr', view: 'verify', dept: 109 }, { t: 'qualOp', id: '@', op: 'start' }, { t: 'qualOp', id: '@', op: 'ok', text: 'خ-512' }] },
      { cap: l('مرّت العلاوة الآن، وترى نهى النتيجة في ملفها.', 'The allowance now goes through, and Noha sees it in her file.'), run: [{ t: 'hrRule', id: '@', ok: true }, { t: 'hr', me: 'W-02', view: 'me' }] },
      { cap: l('كل خطوة في السجل المختوم: من قدّم، ومن تحقق، ومن اعتمد.', 'Every step is in the sealed log: who submitted, who verified, who approved.'), run: [{ t: 'nav', to: 'log' }] },
      END,
    ],
  },
  {
    id: 'plan', title: l('خطة، لا ترقيع', 'A plan, not patches'), sub: l('من فجوة التمويل إلى مؤشر يتحرك', 'From a funding gap to an indicator that moves'),
    steps: [
      { cap: l('نشاط في الهدف الأول ينقصه تمويل. الفجوة محسوبة من الخطة نفسها.', 'An activity under the first goal is short of funds. The gap is worked out from the plan itself.'), run: [{ t: 'pl', tab: 'gap' }, { t: 'nav', to: 'plan' }] },
      { cap: l('جهة تموّل هذا المجال، والملخص المرسل إليها يُكتب من الخطة وحده.', 'A donor funds this area, and its one-page brief writes itself from the plan.'), run: [{ t: 'pl', tab: 'donors', donor: 'x-d1', sel: 'ac1' }] },
      { cap: l('مرّت الاتفاقية على التفاوض والمراجعة القانونية واعتماد الوزير، حتى التوقيع.', 'The agreement passes negotiation, legal review and the Minister’s approval, up to signing.'), run: [{ t: 'dealNew', donor: 'x-d1', act: 'ac1', tool: 'grant', amount: 24 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 36 }, { t: 'dealStep', id: '@', as: 29 }, { t: 'dealStep', id: '@', as: 6 }, { t: 'dealStep', id: '@', as: 36 }] },
      { cap: l('وصل المبلغ وصُرف من بند هذا النشاط، لا من غيره.', 'The money arrives and is spent from this activity’s own line.'), run: [{ t: 'dealPay', id: '@', amount: 24 }, { t: 'spend', line: '@', amount: 12 }] },
      { cap: l('تحرك المؤشر من 18 إلى 34 ألف مريض تحت المتابعة.', 'The indicator moves from 18 to 34 thousand patients followed.'), run: [{ t: 'indSet', act: 'ac1', v: 34, as: 39 }, { t: 'pl', tab: 'tree', sel: 'ac1' }] },
      { cap: l('حاولت جهة ثانية تمويل النشاط نفسه بالكامل، فتوقف الطلب: التكلفة مدبَّرة بالفعل.', 'A second source tries to fund the same activity in full. It is stopped: the cost is already covered.'), run: [{ t: 'pl', tab: 'deals' }, { t: 'dealNew', donor: 'x-d2', act: 'ac1', tool: 'loan', amount: 40 }] },
      { cap: l('وعرضت جهة نشاطًا خارج الخطة. سُجّل العرض، وينتظر تعديلًا يعتمده الوزير.', 'Another offers something outside the plan. It is recorded and waits for an amendment the Minister approves.'), run: [{ t: 'dealOffer', donor: 'x-d3', text: 'منصة تدريب عن بعد', tool: 'support', amount: 0 }] },
      END,
    ],
  },
)

/** '@' stands for the latest visitor reading or the latest letter. */
export function resolve(a: Action, s: { readings: { id: string; by: string }[]; letters: { id: string }[] }): Action {
  if ('aid' in a && a.aid === 'al-@') return { ...a, aid: 'al-' + s.readings.filter((r) => r.by === 'V-014').at(-1)?.id }
  if ((a.t === 'letterOp' || a.t === 'letterLate') && a.id === '@') return { ...a, id: s.letters[0].id }
  return a
}
