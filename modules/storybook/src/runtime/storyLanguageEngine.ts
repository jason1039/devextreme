import { createLanguage, createVueLanguagePlugin, forEachEmbeddedCode, getDefaultCompilerOptions, type Mapper } from '@vue/language-core'
import ts from 'typescript'
import { declarationEntry, storyTypesRoot, type StoryAnalysisRequest, type StoryDeclarations, type StoryIssue, type StoryResponse } from './storyLanguageTypes'
import { resolveStoryFile } from './storyProject'

type Script = {
  text: string
  snapshot: ts.IScriptSnapshot
  kind: ts.ScriptKind
  version: number
  map?: Mapper
}

const emitOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleDetection: ts.ModuleDetectionKind.Force,
}

export function transpileStory(source: string, file: string) {
  return ts.transpileModule(source, {
    fileName: file.endsWith('.vue') ? `${file}.ts` : file,
    compilerOptions: emitOptions,
  }).outputText
}

export function createStoryLanguageEngine(declarations: StoryDeclarations) {
  const options: ts.CompilerOptions = {
    ...emitOptions,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.Preserve,
    allowJs: true,
    checkJs: true,
    allowNonTsExtensions: true,
    allowImportingTsExtensions: true,
    noUncheckedSideEffectImports: true,
    resolveJsonModule: true,
    noEmit: true,
    strict: true,
    skipLibCheck: true,
    types: [],
  }
  const plugin = createVueLanguagePlugin<string>(ts, options, getDefaultCompilerOptions(3.5, 'vue', true, storyTypesRoot), id => id)
  const language = createLanguage([plugin], new Map(), () => {})
  const libraries = new Map(Object.entries(declarations.files).map(([path, text]) => [path, ts.ScriptSnapshot.fromString(text)]))
  const scripts = new Map<string, Script>()
  let sources: Record<string, string> = {}
  let version = 0
  const service = ts.createLanguageService({
    getCompilationSettings: () => options,
    getScriptFileNames: () => [...scripts.keys()].filter(path => !path.endsWith('.css') && !path.endsWith('.json')),
    getScriptVersion: path => String(scripts.get(path)?.version ?? 0),
    getScriptSnapshot: path => scripts.get(path)?.snapshot ?? libraries.get(path),
    getScriptKind: path => scripts.get(path)?.kind ?? ts.ScriptKind.TS,
    getProjectVersion: () => String(version),
    getCurrentDirectory: () => '/',
    getDefaultLibFileName: () => declarations.lib,
    useCaseSensitiveFileNames: () => true,
    fileExists: path => scripts.has(path) || libraries.has(path),
    readFile: path => scripts.get(path)?.text ?? declarations.files[path],
    resolveModuleNames: (names, from) => names.map((name) => {
      const draft = scripts.has(from)
      const path = draft ? resolveStoryFile(sources, name, from) : undefined
      if (path) {
        const extension = path.endsWith('.js') ? ts.Extension.Js : path.endsWith('.json') ? ts.Extension.Json : ts.Extension.Ts
        return { resolvedFileName: path, extension }
      }
      const imports = declarations.modules[draft ? declarationEntry : from]
      return imports && Object.hasOwn(imports, name) ? imports[name] : undefined
    }),
    resolveTypeReferenceDirectives: names => names.map((entry) => {
      const name = typeof entry === 'string' ? entry : entry.fileName
      const path = declarations.references[name]
      return path ? { resolvedFileName: path, primary: true } : undefined
    }),
  })

  function setSources(files: Record<string, string>) {
    sources = files
    let pathsChanged = false
    for (const path of scripts.keys()) {
      if (Object.hasOwn(files, path)) continue
      language.scripts.delete(path)
      scripts.delete(path)
      version += 1
      pathsChanged = true
    }
    for (const [path, text] of Object.entries(files)) {
      const previous = scripts.get(path)
      if (previous?.text === text) continue
      if (!previous) pathsChanged = true
      let snapshot = ts.ScriptSnapshot.fromString(text)
      let kind = path.endsWith('.js') ? ts.ScriptKind.JS : path.endsWith('.json') ? ts.ScriptKind.JSON : ts.ScriptKind.TS
      let map
      if (path.endsWith('.vue')) {
        const script = language.scripts.set(path, snapshot, 'vue')
        const root = script?.generated?.root
        const code = root && [...forEachEmbeddedCode(root)].find(code => code.id === 'script_ts' || code.id === 'script_js')
        // An incomplete SFC can still be edited and will report its Vue diagnostics separately.
        snapshot = code?.snapshot ?? ts.ScriptSnapshot.fromString('export {}')
        kind = code?.id === 'script_js' ? ts.ScriptKind.JS : ts.ScriptKind.TS
        if (code && script) map = language.maps.get(code, script)
      } else if (path.endsWith('.css')) {
        snapshot = ts.ScriptSnapshot.fromString('export {}')
      }
      scripts.set(path, { text, snapshot, kind, map, version: ++version })
    }
    if (pathsChanged) service.cleanupSemanticCache()
  }

  return function analyze(request: StoryAnalysisRequest): StoryResponse {
    if (request.kind === 'transpile') {
      return { kind: 'transpile', code: transpileStory(request.source, request.file) }
    }

    setSources(request.files)
    if (request.kind === 'check') {
      const issues: StoryIssue[] = []
      const keys = new Set<string>()
      for (const [file, { map }] of scripts) {
        if (file.endsWith('.css') || file.endsWith('.json') || (file.endsWith('.vue') && !map)) continue
        const diagnostics = [...service.getSyntacticDiagnostics(file), ...service.getSemanticDiagnostics(file)]
        for (const diagnostic of diagnostics) {
          if (diagnostic.category !== ts.DiagnosticCategory.Error || diagnostic.start === undefined) continue
          const end = diagnostic.start + (diagnostic.length ?? 0)
          const ranges = map?.toSourceRange(diagnostic.start, end, true, (data) => {
            const verification = data.verification
            return typeof verification === 'object'
              ? verification.shouldReport?.(diagnostic.source, diagnostic.code) ?? true
              : verification === true
          }) ?? ([[diagnostic.start, end]] as const)
          for (const [from, to] of ranges) {
            const key = `${file}:${from}:${to}:${diagnostic.code}`
            if (keys.has(key)) continue
            keys.add(key)
            issues.push({
              file,
              kind: 'TypeScript',
              code: diagnostic.code,
              message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
              range: { from, to },
            })
          }
        }
      }
      return { kind: 'check', issues: issues.sort((a, b) => (a.file ?? '').localeCompare(b.file ?? '') || (a.range?.from ?? 0) - (b.range?.from ?? 0)) }
    }

    const script = scripts.get(request.file)
    if (!script || request.file.endsWith('.css') || request.file.endsWith('.json')) return { kind: 'empty' }
    const { map } = script
    if (request.kind === 'hover') {
      for (const [position] of map?.toGeneratedLocation(request.position, data => !!data.semantic) ?? [[request.position]]) {
        if (position === undefined) continue
        const info = service.getQuickInfoAtPosition(request.file, position)
        if (!info) continue
        const { start, length } = info.textSpan
        for (const [from, to] of map?.toSourceRange(start, start + length, true, data => !!data.semantic) ?? ([[start, start + length]] as const)) {
          if (request.position < from || request.position > to) continue
          return { kind: 'hover', text: ts.displayPartsToString(info.displayParts), range: { from, to } }
        }
      }
    } else {
      const items = new Map<string, { label: string, type: string }>()
      for (const [position] of map?.toGeneratedLocation(request.position, data => !!data.completion) ?? [[request.position]]) {
        if (position === undefined) continue
        const completions = service.getCompletionsAtPosition(request.file, position, { includeCompletionsForModuleExports: false })
        for (const entry of completions?.entries ?? []) {
          if (entry.name.startsWith('__VLS_')) continue
          items.set(entry.name, { label: entry.name, type: entry.kind })
        }
      }
      return { kind: 'complete', suggestions: [...items.values()] }
    }
    return { kind: 'empty' }
  }
}
