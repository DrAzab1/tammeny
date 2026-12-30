import { mineNow } from './study'
import { isReviewer, rvRows } from './review'
import { claimsIn, WAITING } from './claims'
import { useMemo, useState, type ReactNode } from 'react'
import { hostOf, NO_ACCESS, opens } from './access'
import { capNow, capOf, capsOf, DEMO, doorOf, face, type Cap, type Door } from './accounts'
import { Icon, type IconName } from './Icon'
import { actorOf, owes, waiting } from './mail'
import { MyPowers } from './screensPowers'
import { three } from './now'
import { NODES } from './org'
import { AUTHORITIES, bossOf, nameOfPerson, parse, peopleAt, placeOf, teamOf, titleOf, wardsOf } from './people'
import { DISTRICTS, SAMPLE_GOVS } from './places'
import { TIERS, type Tier } from './posts'
import { FOLLOW, menuOf, stepKey, stepsOf, type Entry } from './profile/main/roles'
import { isMine, nearMe } from './duty'
import { holder, isLateTx, stepName, type Tx } from './flow'
import { typeOf } from './catalog'
import { dueSoon } from './practice'
import { CitizenDoors } from './lazyAnswers'
import { l, type L } from './rules'
import { inAudit, checksLeft } from './checksLeft'
import { Answers, AuditAsks, FigureTasks, Figures3, LeaderFront, StaffAhead } from './lazyAnswers'
import { AS, FOUR } from './profile/main/accounts'
import { hidden, nameTx, RANK, topNow, waitingFor } from './first'
import { taskOf } from './firstTask'
import { owns } from './owners'
import { BODY_DEFS } from './profile/main/bodies'
import { PRIV } from './profile/sample/sites'
import type { Action, State } from './state'
import { Btn, day, N, NOW, T, useApp, useT } from './ui'

type D = (a: Action) => void
/** The same button serves many people, so it opens on the part, body and department of whoever is signed in. */
function fit(s: State, c: Cap, a: Action): Action[] {
  if (a.t === 'seat') return []
  if (a.t === 'hr') return [{ ...a, me: undefined }]
  if (a.t === 'hub') { const has = (id: string | null | undefined) => { const x = s.tx.find((y) => y.id === id); return !!x && isMine(c, x) }; return [{ ...a, role: a.role && c.roles.includes(a.role) ? a.role : c.roles[0], ...(a.sel && !has(a.sel) ? { sel: s.tx.find((x) => has(x.id))?.id ?? null } : {}) }] }
  if (a.t === 'hosp' && a.dept && a.dept !== c.dept) return [{ ...a, dept: undefined, pid: s.patients.find((p) => s.charts[p.id]?.at === c.dept)?.id ?? a.pid }]
  return [a]
}
export const openEntry = (s: State, d: D, x: Pick<Entry, 'to' | 'run'>) => { const c = capNow(s); for (const a of x.run ?? []) for (const b of c ? fit(s, c, a) : [a]) d(b); d({ t: 'nav', to: x.to === 'login' && s.auth.step === 'in' ? 'visits' : x.to }) }
export const openStep = (s: State, d: D, n: number) => {
  const x = stepsOf(s)[n]
  for (const a of x.prep?.(s) ?? []) d(a)
  openEntry(s, d, x); d({ t: 'step', n })
}
/** What this person can open from their own list. */
const fits = (c: Cap, x: Entry) => opens(c, x.to) && (x.to !== 'hr' || (x.run?.some((a) => a.t === 'hr' && a.view === 'board') ? c.lead : !!c.emp))

/** Buttons under one short heading. The same order every time. */
export function Menu({ xs }: { xs: Entry[] }) {
  const { s, d } = useApp()
  return <div className="grid wide">{xs.map((x) => <button type="button" key={x.name.en} className="card pick menu" onClick={() => openEntry(s, d, x)}><Icon n={x.i} size={28} /><b><T x={x.name} /></b></button>)}</div>
}

