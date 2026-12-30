import { describe, expect, it } from 'vitest'
import { VIEW } from './App'
import { reduce } from './engine'
import { JOB_GROUPS, JOBS_ALL, STORY_GROUPS } from './profile/main/roles'
import { CATALOG } from './screensHome'
import { initial, type State } from './state'
import { STORIES } from './profile/sample/stories'
import { PROFILE } from './profile/id'
import { MERGED } from './groups'

const T0 = Date.now()
const SRC = Object.fromEntries(Object.entries(import.meta.glob(['./*.{ts,tsx}', './profile/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).filter(([f]) => !f.includes('.test.')))
const LIT = String.raw`(?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|` + '`(?:[^`\\\\]|\\\\.)*`)'
const PAIR = new RegExp(String.raw`(?:\bl\(|\bar=\{?|toast\('\w+', )(${LIT})(?:\}?\s+en=\{?|, )(${LIT})`, 'g')
const texts = Object.entries(SRC).flatMap(([f, s]) => [...s.matchAll(PAIR)].flatMap((m) => [m[1], m[2]].map((x) => ({ f: f.slice(2), x: x.slice(1, -1).replace(/\$\{[^}]*\}/g, '1') }))))
const words = (x: string) => x.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const parts = (x: string) => x.replace(/\b(Dr|Mr)\./g, '$1').split(/(?<=[.؟?!])\s+/).filter(Boolean)
/** Pages where paragraphs are allowed: about, officials' questions and data security. */
const LONG_PAGES = ['screensAbout.tsx', 'screensSecurity.tsx', 'screensGov.tsx']
/** Consent, clinical safety, legal and emergency-access wording is kept in full. */
const KEPT = ['قل ما تحتاجه، ونحدد لك', 'Say what you need. We set', 'للمتابعة فقط، وليس للتشخيص', 'For follow-up only, not a diagnosis', 'نسجّل القياسات ليتابعك', 'We record readings so', 'ترى {insurer} الأختام فقط', 'The insurer sees only', 'ستتوقف الزيارات والقياسات', 'New visits and readings will stop', 'الملف مغلق. يمكن فتحه', 'The record is locked. In an emergency', 'تجربة محدودة في {directorate.a} واحدة.', 'A limited trial in one {directorate}.']

describe('text on the screens', () => {
  it('reads the source', () => expect(texts.length).toBeGreaterThan(2000))
  it.runIf(PROFILE === 'main')('keeps every helper text to twelve words', () => {
    const long = texts.filter(({ f, x }) => !LONG_PAGES.includes(f) && !KEPT.some((k) => x.startsWith(k)) && (f.endsWith('.tsx') ? words(x) > 12 : parts(x).length > 2 || parts(x).some((y) => words(y) > 12)))
    expect(long.map(({ f, x }) => `${f}: ${x}`)).toEqual([])
  })
  it('never brings back a removed sentence', () => {
    const gone = ['اختيار من قائمة، لا كتابة', 'لا توجد هنا منشأة توضيحية', 'قوائم توضيحية تحتاج إلى مراجعة', 'أساس كل رقم', 'النقل يضيف سطرًا', 'الرقم الذي تعرفه المنصة', 'لا من عدد الوظائف', 'كل زر ينفّذ', 'البيانات نفسها، وكل طرف', 'نموذج عملي يمكنك تجربته', 'لا يكتب أحد المؤشر', 'السجل الخام', 'لا يمكن تعديل الأختام', 'كل إدارة تضع سير عمل معاملاتها', 'تحت كل خطوة الضوابط', 'مستشفى أو وحدة أو عيادة خاصة: الملف', 'الوثيقة تصدر من الملف برمز تحقق', 'كل خط هنا اقتراح', 'لا ترقيع', 'دون واسطة', 'دون فوضى', 'رجوع الحركة', 'تكسرها', 'break it', 'not patches', 'without favours', 'without chaos', 'Nobody types an indicator', 'Chosen from a list']
    for (const [f, s] of Object.entries(SRC)) for (const x of gone) expect(s.includes(x), `${f}: ${x}`).toBe(false)
  })
  it('uses the icon set, never emoji', () => {
    for (const [f, s] of Object.entries(SRC)) expect(s.match(/[\u{1F300}-\u{1FAFF}\u{2705}\u{2B1C}\u{26D4}\u{26A0}\u{2702}\u{2764}\u{2696}\u{2709}]/u)?.[0], f).toBeUndefined()
  })
  it('tells each step of a story in two sentences at most', () => {
    for (const x of STORIES) for (const y of x.steps) for (const c of [y.cap.ar, y.cap.en]) expect(parts(c).length, c).toBeLessThanOrEqual(2)
  })
})

describe('the way in', () => {
  const all = CATALOG.flatMap((g) => g.xs)
  it('lists every service once, with its own icon', () => {
    for (const k of [all.map((x) => x.to), all.map((x) => x.name.ar), all.map((x) => x.name.en), all.map((x) => x.i)]) expect(new Set(k).size).toBe(k.length)
  })
  it('leaves no service out', () => {
    const inside = ['home', 'roles', 'services', 'stories', 'about', 'built', 'connect', 'before', 'security', 'pilot', 'questions', 'finale', 'login', 'verify', 'reading', 'file', 'svc-claims', 'svc-supply', 'svc-hospital', 'svc-rx', 'svc-map', 'legal', 'rollout', ...MERGED]
    expect(Object.keys(VIEW).filter((x) => !inside.includes(x) && !all.some((y) => y.to === x))).toEqual([])
  })
  it('groups every story once', () => { const all = Object.values(STORY_GROUPS).flat(), have = STORIES.map((x) => x.id); expect(new Set(all).size).toBe(all.length); expect(have.filter((x) => !all.includes(x))).toEqual([]); if (import.meta.env.VITE_PROFILE !== 'second') expect(all.sort()).toEqual(have.sort()) })
  it('gives every role three steps, at most eight services and one or two examples', () => {
    expect(JOB_GROUPS).toHaveLength(5)
    for (const j of JOBS_ALL) {
      expect(j.start, j.id).toHaveLength(3); expect(Object.values(j.menu).flat().length, j.id).toBeLessThanOrEqual(8)
      expect(j.stories.length, j.id).toBeGreaterThan(0); expect(j.stories.length, j.id).toBeLessThan(3)
      for (const x of j.stories) expect(STORIES.some((y) => y.id === x), x).toBe(true)
    }
  })
  it('opens every step on a real screen, without a stop, and marks it when it is done', () => {
    for (const j of JOBS_ALL) for (const [n, x] of j.start.entries()) {
      expect(VIEW[x.to], `${j.id} ${x.to}`).toBeTypeOf('function')
      let s: State = reduce(initial('both', T0), { t: 'job', id: j.id }, T0)
      for (const a of [...(x.prep?.(s) ?? []), ...(x.run ?? []), { t: 'nav', to: x.to } as const, { t: 'step', n } as const]) s = reduce(s, a, T0)
      expect([s.stop, s.via, s.steps[j.id]?.includes(n) ?? false], `${j.id} ${n}`).toEqual([null, 'roles', !x.by])
      expect(['login', x.to === 'visits' ? 'login' : x.to], j.id).toContain(s.screen)
    }
  })
})
