import { dirname } from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { defineNuxtConfig } from 'nuxt/config'
import { dependencies } from './package.json'

const moduleScope = '@devextreme-storybook/'
const storybook = `${moduleScope}storybook`
const componentModules = Object.keys(dependencies)
  .filter(name => name.startsWith(moduleScope) && name !== storybook)
  .sort()

const chatgptSigningKeys = defineNuxtModule({
  setup(_, nuxt) {
    const file = addTemplate({
      filename: 'chatgpt-auth/jwks.json',
      write: true,
      async getContents() {
        // The issuer's JWKS endpoint does not send CORS headers for browser requests.
        try {
          const response = await fetch('https://auth.openai.com/.well-known/jwks.json', {
            signal: AbortSignal.timeout(5_000), redirect: 'error',
          })
          if (response.ok) return JSON.stringify(await response.json())
        } catch {
          // Keep the static Storybook available when the issuer cannot be reached.
        }
        return '{"keys":[]}'
      },
    })
    nuxt.hook('nitro:config', (nitro) => {
      nitro.publicAssets ??= []
      nitro.publicAssets.push({ dir: dirname(file.dst), baseURL: '/chatgpt-auth', maxAge: 0 })
    })
  },
})

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  nitro: {
    preset: 'static',
    output: { dir: process.env.DEVEXTREME_OUTPUT_DIR || '.output' },
  },
  runtimeConfig: { public: { chatgptIisProxy: false } },
  routeRules: { '/chatgpt': { prerender: true } },
  devtools: { enabled: true },
  modules: [storybook, ...componentModules, chatgptSigningKeys],
})
