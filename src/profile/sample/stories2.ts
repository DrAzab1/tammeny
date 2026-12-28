import { stepAt, kgOf, tryData, workOf } from '../../work'
import { colleague } from '../../accounts'
import { headFor } from '../../duty'
import { playerOf } from '../../accounts'
import { holder, type Tx } from '../../flow'
import { NODES } from '../../org'
import { l, type L } from '../../rules'
import type { Action, State } from '../../state'
import type { Step, Story } from './stories'

// Stories of the new paths. Each step is done by the person who holds it, on the same request, with invented values.
type Data = Record<string, string>
const say = (ar: string, en: string): L => l(ar, en)
/** Opens a request as this person. */
const ask = (by: string, type: string, pid?: string, data?: Data, title?: string): Action[] => [{ t: 'sign', id: by }, { t: 'txStart', type, p: { title: title ?? workOf(type)?.sample.ar ?? type, ...(pid ? { pid } : {}), ...(workOf(type)?.first.length || data ? { data: { ...tryData(workOf(type)?.first ?? [], Date.now()), ...data } } : {}) } }]
/** The next steps of the newest request of this kind, each signed in as the person it waits for. */
const go = (type: string, from: number, n = 1, data: Data = {}): Action[] => Array.from({ length: n }, (_, i) => workOf(type)?.at[from + i]).flatMap((at): Action[] => [{ t: 'sign', id: `@${type}` }, { t: 'nav', to: 'hub' }, { t: 'hub', tab: 'mine', sel: `@${type}` }, ...(at?.many ? [{ t: 'txRow', id: `@${type}`, data } as Action] : []), { t: 'txAct', id: `@${type}`, op: 'ok', p: { data } }])
const st = (ar: string, en: string, ...run: Action[][]): Step => ({ cap: say(ar, en), run: run.flat() })
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
const END: Step = { cap: say('انتهت القصة. جرّب الخدمة بنفسك.', 'End of the story. Try the service yourself.'), run: [{ t: 'nav', to: 'finale' }] }

