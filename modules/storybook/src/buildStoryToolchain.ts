import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

export async function buildStoryToolchain() {
  const { outputFiles: [bundle] } = await build({
    entryPoints: [fileURLToPath(new URL('./runtime/storyToolchain.ts', import.meta.url))],
    bundle: true,
    write: false,
    platform: 'browser',
    target: 'es2022',
    format: 'iife',
    globalName: 'storybookToolchain',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  if (!bundle) throw new Error('無法產生 Storybook WASM 工具鏈。')
  return bundle.text
}
