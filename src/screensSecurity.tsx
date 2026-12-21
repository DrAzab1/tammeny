import { CONTROLS } from './controls'
import { count } from './count'
import { l, type L } from './rules'
import type { Screen } from './state'
import { Btn, Pill, T, useApp } from './ui'

const NOW_HAS: { name: L; what: L; to: Screen; see: L }[] = [
  { name: l('صلاحيات حسب الدور', 'Access by role'), what: l('كل قسم يفتح ملفات المرضى الموجودين لديه فقط، وكل قرار لصاحب الاختصاص وحده.', 'Each department opens only the records of patients it is treating, and each decision belongs to one role.'), to: 'hospital', see: l('جرّب من المستشفى', 'Try it in the hospital') },
  { name: l('سجل مختوم', 'A sealed log'), what: l('كل إجراء مسجّل بصاحبه ووقته، وكل سطر مرتبط بما قبله، فأي تعديل أو حذف يظهر موضعه.', 'Every action is recorded with who and when. Each row is chained to the one before, so any edit or deletion shows where it happened.'), to: 'log', see: l('جرّب العبث بالسجل', 'Try to tamper with it') },
  { name: l('فتح طارئ تتبعه مراجعة', 'Emergency access that is reviewed'), what: l('يمكن فتح ملف مغلق في الطوارئ بسبب مكتوب. تصل كل حالة إلى المراجعة الداخلية، ويرى المريض من فتح ملفه.', 'A locked record can be opened in an emergency with a written reason. Every case goes to Internal Audit, and the patient sees who opened the record.'), to: 'audit', see: l('إلى المراجعة الداخلية', 'To Internal Audit') },
  { name: l('صورة الوجه لا تُحفظ', 'The face image is never stored'), what: l('تعمل الكاميرا على الجهاز نفسه لرصد الرمش وحركة المفاصل، ولا تُحفظ أي صورة ولا تُرسل. ومطابقة الوجه في هذا النموذج محاكاة.', 'The camera works on the device itself to detect a blink or joint movement. No picture is saved or sent. Face matching in this prototype is simulated.'), to: 'physio', see: l('شاهد متابعة الحركة', 'See movement tracking') },
  { name: l('بيانات إدارية فقط للأقسام الإدارية', 'Administrative departments see administrative data only'), what: l('ترى الأقسام الإدارية عدد الخدمات وحالة الزيارة، ولا ترى تشخيصًا ولا تحليلًا ولا دواءً.', 'They see the number of services and the state of a visit, never a diagnosis, a test or a medicine.'), to: 'hospital', see: l('جرّب من قسم إداري', 'Try it as an administrative department') },
]
const NEEDS: [L, L][] = [
  [l('سجل على الخادم', 'A log kept on the server'), l('السجل الآن على جهاز المستخدم. في النظام الحقيقي يُحفظ على خادم مستقل، مع نسخة لا يملك أحد تعديلها.', 'The log now sits on the user’s device. A real system keeps it on a separate server, with a copy nobody can edit.')],
  [l('تشفير', 'Encryption'), l('تشفير البيانات عند النقل وعند الحفظ، وإدارة المفاتيح لدى جهة مسئولة.', 'Data encrypted in transit and at rest, with keys managed by a responsible body.')],
  [l('مراجعة قانونية', 'Legal review'), l('مراجعة وفق قانون حماية البيانات الشخصية رقم 151 لسنة 2020: الموافقة، وحقوق صاحب البيانات، ومدة الحفظ، والإبلاغ عن أي اختراق.', 'Review under Personal Data Protection Law 151 of 2020: consent, the rights of the data subject, retention periods and breach notification.')],
  [l('اختبار أمني', 'Security testing'), l('اختبار اختراق من جهة مستقلة قبل التشغيل، ثم بصورة دورية.', 'An independent penetration test before launch, then at regular intervals.')],
]
/** What protects the data in this demo, and what a real system would still need. */
export function Security() {
  const { d } = useApp()
  return <>
    <div className="card note small"><T ar="هذا النموذج لا يضم أي مريض حقيقي، ولا يرسل بيانات إلى أي خادم. كل ما تكتبه يبقى على جهازك." en="This prototype holds no real patient and sends no data to any server. Whatever you type stays on your device." /></div>
    <h2><T ar="ما يفعله النموذج الآن" en="What the prototype already does" /></h2>
    <div className="grid wide">{NOW_HAS.map((x) => <div key={x.name.en} className="card green"><h3>✓ <T x={x.name} /></h3><p className="small"><T x={x.what} /></p><Btn kind="sm" x={x.see} go={() => d({ t: 'nav', to: x.to })} /></div>)}</div>
    <div className="row"><Btn kind="fill" x={l(`جرّب كسر ${count(CONTROLS.length, 'control', true).ar}`, `Try to break ${count(CONTROLS.length, 'control').en}`)} go={() => d({ t: 'nav', to: 'controls' })} /></div>
    <h2><T ar="ما يحتاجه نظام حقيقي" en="What a real system needs" /></h2>
    <div className="grid wide">{NEEDS.map(([a, b]) => <div key={a.en} className="card"><div className="row between"><h3><T x={a} /></h3><Pill tone="yellow" x={l('قبل أي تشغيل', 'Before any launch')} /></div><p className="small"><T x={b} /></p></div>)}</div>
  </>
}
