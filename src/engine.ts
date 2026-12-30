import { bodyOf, bornAt } from './fit'
import { gate, shown } from './access'
import { FOLLOW_UP, RULES } from './config'
import { count } from './count'
import { post, settleLetters } from './mail'
import { syncSites } from './people'
import { priceOf } from './care'
import type { Ref } from './care2'
import { homeClaims, PAID, type HomeClaim } from './claims'
import { ITEMS, note, warnings, type Chart } from './hospital'
import { halt } from './kit'
import { chartOf, platform } from './platform'
import { EXERCISES } from './pose'
import { settle } from './master'
import { priorities } from './areas'
import { after, before, extra, refused } from './modules'
import { medsOf } from './record'
import { CAUSE, causesOf, decide, finalLevel, needsCall, needsRepeat, hasPattern, l, reasonFor, type L, type Level, type Stamps, type Vitals } from './rules'
import { freshAuth, initial, OK, PLACE, WHO, type Action, type Case, type Msg, type Reading, type State, type Toast } from './state'

const FIRST: Record<Level | 'sugar', Vitals> = {
  sugar: { sys: 120, dia: 80, glu: 55, ox: 97 },
  green: { sys: 128, dia: 82, glu: 118, ox: 97 },
  yellow: { sys: 152, dia: 94, glu: 142, ox: 97 },
  red: { sys: 186, dia: 112, glu: 142, ox: 97 },
}
const SECOND = { down: { sys: 158, dia: 96, glu: 142, ox: 97 }, still: { sys: 184, dia: 110, glu: 142, ox: 97 } }

export const patientOf = (s: State, pid: string) => s.patients.find((p) => p.id === pid)!
const at = <T extends { id: string }>(xs: T[], id: string, f: (x: T) => T) => xs.map((x) => (x.id === id ? f(x) : x))
const add = (xs: string[], x: string) => (xs.includes(x) ? xs : [...xs, x])
const front = (xs: string[], x: string) => [x, ...xs.filter((y) => y !== x)]

