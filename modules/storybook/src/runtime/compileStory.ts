import { init, parse as parseImports } from 'es-module-lexer'
import * as Vue from 'vue'
import { storybookRuntime } from '#build/storybook-runtime.mjs'
import { errorMessage, type StoryIssue } from './storyLanguageTypes'
import { resolveStoryFile, type StoryProject } from './storyProject'

export type StoryCompiler = typeof import('@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js')

export function loadStoryCompiler(): Promise<StoryCompiler> {
  return import('@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js')
}

export class StoryBuildError extends Error {
  constructor(readonly issues: StoryIssue[]) {
    super(issues.map(issue => issue.message).join('\n'))
  }
}

export function storyBuildIssues(cause: unknown, kind: StoryIssue['kind']): StoryIssue[] {
  return cause instanceof StoryBuildError ? cause.issues : [{ kind, message: errorMessage(cause) }]
}

function issueFromError(kind: StoryIssue['kind'], file: string, cause: unknown, offset = 0, content = ''): StoryIssue {
  const issue: StoryIssue = { kind, file, message: errorMessage(cause) }
  if (typeof cause !== 'object' || cause === null) return issue

  if ('loc' in cause && typeof cause.loc === 'object' && cause.loc !== null) {
    const { loc } = cause
    if ('start' in loc && typeof loc.start === 'object' && loc.start !== null && 'offset' in loc.start && typeof loc.start.offset === 'number') {
      const from = offset + loc.start.offset
      const to = 'end' in loc && typeof loc.end === 'object' && loc.end !== null && 'offset' in loc.end && typeof loc.end.offset === 'number'
        ? offset + loc.end.offset : from + 1
      issue.range = { from, to }
    } else if ('index' in loc && typeof loc.index === 'number') {
      issue.range = { from: offset + loc.index, to: offset + loc.index + 1 }
    }
  } else if ('line' in cause && typeof cause.line === 'number' && 'column' in cause && typeof cause.column === 'number') {
    const lines = content.split('\n').slice(0, cause.line - 1)
    const from = offset + lines.reduce((length, line) => length + line.length + 1, 0) + cause.column - 1
    issue.range = { from, to: from + 1 }
  }

  if ('code' in cause && typeof cause.code === 'number') issue.code = cause.code
  return issue
}

function parseStory(compiler: StoryCompiler, file: string, source: string) {
  const parsed = compiler.parse(source, { filename: file })
  if (parsed.errors.length) throw new StoryBuildError(parsed.errors.map(cause => issueFromError('Vue', file, cause)))
  return parsed.descriptor
}

export function validateStoryFiles(compiler: StoryCompiler, files: StoryProject['files']) {
  const issues: StoryIssue[] = []
  for (const [file, source] of Object.entries(files)) {
    if (!file.endsWith('.vue') && !file.endsWith('.json')) continue
    try {
      if (file.endsWith('.vue')) parseStory(compiler, file, source)
      else JSON.parse(source)
    } catch (cause) {
      if (cause instanceof StoryBuildError) issues.push(...cause.issues)
      else issues.push({ kind: file.endsWith('.json') ? 'JSON' : 'Vue', file, message: errorMessage(cause) })
    }
  }
  return issues
}

const instanceId = Math.random().toString(36).slice(2)
let sequence = 0

function nextId() {
  sequence += 1
  return `storybook-${instanceId}-${sequence}`
}

type StoryRuntimeImport = { name: string, start: number, end: number }

async function getRuntimeImports(source: string) {
  await init
  const [imports] = parseImports(source)
  const runtimeImports: StoryRuntimeImport[] = []
  for (const entry of imports) {
    if (entry.type === 'import-meta') continue
    if (entry.type === 'dynamic') throw new Error('範例請使用靜態 import。')
    const name = entry.specifier
    if (!name || !Object.hasOwn(storybookRuntime, name)) throw new Error(`找不到可用的模組 ${name}。`)
    runtimeImports.push({ name, start: entry.start, end: entry.end })
  }
  return runtimeImports
}

