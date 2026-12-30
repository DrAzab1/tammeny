import { useEffect, useState } from 'react'
import { firstBroken, sealAll, type Sealed } from './chain'
import { count } from './count'
import { patientOf } from './engine'
import { EXERCISES } from './pose'
import { ALLERGY_TYPES, ITEMS, isOpenOrder } from './hospital'
import { chartOf } from './platform'
import { bpPoints, conditionsOf, latestTests, medsOf } from './record'
import { finalLevel, l } from './rules'
import { Where } from './screensPlace'
import { STORIES } from './profile/sample/stories'
import { Btn, clock, day, LEVEL, N, Pill, T, Trend, useApp, useT } from './ui'

const MEDS = { yes: l('تناول الدواء', 'Took medicine'), missed: l('نسي الدواء', 'Missed medicine'), out: l('نفد الدواء', 'Medicine ran out') }

/** One record for one person: everything the platform knows, and everyone who looked. */
export function PatientFile() {
  const { s, d } = useApp(), t = useT(), [sure, setSure] = useState(false), p = patientOf(s, s.filePid), c = chartOf(s, p.id), tests = latestTests(c), planned = c.orders.filter((o) => isOpenOrder(o) && o.due)
  const readings = s.readings.filter((r) => r.pid === p.id && r.done), alerts = s.alerts.filter((x) => x.pid === p.id), refs = s.refs.filter((x) => x.pid === p.id), packs = s.packs.filter((x) => x.pid === p.id)
  const moves = s.sessions.filter((x) => x.pid === p.id), msgs = s.msgs.filter((m) => m.pid === p.id), views = s.views.filter((v) => v.pid === p.id)
  const none = <p className="small muted"><T ar="لا شيء الآن. ما يصل يظهر هنا." en="Nothing now. What arrives shows here." /></p>
  return <>
    <div className="card"><div className="row between"><h2 className="h1"><T x={p.name} /></h2>{p.withdrawn ? <Pill tone="red" x={l('سحب موافقته', 'Consent withdrawn')} /> : <Pill tone="green" x={l('موافق على المتابعة', 'Consent given')} />}</div>
      <p className="muted">{p.age} · {t(p.place)} · <N>ID ••••••{p.nid}</N></p><Where fac={p.fac} /><div className="line"><T ar="التشخيص" en="Diagnosis" /><b>{t(conditionsOf(c))}</b></div><div className="line" data-film="file.meds"><T ar="العلاج الحالي" en="Current medicine" /><b>{t(medsOf(c))}</b></div></div>
    <div className="cols two">
      <div className={`card ${c.allergies.length ? 'red' : ''}`} data-film="file.allergy"><h2><T ar="الحساسية" en="Allergies" /></h2>{c.allergies.length ? c.allergies.map((a) => <div key={a.id} className="line small"><b><T x={a.name} /></b><span>{t(ALLERGY_TYPES[a.type])} · {t(a.reaction)}</span></div>) : <p className="small"><T ar="لا توجد حساسية مسجّلة" en="No recorded allergies" /></p>}</div>
      <div className="card"><h2><T ar="آخر التحاليل" en="Latest tests" /></h2>{tests.length ? tests.map((x) => <div key={x.name.en + x.ts} className="line small"><span><b>{t(x.name)}</b>{x.result.ar ? <><br />{t(x.result)}</> : null}</span><N>{day(x.ts)}</N></div>) : none}
        {planned.map((o) => <div key={o.id} className="line small"><span><b>{t(ITEMS[o.item].name)}</b><br /><T ar="متابعة مطلوبة تلقائيًا، وقاعدتها مبدئية" en="Follow-up ordered automatically; the rule is provisional" /></span><span><N>{day(o.notBefore ?? o.ts)} – {day(o.due!)}</N></span></div>)}</div>
    </div>
    <div className="cols two">
      <div className="stack">
        <div className="card" data-film="file.readings"><h2><T ar="القياسات" en="Readings" /></h2><Trend values={bpPoints(p.history, readings).slice(-7)} />
          {readings.slice(-5).reverse().map((r) => { const v = r.repeat ?? r.first, lv = finalLevel(r); return <div key={r.id} className="line small"><span><N>{day(r.ts)} {clock(r.ts)}</N>{r.meds ? ` · ${t(MEDS[r.meds])}` : ''}{r.stamps.face === 'none' ? ` · ${t(l('غير موثّقة', 'Unverified'))}` : ''}</span><span className="row"><b><N>{v.sys}/{v.dia}</N></b><Pill tone={lv} x={LEVEL[lv]} /></span></div> })}</div>
        <div className="card"><h2><T ar="التنبيهات وقرارات الطبيب" en="Alerts and doctor decisions" /></h2>{alerts.length ? alerts.map((x) => <div key={x.id} className="line small"><span>{t(x.info)}{x.actions.map((a, i) => <span key={i}><br />✓ {t(a)}</span>)}</span><Pill tone={x.closed ? 'green' : x.level} x={x.closed ? l('أُغلق', 'Closed') : l('مفتوح', 'Open')} /></div>) : none}</div>
      </div>
      <div className="stack">
        <div className="card"><h2><T ar="الأدوية والإحالات" en="Medicines and referrals" /></h2>
          {packs.map((x) => <div key={x.id} className="line small"><span>{t(x.drug)}</span><Pill tone={x.status === 'packed' ? 'green' : 'yellow'} x={x.status === 'packed' ? l('جاهز', 'Packed') : x.status === 'short' ? l('ناقص', 'Out of stock') : l('قيد التجهيز', 'Being packed')} /></div>)}
          {refs.map((x) => <div key={x.id} className="line small"><span><N>{day(x.at)}</N> · <T x={ITEMS[x.spec].name} />{x.info ? <> · {t(x.info)}</> : null}</span><Pill tone={x.status === 'arrived' ? 'green' : x.status === 'missed' ? 'red' : 'blue'} x={x.status === 'arrived' ? l('وصل', 'Arrived') : x.status === 'missed' ? l('لم يحضر', 'No-show') : l('محجوز', 'Booked')} /></div>)}
          {packs.length + refs.length ? null : none}</div>
        {moves.length ? <div className="card"><h2><T ar="العلاج الطبيعي" en="Physiotherapy" /></h2>{moves.slice(-4).reverse().map((x) => <div key={x.ts} className="line small"><span>{t(EXERCISES.find((e) => e.id === x.ex)!.name)} · {t(l(`ألم ${x.pain}/10`, `pain ${x.pain}/10`))}</span><b><N>{x.best}°</N></b></div>)}</div> : null}
        <div className="card"><h2><T ar="الرسائل" en="Messages" /></h2>{msgs.length ? msgs.slice(-3).map((m) => <p key={m.id} className="small"><T x={m.text} /></p>) : none}</div>
        <div className="card"><h2><T ar="من فتح الملف؟" en="Who opened this file?" /></h2>
          <p className="small muted"><T ar="ترى {insurer} الأختام فقط، وترى {ministry} أرقامًا مجمّعة، ولا يفتح أيٌّ منهما هذا الملف." en="The insurer sees only the stamps and {ministry} sees only totals. Neither can open this file." /></p>
          {views.slice(-6).reverse().map((v, i) => <div key={i} className="line small"><span>{t(v.who)}</span><N>{day(v.ts)} {clock(v.ts)}</N></div>)}</div>
        <div className="card"><h2><T ar="الموافقة" en="Consent" /></h2>
          {p.withdrawn ? <><p className="small"><T ar="القياسات والزيارات الجديدة متوقفة بطلب المريض." en="New readings and visits are stopped at the patient's request." /></p><Btn kind="sm" ar="وافق المريض مجددًا" en="Patient agrees again" go={() => d({ t: 'consent', pid: p.id, on: true })} /></>
            : sure ? <><p className="small"><T ar="ستتوقف الزيارات والقياسات الجديدة. ويحدد القانون مصير البيانات القديمة، وهذا يحتاج إلى مراجعة قانونية. هل أنت متأكد؟" en="New visits and readings will stop. What happens to older data depends on the law and needs legal review. Are you sure?" /></p><div className="row"><Btn kind="sm red" ar="نعم، اسحب الموافقة" en="Yes, withdraw" go={() => { d({ t: 'consent', pid: p.id, on: false }); setSure(false) }} /><Btn kind="sm" ar="لا" en="No" go={() => setSure(false)} /></div></>
              : <Btn kind="sm" ar="سحب الموافقة" en="Withdraw consent" go={() => setSure(true)} />}</div>
      </div>
    </div>
  </>
}

