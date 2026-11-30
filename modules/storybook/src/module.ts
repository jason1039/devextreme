import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { addPrerenderRoutes, addTemplate, addTypeTemplate, addVitePlugin, createResolver, defineNuxtModule, extendPages, type useNuxt } from '@nuxt/kit'
import { version as devExtremeVersion } from 'devextreme/package.json'
import storybookPackage from '../package.json'
import { buildStoryEslint } from './buildStoryEslint'
import { buildStoryToolchain } from './buildStoryToolchain'
import type { StorybookEntry } from './runtime/storyCatalog'
import storyDeclarationFiles from './storyDeclarationFiles'
import { generateStoryTemplate, type StoryAttributes, type StoryTemplateDefinition, type StoryTemplateDefinitions } from './storyTemplates'

export type { StoryAttributes, StoryTemplateDefinition, StoryTemplateDefinitions } from './storyTemplates'

const storybookName = '@devextreme-storybook/storybook'
const compatibility = { nuxt: storybookPackage.peerDependencies.nuxt }

type ComponentPackage = {
  name: string
  version: string
  dependencies: { [storybookName]: string }
}

const allowedExtraImports = ['devextreme/common', 'devextreme/ui/pivot_grid/data_source'] as const
type Registration = StorybookEntry & { runtime: string }
type StoryOptions = { stylesheets?: readonly string[] } & (
  | { templates?: never, attributes?: StoryAttributes }
  | { templates: StoryTemplateDefinitions, attributes?: never }
)

const registryKey = Symbol.for('devextreme.storybook.components')
type StorybookNuxt = ReturnType<typeof useNuxt> & { [registryKey]?: Registration[] }
const { resolve } = createResolver(import.meta.url)

function checkDevExtremeVueVersion(require: NodeJS.Require) {
  let installed: unknown
  try {
    const manifest = require.resolve('devextreme-vue/package.json')
    installed = require(manifest).version
  } catch (cause) {
    throw new Error(`Storybook 需要 devextreme-vue@${devExtremeVersion}，請將此版本安裝到主專案。`, { cause })
  }
  if (installed !== devExtremeVersion) {
    const version = typeof installed === 'string' ? installed : '未知'
    throw new Error(`Storybook 需要 devextreme-vue@${devExtremeVersion}，主專案解析到的版本為 ${version}。`)
  }
}

function catalogSource(stories: Registration[]) {
  const entries = stories.map(({ name, title, templates }) => ({ name, title, templates }))
  return `export const storybookEntries = ${JSON.stringify(entries, null, 2)}\n`
}

