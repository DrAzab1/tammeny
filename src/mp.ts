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