/** The full decision log, sealed row by row, with a live demonstration of tampering. */
export function FullLog() {
  const { s } = useApp(), t = useT(), [rows, setRows] = useState<Sealed[] | null>(null), [orig, setOrig] = useState<Sealed[]>([]), [broken, setBroken] = useState(-1), [q, setQ] = useState(''), can = !!globalThis.crypto?.subtle
  const demo = STORIES.find((x) => x.id === s.story?.id)?.steps[s.story?.step ?? 0]?.demo === 'tamper'
  useEffect(() => { if (can) void sealAll(s.log.map((x) => ({ ts: x.ts, who: t(x.who), what: t(x.what) }))).then((r) => { setRows(r); setOrig(r); setBroken(-1) }) }, [s.log, s.lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const check = (r: Sealed[]) => { setRows(r); void firstBroken(r).then(setBroken) }, mid = Math.floor(orig.length / 2), ok = broken < 0
  const edit = () => check(orig.map((r, i) => (i === mid ? { ...r, what: t(l('نص تغيّر بعد التسجيل', 'Text changed after it was recorded')) } : r)))
  // The last step of the tour changes one row while the viewer watches.
  useEffect(() => { if (!demo || !orig.length) return; const i = setTimeout(edit, 1500); return () => clearTimeout(i) }, [demo, orig]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!can) return <div className="card yellow"><T ar="هذا المتصفح لا يدعم أختام السجل. افتح رابط التجربة المنشور." en="This browser cannot seal the log. Open the published link instead." /></div>
  return <>
    <p className="muted"><T ar="إن تغيّر سطر أو حُذف، ظهر موضعه." en="If a row is changed or deleted, its place shows." /></p>
    {orig.length ? <>
      <div className={`card ${ok ? 'green' : 'red'}`} role="status" data-focus><h2>{ok ? <T ar={`السجل سليم: ${count(orig.length, 'row').ar}`} en={`The log is intact: ${count(orig.length, 'row').en}`} /> : <T ar={`تم العبث بالسجل: الكسر عند السطر ${broken + 1}`} en={`The log was tampered with: it breaks at row ${broken + 1}`} />}</h2></div>
      <div className="row"><Btn kind="sm red" ar="جرّب تعديل سطر" en="Try editing a row" disabled={!ok} go={edit} /><Btn kind="sm red" ar="جرّب حذف سطر" en="Try deleting a row" disabled={!ok || orig.length < 2} go={() => check(orig.filter((_, i) => i !== Math.min(mid, orig.length - 2)))} />{ok ? null : <Btn kind="sm" ar="استرجع الأصل" en="Restore" go={() => check(orig)} />}</div>
      <label className="field"><T ar="ابحث باسم الشخص أو التاريخ" en="Search by person or date" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={new Date().toISOString().slice(0, 10)} /></label>
      <div className="card" data-film="log">{(rows ?? []).map((r, i) => (q.trim() && !`${r.who} ${r.what} ${new Date(r.ts).toISOString().slice(0, 10)}`.toLowerCase().includes(q.trim().toLowerCase()) ? null : <div key={i} className={`line small ${!ok && i >= broken ? 'cut' : ''}`}><span>{i + 1}. {r.who}: {r.what}<br /><span className="muted"><N>{r.seal.slice(0, 16)}…</N></span></span><N>{day(r.ts)} {clock(r.ts)}</N></div>))}</div>
      <p className="small muted"><T ar="في هذه التجربة يُحسب الختم على جهازك." en="In this demo, seals are computed on your device." /></p>
    </> : <div className="card center muted"><T ar="السجل فارغ. نفّذ أي إجراء أو شغّل قصة، ثم عد إلى هنا." en="The log is empty. Take any action and come back." /></div>}
  </>
}
