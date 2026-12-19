import { l, type L } from './rules'

/** MediaPipe files ship with the app, so the camera checks work offline. */
export const WASM = { wasmLoaderPath: 'mp/vision_wasm_internal.js', wasmBinaryPath: 'mp/vision_wasm_internal.wasm' }
export async function model(file: string): Promise<Uint8Array> {
  const r = await fetch(`mp/${file}`).catch(() => null)
  if (!r?.ok || (r.headers.get('content-type') ?? '').includes('html')) throw new Error('model')
  return new Uint8Array(await r.arrayBuffer())
}
export const cameraError = (e: Error): L => e.message === 'model' ? l('ملف التحليل مش موجود في النسخة دي. كمّل بالمحاكاة', 'The analysis file is not in this version. Continue with simulation')
  : e.name === 'NotAllowedError' ? l('الكاميرا مرفوضة. اسمح بيها، أو كمّل بالمحاكاة', 'Camera blocked. Allow it, or continue with simulation')
  : l('الكاميرا ما اشتغلتش. كمّل بالمحاكاة', 'The camera did not start. Continue with simulation')

/** Counts closed-then-open eyes. Quick blinks peak near 0.4 on slow devices; open eyes sit near 0.12. */
export const startBlinks = () => ({ shut: false, n: 0 })
export function blink(s: { shut: boolean; n: number }, eye: number) {
  if (eye >= 0.4) return { ...s, shut: true }
  return s.shut && eye < 0.25 ? { shut: false, n: s.n + 1 } : s
}
