import { StoryBuildError } from './storyBuildError'
import { createStoryLanguageEngine, transpileStory } from './storyLanguageEngine'
import type { StoryAnalysisRequest, StoryCompileRequest, StoryCompileResponse, StoryDeclarations } from './storyLanguageTypes'
import { resolveStoryFile, type StoryProject } from './storyProject'
import { compileCss, compileSfc, validateStoryFiles } from './storyVueCompiler'

export function createToolchain(declarationsJson: string) {
  const declarations: StoryDeclarations = JSON.parse(declarationsJson)
  const runtimeImports = new Set(declarations.runtimeImports)
  const analyze = createStoryLanguageEngine(declarations)
  const instanceId = Math.random().toString(36).slice(2)
  let sequence = 0
  const nextId = () => `storybook-${instanceId}-${++sequence}`

  return {
    analyze(requestJson: string) {
      const request: StoryAnalysisRequest = JSON.parse(requestJson)
      const result = analyze(request)
      if (request.kind === 'check' && result.kind === 'check') {
        result.issues.unshift(...validateStoryFiles(request.files))
      }
      return JSON.stringify(result)
    },
    openProject(projectJson: string) {
      const { entry, files }: StoryProject = JSON.parse(projectJson)

      function compile(request: StoryCompileRequest): StoryCompileResponse {
        if (request.kind === 'resolve') {
          const { importer, specifier } = request
          if (!importer && specifier === entry) return { kind: 'resolved', id: specifier }
          if (runtimeImports.has(specifier)) return { kind: 'resolved', id: specifier, external: true }
          const id = importer && resolveStoryFile(files, specifier, importer)
          if (id) return { kind: 'resolved', id }
          return { kind: 'build-error', issues: [{ kind: '編譯', file: importer, message: `找不到匯入的檔案或套件「${specifier}」。` }] }
        }

        const { file } = request
        const source = files[file]
        if (source === undefined) {
          return { kind: 'build-error', issues: [{ kind: '編譯', file, message: `找不到檔案「${file}」。` }] }
        }
        if (file.endsWith('.vue')) return { kind: 'loaded', ...compileSfc(files, file, source, transpileStory, nextId()) }
        if (file.endsWith('.ts')) return { kind: 'loaded', code: transpileStory(source, file) }
        if (file.endsWith('.json')) return { kind: 'loaded', code: `export default JSON.parse(${JSON.stringify(source)});` }
        if (file.endsWith('.css')) return { kind: 'loaded', code: 'export {}', styles: compileCss(file, source, nextId()) }
        return { kind: 'loaded', code: source }
      }

      return (requestJson: string) => {
        try {
          return JSON.stringify(compile(JSON.parse(requestJson)))
        } catch (cause) {
          if (!(cause instanceof StoryBuildError)) throw cause
          return JSON.stringify({ kind: 'build-error', issues: cause.issues } satisfies StoryCompileResponse)
        }
      }
    },
  }
}
