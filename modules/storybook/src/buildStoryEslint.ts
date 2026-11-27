import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import browserModules from 'node-stdlib-browser'

const require = createRequire(import.meta.url)
const packageDir = fileURLToPath(new URL('..', import.meta.url))

export async function buildStoryEslint() {
  const { outputFiles: [bundle] } = await build({
    absWorkingDir: packageDir,
    stdin: {
      contents: `
        export { Linter } from 'eslint-linter-browserify'
        export * as typescriptParser from '@typescript-eslint/parser'
        export * as vueParser from 'vue-eslint-parser'
      `,
      resolveDir: packageDir,
    },
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'esm',
    minify: true,
    inject: [require.resolve('node-stdlib-browser/helpers/esbuild/shim')],
    alias: {
      ...browserModules,
      eslint: 'eslint-linter-browserify',
      // Syntax-only parsing skips the optional tsconfig project service.
      'typescript/lib/tsserverlibrary': browserModules.fs,
    },
    plugins: [{
      name: 'storybook-shared-typescript',
      setup({ onResolve, onLoad }) {
        const namespace = 'storybook-typescript'
        // Let CommonJS parsers use the worker's existing TypeScript module.
        onResolve({ filter: /^typescript$/ }, args => args.namespace === namespace
          ? { path: args.path, external: true }
          : { path: args.path, namespace },
        )
        onLoad({ filter: /^typescript$/, namespace }, () => ({
          contents: "import ts from 'typescript'; module.exports = ts",
        }))
      },
    }],
  })
  if (!bundle) throw new Error('無法產生瀏覽器版 ESLint。')
  return bundle.text
}
