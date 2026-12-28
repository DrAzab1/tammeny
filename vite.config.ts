import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Packs script, styles and fonts into one HTML file that opens with a double click, with no server or internet. */
const oneFile = (): Plugin => ({
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html'))
    if (page?.type !== 'asset') throw new Error('one-file: no HTML page in the build')
    let html = String(page.source)
    for (const f of Object.values(bundle)) {
      if (f === page) continue
      if (f.type === 'chunk') {
        html = html.replace(/<script type="module"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${f.code.replace(/__VITE_PRELOAD__\w*/g, '[]').replace(/<\/script/g, '<\\/script')}</script></body>`)
      } else if (f.fileName.endsWith('.css')) html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${f.source}</style>`)
      delete bundle[f.fileName]
    }
    page.source = html.replace(/<link rel="(icon|manifest|apple-touch-icon)"[^>]*>/g, '')
  },
})

/** The published page may load and contact only its own address. The one-file copy carries its code inside, so it allows that. */
const policy = (inline: boolean): Plugin => ({
  name: 'policy', apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', () => `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${[
    "default-src 'self'", `script-src 'self' 'wasm-unsafe-eval'${inline ? " 'unsafe-inline'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self' blob: mediastream:", "connect-src 'self' data: blob:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ')}" />`),
})

// Relative paths: the same build runs inside the APK, from a link and locally.
export default defineConfig(({ mode }) => mode === 'onefile'
  ? { base: './', publicDir: false, plugins: [react(), policy(true), oneFile()], build: { outDir: 'dist-onefile', sourcemap: false, minify: true, assetsInlineLimit: () => true, rolldownOptions: { output: { codeSplitting: false } } } }
  : { base: './', plugins: [react(), policy(false)], build: { sourcemap: false, minify: true, rolldownOptions: { output: { codeSplitting: { groups: [
    // The parts load side by side, and an update to one leaves the others in the visitor's cache.
    { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 3 },
// Each group takes what it needs with it, and none of these needs a later one.
    { name: 'text', test: /src[\\/]profile[\\/](sample[\\/]say|main[\\/](legal|rollout|agreements|fronts|doors))\.ts$/, priority: 2 },
    { name: 'base', test: /src[\\/](profile[\\/](main[\\/]roles|sample[\\/]stories)|brief)\.ts$/, priority: 1 },
  ] } } } },
      // Every test runs on the main profile. The core tests run again on the second one, from the same source.
      test: { projects: [
        { extends: true, test: { testTimeout: 60_000, name: 'main', include: ['src/**/*.test.ts'], env: { VITE_PROFILE: 'main' } } },
        { extends: true, test: { testTimeout: 60_000, name: 'second', include: ['src/**/*.test.ts'], env: { VITE_PROFILE: 'second' } } },
      ] } })
