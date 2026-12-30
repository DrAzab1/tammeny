import { l, type L } from './rules'

// The camera for both checks: the face and the joints. It opens on the press itself, and the analysis file loads after.
export type CamState = 'off' | 'ask' | 'load' | 'ready' | 'nobody' | 'dark' | 'denied' | 'none' | 'busy' | 'old' | 'model'
/** What to say and what to do in each state. */
export const CAM: Record<Exclude<CamState, 'off'>, L> = {
  ask: l('اضغط «سماح» حتى تعمل الكاميرا.', 'Press Allow so the camera can start.'),
  load: l('الكاميرا تعمل. جارٍ تحميل التحليل.', 'The camera is on. Loading the analysis.'),
  ready: l('انظر إلى الكاميرا.', 'Look at the camera.'),
  nobody: l('لا يظهر أحد. اقترب، وانظر إلى الكاميرا.', 'Nobody is in view. Come closer and face the camera.'),
  dark: l('الإضاءة ضعيفة. اتجه إلى الضوء.', 'The light is low. Turn to the light.'),
  denied: l('الكاميرا غير مسموحة. افتح إعدادات الموقع بجوار العنوان، واسمح بالكاميرا.', 'The camera is not allowed. Open the site settings next to the address and allow it.'),
  none: l('لا توجد كاميرا على هذا الجهاز.', 'This device has no camera.'),
  busy: l('الكاميرا مستخدمة في تطبيق آخر. أغلقه، ثم حاول.', 'Another app is using the camera. Close it and try again.'),
  old: l('افتح الرابط في متصفح الهاتف.', 'Open the link in your phone’s browser.'),
  model: l('ملف التحليل غير متاح في هذه النسخة.', 'The analysis file is not available in this version.'),
}
export const STUCK: CamState[] = ['denied', 'none', 'busy', 'old', 'model']
export const why = (e: { name?: string; message?: string }): CamState => e.message === 'model' ? 'model' : e.message === 'old' ? 'old'
  : ['NotAllowedError', 'SecurityError', 'PermissionDeniedError'].includes(e.name ?? '') ? 'denied' : ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'].includes(e.name ?? '') ? 'none'
  : ['NotReadableError', 'TrackStartError', 'AbortError'].includes(e.name ?? '') ? 'busy' : 'model'
/** Must run inside the press, before anything else is awaited, or a phone refuses to ask. */
export const openCamera = (): Promise<MediaStream> => (navigator.mediaDevices?.getUserMedia ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }) : Promise.reject(new Error('old')))

const WASM_JS = 'mp/vision_wasm_internal.js', WASM_BIN = 'mp/vision_wasm_internal.wasm'
/** Reads the files with a percentage. The service worker keeps them, so the second time works offline. */
export async function files(model: string, tell: (pct: number) => void): Promise<{ model: Uint8Array; wasm: { wasmLoaderPath: string; wasmBinaryPath: string }; free: () => void }> {
  const got = [0, 0], all = [0, 0], one = async (url: string, i: number) => {
    const r = await fetch(url).catch(() => null)
    if (!r?.ok || !r.body || (r.headers.get('content-type') ?? '').includes('html')) throw new Error('model')
    // A packed file reports the packed size, so the share is capped until it ends.
    all[i] = +(r.headers.get('content-length') ?? 0) || 8 * 1024 ** 2
    const parts: Uint8Array[] = [], reader = r.body.getReader()
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got[i] += value.length; if (all[0] && all[1]) tell(Math.min(99, Math.round((100 * (got[0] + got[1])) / Math.max(all[0] + all[1], got[0] + got[1])))) }
    const out = new Uint8Array(got[i]); let at = 0
    for (const p of parts) { out.set(p, at); at += p.length }
    return out
  }
  const [m, w] = await Promise.all([one(`mp/${model}`, 0), one(WASM_BIN, 1)]), url = URL.createObjectURL(new Blob([w as BlobPart], { type: 'application/wasm' }))
  return { model: m, wasm: { wasmLoaderPath: WASM_JS, wasmBinaryPath: url }, free: () => URL.revokeObjectURL(url) }
}

/** Counts closed-then-open eyes. Quick blinks peak near 0.4 on slow devices; open eyes sit near 0.12. */
export const startBlinks = () => ({ shut: false, n: 0 })
export function blink(s: { shut: boolean; n: number }, eye: number) {
  if (eye >= 0.4) return { ...s, shut: true }
  return s.shut && eye < 0.25 ? { shut: false, n: s.n + 1 } : s
}
export const TURN_AFTER = 8, HELP_AFTER = 20
export interface Live { eyes: ReturnType<typeof startBlinks>; left: boolean; right: boolean }
export const startLive = (): Live => ({ eyes: startBlinks(), left: false, right: false })
/** One picture: how shut the eyes are, and where the nose stands between the two edges of the face (0.5 is straight ahead). */
export const see = (x: Live, eye: number, turn: number): Live => ({ eyes: blink(x.eyes, eye), left: x.left || turn < 0.3, right: x.right || turn > 0.7 })
/** Two blinks, or a turn to both sides. A still picture does neither. */
export const alive = (x: Live) => x.eyes.n >= 2 || (x.left && x.right)
export const asks = (seconds: number): 'blink' | 'turn' | 'help' => (seconds >= HELP_AFTER ? 'help' : seconds >= TURN_AFTER ? 'turn' : 'blink')