export const DOORS: { id: Door; i: IconName; name: L; line: L }[] = [
  { id: 'ask', i: 'citizen', name: l('أطلب خدمة', 'I need a service'), line: l('مريض أو مواطن أو ولي أمر', 'Patient, citizen or parent') },
  { id: 'give', i: 'health', name: l('أقدّم خدمة', 'I provide a service'), line: l('طبيب، تمريض، صيدلي، فني، إداري بالمنشأة', 'Doctor, nurse, pharmacist, technician, facility staff') },
  { id: 'work', i: 'office', name: l('العاملون {ministry.by}', '{ministry.a} staff'), line: l('أخصائي، موظف، مراجع، بالديوان أو {directorate} أو الإدارة', 'Specialist, employee or reviewer, at any level') },
  { id: 'lead', i: 'decision', name: l('القيادات', 'Leadership'), line: l('المناصب القيادية من {leader} إلى مدير المنشأة', 'Leading posts, from {leader} to the facility manager') },
  { id: 'body', i: 'between', name: l('الهيئات والجهات', 'Health bodies'), line: l('هيئة، مجلس، نقابة، أو منشأة خاصة', 'Authority, council, syndicate or private facility') },
]
/** Everyone in headquarters and the sample governorates, so any of them can be searched for and signed in. */
function everyone(): string[] {
  const at = (p: string) => peopleAt(p), sites = [...new Set([...DISTRICTS.map((x) => `ds:${x.id}`)].flatMap((x) => teamOf(`dhead@${x}`)).map((x) => parse(x).place).filter((x) => x.startsWith('f:')))], hosp = ['mal', 'min', 'dei'].map((x) => `f:${x}`)
  return [...new Set([...at('top'), ...at('st:pres'), ...at('st:cab'), ...NODES.flatMap((n) => at(`n${n.n}`)), ...Object.keys(AUTHORITIES).flatMap((b) => at(`b:${b}`)), ...PRIV.flatMap((p) => at(`p:${p.id}`)), ...SAMPLE_GOVS.flatMap((g) => at(`gov:${g.id}`)), ...DISTRICTS.flatMap((x) => at(`ds:${x.id}`)), ...sites.flatMap(at), ...hosp.flatMap((h) => [...at(h), ...(placeOf(h.slice(2)).unit ? [] : wardsOf(h.slice(2)).flatMap((w) => peopleAt(h, w)))])])]
}
const plain = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
function SignIn({ door }: { door: Door }) {
  const { s, d } = useApp(), t = useT(), [q, setQ] = useState(''), [at, setAt] = useState(FOUR[door][0]), [body, setBody] = useState(''), [full, setFull] = useState(false), all = useMemo(everyone, []), here = DOORS.find((x) => x.id === door)!
  const wait = useMemo(() => new Map(door === 'lead' ? DEMO.lead.map((id) => [id, s.tx.filter((x) => isMine(capOf(s, id), x)).length]) : []), [door, s])
  const hit = (id: string) => { const f = face(s, id), k = plain(q.trim()); return [f.name.ar, f.name.en, f.title.ar, f.title.en, f.unit.ar, f.unit.en, f.user].some((x) => plain(x).includes(k)) }
  const from = !full ? FOUR[door] : door === 'body' && body ? [...peopleAt(body)] : door === 'lead' ? [...DEMO.lead].sort((a, b) => +!wait.get(a) - +!wait.get(b)) : DEMO[door], short = from.filter((id) => !q.trim() || hit(id)), more = q.trim().length > 1 && door !== 'ask' ? all.filter((id) => !from.includes(id) && doorOf(id) === door && hit(id)).slice(0, 12) : []
  const Row = (id: string) => { const f = face(s, id); return <label key={id} className={`user ${id === at ? 'on' : ''}`}><input type="radio" name="user" checked={id === at} onChange={() => setAt(id)} /><span className="grow"><b><T x={f.name} /></b><span className="small"><T x={f.title} /> · <T x={f.unit} /></span></span><span className="code ltr">{f.user}</span></label> }
  const tiers = door === 'lead' && full ? (Object.keys(TIERS) as Tier[]).sort((a, b) => +(a === 'state') - +(b === 'state')).map((k) => [k, short.filter((id) => capOf(s, id).tier === k)] as const).filter(([, xs]) => xs.length) : null
  return <>
    <h2><T x={here.name} /></h2>
    {door === 'body' && full ? <label className="field"><T ar="الجهة" en="Body" /><select value={body} onChange={(e) => { const v = e.target.value; setBody(v); setAt(v ? peopleAt(v)[0] : FOUR.body[0]) }}><option value="">{t(l('كل الجهات', 'All bodies'))}</option>{[...BODY_DEFS.map((b) => [`b:${b.id}`, b.name] as const), ...PRIV.map((p) => [`p:${p.id}`, p.name] as const)].map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label> : null}
    {full ? <label className="field"><T ar="ابحث بالاسم أو الوظيفة أو اسم المستخدم" en="Search by name, post or username" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(door === 'ask' ? l('مثلًا: كريم', 'e.g. Karim') : l('مثلًا: \u206628.gm.01\u2069', 'e.g. 28.gm.01'))} /></label> : null}
    <div className="card users" role="radiogroup" aria-label={t(l('المستخدمون', 'Users'))}>
      {tiers ? tiers.map(([k, xs]) => <div key={k} className="stack"><h3><T x={TIERS[k]} /></h3>{xs.map(Row)}</div>) : short.map(Row)}
      {more.length ? <div className="stack"><h3><T ar="مستخدمون آخرون" en="Other users" /></h3>{more.map(Row)}</div> : null}
      {short.length || more.length ? null : <p className="muted"><T ar="لا يوجد مستخدم بهذا الاسم." en="No user by that name." /></p>}
    </div>
    {full || (door === 'ask' && FOUR.ask.length === DEMO.ask.length) ? null : <div><Btn ar="ابحث عن وظيفة أخرى" en="Find another job" go={() => setFull(true)} /></div>}
    <div className="enter"><Btn kind="fill" film="enter" x={AS[at] ?? l(`ادخل: ${face(s, at).title.ar}`, `Enter: ${face(s, at).title.en}`)} go={() => d({ t: 'sign', id: at })} /><span className="small"><T ar="دخول تجريبي" en="Demo sign-in" /> · <b><T x={face(s, at).name} /></b></span></div>
  </>
}

