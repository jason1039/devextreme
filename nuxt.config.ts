import { defineNuxtConfig } from 'nuxt/config'
import { dependencies } from './package.json'

const moduleScope = '@devextreme-storybook/'
const storybook = `${moduleScope}storybook`
const componentModules = Object.keys(dependencies)
  .filter(name => name.startsWith(moduleScope) && name !== storybook)
  .sort()

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  nitro: { preset: 'static' },
  devtools: { enabled: true },
  modules: [storybook, ...componentModules],
})
