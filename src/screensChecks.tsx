import { useState } from 'react'
import { capNow, type Cap } from './accounts'
import { allHits, AUDIT_HEAD, caseOf, checkOf, CHECKS, CK_GROUP, CK_ST, falseShare, hitsOf, inAudit, limitOf, riskOf, sampleOf, seenBy, type Check, type CkCase, type CkGroup, type Hit } from './checks'
import { placeName, titleOf } from './people'
import { BOOKS } from './profile/sample/books'
import { l, type L } from './rules'
import { StopCard } from './screensHospital'
import { Btn, day, N, NOW, Pill, Rows, T, useApp, useT } from './ui'

const site = (at: string) => placeName(`f:${at}`), money = (n: number): L => l(`${n.toLocaleString('en')} {money.a}`, `${n.toLocaleString('en')} {pounds}`)
const PARTS: [keyof Omit<NonNullable<CkCase['note']>, 'by'>, L][] = [['is', l('الوضع', 'What we found')], ['rule', l('المعيار', 'What should be')], ['cause', l('السبب', 'Cause')], ['risk', l('الأثر', 'Effect')], ['fix', l('التوصية', 'Advice')]]
const tone = (st: CkCase['st'] | 'new') => (st === 'closed' || st === 'end' ? 'green' : st === 'note' ? 'red' : 'yellow') as 'green' | 'red' | 'yellow'
const Text = ({ x, v, set }: { x: L; v: string; set: (v: string) => void }) => <label className="field"><T x={x} /><input value={v} onChange={(e) => set(e.target.value)} /></label>