async function loadStoryModule(source: string, imports: StoryRuntimeImport[]): Promise<unknown> {
  const registryKey = nextId()
  const moduleUrls = new Map<string, string>()
  const namespaces: Record<string, Record<string, unknown>> = {}
  const urls: string[] = []

  Reflect.set(globalThis, registryKey, namespaces)
  try {
    let rewritten = source
    for (const { name, start, end } of [...imports].reverse()) {
      let url = moduleUrls.get(name)
      if (!url) {
        const load = storybookRuntime[name]
        if (!load) throw new Error(`找不到可用的模組 ${name}。`)
        const runtime = await load()
        namespaces[name] = runtime
        const exports = Object.keys(runtime).filter(key => key !== 'default' && /^[\w$]+$/.test(key))
        const bridge = `
          const runtime = globalThis[${JSON.stringify(registryKey)}][${JSON.stringify(name)}];
          export const { ${exports.join(', ')} } = runtime;
          export default runtime.default;
        `
        url = URL.createObjectURL(new Blob([bridge], { type: 'text/javascript' }))
        moduleUrls.set(name, url)
        urls.push(url)
      }

      rewritten = rewritten.slice(0, start) + url + rewritten.slice(end)
    }

    const url = URL.createObjectURL(new Blob([rewritten], { type: 'text/javascript' }))
    urls.push(url)
    const module: { default?: unknown } = await import(/* @vite-ignore */ url)
    return module.default
  } finally {
    for (const url of urls) URL.revokeObjectURL(url)
    Reflect.deleteProperty(globalThis, registryKey)
  }
}

type Transpile = (source: string, file: string) => Promise<string>

async function compileSfc(
  compiler: StoryCompiler,
  files: StoryProject['files'],
  file: string,
  source: string,
  transpile: Transpile,
) {
  const descriptor = parseStory(compiler, file, source)
  const { filename, template: templateBlock } = descriptor
  if (!templateBlock) throw new StoryBuildError([{ kind: 'Vue', file, message: '範例需要一個 <template>。' }])
  if (templateBlock.lang || templateBlock.src) throw new StoryBuildError([{ kind: 'Vue', file, message: '請直接在 <template> 中撰寫 Vue 模板。' }])
  let isTypeScript = false
  for (const block of [descriptor.script, descriptor.scriptSetup]) {
    if (block?.src || (block?.lang && block.lang !== 'js' && block.lang !== 'ts')) {
      throw new StoryBuildError([{ kind: 'Vue', file, message: '請直接在 <script> 中撰寫 JavaScript 或 TypeScript。' }])
    }
    if (block?.lang === 'ts') isTypeScript = true
  }

  const id = nextId()
  const scoped = descriptor.styles.some(style => style.scoped)
  const scriptBlock = descriptor.scriptSetup ?? descriptor.script
  let script
  try {
    if (scriptBlock) {
      script = compiler.compileScript(descriptor, {
        id,
        genDefaultAs: '__storybookComponent',
        fs: { fileExists: path => Object.hasOwn(files, path), readFile: path => files[path] },
      })
    }
  } catch (cause) {
    throw new StoryBuildError([issueFromError('Vue', file, cause, scriptBlock?.loc.start.offset)])
  }
  const template = compiler.compileTemplate({
    source: templateBlock.content,
    filename,
    id,
    scoped,
    compilerOptions: { bindingMetadata: script?.bindings, expressionPlugins: isTypeScript ? ['typescript'] : [] },
  })
  if (template.errors.length) {
    throw new StoryBuildError(template.errors.map(cause => issueFromError('Vue', file, cause, templateBlock.loc.start.offset)))
  }

  const styles = descriptor.styles.map((style) => {
    if (style.module || (style.lang && style.lang !== 'css')) {
      throw new StoryBuildError([{ kind: 'CSS', file, message: '請使用 CSS 樣式。' }])
    }
    if (!style.src) return compileCss(compiler, file, style.content, id, style.scoped, style.loc.start.offset)
    const styleFile = resolveStoryFile(files, style.src, file)
    const css = styleFile && files[styleFile]
    if (!styleFile?.endsWith('.css') || css === undefined) {
      throw new StoryBuildError([{ kind: 'CSS', file, message: `找不到樣式檔 ${style.src}。` }])
    }
    return compileCss(compiler, styleFile, css, id, style.scoped)
  }).join('\n')

  const code = `
    ${script?.content ?? 'const __storybookComponent = {}'}
    ${template.code}
    export default { ...__storybookComponent, render${scoped ? `, __scopeId: 'data-v-${id}'` : ''} };
  `
  return { code: isTypeScript ? await transpile(code, file) : code, styles }
}