export function reduce(prev: State, a: Action, now = Date.now()): State {
  const s0 = before(settle(prev, now), now) // transfers and appointments whose time has come
  const g = gate(s0, a, now)
  if (g.end) return g.s
  return shown(refused(g.s, a, now) ?? after(g.s, extra(g.s, a, now) ?? base(g.s, a, now), a, now))
}
function base(s0: State, a: Action, now: number): State {
  const own = platform(s0, a, now)
  if (own) return own
  let s = s0
  const set = (p: Partial<State>) => { s = { ...s, ...p } }
  const toast = (tone: Toast['tone'], ar: string, en: string) => set({ seq: s.seq + 1, toast: { id: s.seq + 1, tone, text: l(ar, en) } })
  const log = (who: L, ar: string, en: string) => set({ log: [...s.log, { ts: now, who, what: l(ar, en) }] })
  const touch = (x: string) => set({ touched: add(s.touched, x) })
  const msg = (key: string, pid: string, kind: Msg['kind'], ar: string, en: string) => {
    if (!s.msgs.some((m) => m.id === key)) set({ msgs: [...s.msgs, { id: key, pid, kind, text: l(ar, en), ts: now }] })
  }
  const toChart = (pid: string, f: (c: Chart) => Chart) => set({ charts: { ...s.charts, [pid]: f(chartOf(s, pid)) } })
  const uid = (p: string) => { set({ seq: s.seq + 1 }); return `${p}${s.seq}` }
  const openCase = (kind: Case['kind'], by: string, text: L, c?: string) => { const id = uid('q'); set({ cases: [{ id, kind, by, text, claim: c, status: 'open' }, ...s.cases] }) }

  /** Send a reading to everyone who needs it. Safe to call again as the reading changes. */
  const publish = (rid: string) => {
    const r = s.readings.find((x) => x.id === rid)!
    if (!s.sim.online) { set({ queue: add(s.queue, rid) }); return }
    const level = finalLevel(r), v = r.repeat ?? r.first, name = patientOf(s, r.pid).name, bp = `${v.sys}/${v.dia}`
    touch('record')
    const old = s.alerts.find((x) => x.rid === rid), why = causesOf(r.repeat ?? r.first, r.preg), danger = r.symptoms.length > 0
    if (level !== 'green' || old) {
      const tail = r.repeat ? l(' بعد الإعادة', ' after repeat') : needsRepeat(r.first, r.preg) ? l(' · في انتظار الإعادة', ' · repeat pending') : l('', '')
      const med = r.meds === 'missed' ? l(' · لم يتناول الدواء', ' · missed medicine') : r.meds === 'out' ? l(' · نفد الدواء', ' · medicine ran out') : l('', '')
      const more = why.filter((x) => x !== 'bpHigh' && x !== 'bpLow').map((x) => CAUSE[x].name), sick = danger ? l(' · عرض خطر', ' · danger symptom') : l('', ''), rang = r.phoned ? l(' · اتصلت بالإسعاف هاتفيًا', ' · ambulance called by phone') : l('', '')
      const info = l(`ضغط ${bp}${tail.ar}${more.map((x) => ` · ${x.ar}`).join('')}${sick.ar}${med.ar}${rang.ar}`, `BP ${bp}${tail.en}${more.map((x) => ` · ${x.en}`).join('')}${sick.en}${med.en}${rang.en}`)
      if (old) set({ alerts: at(s.alerts, old.id, (x) => ({ ...x, level: level === 'green' ? 'yellow' : level, info, symptoms: r.symptoms.length > 0, ambulance: x.ambulance || r.ambulance })) })
      else set({ alerts: [{ id: 'al-' + rid, rid, pid: r.pid, level, info, ts: r.ts, actions: [], closed: false, escalated: false, symptoms: r.symptoms.length > 0, ambulance: r.ambulance }, ...s.alerts] })
    }
    if (r.ambulance) { msg(rid + '-amb', r.pid, 'sms', 'طُلب الإسعاف لك (محاكاة). ابقَ جالسًا ولا تتحرك.', 'An ambulance was requested for you (simulated). Stay seated and do not move.'); touch('hospital') }
    if (!r.done) return
    if (level === 'green') msg(rid + '-res', r.pid, 'sms', `${name.ar}، ضغطك ${bp}، ضمن المستهدف. استمر على علاجك. لألم الصدر أو ضعف جانب من الجسم اتصل بالإسعاف {ambulance}.`, `${name.en}, your BP is ${bp}, on target. Keep taking your medicine. For chest pain or weakness on one side, call {ambulance}.`)
    if (level === 'yellow') msg(rid + '-res', r.pid, 'sms', `${name.ar}، ضغطك ${bp}. سيراجعه الفريق الطبي ${r.preg ? 'اليوم' : 'خلال 48 ساعة'}.`, `${name.en}, your BP is ${bp}. The care team will review it ${r.preg ? 'today' : 'within 48 hours'}.`)
    if (level === 'red' && !r.ambulance && !r.phoned) msg(rid + '-res', r.pid, 'sms', `${name.ar}، ضغطك اليوم ${bp}${why.map((x) => ` ${CAUSE[x].sms.ar}`).join('')}. ستتصل بك الدكتورة منى خلال نصف ساعة. ابقَ جالسًا ومستريحًا.`, `${name.en}, your BP today is ${bp}${why.map((x) => `, ${CAUSE[x].sms.en}`).join('')}. Dr. Mona will call within 30 minutes. Stay seated and rest.`)
    if (homeClaims(s).some((c) => c.rid === rid)) return
    const stamps: Stamps = { ...r.stamps, time: hasPattern(s.readings.filter((x) => x.by === r.by).map((x) => x.ts)) ? 'pattern' : 'ok' }
    const id = `C-${104238 + homeClaims(s).filter((c) => c.rid).length}`
    set({ claims: [{ kind: 'home', amount: priceOf('bpvisit'), id, rid, site: r.by.startsWith('F') ? PLACE.ps : PLACE.minya, by: r.by, stamps, status: decide(stamps), reason: reasonFor(stamps), fac: patientOf(s, r.pid).fac, ts: r.ts }, ...s.claims] })
    touch('claims'); touch('map')
  }
  const current = () => s.readings.find((r) => r.id === s.active?.rid)
  const patchReading = (f: (r: Reading) => Reading) => { const r = current(); if (r) { set({ readings: at(s.readings, r.id, f) }); publish(r.id) } }
  const alertAct = (aid: string, ar: string, en: string) => {
    const al = s.alerts.find((x) => x.id === aid)
    if (!al || al.closed) return null
    set({ alerts: at(s.alerts, aid, (x) => ({ ...x, actions: [...x.actions, l(ar, en)] })) })
    const n = patientOf(s, al.pid).name
    log(WHO.mona, `${ar}: ${n.ar}`, `${en}: ${n.en}`)
    return al
  }
  /** No new visit while a reading is still open, and none without consent. */
  const blocked = (pid: string) => {
    const open = current()
    if (open && !open.done) {
      if (s.active!.source === 'visitor') set({ screen: s.auth.step === 'in' ? 'reading' : 'login' })
      const n = patientOf(s, open.pid).name
      toast('red', `قراءة ${n.ar} ما زالت مفتوحة. أكملها أولًا`, `The reading for ${n.en} is still open. Finish it first`); return true
    }
    if (patientOf(s, pid).withdrawn) { toast('yellow', 'سحب المريض موافقته. لا قياسات جديدة', 'This patient withdrew consent. No new readings'); return true }
    return false
  }
  const claim = (id: string, p: Partial<HomeClaim>) => set({ claims: at(s.claims, id, (c) => (c.kind === 'home' ? { ...c, ...p } : c)) })
  const getClaim = (id: string) => homeClaims(s).find((c) => c.id === id)!

  switch (a.t) {
    case 'nav': {
      // Home is the entry page for everyone: it signs the demo user out, and every record stays as it is.
      if (a.to === 'home' && !s.story && (s.acct || s.job || s.door)) return { ...s, stop: null, acct: null, job: null, group: null, door: null, pass: null, screen: 'home', next: null, see: null, via: null }
      const needsLogin = ['visits', 'verify', 'reading'].includes(a.to) && s.auth.step !== 'in'
      const noVisit = ['verify', 'reading'].includes(a.to) && s.active?.source !== 'visitor'
      set({ screen: needsLogin ? 'login' : noVisit ? 'visits' : a.to === 'reading' && !s.active?.method ? 'verify' : a.to }); break
    }
    case 'lang': set({ lang: a.lang }); break
    case 'toast': set({ toast: a.toast ? { ...a.toast, id: s.seq + 1 } : null, seq: s.seq + 1 }); break
    case 'reset': { const i = initial(s.lang, now); syncSites(i.facs); return { ...i, sim: { ...i.sim, camera: s.sim.camera }, big: s.big, seq: s.seq + 1 } }
    case 'sim': {
      const wasOffline = !s.sim.online
      set({ sim: { ...s.sim, ...a.patch } })
      if (wasOffline && s.sim.online && s.queue.length) {
        const q = s.queue
        set({ queue: [] })
        q.forEach((id) => publish(id))
        const c = count(q.length, 'reading'), of = count(q.length, 'reading', true)
        log(WHO.system, `تمت مزامنة ${of.ar}`, `${c.en} synced`)
        toast('green', `عاد الاتصال بالإنترنت، ووصلت إلى أصحابها ${c.ar}`, `Back online. ${c.en} synced`)
      }
      break
    }

    case 'loginPw': {
      if (s.auth.locked || s.auth.step !== 'password') break
      if (a.ok) { set({ auth: { ...s.auth, step: 'face', pwTries: 0 } }); break }
      const n = s.auth.pwTries + 1, lock = n >= RULES.maxTries
      set({ auth: { ...s.auth, pwTries: n, locked: lock ? 'password' : null } })
      if (lock) set({ supervisor: [...s.supervisor, l('أُغلق حساب V-014: كلمة السر خاطئة 3 مرات', 'V-014 locked: wrong password 3 times')] })
      break
    }
    case 'loginFace': {
      if (s.auth.locked || s.auth.step !== 'face') break
      if (a.ok) { set({ auth: { ...s.auth, step: 'in', faceTries: 0 }, screen: 'visits' }); log(WHO.soad, 'دخول بكلمة السر والوجه', 'Signed in with password and face'); break }
      const n = s.auth.faceTries + 1, lock = n >= RULES.maxTries
      set({ auth: { ...s.auth, faceTries: n, locked: lock ? 'face' : null } })
      if (lock) set({ supervisor: [...s.supervisor, l('أُغلق حساب V-014: كلمة السر صحيحة لكن الوجه لشخص آخر', 'V-014 locked: correct password but a different face')] })
      break
    }
    case 'askReset': set({ auth: { ...s.auth, resetAsked: true }, supervisor: [...s.supervisor, l('V-014 طلبت تعيين كلمة سر جديدة', 'V-014 asked for a new password')] }); break
    case 'unlock': set({ auth: freshAuth(), supervisor: [] }); toast('green', 'فك المشرف القفل. ابدأ الدخول من جديد', 'Supervisor unlocked the account. Sign in again'); break
    case 'sessionEnd': set({ auth: freshAuth(), screen: 'login', active: null }); toast('yellow', 'انتهت الجلسة، والقراءات المحفوظة موجودة', 'Session ended. Saved readings are safe'); break

    case 'openVisit':
      if (blocked(a.pid)) break
      set({ active: { pid: a.pid, source: 'visitor', method: null, until: 0 }, screen: 'verify' }); break
    case 'postpone': { const n = patientOf(s, a.pid).name; set({ postponed: { ...s.postponed, [a.pid]: a.why } }); log(WHO.soad, `تأجيل زيارة ${n.ar}: ${a.why.ar}`, `Visit postponed, ${n.en}: ${a.why.en}`); break }
    case 'addPatient': {
      if (!a.consent) { log(WHO.soad, 'رفض مريض جديد الموافقة، ولم تُسجَّل بيانات', 'New patient refused consent. No data stored'); toast('yellow', 'رفض المريض، ولم تُسجَّل أي بيانات', 'Patient refused. Nothing was stored'); break }
      const id = uid('n')
      set({ patients: [...s.patients, { id, name: l(a.name, a.name), age: a.age, born: bornAt(a.age, now), sex: a.sex, place: PLACE.tuna, tag: l('مريض جديد', 'New patient'), tone: 'info', nid: a.nid.slice(-4), history: [], fac: 'tun' }], todo: [...s.todo, id] })
      log(WHO.soad, 'تسجيل مريض جديد بموافقته', 'New patient registered with consent')
      toast('green', 'سُجّل وأُضيف إلى زيارات اليوم', "Registered and added to today's visits"); break
    }
    case 'familyStart':
      if (blocked(a.pid)) break
      set({ active: { pid: a.pid, source: 'family', method: null, until: 0 } }); break
    case 'verified': {
      if (!s.active) break
      set({ active: { ...s.active, method: a.method, until: now + RULES.measureWindowSec * 1000, rid: undefined }, screen: s.active.source === 'visitor' ? 'reading' : s.screen })
      if (a.method !== 'none') touch('id')
      if (a.method !== 'face') log(WHO.system, `بديل للتحقق بالوجه: ${a.method === 'none' ? 'غير موثّق' : a.method === 'otp' ? 'رمز الأسرة' : 'بصمة'}`, `Face fallback used: ${a.method}`)
      break
    }
    case 'windowExpired':
      if (s.active?.method && !s.active.rid && !s.story) { set({ active: { ...s.active, method: null }, screen: s.active.source === 'visitor' ? 'verify' : s.screen }); toast('yellow', 'انتهت مهلة القياس. يلزم التحقق من جديد', 'Measuring window ended. Verify again') }
      break

    case 'measure': {
      if (!s.active?.method || s.active.rid) break
      if (s.sim.device === 'disconnected') { toast('yellow', 'انفصل الجهاز. أعد التوصيل، فالإدخال اليدوي غير مسموح', 'Device disconnected. Reconnect it; readings are never typed'); break }
      const id = uid('rd'), fam = s.active.source === 'family'
      const stamps: Stamps = { face: s.active.method, gps: fam ? 'in' : s.sim.gps, time: 'ok', device: s.sim.device }
      set({ readings: [...s.readings, { id, pid: s.active.pid, by: fam ? 'F-2210' : 'V-014', ts: now, first: FIRST[s.sim.reading], symptoms: [], preg: !!patientOf(s, s.active.pid).pregnant, ambulance: false, called: false, done: false, stamps }], active: { ...s.active, rid: id } })
      publish(id); break
    }
    case 'repeat': patchReading((r) => (needsRepeat(r.first, r.preg) && !r.repeat ? { ...r, repeat: SECOND[s.sim.repeat] } : r)); break
    case 'noSymptoms': patchReading((r) => ({ ...r, symptoms: [], noSymptoms: true })); break
    case 'meds': patchReading((r) => ({ ...r, meds: a.v })); break
    case 'symptom': patchReading((r) => ({ ...r, noSymptoms: false, symptoms: r.symptoms.includes(a.id) ? r.symptoms.filter((x) => x !== a.id) : [...r.symptoms, a.id] })); break
    case 'callDoctor': patchReading((r) => ({ ...r, called: true })); break
    case 'phoned': patchReading((r) => ({ ...r, phoned: true })); log(WHO.system, 'اتصال هاتفي بالإسعاف دون إنترنت (محاكاة)', 'Ambulance called by phone while offline (simulated)'); break
    case 'ambulance':
      // Without a network nothing can be sent, so the app never says that it was.
      if (!s.sim.online) { toast('red', 'لا يوجد إنترنت، ولم يُرسل شيء. اتصل بالإسعاف {ambulance}', 'No network, nothing was sent. Call the ambulance on {ambulance}'); break }
      patchReading((r) => ({ ...r, ambulance: true })); log(WHO.system, 'طلب إسعاف بالمكان (محاكاة)', 'Ambulance requested with location (simulated)'); break
    case 'finish': {
      const r = current()
      if (!r || !s.active) break
      const helped = r.ambulance || !!r.phoned
      if (r.symptoms.length && !helped) { toast('red', 'يوجد عرض خطر: اطلب الإسعاف قبل إنهاء الزيارة', 'Danger symptom: request an ambulance before finishing'); break }
      if (needsRepeat(r.first, r.preg) && !r.repeat && !helped) { toast('red', 'قراءة حمراء: يلزم إعادة القياس أولًا', 'Red reading: it must be repeated first'); break }
      if (needsCall(r.repeat ?? r.first, r.preg) && !r.called && !helped) { toast('red', 'اتصل بالطبيب المناوب قبل إنهاء الزيارة', 'Call the on-call doctor before finishing'); break }
      if (!helped && !r.symptoms.length && !r.noSymptoms) { toast('red', 'اسأل عن الأعراض أولًا، وإن لم توجد فاضغط "لا توجد أعراض"', 'Ask about symptoms first, or press "No symptoms"'); break }
      const { pid, source } = s.active, by = source === 'visitor' ? WHO.soad : l('الأسرة', 'Family'), pt = patientOf(s, pid)
      if (r.meds === 'out') { set({ packs: [{ id: uid('k'), pid, drug: medsOf(chartOf(s, pid)), by, status: 'topack' }, ...s.packs] }); touch('supply'); touch('rx') }
      const v = r.repeat ?? r.first
      toChart(pid, (c) => { const x = note({ ...c, orders: [...c.orders, { id: uid('hv'), item: 'bpvisit', from: 'unit', ts: now, status: 'done', checks: [], result: l(`${v.sys}/${v.dia}`, `${v.sys}/${v.dia}`) }] }, 'unit', l(`قياس في المنزل: ضغط ${v.sys}/${v.dia} · سكر ${v.glu}`, `Home reading: BP ${v.sys}/${v.dia} · glucose ${v.glu}`), now, 'visit'); return { ...x, entries: x.entries.map((e, i) => (i === x.entries.length - 1 ? { ...e, site: 'home' } : e)) } })
      log(by, `تسجيل قراءة ${pt.name.ar}`, `Reading saved for ${pt.name.en}`)
      patchReading((x) => ({ ...x, done: true }))
      if (source === 'visitor') { const rest = { ...s.postponed }; delete rest[pid]; set({ done: add(s.done, pid), todo: s.todo.filter((x) => x !== pid), postponed: rest, screen: 'visits' }) }
      set({ active: null })
      const st = homeClaims(s).find((x) => x.rid === r.id)?.status
      if (!s.sim.online) toast('yellow', 'حُفظت على الجهاز، وستُرسل عند عودة الإنترنت', 'Saved on the device. It will sync when the network returns')
      else if (st === 'hold') toast('yellow', 'حُفظت للعلاج، لكن المطالبة موقوفة للمراجعة', 'Saved for care, but the claim is held for review')
      else if (st === 'reject') toast('yellow', 'حُفظت للعلاج فقط، ولن يدفعها التأمين', 'Saved for care only. Insurance will not pay it')
      else if (st === 'payLogged') toast('green', 'حُفظت، وسُجّل البديل للمراجعة', 'Saved. The fallback was logged for review')
      else if (!r.meds) toast('yellow', 'حُفظت بالأختام الأربعة. لم يُسجَّل تناول الدواء اليوم', 'Saved with all four stamps. Today’s medicine was not recorded')
      else toast('green', 'حُفظت بالأختام الأربعة', 'Saved with all four stamps')
      break
    }

    case 'docContact':
      if (a.how === 'videoFailed') toast('yellow', 'تعذّر الفيديو. حوّل إلى مكالمة عادية بضغطة', 'Video failed. One tap switches to a phone call')
      else alertAct(a.aid, a.how === 'video' ? 'مكالمة فيديو' : 'مكالمة هاتفية', a.how === 'video' ? 'Video call' : 'Phone call')
      break
    case 'docDose': {
      const seen = s.alerts.find((x) => x.id === a.aid)
      if (!seen || seen.closed) break
      // The same checks as an order written in hospital: nothing is written, and no message leaves, before they pass.
      const part = (x: string) => /^(.*?)\s+(\d.*)$/.exec(x) ?? [x, x, ''], [, nAr, dAr] = part(a.drug.ar), [, nEn, dEn] = part(a.drug.en), item = Object.keys(ITEMS).find((k) => ITEMS[k].kind === 'med' && ITEMS[k].name.en === nEn), risk = item ? warnings(item, chartOf(s, seen.pid), bodyOf(patientOf(s, seen.pid), now), now).filter((x) => x.control !== 'repeat') : [], hard = risk.find((x) => x.hard), why = a.why?.trim() ?? ''
      if (hard) return halt(s, now, WHO.mona, { control: hard.control, msg: hard.msg })
      if (risk.length && !why) return halt(s, now, WHO.mona, { control: risk[0].control, msg: l(`${risk[0].msg.ar}. اكتب السبب إن كان لا بد من الاستمرار`, `${risk[0].msg.en}. Write a reason to go ahead`) })
      const c0 = chartOf(s, seen.pid), old = c0.meds.find((m) => !m.stopped && m.name.en === nEn)
      const said = old ? l(`${nAr}: ${dAr} بدلًا من ${old.dose.ar}`, `${nEn}: ${dEn} instead of ${old.dose.en}`) : l(`إضافة ${a.drug.ar} إلى العلاج الحالي`, `${a.drug.en} added to current treatment`), al = alertAct(a.aid, said.ar + (why ? ` · السبب: ${why}` : ''), said.en + (why ? ` · reason: ${why}` : ''))
      if (!al) break
      const id = uid('k')
      set({ stop: null })
      const raised = !!old && parseFloat(dEn) > parseFloat(old.dose.en), waiting = c0.orders.some((o) => o.item === FOLLOW_UP.item && ['new', 'accepted'].includes(o.status))
      const follow = raised && FOLLOW_UP.drug.test(nEn) && !waiting
      toChart(al.pid, (c) => note({ ...c, meds: [...c.meds.map((m) => (m === old ? { ...m, stopped: now } : m)), { id: old?.id ?? item ?? id, name: l(nAr, nEn), dose: l(dAr, dEn), from: now, site: 'unit' }] }, 'unit', said, now, 'med'))
      set({ packs: [{ id, pid: al.pid, drug: a.drug, by: WHO.soad, status: 'topack' }, ...s.packs] })
      if (follow) {
        // PROVISIONAL rule, see config.ts: a higher ARB or ACE inhibitor dose needs a kidney and potassium check.
        const DAY = 86_400_000, why = l(`رفع جرعة ${nAr}`, `${nEn} dose raised`), what = l(`طلب تلقائي: بوتاسيوم وكرياتينين خلال أسبوع إلى أسبوعين · ${why.ar}`, `Automatic order: potassium and creatinine within 1 to 2 weeks · ${why.en}`)
        toChart(al.pid, (c) => note({ ...c, orders: [...c.orders, { id: `fu-${id}`, item: FOLLOW_UP.item, from: 'unit', ts: now, status: 'new', why: why.ar, checks: [], notBefore: now + FOLLOW_UP.fromDays * DAY, due: now + FOLLOW_UP.toDays * DAY }] }, 'unit', what, now))
        set({ alerts: at(s.alerts, al.id, (x) => ({ ...x, actions: [...x.actions, what] })) })
        log(WHO.system, `${what.ar}: ${patientOf(s, al.pid).name.ar}`, `${what.en}: ${patientOf(s, al.pid).name.en}`)
      }
      msg(id, al.pid, 'sms', `${old ? 'عدّلت الدكتورة منى جرعة علاجك' : 'أضافت الدكتورة منى علاجًا جديدًا'}: ${a.drug.ar}. ستحضر لك الرائدة العلاج الجديد.${follow ? ' وعليك إجراء تحليل البوتاسيوم والكرياتينين خلال أسبوع إلى أسبوعين.' : ''}`, `Dr. Mona ${old ? 'changed your dose' : 'added a medicine'}: ${a.drug.en}. Your visitor will bring it.${follow ? ' You need a potassium and creatinine test in 1 to 2 weeks.' : ''}`)
      touch('rx'); break
    }
    case 'docRefer': {
      const al = alertAct(a.aid, `إحالة للوحدة ${a.slot}`, `Referred to the unit ${a.slot}`)
      if (!al) break
      const id = uid('r')
      const from = patientOf(s, al.pid).fac ?? 'tun', [hh, mm] = a.slot.split(':').map(Number), day = new Date(now).setHours(hh, mm, 0, 0), ref: Ref = { id, pid: al.pid, spec: 'bpvisit', slot: '', fac: from, from, ts: now, at: day > now ? day : day + 86_400_000, dx: 'I10', why: al.info.ar, info: al.info, by: WHO.mona, status: 'booked' }
      set({ refs: [...s.refs, ref] })
      msg(id, al.pid, 'sms', `موعدك في الوحدة الصحية الساعة ${a.slot}. ملفك سيصل قبلك.`, `Your slot at the health unit is ${a.slot}. Your file gets there first.`)
      touch('hospital'); break
    }
    case 'docAmbulance': {
      const al = alertAct(a.aid, 'إرسال إسعاف', 'Ambulance sent')
      if (!al) break
      set({ alerts: at(s.alerts, a.aid, (x) => ({ ...x, ambulance: true })) })
      msg(a.aid + '-amb', al.pid, 'sms', 'طُلب الإسعاف لك (محاكاة). ابقَ جالسًا ولا تتحرك.', 'An ambulance was requested for you (simulated). Stay seated and do not move.')
      touch('hospital'); break
    }
    case 'docClose': {
      const al = s.alerts.find((x) => x.id === a.aid)
      if (!al || al.closed) break
      if (!al.actions.length) { toast('red', 'لا يمكن إغلاق تنبيه دون إجراء مسجّل', 'An alert cannot be closed without a recorded action'); break }
      set({ alerts: at(s.alerts, a.aid, (x) => ({ ...x, closed: true })) })
      const n = patientOf(s, al.pid).name; log(WHO.mona, `إغلاق تنبيه ${n.ar}`, `Alert closed, ${n.en}`); break
    }
    case 'docLate':
      set({ alerts: at(s.alerts, a.aid, (x) => ({ ...x, escalated: true })) })
      log(WHO.system, 'لا رد خلال 10 دقائق، فتحوّل التنبيه إلى طبيب آخر', 'No answer in 10 minutes. Alert moved to a second doctor')
      toast('yellow', 'تحوّل التنبيه إلى الطبيب البديل', 'Alert moved to the second doctor'); break

    case 'voice': msg(uid('m'), a.pid, 'voice', 'مكالمة صوتية: النتيجة نفسها والخطوة التالية {dialect}', 'Voice call: the same result and next step, {dialect}'); break
    case 'reminder': { const d = medsOf(chartOf(s, a.pid)); msg(uid('m'), a.pid, 'voice', `تذكير: موعد ${d.ar}`, `Reminder: time for ${d.en}`); break }
    case 'reply': msg(uid('m'), a.pid, 'reply', '1 = حسنًا، فهمت', '1 = Got it'); set({ missedCalls: 0 }); break
    case 'noReply': {
      const n = s.missedCalls + 1
      set({ missedCalls: n % 2 })
      if (n < 2) { toast('yellow', 'لم يرد. سنتصل مرة أخرى', 'No reply. Calling once more'); break }
      set({ done: s.done.filter((x) => x !== a.pid), todo: front(s.todo, a.pid), patients: at(s.patients, a.pid, (p) => ({ ...p, tag: l('لم يرد على مكالمتين', 'No reply to two calls'), tone: 'yellow' })) })
      toast('yellow', 'وصل الرائدةَ طلبٌ للاطمئنان عليه', 'The visitor was asked to check on the patient'); break
    }
    case 'sevenDays':
      msg(uid('m'), a.pid, 'sms', 'مرّت 7 أيام دون قياس. قِس الآن، وإن احتجت مساعدة ستتصل بك الوحدة.', 'No reading for 7 days. Please measure now; the health unit will call if you need help.')
      toast('yellow', 'أُرسلت رسالة، ثم مكالمة، ثم تتصل الوحدة', 'SMS sent, then a call, then the health unit calls'); break

    case 'pack': set({ packs: at(s.packs, a.id, (p) => ({ ...p, status: 'packed' })) }); log(WHO.unit, 'تجهيز علاج لخط سير الرائدة', "Medicine packed for the visitor's route"); touch('supply'); break
    case 'short': set({ packs: at(s.packs, a.id, (p) => ({ ...p, status: 'short' })) }); toast('yellow', 'وصل الطبيبَ طلبٌ لاختيار بديل', 'The doctor was asked for an alternative'); touch('supply'); break
    case 'alternative': set({ packs: at(s.packs, a.id, (p) => ({ ...p, status: 'topack', drug: l(`بديل معتمد لـ ${p.drug.ar}`, `Approved alternative to ${p.drug.en}`) })) }); log(WHO.mona, 'اعتماد بديل لدواء ناقص', 'Alternative approved for a missing medicine'); break
    case 'reorder': set({ ledger: s.ledger.map((x) => (x.id === a.id ? { ...x, ordered: true } : x)) }); log(WHO.system, 'طلب توريد شرائط', 'Strip reorder sent'); touch('supply'); break

    case 'tryPay': { const c = getClaim(a.id); log(WHO.insurer, `محاولة دفع ${a.id}: مرفوضة`, `Tried to pay ${a.id}: refused`); toast('red', `لا تحقق، لا دفع. ${c.reason?.ar ?? ''}`, `No verification, no payment. ${c.reason?.en ?? ''}`); break }
    case 'ask': if (getClaim(a.id).status === 'hold') { claim(a.id, { status: 'asked', question: a.q })
      s = post(s, { from: 'uhia', to: getClaim(a.id).site.en === PLACE.ps.en ? 'dirB' : 'disA1', subject: l(`طلب توضيح على المطالبة ${a.id}`, `Question about claim ${a.id}`), body: l(a.q, a.q), urgent: true, link: `claim:${a.id}` }, now)
      log(WHO.insurer, `طلب توضيح على ${a.id}`, `Evidence requested on ${a.id}`) } break
    case 'answer': if (getClaim(a.id).status === 'asked') {
      s = settleLetters(s, `claim:${a.id}`, now)
      claim(a.id, { status: a.ok ? 'paidAfter' : 'review' }); log(WHO.insurer, a.ok ? `قبول رد الإدارة ودفع ${a.id}` : `رفض رد الإدارة وفتح فحص تفصيلي لـ ${a.id}`, a.ok ? `District answer accepted, ${a.id} paid` : `District answer rejected, full review opened for ${a.id}`) } break
    case 'examine': if (['hold', 'asked'].includes(getClaim(a.id).status)) { claim(a.id, { status: 'review' }); log(WHO.insurer, `فتح فحص تفصيلي لـ ${a.id}`, `Full review opened for ${a.id}`) } break
    case 'examined': {
      const c = getClaim(a.id)
      if (c.status !== 'review') break
      claim(a.id, { status: a.outcome === 'pay' ? 'paidAfter' : 'refused' })
      if (a.outcome === 'pay') { log(WHO.insurer, `قبول ${a.id} بعد الفحص`, `${a.id} accepted after review`); toast('green', 'قُبلت المطالبة بعد الفحص', 'Claim accepted after review'); break }
      log(WHO.insurer, `رفض ${a.id} بعد الفحص`, `${a.id} refused after review`)
      if (a.outcome === 'refuse') { toast('yellow', 'رُفضت المطالبة، وأُرسل السبب إلى الوحدة', 'Claim refused, and the reason was sent to the unit'); break }
      if (!s.cases.some((x) => x.kind === 'referral' && x.claim === a.id)) openCase('referral', c.by, l(`شبهة تلفيق في ${a.id}`, `Suspected fabrication in ${a.id}`), a.id)
      log(WHO.insurer, `بلاغ للمراجعة الداخلية عن ${a.id}`, `${a.id} reported to Internal Audit`)
      toast('red', 'رُفضت المطالبة، وأُحيل البلاغ إلى المراجعة الداخلية', 'Claim refused, and a report went to Internal Audit'); break
    }
    case 'physioSave': {
      const e = EXERCISES.find((y) => y.id === a.ex)!
      set({ sessions: [...s.sessions, { pid: a.pid, ts: now, ex: a.ex, side: a.side, reps: a.reps, best: a.best, pain: a.pain, real: a.real }] }); touch('physio')
      log(WHO.physio, `${e.name.ar}: ${count(a.reps, 'rep').ar}، أقصى مدى ${a.best}°، ألم ${a.pain}/10`, `${e.name.en}: ${count(a.reps, 'rep').en}, best range ${a.best}°, pain ${a.pain}/10`)
      if (a.pain >= 7) {
        set({ alerts: [{ id: uid('al-ph'), pid: a.pid, level: 'yellow', info: l(`ألم ${a.pain}/10 أثناء ${e.name.ar}`, `Pain ${a.pain}/10 during ${e.name.en}`), ts: now, actions: [], closed: false, escalated: false, ambulance: false, symptoms: true }, ...s.alerts] })
        toast('yellow', 'حُفظت الجلسة، ووصل الطبيبَ تنبيهٌ بالألم', 'Session saved, and the doctor was alerted about the pain')
      } else toast('green', 'حُفظت الجلسة في ملف المريض', "Session saved to the patient's file")
      break
    }
    // Internal Audit never decides a payment: it checks samples and looks into reports.
    case 'drawSample': {
      const left = homeClaims(s).filter((c) => PAID.includes(c.status) && !s.cases.some((x) => x.kind === 'sample' && x.claim === c.id))
      if (!left.length) { toast('info', 'سُحبت كل المطالبات المدفوعة في عينات', 'Every paid claim has already been sampled'); break }
      const mix = (id: string) => { let h = now % 9973; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h }
      const picked = [...left].sort((x, y) => mix(x.id) - mix(y.id)).slice(0, 2)
      picked.forEach((c) => openCase('sample', c.by, l(`عينة عشوائية: ${c.id}`, `Random sample: ${c.id}`), c.id))
      log(WHO.audit, `سحب عينة: ${picked.map((c) => c.id).join('، ')}`, `Sample drawn: ${picked.map((c) => c.id).join(', ')}`); break
    }
    case 'tip':
      openCase('tip', 'V-061', l('بلاغ سري: قياسات تُسجَّل دون زيارة', 'Confidential report: readings recorded without a visit'))
      log(WHO.audit, 'وصل بلاغ سري، وبيانات المبلّغ محجوبة', 'Confidential report received. The reporter is hidden'); toast('yellow', 'وصل بلاغ سري للمراجعة الداخلية', 'Internal Audit received a confidential report'); break
    case 'caseResult': {
      const x = s.cases.find((c) => c.id === a.id)
      if (x?.status !== 'open') break
      set({ cases: at(s.cases, a.id, (c) => ({ ...c, status: a.confirmed ? 'confirmed' : 'cleared' })) })
      log(WHO.audit, `${x.text.ar}: ${a.confirmed ? 'مخالفة مؤكدة' : 'لا توجد مخالفة'}`, `${x.text.en}: ${a.confirmed ? 'violation confirmed' : 'no violation'}`)
      if (a.confirmed) {
        // Widen the check to this person's other paid claims.
        homeClaims(s).filter((c) => c.by === x.by && c.id !== x.claim && PAID.includes(c.status) && !s.cases.some((y) => y.kind === 'sample' && y.claim === c.id)).forEach((c) => openCase('sample', c.by, l(`توسيع الفحص: ${c.id}`, `Wider check: ${c.id}`), c.id))
        toast('red', 'تأكدت المخالفة: إحالة إلى التحقيق الإداري، وإخطار {insurer}', 'Violation confirmed: sent for disciplinary review, and the insurer was told')
      } else if (x.kind === 'referral' && x.claim) { claim(x.claim, { status: 'review' }); toast('green', 'لا توجد مخالفة، وعادت المطالبة إلى {insurer} لتقرر فيها', 'No violation. The claim returns to the insurer to decide') }
      else toast('green', 'لا توجد مخالفة، وأُغلقت الحالة', 'No violation. Case closed')
      break
    }
    case 'fraudBatch': {
      const key = uid('fb'), msgs = s.msgs
      const batch: Reading[] = Array.from({ length: 9 }, (_, i) => ({
        id: `${key}-${i}`, pid: 'p4', by: 'V-061', ts: now - (12 - i * 1.4) * 60_000, first: i < 7 ? { sys: 120, dia: 80, glu: 110, ox: 98 } : { sys: 124, dia: 79, glu: 112, ox: 98 },
        symptoms: [], ambulance: false, called: false, done: true, stamps: { ...OK, gps: i > 6 ? 'out' : 'in' },
      }))
      set({ readings: [...s.readings, ...batch] })
      batch.forEach((r) => publish(r.id))
      set({ msgs }); break
    }
    case 'rec': {
      const r = priorities(s, now).find((x) => x.id === a.id)
      if (!r || s.recs.includes(r.id)) break
      set({ recs: [...s.recs, r.id] })
      s = post(s, { from: 'primary', to: r.to, subject: l(`${r.place.ar}: ${r.text.ar}`, `${r.place.en}: ${r.text.en}`), body: l(`المطلوب: ${r.ask.ar}. برجاء التنفيذ والإفادة.`, `Needed: ${r.ask.en}. Please act and report back.`), urgent: true, link: 'ministry' }, now)
      log(WHO.ministry, 'اعتماد أولوية وإرسال خطاب بالتنفيذ', 'Priority approved and a letter sent')
      toast('green', `صدر خطاب رسمي إلى ${r.place.ar}`, `An official letter went to ${r.place.en}`); touch('letters'); break
    }
    case 'big': set({ big: a.on }); break
    case 'openFile': {
      const n = patientOf(s, a.pid).name
      set({ filePid: a.pid, fileFrom: s.screen === 'file' ? s.fileFrom : s.screen, screen: 'file', views: [...s.views, { pid: a.pid, who: a.who, ts: now }] }); touch('record')
      log(a.who, `فتح ملف ${n.ar}`, `Opened the file of ${n.en}`); break
    }
    case 'consent':
      set({ patients: at(s.patients, a.pid, (p) => ({ ...p, withdrawn: !a.on })), todo: a.on ? s.todo : s.todo.filter((x) => x !== a.pid) })
      log(patientOf(s, a.pid).name, a.on ? 'وافق على المتابعة مجددًا' : 'سحب موافقته', a.on ? 'Gave consent again' : 'Withdrew consent')
      toast(a.on ? 'green' : 'yellow', a.on ? 'عادت الموافقة' : 'سُحبت الموافقة، وتوقفت الزيارات الجديدة', a.on ? 'Consent is active again' : 'Consent withdrawn; new visits are stopped'); break
    // A film moves to the day of the appointment. Nothing else can.
    case 'filmDay': if (s.story) { const ap = s.appts.filter((x) => x.pid === s.me && x.st === 'on').at(-1), end = new Date(now).setHours(23, 59, 0, 0); set({ appts: s.appts.map((x) => (x === ap ? { ...x, at: Math.min(end, Math.ceil(now / 6e5) * 6e5) } : x)) }) } break
    case 'story': set({ story: a.id ? { id: a.id, step: a.step ?? 0 } : null, toast: null }); break

    case 'seat': set({ org: a.org ?? s.org, rank: a.rank ?? s.rank, letterId: a.letter ?? null }); break
  }
  return s
}