/** One question, from the check to the verified fix. Everyone sees only the step that is theirs. */
export function CaseCard({ y, c, audit }: { y: CkCase; c: Cap; audit: boolean }) {
  const { d } = useApp(), [text, setText] = useState(''), [note, setNote] = useState<Record<string, string>>({}), [form, setForm] = useState(false), mine = y.to === c.id, late = ['asked', 'note'].includes(y.st) && NOW > y.due
  return <div className="stack"><div className="row"><Pill tone={tone(y.st)} x={CK_ST[y.st]} />{late ? <Pill tone="red" x={l('متأخر', 'Late')} /> : null}<span className="small muted"><T x={titleOf(y.to)} /> · <N>{day(y.due)}</N></span></div>
    <p><T ar="السؤال:" en="Question:" /> {y.ask}</p>{y.reply ? <p><T ar="الرد:" en="Reply:" /> {y.reply}</p> : null}{y.why ? <p><T ar="سبب الإغلاق:" en="Closed because:" /> {y.why}</p> : null}
    {y.note ? PARTS.map(([k, n]) => <div key={k} className="line small"><T x={n} /><b>{y.note![k]}</b></div>) : null}{y.did ? <p><T ar="ما نُفّذ:" en="What was done:" /> {y.did}</p> : null}
    {mine && (y.st === 'asked' || y.st === 'note') ? <><Text x={y.st === 'asked' ? l('الرد ودليله', 'Your reply and its proof') : l('ما نُفّذ من التوصية', 'What was done')} v={text} set={setText} /><div><Btn kind="fill" ar="أرسل" en="Send" disabled={text.trim().length < 5} go={() => { d({ t: y.st === 'asked' ? 'ckReply' : 'ckDid', key: y.key, text }); setText('') }} /></div></> : null}
    {audit && y.st === 'back' ? form ? <>{PARTS.map(([k, n]) => <Text key={k} x={n} v={note[k] ?? ''} set={(v) => setNote({ ...note, [k]: v })} />)}<div><Btn kind="fill" ar="سجّل الملاحظة" en="Record the finding" go={() => d({ t: 'ckNote', key: y.key, note: { is: '', rule: '', cause: '', risk: '', fix: '', ...note } })} /></div></> : <><Text x={l('سبب الإغلاق', 'Why it is closed')} v={text} set={setText} /><div className="row"><Btn ar="أغلقه" en="Close it" disabled={text.trim().length < 5} go={() => d({ t: 'ckClose', key: y.key, why: text })} /><Btn kind="fill" ar="اكتب ملاحظة" en="Write a finding" go={() => setForm(true)} /></div></> : null}
    {audit && y.st === 'done' ? <div className="row"><Btn kind="fill" ar="تحققت من التنفيذ" en="Verified" go={() => d({ t: 'ckEnd', key: y.key, ok: true })} /><Btn ar="لم يكتمل" en="Not complete" go={() => d({ t: 'ckEnd', key: y.key, ok: false })} /></div> : null}</div>
}
function HitCard({ h, c }: { h: Hit; c: Cap }) {
  const { s, d } = useApp(), y = caseOf(s, h.key), rows = BOOKS.filter((x) => h.rows.includes(x.id)), [q, setQ] = useState(''), [why, setWhy] = useState(''), pid = rows.find((x) => x.pid)?.pid, open = s.chk.opens.find((x) => x.pid === pid)
  return <div className="card soft"><div className="row between"><b><T x={h.say} /></b>{h.amt ? <T x={money(h.amt)} /> : null}</div><p className="small"><T x={site(h.at)} /> · <T ar="سجلات:" en="Records:" /> <span className="ltr">{h.rows.slice(0, 4).join(', ')}{h.rows.length > 4 ? ` +${h.rows.length - 4}` : ''}</span></p>
    {y ? <CaseCard y={y} c={c} audit /> : <><Pill tone="yellow" x={CK_ST.new} /><Text x={l('سؤال للإدارة', 'Question for the place')} v={q} set={setQ} /><div><Btn kind="fill" ar="اسأل الإدارة" en="Ask the place" disabled={!q.trim()} go={() => d({ t: 'ckAsk', key: h.key, q })} /></div></>}
    {pid ? open ? <p className="small"><T ar={`الرمز مفكوك حتى ${day(open.until)}، والوصول مسجل.`} en={`Uncovered until ${day(open.until)}, and the access is logged.`} /></p> : <details className="small"><summary><T ar={`المريض ${pid}: فك الرمز`} en={`Patient ${pid}: uncover the code`} /></summary><Text x={l('السبب، لمدة 3 أيام', 'Reason, for 3 days')} v={why} set={setWhy} /><Btn kind="sm" ar="فك الرمز" en="Uncover" go={() => d({ t: 'ckOpen', pid, why, days: 3 })} /></details> : null}</div>
}
function Limit({ k, c }: { k: Check; c: Cap }) {
  const { s, d } = useApp(), [v, setV] = useState(''), [why, setWhy] = useState(''), ask = s.chk.asked.find((x) => x.ck === k.id)
  if (k.v === undefined) return null
  return <details className="small"><summary><T ar="الحد ومن يعتمده" en="The limit and who approves it" /></summary>{ask ? <><p><T ar={`حد مقترح: ${ask.v}. السبب: ${ask.why}`} en={`Proposed limit: ${ask.v}. Reason: ${ask.why}`} /></p>{c.id === AUDIT_HEAD ? <Btn kind="sm fill" ar="اعتمد الحد" en="Approve the limit" go={() => d({ t: 'ckAllow', ck: k.id })} /> : <Pill tone="yellow" x={l('ينتظر رئيس المراجعة', 'Waiting for the head of audit')} />}</>
    : <><Text x={l('حد جديد', 'New limit')} v={v} set={setV} /><Text x={l('السبب', 'Reason')} v={why} set={setWhy} /><Btn kind="sm" ar="اقترح الحد" en="Propose it" go={() => d({ t: 'ckLimit', ck: k.id, v: +v, why })} /></>}</details>
}
function Paper({ k }: { k: Check }) {
  const { s } = useApp(), [seed, setSeed] = useState('2026'), xs = sampleOf(k, +seed || 0), cs = s.chk.cases.filter((x) => x.ck === k.id && x.note)
  return <section className="card a4"><h2><T ar="ورقة عمل:" en="Working paper:" /> <T x={k.name} /></h2><div className="line"><T ar="الهدف" en="Aim" /><b><T x={k.rule(limitOf(s, k))} /></b></div><div className="line"><T ar="المجتمع كله" en="Whole population" /><b><N>{seenBy(k)}</N></b></div><div className="line"><T ar="ما يحتاج إلى تفسير" en="Needs an explanation" /><b><N>{hitsOf(s, k).length}</N></b></div>
    <label className="field no-print"><T ar="رقم بداية العينة" en="Sample starting number" /><input inputMode="numeric" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, '').slice(0, 9))} /></label><p className="small"><T ar={`عينة إضافية من ${xs.length} سجلات، يعيدها أي مراجع بالرقم نفسه:`} en={`An extra sample of ${xs.length} records. The same number draws it again:`} /></p><p className="small ltr">{xs.join(', ')}</p>
    {cs.length ? cs.map((y) => <div key={y.key} className="card soft">{PARTS.map(([p, n]) => <div key={p} className="line small"><T x={n} /><b>{y.note![p]}</b></div>)}</div>) : <p className="small muted"><T ar="لا ملاحظات مسجلة بعد" en="No findings recorded yet" /></p>}<div className="no-print"><Btn kind="sm" ar="اطبع" en="Print" go={() => window.print()} /></div></section>
}
function Summary() {
  const { s } = useApp(), xs = allHits(s), notes = s.chk.cases.filter((x) => x.note), late = notes.filter((x) => x.st === 'note' && NOW > x.due), by = (Object.keys(CK_GROUP) as CkGroup[]).map((g) => ({ g, n: CHECKS.filter((c) => c.group === g).reduce((t, c) => t + hitsOf(s, c).length, 0) }))
  return <section className="card a4"><h2><T ar="تقرير المراجعة" en="Audit report" /></h2><p className="small muted"><T ar="بيانات توضيحية. لا أسماء في هذا الملخص." en="Illustrative data. No names in this summary." /></p>
    {([[l('سجلات فُحصت', 'Records checked'), BOOKS.length], [l('تحتاج إلى تفسير', 'Need an explanation'), xs.length], [l('أُغلقت بعد الرد', 'Closed after the reply'), s.chk.cases.filter((x) => x.st === 'closed').length], [l('ملاحظات', 'Findings'), notes.length], [l('توصيات متأخرة', 'Late advice'), late.length]] as [L, number][]).map(([n, v]) => <div key={n.en} className="line"><T x={n} /><b><N>{v.toLocaleString('en')}</N></b></div>)}<div className="line"><T ar="قيمة تحتاج إلى تفسير" en="Value that needs an explanation" /><b><T x={money(riskOf(s))} /></b></div>
    <Rows heads={[l('الموضوع', 'Topic'), l('العدد', 'Number')]} rows={by.map((x) => [CK_GROUP[x.g], l(`${x.n}`, `${x.n}`)])} />{late.map((y) => <div key={y.key} className="line small"><b>{y.note!.fix}</b><T x={titleOf(y.to)} /></div>)}<div className="no-print"><Btn kind="sm" ar="اطبع" en="Print" go={() => window.print()} /></div></section>
}
function Access({ c }: { c: Cap }) {
  const { s, d } = useApp(), xs = s.chk.seen
  return <section className="card"><h2><T ar="ما فتحه المراجعون" en="What auditors opened" /></h2><p className="small muted"><T ar="يراجعه رئيس المراجعة ومسئول الخصوصية." en="Reviewed by the head of audit and the privacy officer." /></p>{xs.length ? xs.map((x, i) => <div key={i} className="line small"><span><T x={x.what} /><br /><T x={titleOf(x.by)} /></span><span><N>{day(x.ts)}</N> {x.ok ? <Pill tone="green" x={l('رُوجع', 'Reviewed')} /> : null}</span></div>) : <p className="small muted"><T ar="لا دخول بعد" en="Nothing opened yet" /></p>}{c.id === AUDIT_HEAD || c.id.startsWith('privacy@') ? <div><Btn kind="fill" ar="راجعت الدخول" en="Reviewed" go={() => d({ t: 'ckSeen' })} /></div> : null}</section>
}
const TABS: [string, L][] = [['run', l('الفحوص', 'Checks')], ['open', l('المفتوح', 'Open')], ['paper', l('ورقة العمل', 'Working paper')], ['sum', l('التقرير', 'Report')], ['seen', l('دخول المراجعين', 'Auditors’ access')]]
export function Checks() {
  const { s, d } = useApp(), t = useT(), c = capNow(s), [tab, setTab] = useState('run'), [at, set] = useState(s.story ? '1' : ''), k = CHECKS.find((x) => x.id === at)
  if (!c || !inAudit(c)) return c?.id.startsWith('privacy@') ? <Access c={c} /> : <><p className="card"><T ar="المراجعة تسأل، وأنت ترد بدليل. السؤال ليس اتهامًا." en="Audit asks and you answer with proof. A question is no accusation." /></p>{c ? <AuditAsks c={c} /> : null}<StopCard /></>
  const cases = s.chk.cases.filter((x) => !['closed', 'end'].includes(x.st)), pick = (id: string) => { set(at === id ? '' : id); if (at !== id) d({ t: 'ckLook', ck: id }) }
  return <><div className="row" role="group">{TABS.map(([id, n]) => <Btn key={id} kind="sm" x={n} pressed={tab === id} go={() => setTab(id)} />)}</div>
    {tab === 'run' ? <>{(Object.keys(CK_GROUP) as CkGroup[]).map((g) => <section key={g} className="card"><h2><T x={CK_GROUP[g]} /></h2>{CHECKS.filter((x) => x.group === g).map((x) => { const hs = hitsOf(s, x), f = falseShare(s, x.id), left = hs.filter((h) => !caseOf(s, h.key)).length; return <div key={x.id} className="stack"><button type="button" className="task" aria-expanded={at === x.id} onClick={() => pick(x.id)}><span className="grow"><b><T x={x.name} /></b><br /><span className="small"><T x={x.rule(limitOf(s, x))} /></span></span><span className="small"><N>{hs.length}</N> <T ar="من" en="of" /> <N>{seenBy(x)}</N>{left ? null : <><br /><T ar="فُرزت" en="All sorted" /></>}</span></button>
      {at === x.id ? <>{f ? <div className="row"><Pill tone={f.tune ? 'red' : 'gray'} x={l(`إنذارات خاطئة: ${f.wrong} من ${f.n}`, `False alarms: ${f.wrong} of ${f.n}`)} />{f.tune ? <Pill tone="red" x={l('يُعاد ضبط الفحص', 'The check needs retuning')} /> : null}</div> : null}{hs.map((h) => <HitCard key={h.key} h={h} c={c} />)}<Limit k={x} c={c} /></> : null}</div> })}</section>)}</>
      : tab === 'open' ? cases.length ? cases.map((y) => <section key={y.key} className="card"><h2><T x={checkOf(y.ck).name} /></h2><p className="small"><T x={site(y.at)} /></p><CaseCard y={y} c={c} audit /></section>) : <p className="card small muted"><T ar="لا أسئلة مفتوحة" en="No open questions" /></p>
        : tab === 'paper' ? <><label className="field"><T ar="الفحص" en="Check" /><select value={k?.id ?? '1'} onChange={(e) => set(e.target.value)}>{CHECKS.map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select></label><Paper k={k ?? CHECKS[0]} /></> : tab === 'sum' ? <Summary /> : <Access c={c} />}<StopCard /></>
}
/** On the desk of whoever was asked: the question, and later the advice to carry out. */
export function AuditAsks({ c }: { c: Cap }) {
  const { s } = useApp(), xs = s.chk.cases.filter((x) => x.to === c.id && ['asked', 'note'].includes(x.st))
  return xs.length ? <section className="card"><h2><T ar="أسئلة المراجعة الداخلية" en="Questions from internal audit" /></h2>{xs.map((y) => <div key={y.key} className="stack"><b><T x={hitsOf(s, checkOf(y.ck)).find((h) => h.key === y.key)?.say ?? checkOf(y.ck).name} /></b><CaseCard y={y} c={c} audit={false} /></div>)}</section> : null
}
