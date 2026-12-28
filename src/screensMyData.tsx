import { l } from './rules'
import { studiesWith } from './study'
import { Label } from './screensStudy'
import { Btn, Pill, T, useApp } from './ui'

/** What research did with a person’s record, and the two choices that are theirs alone. */
export function MyData() {
  const { s, d } = useApp(), pid = s.user, no = s.rs.no.includes(pid), ask = s.rs.ask.includes(pid), xs = studiesWith(s, pid)
  return <><section className="card"><h3><T ar="استخدام بياناتي في الأبحاث" en="Use of my data in research" /></h3><p className="small"><T ar="دون اسمك أو رقمك. لا يؤثر اختيارك على علاجك." en="Without your name or number. Your choice never affects your care." /></p><div className="row"><Pill tone={no ? 'red' : 'green'} x={no ? l('غير مسموح', 'Not allowed') : l('مسموح', 'Allowed')} /><Btn kind={no ? '' : 'fill'} x={no ? l('اسمح بها مرة أخرى', 'Allow it again') : l('لا تستخدم بياناتي في الأبحاث', 'Do not use my data in research')} go={() => d({ t: 'rsNo', on: !no })} /></div><p className="small muted"><T ar="يسري على الدراسات القادمة، إلا ما ينص عليه القانون." en="It covers future studies, except where the law says otherwise." /></p></section>
    <section className="card"><h3><T ar="دعوتي إلى دراسة" en="Inviting me to a study" /></h3><p className="small"><T ar="المنصة ترسل الدعوة. الباحث لا يرى رقمك." en="The platform sends the invitation. The researcher never sees your number." /></p><div className="row"><Pill tone={ask ? 'green' : 'gray'} x={ask ? l('مسموح', 'Allowed') : l('مغلق', 'Off')} /><Btn x={ask ? l('أغلقها', 'Turn it off') : l('يمكن دعوتي', 'I may be invited')} go={() => d({ t: 'rsAsk', on: !ask })} /></div></section>
    <section className="card"><h3><T ar="دراسات دخلت فيها بياناتي" en="Studies my data entered" /></h3>{xs.length ? xs.map((x) => <div key={x.id} className="card soft"><b><T x={x.title} /></b><p className="small">{x.plain ? <><T ar="النتيجة:" en="Result:" /> <T x={x.plain} /></> : <T ar="لم تُنشر نتيجة بعد" en="No result is published yet" />}</p></div>) : <p className="small muted"><T ar="لا توجد دراسات" en="No studies" /></p>}{xs.some((x) => x.plain) ? <Label /> : null}<div><Btn kind="sm" ar="السجل العام للدراسات" en="Public register of studies" go={() => d({ t: 'nav', to: 'published' })} /></div></section></>
}
