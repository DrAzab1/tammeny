import type { Table } from '../../brief'
import { l, type L } from '../../rules'

// The implementation plan. Kinds of system only, never the name of a product. Every value here is proposed.
const row = (...x: [string, string][]): L[] => x.map(([ar, en]) => l(ar, en))
const KEEP: [string, string] = ['يبقى', 'Keep'], LINK: [string, string] = ['يُربط', 'Connect'], MOVE: [string, string] = ['تُنقل بياناته', 'Move its data'], END: [string, string] = ['يُوقف بعد النقل', 'Retire after the move']
const LATER: [string, string] = ['تُقدَّر بعد حصر المواقع', 'Estimated after the site survey'], BEFORE: [string, string] = ['يُقاس قبل البدء', 'Measured before the start']
const table = (id: string, ar: string, en: string, heads: L[], rows: L[][]): Table => ({ id, name: l(ar, en), heads, rows })

export const ROLLOUT = (goals: { name: L; target: L }[]): Table[] => [
  table('systems', 'الأنظمة القائمة', 'Existing systems', row(['نوع النظام', 'Kind of system'], ['القرار', 'Decision'], ['المسئول', 'Owner'], ['ما يُتبادل', 'What is exchanged'], ['المعيار', 'Standard']), [
    row(['تبادل السجلات الصحية', 'Health record exchange'], LINK, ['التحول الرقمي', 'Digital transformation'], ['ملخص الملف', 'Record summary'], ['HL7 FHIR', 'HL7 FHIR']),
    row(['نظام إدارة المستشفى', 'Hospital system'], LINK, ['مدير المستشفى', 'Hospital director'], ['الدخول والخروج والطلبات', 'Admissions, discharges and orders'], ['HL7 FHIR', 'HL7 FHIR']),
    row(['نظام المعمل', 'Laboratory system'], LINK, ['مدير المعمل', 'Laboratory manager'], ['الطلب والنتيجة', 'Orders and results'], ['LOINC', 'LOINC']),
    row(['نظام الأشعة', 'Imaging system'], KEEP, ['مدير الأشعة', 'Imaging manager'], ['رابط الصورة والتقرير', 'Image link and report'], ['DICOM', 'DICOM']),
    row(['الروشتة الإلكترونية', 'E-prescription'], MOVE, ['الصيدلة', 'Pharmacy'], ['الأدوية المصروفة', 'Dispensed medicines'], ['HL7 FHIR', 'HL7 FHIR']),
    row(['المشتريات', 'Procurement'], LINK, ['إدارة العقود', 'Contracts'], ['الأوامر والاستلام', 'Orders and receipts'], ['واجهة موثقة', 'Documented interface']),
    row(['المواليد والوفيات', 'Births and deaths'], LINK, ['السجل المدني', 'Civil registry'], ['الإخطار ورقمه', 'Notice and its number'], ['واجهة موثقة', 'Documented interface']),
    row(['شئون العاملين', 'Staff records'], MOVE, ['شئون العاملين', 'Staff affairs'], ['الوظيفة والمؤهل', 'Post and qualification'], ['ملف موحد', 'One agreed file']),
    row(['ملفات الحصر المنفصلة', 'Separate counting sheets'], END, ['كل إدارة', 'Each department'], ['آخر رصيد معتمد', 'Last approved figures'], ['ملف موحد', 'One agreed file']),
  ]),
  table('stages', 'المراحل', 'Stages', row(['المرحلة', 'Stage'], ['شروط البدء', 'To start'], ['شروط الانتهاء', 'To finish'], ['من يوقّع', 'Who signs']), [
    row(['{directorate.a} واحدة', 'One {directorate}'], ['مراجعة قانونية وأمنية، وقياس قبلي', 'Legal and security review, and a baseline'], ['90 يومًا دون خلل يمس المرضى', '90 days with no fault that affects patients'], ['مدير {directorate}', '{Directorate} director']),
    row(['{governorate.a} واحدة', 'One {governorate}'], ['نجاح المرحلة الأولى، وتدريب الفرق', 'Stage one passed, and teams trained'], ['تحسن المؤشرات عن القياس القبلي', 'Indicators better than the baseline'], ['رئيس {sector}', '{Sector} head']),
    row(['كل {governorates}', 'All {governorates}'], ['ميزانية معتمدة وفريق حكومي دائم', 'Approved budget and a permanent public team'], ['توقف الأنظمة المكررة', 'Duplicate systems retired'], ['{leader}', '{Leader}']),
  ]),
  table('before', 'قبل وبعد', 'Before and after', row(['المؤشر', 'Indicator'], ['قبل', 'Before'], ['المستهدف', 'Target']), goals.map((g) => [g.name, l(...BEFORE), g.target])),
  table('cost', 'التكلفة لمدة 5 سنوات', 'Cost over 5 years', row(['البند', 'Item'], ['التكلفة', 'Cost']), ([['البناء', 'Build'], ['الاستضافة', 'Hosting'], ['الأمان', 'Security'], ['الربط', 'Integration'], ['الأجهزة', 'Devices'], ['التدريب', 'Training'], ['الدعم', 'Support']] as [string, string][]).map((x) => row(x, LATER))),
  table('own', 'الملكية', 'Ownership', row(['البند', 'Item'], ['القاعدة', 'Rule']), [
    row(['البيانات والكود', 'Data and source code'], ['ملك الدولة', 'Owned by the state']), row(['التوثيق', 'Documentation'], ['كامل قبل كل تسليم', 'Complete before each handover']),
    row(['التشغيل', 'Operation'], ['فريق حكومي يتدرب ثم يتسلم', 'A public team trains, then takes over']), row(['الخروج من المورد', 'Leaving a supplier'], ['خطة مكتوبة وتصدير كامل للبيانات', 'A written plan and a full data export']),
  ]),
  table('stay', 'استمرار الخدمة', 'Continuity', row(['البند', 'Item'], ['القيمة المقترحة', 'Proposed value']), [
    row(['أقصى توقف لخدمة حرجة', 'Longest stop of a critical service'], ['ساعة واحدة', '1 hour']), row(['أقصى فقد للبيانات', 'Most data that may be lost'], ['5 دقائق', '5 minutes']),
    row(['نسخة احتياطية', 'Backup'], ['كل يوم', 'Every day']), row(['تجربة الاستعادة', 'Restore test'], ['كل 3 أشهر', 'Every 3 months']), row(['العمل دون إنترنت', 'Working offline'], ['قراءات الزيارات تُحفظ ثم تُرسل', 'Visit readings are kept, then sent']),
  ]),
  table('adopt', 'ما يبقى وما يتغير', 'What stays, what changes', row(['يبقى', 'Stays'], ['يتغير', 'Changes']), [
    row(['الملف الواحد', 'One record'], ['الأسماء والهيكل', 'Names and structure']), row(['الضوابط والسجل المختوم', 'Controls and the sealed log'], ['القوانين وحدود الاعتماد', 'Laws and approval limits']),
    row(['مسار الطلب ومسئوله', 'A request’s route and owner'], ['الخدمات ومددها', 'Services and their times']), row(['حساب المؤشرات', 'How indicators are counted'], ['المؤشرات ومستهدفاتها', 'Indicators and targets']),
    row(['اللغتان', 'Both languages'], ['العملة والتقويم والعطلات', 'Currency, calendar and rest days']),
  ]),
]
