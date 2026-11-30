import * as compiler from '@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js'
import { StoryBuildError } from './storyBuildError'
import { errorMessage, type StoryIssue } from './storyLanguageTypes'
import { resolveStoryFile, type StoryProject } from './storyProject'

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

function parseStory(file: string, source: string) {
  const parsed = compiler.parse(source, { filename: file })
  if (parsed.errors.length) throw new StoryBuildError(parsed.errors.map(cause => issueFromError('Vue', file, cause)))
  return parsed.descriptor
}

export function validateStoryFiles(files: StoryProject['files']) {
  const issues: StoryIssue[] = []
  for (const [file, source] of Object.entries(files)) {
    if (!file.endsWith('.vue') && !file.endsWith('.json')) continue
    try {
      if (file.endsWith('.vue')) parseStory(file, source)
      else JSON.parse(source)
    } catch (cause) {
      if (cause instanceof StoryBuildError) issues.push(...cause.issues)
      else issues.push({ kind: file.endsWith('.json') ? 'JSON' : 'Vue', file, message: errorMessage(cause) })
    }
  }
  return issues
}

type Transpile = (source: string, file: string) => string

export function compileSfc(
  files: StoryProject['files'],
  file: string,
  source: string,
  transpile: Transpile,
  id: string,
) {
  const descriptor = parseStory(file, source)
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
    if (!style.src) return compileCss(file, style.content, id, style.scoped, style.loc.start.offset)
    const styleFile = resolveStoryFile(files, style.src, file)
    const css = styleFile && files[styleFile]
    if (!styleFile?.endsWith('.css') || css === undefined) {
      throw new StoryBuildError([{ kind: 'CSS', file, message: `找不到樣式檔 ${style.src}。` }])
    }
    return compileCss(styleFile, css, id, style.scoped)
  }).join('\n')

  const code = `
    ${script?.content ?? 'const __storybookComponent = {}'}
    ${template.code}
    export default { ...__storybookComponent, render${scoped ? `, __scopeId: 'data-v-${id}'` : ''} };
  `
  return { code: isTypeScript ? transpile(code, file) : code, styles }
}

export function compileCss(file: string, source: string, id: string, scoped = false, offset = 0) {
  const result = compiler.compileStyle({ source, filename: file, id, scoped })
  if (result.errors.length) {
    throw new StoryBuildError(result.errors.map(cause => issueFromError('CSS', file, cause, offset, source)))
  }
  return result.code
}
