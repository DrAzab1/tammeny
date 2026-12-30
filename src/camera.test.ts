import { expect, it } from 'vitest'
import { alive, asks, blink, CAM, see, startBlinks, startLive, STUCK, why } from './camera'

const count = (xs: number[]) => xs.reduce((s, x) => blink(s, x / 100), startBlinks()).n
it('counts real blinks, measured from a recording', () => {
  expect(count([10, 55, 63, 35, 23, 16, 11, 2, 1, 5, 41, 22, 13, 14, 21, 26, 14, 70, 72, 70, 62, 32, 24, 13])).toBe(3)
})
it('a still photo, or eyes kept shut, never counts', () => {
  expect(count(Array(50).fill(12))).toBe(0)
  expect(count(Array(50).fill(80))).toBe(0)
  expect(count([12, 30, 12, 35, 12])).toBe(0)
})

it('passes on two blinks or a turn to both sides, and never on a still face', () => {
  const play = (xs: [number, number][]) => xs.reduce((x, [eye, turn]) => see(x, eye, turn), startLive())
  expect(alive(play([[0.1, 0.5], [0.6, 0.5], [0.1, 0.5], [0.1, 0.5], [0.7, 0.5], [0.1, 0.5]]))).toBe(true); expect(play([[0.1, 0.5], [0.6, 0.5], [0.1, 0.5]]).eyes.n).toBe(1)
  expect(alive(play(Array.from({ length: 900 }, (_, i): [number, number] => [0.12 + (i % 5) / 100, 0.5 + (i % 7) / 100])))).toBe(false)
  expect(alive(play([[0.1, 0.2], [0.1, 0.5]]))).toBe(false); expect(alive(play([[0.1, 0.2], [0.1, 0.5], [0.1, 0.8]]))).toBe(true)
})
it('asks for a turn after 8 seconds and offers help after 20', () => { expect([0, 7, 8, 19, 20, 60].map(asks)).toEqual(['blink', 'blink', 'turn', 'turn', 'help', 'help']) })
it('names every reason a camera may not open', () => {
  expect([{ name: 'NotAllowedError' }, { name: 'NotFoundError' }, { name: 'NotReadableError' }, { message: 'old' }, { message: 'model' }].map(why)).toEqual(['denied', 'none', 'busy', 'old', 'model'])
  for (const k of STUCK) expect(CAM[k as keyof typeof CAM].ar).toBeTruthy(); expect(CAM.old.ar).toBe('افتح الرابط في متصفح الهاتف.')
})
