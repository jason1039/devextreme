declare module '#build/storybook-types.mjs' {
  const declarations: import('./storyLanguageTypes').StoryDeclarations
  export default declarations
}

declare module '#build/storybook-catalog.mjs' {
  export const storybookEntries: readonly import('./storyCatalog').StorybookEntry[]
}

declare module '#build/storybook-runtime.mjs' {
  export const storybookRuntime: Record<string, () => Promise<Record<string, unknown>>>
}

declare module '#build/storybook-eslint.mjs' {
  export { Linter } from 'eslint-linter-browserify'
  export * as typescriptParser from '@typescript-eslint/parser'
  export * as vueParser from 'vue-eslint-parser'
}
