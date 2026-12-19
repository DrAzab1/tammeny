import { expect, it } from 'vitest'
import { blink, startBlinks } from './mp'

const count = (xs: number[]) => xs.reduce((s, x) => blink(s, x / 100), startBlinks()).n
it('counts real blinks, measured from a recording', () => {
  expect(count([10, 55, 63, 35, 23, 16, 11, 2, 1, 5, 41, 22, 13, 14, 21, 26, 14, 70, 72, 70, 62, 32, 24, 13])).toBe(3)
})
it('a still photo, or eyes kept shut, never counts', () => {
  expect(count(Array(50).fill(12))).toBe(0)
  expect(count(Array(50).fill(80))).toBe(0)
  expect(count([12, 30, 12, 35, 12])).toBe(0)
})