const ALL: Story[] = [
  { id: 'nutrition', title: say('مريض يفقد وزنه', 'A patient losing weight'), sub: say('من فحص الدخول إلى عيادة التغذية', 'From the admission check to the nutrition clinic'), steps: [
    st('فحصت الممرضة خطر سوء التغذية عند الدخول. نقص الوزن ظاهر، فوصل الطلب إلى أخصائي التغذية.', 'The nurse screens on admission. Weight loss shows, so the dietitian is asked.', ask('nurse@f:mal', 'diet1', 'r2'), go('diet1', 0, 1, { loss: 'yes', eat: '3' })),
    st('قيّم أخصائي التغذية الحالة، ووجد أن البلع غير آمن.', 'The dietitian assesses the patient and finds swallowing unsafe.', go('diet1', 1, 1, { swallow: 'no' })),
    st('كتب الخطة والهدف، واعتمدها الاستشاري.', 'The plan and goal are written, and the consultant approves them.', go('diet1', 2, 2)),
    st('أكد الطبيب مكان الأنبوب قبل أي تغذية.', 'The doctor confirms the tube position before any feeding.', ask('diet@f:mal', 'diet3', 'r2'), go('diet3', 0, 1)),
    st('بدأت التغذية، وسُجّل كل يوم ما وصل فعلًا.', 'Feeding starts, and what was really received is recorded daily.', go('diet3', 1, 2), go('diet1', 4, 1)),
    st('تحسّن الوزن، وعاد المريض إلى الأكل بالفم.', 'Weight improves, and the patient returns to eating.', go('diet3', 3, 1), go('diet1', 5, 1)),
    st('خرج المريض بنظام مكتوب للمنزل.', 'The patient goes home with a written diet.', go('diet1', 6, 1)),
    st('تابعته عيادة التغذية حتى تحقق الهدف.', 'The nutrition clinic follows up until the goal is reached.', ask('pt:r2', 'm51', 'r2'), go('m51', 0, 3)), END] },
  { id: 'antibiotic', title: say('مضاد حيوي لمريض كلى', 'An antibiotic for a kidney patient'), sub: say('من مطابقة الدخول إلى تثقيف الخروج', 'From the admission match to teaching at discharge'), steps: [
    st('طابق الصيدلي الإكلينيكي أدوية المنزل مع أوامر الدخول. وجد دواءً ناقصًا.', 'The clinical pharmacist matches home medicines with the orders. One is missing.', ask('cpharm@f:mal', 'ph1', 'r3'), go('ph1', 0, 1)),
    st('كتب الطبيب السبب، وأصبحت القائمة مؤكدة.', 'The doctor writes the reason, and the list is confirmed.', go('ph1', 1, 2)),
    st('أوصى الصيدلي بمراجعة الجرعة حسب وظائف الكلى.', 'The pharmacist advises a dose review for kidney function.', ask('cpharm@f:mal', 'ph2', 'r3'), go('ph2', 0, 1, { prob: 'مضاد يحتاج إلى مراجعة مع ضعف الكلى', advice: 'مراجعة الجرعة حسب وظائف الكلى' })),
    st('قبل الطبيب التوصية، وسُجّلت النتيجة.', 'The doctor accepts, and the result is recorded.', go('ph2', 1, 2)),
    st('بعد 48 ساعة وصلت المزرعة، وراجع الفريق المضاد.', 'After 48 hours the culture is back, and the antibiotic is reviewed.', ask('cpharm@f:mal', 'ph5', 'r3'), go('ph5', 0, 3)),
    st('استقر المريض، فتحوّل الدواء من الوريد إلى الفم.', 'The patient is stable, so the medicine moves from vein to mouth.', ask('cpharm@f:mal', 'ph6', 'r3'), go('ph6', 0, 2)),
    st('شرح المريض دواءه بنفسه قبل الخروج.', 'The patient explains the medicine back before going home.', ask('cpharm@f:mal', 'ph11', 'r3'), go('ph11', 0, 2)), END] },
  { id: 'oncology', title: say('مريضة أورام', 'A cancer patient'), sub: say('من اللجنة إلى جلسة آمنة، ثم حرارة في المنزل', 'From the board to a safe session, then a fever at home'), steps: [
    st('قررت لجنة الأورام الخطة، ورأي المريضة مسجل.', 'The tumour board agrees the plan. The patient’s view is recorded.', ask('consult@f:mal', 'on1', 'k2'), go('on1', 0, 3)),
    st('كتب الطبيب بروتوكول الدورة وتاريخ آخر تحليل.', 'The doctor writes the protocol and the date of the last blood test.', ask('doctor@f:mal', 'on2', 'k2'), go('on2', 0, 1, { lab: day(-9) })),
    st('حاول بدء الدورة، فأُوقفت. التحليل قديم.', 'The doctor tries to start the cycle and is stopped. The test is too old.', go('on2', 1, 1, { lab: day(-9) })),
    st('وصل تحليل جديد، فبدأت الدورة.', 'A new test arrives, and the cycle starts.', go('on2', 1, 1, { lab: day(-1) })),
    st('راجع صيدلي الأورام، ثم حضّر زميل، ثم أكد شخص ثانٍ.', 'The oncology pharmacist reviews, a colleague prepares, and a second person confirms.', go('on2', 2, 3)),
    st('تمت الجلسة بتأكيد شخصين عند الكرسي.', 'The session is done, with two people confirming at the chair.', go('on2', 5, 2)),
    st('في المتابعة ظهرت حرارة في المنزل، ففُتحت حالة عاجلة.', 'Follow-up finds a fever at home, so an urgent case is opened.', go('on2', 7, 1, { temp: '39' }), ask('oncnurse@f:mal', 'on3', 'k2')),
    st('عرفت الطوارئ حالتها قبل وصولها. أخذت المضاد خلال ساعة.', 'Emergency knows her case before she arrives. The antibiotic starts within the hour.', go('on3', 0, 2)), END] },
  { id: 'school', title: say('طالب في كشف مدرسي', 'A pupil at the school check'), sub: say('من موافقة الأم إلى رقم مجمع بلا اسم', 'From the mother’s consent to a nameless total'), steps: [
    st('وافقت الأم على الكشف المدرسي لابنها يوسف.', 'The mother agrees to the school check for her son Youssef.', [{ t: 'sign', id: 'pt:h7' }, { t: 'whom', whom: 'child', pid: 'k1' }, { t: 'txStart', type: 'm21', p: { title: 'موافقة على الكشف المدرسي', pid: 'k1' } }]),
    st('وجد طبيب الصحة المدرسية أنيميا، وأخبر الأم.', 'The school doctor finds anaemia and tells the mother.', go('m21', 0, 2, { hb: 'bad', next: 'متابعة في الوحدة وعيادة التغذية' })),
    st('أكدت الوحدة النتيجة، وحددت الخطوة التالية.', 'The unit confirms the result and sets the next step.', [{ t: 'sign', id: 'pt:h7' }, { t: 'whom', whom: 'child', pid: 'k1' }, { t: 'txStart', type: 'm6', p: { title: 'الكشف عن الأنيميا', pid: 'k1' } }], go('m6', 0, 2)),
    st('تابعته عيادة التغذية حتى تحقق الهدف.', 'The nutrition clinic follows him until the goal is reached.', [{ t: 'sign', id: 'pt:h7' }, { t: 'whom', whom: 'child', pid: 'k1' }, { t: 'txStart', type: 'm51', p: { title: 'تغذية لطالب', pid: 'k1', unusual: 'أنيميا في الكشف المدرسي' } }], go('m51', 0, 3)),
    st('ترى إدارة المبادرات العدد فقط، دون اسم.', 'The initiatives department sees the number only, without a name.', [{ t: 'sign', id: 'head@n53' }, { t: 'nav', to: 'work' }]), END] },
  { id: 'employee', title: say('يوم في حياة موظفة', 'An employee’s affairs'), sub: say('إجازة ونوبة وحضور وسؤال عن الراتب', 'Leave, a shift, attendance and a pay question'), steps: [
    st('طلبت الممرضة إجازة، واعتمدها رئيسها.', 'The nurse asks for leave, and her manager approves.', ask('nurse@f:mal', 'leave', undefined, { from: day(10), to: day(14) }, 'إجازة اعتيادية'), go('leave', 0, 2)),
    st('اختارت زميلًا ترخيصه سارٍ، فاعتُمد تبديل النوبة.', 'She picks a colleague with a valid licence, and the swap is approved.', ask('nurse@f:mal', 'e5'), go('e5', 0, 1)),
    st('صُحّح يوم في كشف الحضور بعد اعتماد الرئيس.', 'One day on the attendance sheet is corrected after approval.', ask('nurse@f:mal', 'e4'), go('e4', 0, 2)),
    st('سألت عن بدل نوبة لم يظهر، فروجع البند وصُحّح.', 'She asks about a missing shift allowance. It is checked and corrected.', ask('nurse@f:mal', 'e6'), go('e6', 0, 2)),
    st('كل ما يخصها في صفحة واحدة.', 'Everything of hers is on one page.', [{ t: 'sign', id: 'nurse@f:mal' }, { t: 'nav', to: 'affairs' }]), END] },
  { id: 'convoy', title: say('قافلة طبية', 'A medical convoy'), sub: say('من الاحتياج إلى إحالات وصلت', 'From the need to referrals kept'), steps: [
    st('اختارت الإدارة المكان من الاحتياج، وجهّزت الفريق والأدوية.', 'The department picks the place by need, and prepares the team and medicines.', ask('spec@n111', 'w111_1', undefined, undefined, 'قافلة الشتاء'), go('w111_1', 0, 2)),
    st('أُعلن الموعد، وحجزت فاطمة مكانًا.', 'The date is announced, and Fatma books a place.', go('w111_1', 2, 1), ask('pt:p2', 'm5', 'p2', undefined, 'كشف في قافلة الشتاء'), go('m5', 0, 1)),
    st('في يوم القافلة سُجّل كشفها في ملفها.', 'On convoy day her examination goes into her record.', go('m5', 1, 1), go('w111_1', 3, 1)),
    st('تابعتها الوحدة بعد القافلة.', 'Her unit follows up after the convoy.', go('m5', 2, 1)),
    st('أُغلقت القافلة بعد حصر من وصلوا إلى موعد الإحالة.', 'The convoy closes once kept referrals are counted.', go('w111_1', 4, 2)), END] },
  { id: 'heat', title: say('موجة حر', 'A heat wave'), sub: say('من الرصد إلى الإغلاق بدروس', 'From detection to closing with lessons'), steps: [
    st('رصدت إدارة البيئة موجة حر، وفُتحت أزمة بمهام موزعة.', 'The environment department detects a heat wave. A crisis opens with shared tasks.', ask('spec@n75', 'w75_1', undefined, undefined, 'اشرب الماء وتجنب الشمس وقت الظهر'), go('w75_1', 0, 1), ask('crisis@n41', 'w41_2', undefined, undefined, 'موجة حر هذا الأسبوع'), go('w41_2', 0, 2)),
    st('كتب الإعلام نص الإنذار، واعتُمد قبل نشره.', 'The media department writes the alert, and it is approved before release.', go('w75_1', 1, 2)),
    st('سُجّل أثره على الطوارئ، وتجددت صورة الموقف.', 'Its effect on emergency is recorded, and the situation report is updated.', go('w75_1', 3, 1), go('w41_2', 2, 1)),
    st('أُغلقت الأزمة بدروس، وانتهى الإنذار.', 'The crisis closes with lessons, and the alert ends.', go('w75_1', 4, 1), go('w41_2', 3, 1)),
    st('التنبيه المعتمد أمام المواطن في صفحته.', 'The approved alert is on the citizen’s page.', [{ t: 'sign', id: 'pt:p2' }, { t: 'nav', to: 'roles' }, { t: 'door5', no: 14 }]), END] },
]
const here = (id: string) => { const m = /@n(\d+)$/.exec(id); return !m || NODES.some((n) => n.n === +m[1]) }
/** A story needs its services and its departments. A profile without them does not have the story. */
export const NEW_STORIES: Story[] = ALL.filter((x) => x.steps.every((y) => y.run.every((a) => (a.t === 'txStart' ? a.type === 'leave' || !!workOf(a.type) : a.t !== 'sign' || here(a.id)))))
/** '@type' stands for the newest open request of that type, and for the person it waits for. */
export function resolveWork(a: Action, s: State): Action {
  const id = a.t === 'hub' ? a.sel : 'id' in a ? a.id : null
  if (typeof id !== 'string' || !/^@[a-z]/.test(id) || !['sign', 'hub', 'txAct', 'txRow'].includes(a.t)) return a
  const x = s.tx.filter((y) => y.type === id.slice(1) && holder(y)).reduce<Tx | null>((m, y) => (!m || y.no > m.no ? y : m), null)
  if (!x) return a
  if (a.t === 'sign') { const h = headFor(x) ?? (x.pid ? `pt:${x.pid}` : playerOf(holder(x)!) ?? x.owner!), at = stepAt(x); return { ...a, id: at?.other && x.did?.[x.at - 1] === h ? colleague(h, 2) : h } }
  if (a.t === 'hub') return { ...a, role: holder(x)!, sel: x.id }
  const at = stepAt(x), fill = at ? tryData(at.asks, Date.now(), kgOf(s, x.pid)) : {}
  if (a.t === 'txRow') return { ...a, id: x.id, data: { ...fill, ...a.data } }
  return a.t === 'txAct' ? { ...a, id: x.id, p: { ...a.p, data: { ...fill, ...(at?.many ? x.rows?.at(-1)?.data : {}), ...a.p.data } } } : a
}
