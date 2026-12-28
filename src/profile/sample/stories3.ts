import { l } from '../../rules'
import { newQuery, type Query } from '../../report'
import type { Action } from '../../state'
import { NODES } from '../../org'
import { CHECKS } from '../../checks'
import type { Story } from './stories'

// Stories that start from a figure and end with what changed.
const END = { cap: l('انتهت القصة. جرّب الخدمة بنفسك.', 'End of the story. Try the service yourself.'), run: [{ t: 'nav', to: 'finale' }] as Action[] }
const st = (ar: string, en: string, ...run: Action[]) => ({ cap: l(ar, en), run }), as = (id: string): Action => ({ t: 'sign', id }), see = (q: Query): Action[] => [{ t: 'rpAsk', q }, { t: 'nav', to: 'reports' }], desk: Action = { t: 'nav', to: 'roles' }
const split = CHECKS[0].run(30).map((h) => `1:${h.rows[0]}`)
const doses: Query = { ...newQuery('16', 'mal'), by: 'dep' }, inside: Query = { ...doses, dep: 'med', by: 'why' }, unit: Query = newQuery('29', 'dma'), sugar: Query = newQuery('2', 'dmb')
const ALL: Story[] = [
  { id: 'doses', title: l('كم مريضًا فوّت جرعته؟', 'How many missed a dose?'), sub: l('من سؤال إلى سبب، ثم تكليف وقياس', 'From a question to a cause, a task and a new measure'), steps: [
    st('سأل مدير المستشفى بالكلام. الجرعات الفائتة في الباطنة أعلى من باقي الأقسام.', 'The hospital director asks in words. Internal medicine misses more doses than the other departments.', as('hhead@f:mal'), ...see(doses)),
    st('لماذا؟ أغلبها لأن الدواء غير متوفر ليلًا.', 'Why? Mostly because the medicine is not available at night.', ...see(inside)),
    st('كلّف مدير الصيدلية، والرقم وموعد قياسه داخل التكليف.', 'The pharmacy director gets a task that carries the figure and its next date.', { t: 'rpTask', q: { ...doses, dep: 'med' }, to: 'hpharm@f:mal', what: 'توفير أدوية الباطنة في نوبة الليل' }, as('hpharm@f:mal'), desk),
    st('جهّزت الصيدلية رصيدًا لليل في القسم.', 'The pharmacy prepares night stock in the department.', { t: 'rpDone', id: '@', reply: 'رصيد ليلي في القسم، ويُراجع كل صباح' }, desk),
    st('بعد شهر قيس الرقم مرة أخرى، وانخفض.', 'A month later the figure is measured again, and it is lower.', as('hhead@f:mal'), { t: 'rpAgain', id: '@' }, desk), END] },
  { id: 'voices', title: l('أين يشتكي الناس فعلًا؟', 'Where do people really complain?'), sub: l('العدد وحده يضلل', 'A count alone misleads'), steps: [
    st('عدد الشكاوى أعلى في الأماكن الأكبر.', 'The number of complaints is higher in larger places.', as('under@gov:dma'), ...see({ ...unit, as: 'count' })),
    st('لكل 1,000 زيارة، وحدة النور من الأقل. ووحدة الوادي لا بيانات عنها.', 'Per 1,000 visits, Al-Nour unit is among the lowest. Al-Wadi unit has no data.', ...see(unit)),
    st('غياب الشكاوى ليس خبرًا جيدًا. طُلبت زيارة للوحدة.', 'No complaints is not good news. A visit to the unit is requested.', ...see({ ...unit, at: 'del' }), { t: 'rpTask', q: { ...unit, at: 'dma' }, to: 'pcare@gov:dma', what: 'زيارة وحدة الوادي ومعرفة سبب غياب الشكاوى والتقييم', fix: true }),
    st('وصلت الزيارة إلى الرعاية الأساسية.', 'Primary care receives the visit task.', as('pcare@gov:dma'), desk),
    st('زارت الوحدة، ووضعت رمز التقييم في مكان ظاهر.', 'They visit, and put the rating code where people see it.', { t: 'rpDone', id: '@', reply: 'رمز التقييم في الاستقبال، وموظف مسئول عنه' }, desk), END] },
  { id: 'gaps', title: l('رقم لا يُبنى عليه قرار', 'A figure too weak for a decision'), sub: l('أصلح البيانات قبل أن تقرر', 'Fix the data before deciding'), steps: [
    st('انخفض انضباط السكر فجأة في {governorate} الثانية.', 'Diabetes control falls suddenly in the second {governorate}.', as('minister@top'), ...see({ ...newQuery('2'), by: 'place' })),
    st('الرقم رمادي: ثلث السجلات ناقص. قد يكون الانخفاض في التسجيل لا في المرضى.', 'The figure is grey: a third of records are incomplete. The fall may be in recording, not in patients.', ...see(sugar)),
    st('وجّه {leader} باستكمال البيانات أولًا، دون قرار على الرقم.', '{Leader} asks for complete data first, with no decision on the figure.', { t: 'rpTask', q: sugar, to: 'under@gov:dmb', what: 'استكمال نتائج السكر التراكمي الناقصة', fix: true }, desk), END] },
  { id: 'audit3', title: l('سؤال من المراجعة، لا اتهام', 'A question from audit, not an accusation'), sub: l('ثلاث نتائج، وملاحظة واحدة', 'Three results, one finding'), steps: [
    st('فحص تقسيم الشراء كل الطلبات، ووجد ثلاث حالات تحتاج إلى تفسير.', 'The split purchase check read every request and found three that need an explanation.', as('auditor@n28'), { t: 'ckLook', ck: '1' }, { t: 'nav', to: 'checks' }),
    st('سأل المراجع المستشفى عن الثلاث.', 'The auditor asks the hospital about all three.', ...split.map((key): Action => ({ t: 'ckAsk', key, q: 'لماذا طُلب الصنف مرتين من المورد نفسه؟' })), { t: 'nav', to: 'checks' }),
    st('رد مدير المستشفى: طلبان لقسمين مختلفين، والثالث للمخزن نفسه.', 'The director replies: two were for different departments, the third for the same store.', as('hhead@f:mal'), { t: 'ckReply', key: split[0], text: 'طلبان لقسمي الجراحة والرعاية، ومعهما طلب كل قسم' }, { t: 'ckReply', key: split[1], text: 'طلبان لقسمي الجراحة والأطفال، ومعهما طلب كل قسم' }, { t: 'ckReply', key: split[2], text: 'الطلبان للمخزن، ولم يُجمعا في طلب واحد' }, desk),
    st('أُغلقت حالتان بسبب، وأصبحت الثالثة ملاحظة وتوصية.', 'Two are closed with a reason. The third becomes a finding with advice.', as('auditor@n28'), { t: 'ckClose', key: split[0], why: 'قسمان مختلفان بطلبين موثقين' }, { t: 'ckClose', key: split[1], why: 'قسمان مختلفان بطلبين موثقين' }, { t: 'ckNote', key: split[2], note: { is: 'طلبان للمخزن خلال 4 أيام', rule: 'الاحتياج الواحد في طلب واحد', cause: 'لا خطة شهرية للصنف', risk: 'موافقة أقل من المستوى المطلوب', fix: 'خطة شراء شهرية للأصناف المتكررة' } }, { t: 'nav', to: 'checks' }),
    st('نفّذ المستشفى التوصية.', 'The hospital carries out the advice.', as('hhead@f:mal'), { t: 'ckDid', key: split[2], text: 'خطة شهرية معتمدة للأصناف المتكررة' }, desk),
    st('تحقق مراجع آخر من التنفيذ، وليس من كتب الملاحظة.', 'A different auditor verifies it, not the one who wrote the finding.', as('head@n28'), { t: 'ckEnd', key: split[2], ok: true }, { t: 'nav', to: 'checks' }), END] },
]
export const REPORT_STORIES = NODES.some((n) => n.n === 99) ? ALL : []