const storybook = defineNuxtModule({
  meta: { name: storybookName, configKey: 'storybook', version: storybookPackage.version, compatibility },
  setup(_, nuxt: StorybookNuxt) {
    const require = createRequire(resolve(nuxt.options.rootDir, 'package.json'))
    checkDevExtremeVueVersion(require)
    const stories: Registration[] = []
    const runtimeImports = () => ['vue', 'devextreme-vue', ...stories.map(story => story.runtime), ...allowedExtraImports]
    const typeImports = () => [
      'devextreme/common/core/localization',
      ...stories.map(({ name }) => `devextreme/ui/${name.replaceAll('-', '_')}`),
    ].filter((name) => {
      try {
        require.resolve(`${name}.d.ts`)
        return true
      } catch {
        return false
      }
    })
    nuxt[registryKey] = stories
    nuxt.options.vite.worker = { ...nuxt.options.vite.worker, format: 'es' }

    extendPages((pages) => {
      for (const { name } of stories) {
        pages.push({ name, path: `/${name}`, file: resolve('./runtime/StorybookPage.vue') })
      }
    })

    addTemplate({
      filename: 'storybook-catalog.mjs',
      write: true,
      getContents: () => catalogSource(stories),
    })

    addTypeTemplate({
      filename: 'types/storybook.d.ts',
      getContents: () => `/// <reference path=${JSON.stringify(resolve('./runtime/storybookBuild.d.ts'))} />\n`,
    })

    addTemplate({
      filename: 'storybook-runtime.mjs',
      write: true,
      getContents: () => {
        const runtime = runtimeImports()
        const imports = { runtime, types: typeImports() }
        const loaders = runtime.map(name => `${JSON.stringify(name)}: () => import(${JSON.stringify(name)})`).join(',\n')
        return `export const storybookImports = ${JSON.stringify(imports)}\nexport const storybookRuntime = {\n${loaders}\n}\n`
      },
    })

    addTemplate({
      filename: 'storybook-eslint.mjs',
      write: true,
      getContents: () => buildStoryEslint(),
    })

    const compilerFile = addTemplate({
      filename: 'storybook-compiler/toolchain.txt',
      write: true,
      getContents: buildStoryToolchain,
    })

    addTemplate({
      filename: 'storybook-compiler/types.json',
      write: true,
      getContents: () => JSON.stringify(storyDeclarationFiles(nuxt.options.rootDir, runtimeImports(), typeImports())),
    })

    const compilerBase = '/_storybook'
    nuxt.hook('nitro:config', (nitro) => {
      nitro.publicAssets ??= []
      nitro.publicAssets.push({ dir: dirname(compilerFile.dst), baseURL: compilerBase, maxAge: 0 })
    })
    addTemplate({
      filename: 'storybook-compiler-url.mjs',
      write: true,
      getContents: () => `export default ${JSON.stringify(`${nuxt.options.app.baseURL.replace(/\/$/, '')}${compilerBase}`)}\n`,
    })

    addVitePlugin({
      name: 'storybook:optimize-deps',
      apply: 'serve',
      config: () => ({
        optimizeDeps: {
          include: [
            'typescript',
            `${storybookName} > es-module-lexer`,
            `${storybookName} > quickjs-emscripten-core`,
            ...runtimeImports(),
          ],
          exclude: ['@rollup/browser', '@jitl/quickjs-wasmfile-release-sync'],
        },
      }),
    })
  },
})

export default storybook

export function defineStorybookComponent(
  { name: packageName, version, dependencies }: ComponentPackage,
  { templates, attributes = {}, stylesheets = [] }: StoryOptions = {},
) {
  const name = packageName.slice(packageName.lastIndexOf('/') + 1)
  const title = name.split('-').map(segment => segment.charAt(0).toUpperCase() + segment.slice(1)).join('')
  const runtime = `devextreme-vue/${name}`
  const component = `Dx${title}`

  return defineNuxtModule({
    meta: { name: packageName, configKey: title.charAt(0).toLowerCase() + title.slice(1), version, compatibility },
    moduleDependencies: {
      [storybookName]: { version: dependencies[storybookName].replace(/^workspace:/, '') },
    },
    setup(_, nuxt: StorybookNuxt) {
      nuxt.options.css.push(...stylesheets)
      nuxt.hook('modules:done', () => {
        const stories = nuxt[registryKey]
        if (!stories) throw new Error(`無法載入 ${packageName}，請啟用 Storybook 共用模組。`)

        const [first, ...rest] = templates ?? ([{ id: 'basic', title: '基本範例', attributes }] satisfies StoryTemplateDefinitions)
        const ids = new Set<string>()
        const generate = (definition: StoryTemplateDefinition) => {
          try {
            if (ids.has(definition.id)) throw new Error('樣板 ID 重複。')
            ids.add(definition.id)
            return generateStoryTemplate(definition, component, runtime)
          } catch (cause) {
            const message = cause instanceof Error ? cause.message : String(cause)
            throw new Error(`Storybook ${name}/${definition.id}：${message}`, { cause })
          }
        }
        stories.push({ name, title, runtime, templates: [generate(first), ...rest.map(generate)] })
      })
      addPrerenderRoutes(`/${name}`)
    },
  })
}