interface Block { i: IconName; name: L; n: L | number | null; go: Pick<Entry, 'to' | 'run'>; hot?: boolean }
/** Groups smaller than ten are never shown as a number to management. */
export const hide = (n: number): L | number => (n > 0 && n < 10 ? l('أقل من 10', 'Fewer than 10') : n)
/** At most five blocks, chosen by the kind of work. */
export function blocks(s: State, c: Cap): Block[] {
  if (c.pid) {
    const file = (tab: 'where' | 'services' | 'home' | 'record' | 'privacy'): Entry['run'] => [{ t: 'whom', whom: 'self' }, { t: 'me', tab }]
    return [{ i: 'pin', name: l('أقرب مكان', 'Nearest place'), n: null, go: { to: 'me', run: file('where') } }, { i: 'me', name: l('احجز خدمة', 'Book a service'), n: null, go: { to: 'me', run: file('services') } }, { i: 'papers', name: l('مواعيدي ووثائقي', 'Dates and documents'), n: null, go: { to: 'me', run: file('home') } }, { i: 'heart', name: l('ملفي', 'My record'), n: null, go: { to: 'me', run: file('record') } }, { i: 'sms', name: l('رسائلي', 'My messages'), n: s.msgs.filter((m) => m.pid === c.pid).length, go: { to: 'sms' } }]
  }
  if (c.kind === 'watch') return [{ i: 'decision', name: l('صحة {country} الآن', '{country}’s health now'), n: null, go: { to: 'now' } }, { i: 'hub', name: l('تأخر بين جهتين', 'Late between two bodies'), n: three(s, NOW)[1].xs.length, go: { to: 'now' }, hot: true }, { i: 'rollout', name: l('الجهات', 'The bodies'), n: null, go: { to: 'bodies' } }]
  const wait = s.tx.filter((x) => isMine(c, x)).length, mail = waiting(s, actorOf(s, Date.now())).length + s.circs.filter((x) => owes(x, c.id) || (x.st === 'up' && x.to === c.id)).length, here = c.dept ? s.patients.filter((p) => s.charts[p.id]?.at === c.dept).length : 0
  const xs: (Block | false)[] = [
    c.kind === 'insurer' ? { i: 'claims', name: c.id.startsWith('upre@') ? l('موافقات تنتظر قراري', 'Approvals waiting for me') : l('مطالبات تنتظر قراري', 'Claims waiting for me'), n: c.id.startsWith('upre@') ? s.tx.filter((x) => x.type === 'approval' && holder(x) === 'insurer').length : claimsIn(s, WAITING).length, go: { to: c.id.startsWith('upre@') ? 'cover' : 'claims' }, hot: true } : (wait > 0 || !c.dept) && { i: 'hub', name: l('ينتظرني', 'Waiting for me'), n: wait, go: { to: 'hub', run: [{ t: 'hub', tab: 'mine', sel: null }] }, hot: true },
    inAudit(c) && { i: 'audit', name: l('فحوص المراجعة', 'Audit checks'), n: checksLeft(s), go: { to: 'checks' } },
    mineNow(s, c.id, NOW).length > 0 && { i: 'findings', name: l('دراسات تنتظر خطوتي', 'Studies waiting for me'), n: mineNow(s, c.id, NOW).length, go: { to: 'study' }, hot: true },
    { i: 'letters', name: l('بريدي', 'My mail'), n: mail, go: { to: 'letters' } },
    c.kind === 'visitor' ? { i: 'visits', name: l('زيارات اليوم', 'Today’s visits'), n: s.todo.length, go: { to: 'login' } } : isReviewer(c.id) ? { i: 'done', name: l('تنتظر المراجعة', 'To review'), n: rvRows(s, NOW).filter((x) => x.r.st === 'wait').length, go: { to: 'review' }, hot: true } : c.kind === 'pharm' ? { i: 'rx', name: l('روشتات تنتظر الصرف', 'To dispense'), n: null, go: { to: 'rx' } } : c.kind === 'lab' ? { i: 'samples', name: l('العينات', 'Samples'), n: null, go: { to: 'samples' } } : c.dept && c.kind !== 'desk' && opens(c, 'hospital') ? { i: 'hospital', name: l('مرضى القسم الآن', 'Patients here now'), n: here, go: { to: 'hospital', run: [{ t: 'hosp', dept: c.dept }] } } : c.kind === 'auditor' ? { i: 'audit', name: l('الحالات المفتوحة', 'Open cases'), n: s.cases.filter((x) => x.status === 'open').length, go: { to: 'audit' } } : c.lead && teamOf(c.id).length > 0 && { i: 'staff', name: l('فريقي المباشر', 'My direct team'), n: teamOf(c.id).length, go: { to: 'tree', run: [{ t: 'tree', tab: 'tree', at: c.place }] } },
    opens(c, 'dash') ? { i: 'dash', name: l('لوحة القيادة', 'Leadership dashboard'), n: null, go: { to: 'dash' } } : opens(c, 'reports') && c.kind !== 'pharm' && { i: 'overview', name: l('التقارير والإحصائيات', 'Reports and statistics'), n: null, go: { to: 'reports' } },
    !!c.emp && { i: 'hr', name: l('ملفي الوظيفي', 'My employee file'), n: null, go: { to: 'hr', run: [{ t: 'hr', view: 'me' }] } },
  ]
  return xs.filter((x): x is Block => !!x).slice(0, 5)
}
const LISTS: { id: 'decide' | 'follow' | 'know'; name: L }[] = [{ id: 'decide', name: l('أقرر', 'I decide') }, { id: 'follow', name: l('أتابع', 'I follow') }, { id: 'know', name: l('أعلم', 'I should know') }]
interface Item { x: L; sub: L; due?: number; late?: boolean; go: () => void }
const Items = ({ xs, n = 5 }: { xs: Item[]; n?: number }) => <>{xs.slice(0, n).map((y, i) => <button type="button" key={i} className={`task ${y.late ? 'red' : ''}`} onClick={y.go}><span><b><T x={y.x} /></b><br /><span className="small"><T x={y.sub} /></span></span>{y.due ? <span className="small">{y.late ? <T ar="متأخر" en="Late" /> : <N>{day(y.due)}</N>}</span> : null}</button>)}{xs.length ? null : <p className="small muted"><T ar="لا شيء الآن" en="Nothing now" /></p>}</>
/** The main thing this job does all day, as one large button. */
const MAIN = ['visits', 'login', 'review', 'rx', 'samples', 'hospital', 'claims', 'cover', 'audit']
/** One thing to try, and at its end what happened and who has seen it. */
export function TryIt() {
  const { s, d } = useApp(), x = s.story ? null : taskOf(s, NOW), hide = x && s.first?.hide.includes(x.door)
  if (!x || hide) return null
  const close = <Btn kind="sm" ar="إغلاق" en="Close" go={() => d({ t: 'try', on: false })} />
  return x.end ? <section className="card green try" role="status"><h2><Icon n="done" size={22} /> <T ar="تم. هذا ما حدث، ومن رآه" en="Done. What happened, and who saw it" /></h2><div className="line"><T ar="ما حدث" en="What happened" /><b><T x={x.end.what} /></b></div><div className="line"><T ar="عنده الآن" en="With" /><b><T x={x.end.who} /></b></div><div className="line"><T ar="الموعد" en="When" /><b><T x={x.end.when} /></b></div><div className="row">{close}</div></section>
    : <section className="card try"><span className="small muted"><T ar="جرّب هذا" en="Try this" /></span><b><T x={x.ask} /></b><div className="row"><Btn kind="sm fill" film="try" ar="ابدأ" en="Start" go={() => (x.run.length ? x.run.forEach((a) => d(a)) : document.querySelector('[data-decide]')?.scrollIntoView({ block: 'center' }))} />{close}</div></section>
}
/** The first screen of a desk: the most important thing, up to three that wait, the figures a leader decides on, and the main button. The rest is under "More". */
function Now({ c, tiles, more }: { c: Cap; tiles: Block[]; more: ReactNode }) {
  const { s, d } = useApp(), open = (id: string) => () => { d({ t: 'hub', tab: 'mine', sel: id }); d({ t: 'nav', to: 'hub' }) }, run = (xs: Action[]) => () => xs.forEach((a) => d(a))
  const step = (x: Tx) => stepName(x.type, x.at, x.steps[x.at]?.verb ?? 'check'), item = (x: Tx): Item => ({ x: nameTx(c, x), sub: hidden(c, x) ? step(x) : l(`${typeOf(x.type).name.ar} · ${step(x).ar}`, `${typeOf(x.type).name.en} · ${step(x).en}`), due: x.due, late: isLateTx(x, NOW), go: open(x.id) })
  const mine = waitingFor(s, c, NOW), first = topNow(s, c, NOW), near = c.lead ? s.tx.filter((x) => holder(x) && !isMine(c, x) && nearMe(c, x)) : [], late = near.filter((x) => isLateTx(x, NOW)), top = c.kind === 'minister', team = c.lead ? teamOf(c.id) : [], away = s.tx.filter((x) => x.type === 'leave' && x.status === 'done' && !!x.owner && team.includes(x.owner)).length, ends = c.lead ? dueSoon(s, c, NOW).length : 0
  const due3 = top ? three(s, NOW) : [], follow: Item[] = top ? [...s.orders.filter((o) => o.from === 'minister').map((o) => ({ x: o.text, sub: l(`توجيه ${o.no}`, `Directive ${o.no}`), go: run([{ t: 'net', tab: 'orders', sel: o.id } as Action, { t: 'nav', to: 'between' }]) })), ...due3[1].xs.map((y) => ({ x: y.x, sub: y.sub, late: true, go: run(y.run) }))] : []
  const know: Item[] = top ? [...due3[2].xs.map((y) => ({ x: y.x, sub: y.sub, go: run(y.run) })), ...s.tx.filter((x) => x.type.startsWith('w75_') || x.type === 'outbreak' || x.type === 'shortage').filter((x, i, all) => all.findIndex((y) => y.title === x.title) === i).map((x) => ({ x: nameTx(c, x), sub: typeOf(x.type).name, go: open(x.id) }))] : [], lists = { decide: mine.map(item), follow, know }
  const main = tiles.find((b) => MAIN.includes(b.go.to)), rest = tiles.filter((b) => b !== main && b.go.to !== 'hub')
  return <>
    {first ? <button type="button" className={`now-line ${first.rank === 'danger' ? 'red' : ''}`} data-film="now" onClick={run(first.run)}><Icon n="bell" size={20} /><span><b><T ar="الأهم الآن:" en="Most important now:" /> <T x={first.x} /></b><br /><span className="small"><T x={RANK[first.rank]} /></span></span></button> : <p className="now-line" role="status"><Icon n="done" size={20} /> <b><T ar="الأهم الآن: لا شيء عاجل" en="Most important now: nothing urgent" /></b></p>}
    <section className="card"><div className="row between"><h2><T ar={`ينتظرني (${mine.length})`} en={`Waiting for me (${mine.length})`} /></h2>{mine.length > 3 ? <Btn kind="sm" ar="الكل" en="All" go={run([{ t: 'hub', tab: 'mine', sel: null }, { t: 'nav', to: 'hub' }])} /> : null}</div><Items n={3} xs={mine.map(item)} /></section>
    <Figures3 key={`d${c.id}`} c={c} />
    {s.chk.cases.some((x) => x.to === c.id && ['asked', 'note'].includes(x.st)) ? <AuditAsks key={`q${c.id}`} c={c} /> : null}
    {s.rep.tasks.some((x) => x.to === c.id || x.by === c.id) ? <FigureTasks key={`r${c.id}`} c={c} /> : null}
    {main ? <button type="button" className="btn fill with work-btn" onClick={() => openEntry(s, d, main.go)}><Icon n={main.i} size={22} /><T x={main.name} />{typeof main.n === 'number' ? <span className="count"><N>{main.n}</N></span> : null}</button> : null}
    <div className="grid two-up"><button type="button" className={`btn with ${main ? '' : 'fill'}`} onClick={() => d({ t: 'nav', to: 'work' })}><Icon n="office" size={22} /><T ar="عملي" en="My work" /></button><button type="button" className="btn with" onClick={run([{ t: 'hub', tab: 'new', sel: null }, { t: 'nav', to: 'hub' }])}><Icon n="newReq" size={22} /><T ar="جديد" en="New" /></button></div>
    <details className="card more" open={!!s.story}><summary><b><T ar="المزيد" en="More" /></b></summary><div className="stack">
      {top ? <div className="cols two">{LISTS.filter((y) => y.id !== 'decide').map((y) => <section key={y.id} className="card"><h2><T x={y.name} /></h2><Items xs={lists[y.id]} /></section>)}</div> : null}
      <div className="desk">{rest.map((b) => <Tile key={b.name.en} b={b} />)}</div>
      <StaffAhead key={`f${c.id}`} c={c} />
      {c.lead || c.kind === 'aide' || c.kind === 'upper' ? <LeaderFront key={c.id} c={c} /> : null}
      {team.length > 1 ? <section className="card"><h2><T ar="فريقي" en="My team" /></h2><div className="line"><T ar="في إجازة" en="On leave" /><b><N>{away}</N></b></div><div className="line"><T ar="أعمال متأخرة" en="Late work" /><b className={late.length ? 'danger' : ''}><N>{late.length}</N></b></div><div className="line"><T ar="تراخيص تنتهي قريبًا" en="Licences ending soon" /><b><N>{ends}</N></b></div>{late.length ? <details><summary className="small"><T ar="اعرض المتأخر" en="Show late work" /></summary><Items xs={late.map(item)} /></details> : null}</section> : null}
      {more}
    </div></details>
  </>
}
const Tile = ({ b }: { b: Block }) => { const { s, d } = useApp(); return <button type="button" className="card pick" onClick={() => openEntry(s, d, b.go)}><Icon n={b.i} size={26} /><b><T x={b.name} /></b>{b.n === null ? null : typeof b.n === 'number' ? <span className={`big-n ${b.hot && b.n ? 'hot' : ''}`}><N>{b.n}</N></span> : <T x={b.n} />}</button> }
function Desk({ c }: { c: Cap }) {
  const { s, d } = useApp(), f = face(s, c.id), boss = c.pid ? null : bossOf(c.id), steps = stepsOf(s), tiles = blocks(s, c), done = s.steps[stepKey(s)] ?? [], now = [0, 1, 2].find((n) => !done.includes(n)), other = capsOf(c.id).filter((x) => x !== c.id)
  const xs = menuOf(s).filter((x) => fits(c, x) && owns(c, x.to) && x.run?.[0]?.t !== 'hub' && !tiles.some((b) => b.go.to === x.to)), at = c.kind === 'exec' && parse(c.id).post.seat === 'hosp' ? s.patients.filter((p) => { const w = s.charts[p.id]?.at; return !!w && !['unit', 'clinic', 'home'].includes(w) }).length : null
  const more = c.pid ? null : <>
    {at === null ? null : <p className="small muted"><T ar="المرضى بالمستشفى الآن:" en="Patients in the hospital now:" /> {((n) => typeof n === 'number' ? <N>{n}</N> : <T x={n} />)(hide(at))}. <T ar="دون أسماء." en="Without names." /></p>}
    {now === undefined ? null : <section className="stack"><h2><T ar="ابدأ من هنا" en="Start here" /></h2><ol className="start">{steps.map((x, n) => <li key={n}><button type="button" className={`card pick menu ${n === now ? 'now' : ''}`} onClick={() => openStep(s, d, n)}><span className={`badge-n ${done.includes(n) ? 'ok' : ''}`}>{done.includes(n) ? <Icon n="done" size={20} /> : n + 1}</span><b><T x={x.name} /></b>{done.includes(n) ? <span className="sr"><T ar="تم" en="Done" /></span> : null}</button></li>)}</ol></section>}
    {xs.length ? <Menu xs={xs} /> : null}
    {c.kind === 'watch' ? null : <><div className="row"><Btn ar="شئوني الوظيفية" en="My job affairs" go={() => d({ t: 'nav', to: 'affairs' })} /></div><MyPowers id={c.id} /></>}</>
  return <>
    <section className="card me-card"><div className="row between"><div><h2><T x={f.name} /></h2><p><T x={f.title} /> · <T x={f.unit} /></p>{boss ? <p className="small muted"><T ar="الرئيس المباشر:" en="Reports to:" /> <T x={titleOf(boss)} /> · <T x={nameOfPerson(boss)} /></p> : null}</div></div>
      <div className="row"><span className="code ltr">{f.user}</span>{other.map((x) => <Btn key={x} kind="sm" x={{ ar: `بدّل الصفة: ${face(s, x).title.ar}`, en: `Switch to: ${face(s, x).title.en}` }} go={() => d({ t: 'sign', id: x })} />)}<Btn kind="sm" ar="خروج" en="Sign out" go={() => d({ t: 'signOut' })} /></div></section>
    {c.pid && (s.door5.no || s.door5.ask || s.door5.door) && !taskOf(s, NOW)?.end ? null : <TryIt />}
    {c.pid ? <CitizenDoors key={s.me} /> : c.kind === 'watch' ? <><div className="desk">{tiles.map((b) => <Tile key={b.name.en} b={b} />)}</div>{more}</> : <Now c={c} tiles={tiles} more={more} />}
    {c.pid && !s.door5.no && !s.door5.ask && !s.door5.door ? <Answers key={`a${s.me}`} /> : null}
  </>
}
export function Doors() {
  const { d } = useApp()
  return <div className="who">{DOORS.map((g, i) => <button type="button" key={g.id} data-door={g.id} data-film={`door.${g.id}`} className={`card pick menu ${i ? '' : 'first'}`} onClick={() => d({ t: 'door', door: g.id })}><Icon n={g.i} size={34} /><span><b><T x={g.name} /></b><span className="small muted"><T x={g.line} /></span></span></button>)}</div>
}
/** "My desk" once someone is signed in, and the sign-in page before that. */
export function Roles() {
  const { s, d } = useApp(), c = capNow(s)
  if (!c && s.lost) return <div className="card center"><h2><T ar="هذا الحساب غير موجود" en="This account does not exist" /></h2><Btn kind="fill" ar="ارجع واختر حسابًا" en="Go back and choose an account" go={() => d({ t: 'door', door: null })} /></div>
  return c ? <Desk key={c.id} c={c} /> : s.door ? <SignIn key={s.door} door={s.door} /> : <><h2><T ar="من أنت؟" en="Who are you?" /></h2><Doors /></>
}

