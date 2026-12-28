import { describe, expect, it } from 'vitest'
import { capOf } from './accounts'
import { ITEMS } from './hospital'
import { NODES } from './org'
import { limitOf, titleOf } from './people'
import { PROFILE } from './profile/id'
import { MEASURES } from './profile/main/measures'
import { CHAPTER, gradeOf, REFS } from './profile/main/refs'
import { myFigures, myPatients } from './ours'
import { initial } from './state'

const s = initial('both', Date.now()), cap = (id: string) => capOf(s, id)
describe('figures that belong to a role', () => {
  it('shows a clinician only the people they treat now', () => {
    for (const id of ['doctor@f:mal', 'nurse@f:mal']) { const c = cap(id), xs = myPatients(s, c); expect(xs.every((p) => s.charts[p].at === c.dept), id).toBe(true); for (const f of myFigures(s, c)) expect(f.xs.every((p) => xs.includes(p)), f.id).toBe(true) }
    expect(['doctor@f:mal', 'nurse@f:mal', 'hpharm@f:mal', 'cpharm@f:mal'].some((id) => myPatients(s, cap(id)).length > 0)).toBe(true)
  })
  it('gives no names to a leader, a clerk or an auditor', () => { for (const id of ['minister@top', 'hhead@f:mal', 'desk@f:mal', 'head@n1']) expect(myPatients(s, cap(id)), id).toEqual([]) })
})
describe.runIf(PROFILE === 'main')('the approved structure and the references', () => {
  it('gives each number its grade, and keeps 112 units', () => {
    expect(NODES).toHaveLength(112)
    const n = (g: string) => NODES.filter((x) => gradeOf(`n${x.n}`)!.ar === g).length
    expect([n('الممتاز'), n('العالي'), n('مدير عام'), n('الأول (أ)')]).toEqual([5, 22, 83, 2])
    for (const x of [111, 112]) { expect(titleOf(`head@n${x}`).ar).toBe('مدير إدارة'); expect(limitOf(`head@n${x}`)).toBeLessThan(limitOf('head@n55')) }
  })
  it('names a chapter for each medicine and copies no dose', () => { for (const id of Object.keys(CHAPTER)) expect(ITEMS[id], id).toBeTruthy(); expect(JSON.stringify([REFS, CHAPTER])).not.toMatch(/مجم|mg\b/) })
  it('ties every measure to a department that exists', () => { for (const m of MEASURES) expect(NODES.some((x) => x.n === m.owner), m.id).toBe(true) })
})
