import { l, type L } from '../../rules'

// The closed grid of the plan. Every stage of life meets every need, and each cell holds a service or the reason there is none.
// A cell is a list of request ids, a door number after "#", or "-" and a reason.
const two = (x: string): L => { const i = x.indexOf('/'); return l(x.slice(0, i).trim(), x.slice(i + 1).trim()) }
export const NEEDS10: L[] = ['أعرف/Know', 'أحجز/Book', 'أصل/Get there', 'أُعالج/Get treated', 'آخذ دواء/Take medicine', 'أدفع/Pay', 'أحصل على وثيقة/Get a document', 'أعترض/Object', 'أفوّض/Authorise', 'أتابع/Follow up'].map(two)
export interface Cell { ids: string[]; why?: L }
const cell = (x: string): Cell => (x.startsWith('-') ? { ids: [], why: two(x.slice(1)) } : { ids: x.split(' ') })
const GUARD = '-ولي الأمر يدير الملف حتى 18 عامًا/A guardian manages the record until 18'
const ROWS = `
قبل الحمل/Before pregnancy | m80 | m80 m81 | #26 | m81 | m39 | #63 | m15 | appeal | delegate | m16
حامل/Pregnant | m17 #1 | m17 | #73 | m82 | m158 | #62 | #67 | complaint | delegate | m17
مولود/Newborn | m18 | m19 | bed | m83 bed | m84 | enrol | birthfix | complaint | ${GUARD} | m19 childvacc
طفل/Child | #1 | childvacc m86 | #26 | m85 | m84 refill | enrol | m87 | complaint | m88 | childvacc
طالب/Pupil | m21 | m86 | #26 | m85 m111 | refill | enrol | m87 | complaint | m88 | m21
مراهق/Teenager | m22 | m22 | #26 | m100 m111 | refill | enrol | m137 | complaint | ${GUARD} | m22
بالغ/Adult | m90 #4 | #27 | #73 | second m102 | refill | refund estimate | report sick | appeal m150 | delegate | m33 m90
مريض مزمن/Long-term illness | m41 m159 | m91 m92 m93 m94 | m124 homevisit | m94 | deliver m128 | approval | disability | appeal | m25 | m41 m91
داخل المستشفى/In hospital | #43 | m114 | transport m121 | m45 m116 | m129 | m122 | report | m119 m120 | m156 delegate | m49 #48
مسن/Older person | m23 | m105 m106 | transport | m123 m125 | deliver | m132 | copy | complaint | m25 | m23
لا يملك قراره/Cannot decide alone | m160 m117 | m107 | transport | m57 m123 | deliver | m132 | m156 | complaint | m156 | m25
متوفى وأسرته/The deceased and the family | m153 | m154 | m152 | -لا علاج بعد الوفاة، وللأسرة «دعم الحزن»/No treatment after death. The family has grief support | m126 | m122 | death m151 | #71 | m155 | m154
`
export const STAGES: { name: L; cells: Cell[] }[] = ROWS.trim().split('\n').map((r) => { const [name, ...xs] = r.split('|').map((x) => x.trim()); return { name: two(name), cells: xs.map(cell) } })

/** The same grid for people at work: every post meets every moment of a working life. */
export const MOMENTS: L[] = ['يبدأ يومه/Starts the day', 'ينفّذ/Does the work', 'يسلّم/Hands over', 'يطلب/Asks', 'يصعّد/Raises a problem', 'يتعلم/Learns', 'يُحمى/Is protected', 'ينهي خدمته/Ends service'].map(two)
const SHARED: (Cell | null)[] = [cell('#1'), null, cell('p1 e51'), cell('e21 leave'), cell('incident e30'), cell('train'), cell('e45 e46 e47'), cell('e35 e36 e29')]
const WATCH = cell('-مقعد للاطلاع فقط، بلا معاملات/A read-only seat with no requests'), LAW = cell('-يحدده القانون، وليس طلبًا هنا/Set by law, not requested here')
/** What a post does at each moment. `does` are the services with a step of its own. */
export function momentsOf(post: string, kind: string, lead: boolean, does: string[]): Cell[] {
  if (kind === 'watch') return MOMENTS.map(() => WATCH)
  return SHARED.map((c, i) => (i === 1 ? (does.length ? { ids: does.slice(0, 4) } : cell(lead ? '-يعتمد ويوجّه من صفحته الأولى/Approves and directs from the first page' : '-ينفّذ أوامر الملف من شاشة عمله/Carries out the record’s orders on the work screen')) : ['minister', 'governor'].includes(post) && i === 7 ? LAW : c!))
}

/** Everything that has a beginning and an end, with the services at both. */
export const LIVES: { name: L; from: string[]; to: string[] }[] = `
الشخص/A person | m19 m83 | death m151
الحمل/Pregnancy | m17 m82 | m18 m162
الوفاة/A death | death m151 | m153 m155
الدخول/A hospital stay | m114 bed | m49 m120
التشخيص/A diagnosis | m94 m91 | m90
الدواء/A medicine | m158 refill | m126
الموعد/An appointment | clinic unitvisit | m33
الموظف/An employee | e31 e32 | e35 e36 e37
الترخيص/A licence | practice | renewprac suspend
المنشأة/A facility | licclinic | pvclose
الجهاز/A machine | purchase | scrap
`.trim().split('\n').map((r) => { const [name, from, to] = r.split('|').map((x) => x.trim()); return { name: two(name), from: from.split(' '), to: to.split(' ') } })
/** The two requests that say a service is missing: from the public and from staff. */
export const MISSING = ['m157', 'e54']