function compileCss(compiler: StoryCompiler, file: string, source: string, id: string, scoped = false, offset = 0) {
  const result = compiler.compileStyle({ source, filename: file, id, scoped })
  if (result.errors.length) {
    throw new StoryBuildError(result.errors.map(cause => issueFromError('CSS', file, cause, offset, source)))
  }
  return result.code
}

async function bundleProject(compiler: StoryCompiler, project: StoryProject, transpile: Transpile) {
  const { rollup } = await import('@rollup/browser')
  const styles = new Map<string, string>()
  const orderedStyles: string[] = []
  const bundle = await rollup({
    input: project.entry,
    plugins: [{
      name: 'storybook-files',
      resolveId(specifier, importer) {
        if (!importer && specifier === project.entry) return specifier
        if (Object.hasOwn(storybookRuntime, specifier)) return { id: specifier, external: true }
        const file = importer && resolveStoryFile(project.files, specifier, importer)
        if (file) return file
        throw new StoryBuildError([{ kind: '編譯', file: importer, message: `找不到匯入的檔案或套件 ${specifier}。` }])
      },
      async load(file) {
        const source = project.files[file]
        if (source === undefined) return null
        if (file.endsWith('.vue')) {
          const result = await compileSfc(compiler, project.files, file, source, transpile)
          if (result.styles) styles.set(file, result.styles)
          return result.code
        }
        if (file.endsWith('.ts')) return transpile(source, file)
        if (file.endsWith('.json')) return `export default JSON.parse(${JSON.stringify(source)});`
        if (file.endsWith('.css')) {
          styles.set(file, compileCss(compiler, file, source, nextId()))
          return 'export {}'
        }
        return source
      },
      generateBundle() {
        const seen = new Set<string>()
        const visit = (file: string) => {
          if (seen.has(file)) return
          seen.add(file)
          const module = this.getModuleInfo(file)
          for (const dependency of module?.importedIds ?? []) visit(dependency)
          for (const dependency of module?.dynamicallyImportedIds ?? []) visit(dependency)
          const css = styles.get(file)
          if (css) orderedStyles.push(css)
        }
        visit(project.entry)
      },
    }],
  })
  try {
    const { output } = await bundle.generate({ format: 'es', inlineDynamicImports: true })
    return { code: output[0].code, styles: orderedStyles.join('\n') }
  } finally {
    await bundle.close()
  }
}

export async function buildStory(compiler: StoryCompiler, project: StoryProject, transpile: Transpile) {
  const entry = project.files[project.entry]
  if (entry === undefined || !project.entry.endsWith('.vue')) {
    throw new StoryBuildError([{ kind: 'Vue', message: '請選擇一個 Vue 檔案作為入口。' }])
  }
  const output = Object.keys(project.files).length === 1
    ? await compileSfc(compiler, project.files, project.entry, entry, transpile)
    : await bundleProject(compiler, project, transpile)
  return { ...output, imports: await getRuntimeImports(output.code) }
}

export async function loadStoryPreview({ code, styles, imports }: Awaited<ReturnType<typeof buildStory>>): Promise<Vue.Component> {
  const component = await loadStoryModule(code, imports)
  if (typeof component !== 'object' || component === null) throw new Error('無法建立 Vue 預覽元件。')

  return Vue.defineComponent({
    setup() {
      if (styles) {
        const style = document.createElement('style')
        style.textContent = styles
        document.head.append(style)
        Vue.onBeforeUnmount(() => style.remove())
      }
      return () => Vue.h(component)
    },
  })
}
