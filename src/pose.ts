import { l, type L } from './rules'

export interface Pt { x: number; y: number; visibility?: number }
export type Side = 'right' | 'left'
/** Joints are MediaPipe Pose landmark numbers: [one end, the joint measured, other end]. */
export interface Exercise { id: string; name: L; how: L; right: [number, number, number]; left: [number, number, number]; rest: number; target: number }

// Example targets only: in real use the physiotherapist sets them for each patient.
export const EXERCISES: Exercise[] = [
  { id: 'knee', name: l('فرد الركبة', 'Knee extension'), how: l('اجلس على كرسي وجانبك إلى الكاميرا، ثم افرد ركبتك', 'Sit side-on to the camera and straighten your knee'), right: [24, 26, 28], left: [23, 25, 27], rest: 115, target: 155 },
  { id: 'arm', name: l('رفع الذراع', 'Arm raise'), how: l('قف أمام الكاميرا، وارفع ذراعك', 'Face the camera and raise your arm'), right: [24, 12, 14], left: [23, 11, 13], rest: 40, target: 120 },
  { id: 'elbow', name: l('ثني الكوع', 'Elbow bend'), how: l('قف وجانبك إلى الكاميرا، واثنِ كوعك', 'Stand side-on and bend your elbow'), right: [12, 14, 16], left: [11, 13, 15], rest: 145, target: 60 },
  { id: 'chair', name: l('القيام من الكرسي · 30 ثانية', 'Chair stand · 30 seconds'), how: l('قم واجلس دون استناد، وجانبك إلى الكاميرا', 'Stand and sit without support, side-on to the camera'), right: [24, 26, 28], left: [23, 25, 27], rest: 115, target: 160 },
]
export const BONES: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]]

/** Angle at b in degrees. `aspect` is width / height, because landmark coordinates are 0..1 on both axes. */
export function angle(a: Pt, b: Pt, c: Pt, aspect = 1): number {
  const u = [(a.x - b.x) * aspect, a.y - b.y], v = [(c.x - b.x) * aspect, c.y - b.y], size = Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])
  if (!size) return 0
  return (Math.acos(Math.min(1, Math.max(-1, (u[0] * v[0] + u[1] * v[1]) / size))) * 180) / Math.PI
}
/** The measured angle, or null when one of the three joints is not clearly visible. */
export function measure(pts: (Pt | undefined)[], joints: [number, number, number], aspect = 1): number | null {
  const [a, b, c] = joints.map((i) => pts[i])
  if (!a || !b || !c || [a, b, c].some((p) => (p.visibility ?? 1) < 0.5)) return null
  return angle(a, b, c, aspect)
}

export interface Count { phase: 'rest' | 'reached' | 'wait'; reps: number; best: number | null }
export const startCount = (): Count => ({ phase: 'wait', reps: 0, best: null })
/** One repetition = from rest, to the target, and back to rest. Half movements do not count. */
export function count(s: Count, deg: number, e: Pick<Exercise, 'rest' | 'target'>): Count {
  const dir = e.target > e.rest ? 1 : -1, best = s.best === null || dir * deg > dir * s.best ? deg : s.best
  if (dir * deg >= dir * e.target && s.phase === 'rest') return { ...s, best, phase: 'reached' }
  if (dir * deg <= dir * e.rest) return { phase: 'rest', reps: s.reps + (s.phase === 'reached' ? 1 : 0), best }
  return { ...s, best }
}

/** A drawn figure for demos without a camera, posed so the chosen joint has the given angle. */
export function figure(id: string, deg: number, side: Side): Pt[] {
  const pts: Pt[] = [], k = side === 'right' ? 1 : 0, put = (i: number, x: number, y: number) => { pts[i + k] = { x, y } }
  const turn = (b: Pt, from: [number, number], sign: number, len: number): Pt => {
    const t = (sign * deg * Math.PI) / 180
    return { x: b.x + len * (from[0] * Math.cos(t) - from[1] * Math.sin(t)), y: b.y + len * (from[0] * Math.sin(t) + from[1] * Math.cos(t)) }
  }
  if (id === 'knee') {
    put(11, .4, .3); put(13, .43, .43); put(15, .52, .5); put(23, .4, .56); put(25, .6, .56)
    const p = turn({ x: .6, y: .56 }, [-1, 0], -1, .23); put(27, p.x, p.y)
  } else if (id === 'chair') {
    put(27, .56, .92); put(25, .56, .72)
    const h = turn({ x: .56, y: .72 }, [0, 1], 1, .2); put(23, h.x, h.y); put(11, h.x + .03, h.y - .26); put(13, h.x + .12, h.y - .17); put(15, h.x + .2, h.y - .24)
  } else {
    put(11, .46, .3); put(23, .46, .56); put(25, .46, .74); put(27, .46, .92)
    if (id === 'arm') { const e = turn({ x: .46, y: .3 }, [0, 1], -1, .14), w = turn({ x: .46, y: .3 }, [0, 1], -1, .26); put(13, e.x, e.y); put(15, w.x, w.y) }
    else { put(13, .46, .44); const w = turn({ x: .46, y: .44 }, [0, -1], 1, .14); put(15, w.x, w.y) }
  }
  return pts
}
