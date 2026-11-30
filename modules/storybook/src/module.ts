import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { addPrerenderRoutes, addTemplate, addTypeTemplate, addVitePlugin, createResolver, defineNuxtModule, extendPages, type useNuxt } from '@nuxt/kit'
import { version as devExtremeVersion } from 'devextreme/package.json'
import storybookPackage from '../package.json'
import { buildStoryEslint } from './buildStoryEslint'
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

type Registration = StorybookEntry & { runtime: string, imports: readonly string[] }
type StoryOptions = { imports?: readonly string[], stylesheets?: readonly string[] } & (
  | { templates?: never, attributes?: StoryAttributes }
  | { templates: StoryTemplateDefinitions, attributes?: never }
)

const registryKey = Symbol.for('devextreme.storybook.components')
type StorybookNuxt = ReturnType<typeof useNuxt> & { [registryKey]?: Registration[] }
const { resolve } = createResolver(import.meta.url)

function installedVueImports(rootDir: string) {
  const require = createRequire(resolve(rootDir, 'package.json'))
  let packageRoot: string
  let installed: unknown
  try {
    const manifest = require.resolve('devextreme-vue/package.json')
    packageRoot = dirname(manifest)
    installed = require(manifest).version
  } catch (cause) {
    throw new Error(`Storybook 需要 devextreme-vue@${devExtremeVersion}，請將此版本安裝到主專案。`, { cause })
  }
  if (installed !== devExtremeVersion) {
    const version = typeof installed === 'string' ? installed : '未知'
    throw new Error(`Storybook 需要 devextreme-vue@${devExtremeVersion}，主專案解析到的版本為 ${version}。`)
  }
  const components = readdirSync(packageRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(packageRoot, entry.name, 'package.json'))
      && existsSync(join(packageRoot, 'esm', `${entry.name}.js`)))
    .map(entry => `devextreme-vue/${entry.name}`)
    .sort()
  return ['devextreme-vue', ...components]
}

function runtimeImports(stories: Registration[]) {
  return [...new Set(stories.flatMap(story => [story.runtime, ...story.imports]))]
}

function catalogSource(stories: Registration[]) {
  const entries = stories.map(({ name, title, templates }) => ({ name, title, templates }))
  return `export const storybookEntries = ${JSON.stringify(entries, null, 2)}\n`
}

const storybook = defineNuxtModule({
  meta: { name: storybookName, configKey: 'storybook', version: storybookPackage.version, compatibility },
  setup(_, nuxt: StorybookNuxt) {
    const builtInImports = ['vue', ...installedVueImports(nuxt.options.rootDir)]
    const stories: Registration[] = []
    const availableImports = () => [...new Set([...builtInImports, ...runtimeImports(stories)])]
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
        const modules = availableImports()
        return `export const storybookRuntime = {\n${modules.map(name => `${JSON.stringify(name)}: () => import(${JSON.stringify(name)})`).join(',\n')}\n}\n`
      },
    })

    addTemplate({
      filename: 'storybook-eslint.mjs',
      write: true,
      getContents: () => buildStoryEslint(),
    })

    addTemplate({
      filename: 'storybook-types.mjs',
      write: true,
      getContents: () => {
        const modules = [...availableImports(), 'devextreme/common/core/localization']
        modules.push(...stories.map(({ name }) => `devextreme/ui/${name.replaceAll('-', '_')}`))
        return `export default ${JSON.stringify(storyDeclarationFiles(nuxt.options.rootDir, modules))}`
      },
    })

    addVitePlugin({
      name: 'storybook:optimize-deps',
      apply: 'serve',
      config: () => ({
        optimizeDeps: { include: ['typescript', '@vue/language-core', ...runtimeImports(stories)], exclude: ['@rollup/browser'] },
      }),
    })
  },
})

export default storybook

export function defineStorybookComponent(
  { name: packageName, version, dependencies }: ComponentPackage,
  { templates, attributes = {}, imports = [], stylesheets = [] }: StoryOptions = {},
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
        stories.push({ name, title, runtime, imports, templates: [generate(first), ...rest.map(generate)] })
      })
      addPrerenderRoutes(`/${name}`)
    },
  })
}