/** Shown in place of a screen this account may not open. */
export function Closed() {
  const { s, d } = useApp(), id = hostOf(s, s.screen), f = face(s, id)
  return <div className="card center closed"><Icon n="privacy" size={34} /><h2>{s.acct ? <T x={NO_ACCESS} /> : <T ar="سجّل الدخول لفتح هذه الشاشة" en="Sign in to open this screen" />}</h2>
    <p><T ar="يفتحها مثلًا:" en="It opens for, for example:" /> <b><T x={f.name} /></b> · <T x={f.title} /></p>
    <Btn kind="fill" ar="ادخل بهذا الحساب" en="Sign in with this account" go={() => d({ t: 'sign', id, quiet: true })} /><span className="small muted"><T ar="دخول تجريبي" en="Demo sign-in" /></span></div>
}
/** After a refusal: who can do it, and one button to go on as that person. */
export function PassBar() {
  const { s, d } = useApp()
  if (!s.pass || s.story) return null
  const id = s.pass, f = face(s, id)
  return <div className="passbar no-print" role="status"><div><span><b><T ar="ليس من صلاحياتك." en="Not within your authority." /></b> <T ar="المختص:" en="It belongs to:" /> <T x={f.title} /> · <T x={f.name} /></span><span className="row"><Btn kind="sm fill" ar="ادخل بحسابه" en="Sign in as them" go={() => d({ t: 'sign', id, quiet: true })} /><Btn kind="sm" ar="إغلاق" en="Close" go={() => d({ t: 'passOff' })} /></span></div></div>
}

/** One button after a main action: the next step of the role, or the natural follow-up. */
export function NextBar() {
  const { s, d } = useApp(), x = s.next, c = capNow(s)
  if (!x || s.pass || s.story || s.active || s.screen === 'home' || s.screen === 'roles') return null
  const bar = (name: L, go: () => void) => <div className="nextbar no-print"><button type="button" className="btn fill with" onClick={go}><T x={name} /><Icon n="next" size={20} flip={s.lang !== 'en'} /></button></div>
  if ('step' in x) { const st = stepsOf(s)[x.step]; return st ? bar({ ar: `التالي: ${st.name.ar}`, en: `Next: ${st.name.en}` }, () => openStep(s, d, x.step)) : null }
  if ('end' in x) return bar({ ar: 'تمت الخطوات. ارجع إلى مكتبك', en: 'Steps done. Back to your desk' }, () => d({ t: 'nav', to: 'roles' }))
  const f = FOLLOW[x.key]
  return c && !opens(c, f.to) ? null : bar({ ar: `التالي: ${f.name.ar}`, en: `Next: ${f.name.en}` }, () => openEntry(s, d, f))
}
