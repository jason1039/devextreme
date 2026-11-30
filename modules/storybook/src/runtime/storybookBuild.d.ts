declare module '#build/storybook-compiler-url.mjs' {
  const url: string
  export default url
}

declare module '@jitl/quickjs-wasmfile-release-sync/wasm?url' {
  const url: string
  export default url
}

declare module '#build/storybook-catalog.mjs' {
  export const storybookEntries: readonly import('./storyCatalog').StorybookEntry[]
}

declare module '#build/storybook-runtime.mjs' {
  export const storybookImports: { runtime: readonly string[], types: readonly string[] }
  export const storybookRuntime: Record<string, () => Promise<Record<string, unknown>>>
}

declare module '#build/storybook-eslint.mjs' {
  export { Linter } from 'eslint-linter-browserify'
  export * as typescriptParser from '@typescript-eslint/parser'
  export * as vueParser from 'vue-eslint-parser'
}
