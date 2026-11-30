import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import ts from 'typescript'
import { declarationEntry, storyTypesRoot, type StoryDeclarations } from './runtime/storyLanguageTypes'

export default function storyDeclarationFiles(projectRoot: string, runtimeImports: string[], typeImports: string[]): StoryDeclarations {
  const require = createRequire(import.meta.url)
  const vueTypes = join(dirname(require.resolve('@vue/language-core')), 'types')
  const virtualPath = (file: string) => `/${relative(projectRoot, file).replaceAll('\\', '/')}`
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: [],
    skipLibCheck: true,
  }
  const host = ts.createCompilerHost(options)
  const entry = join(projectRoot, `${declarationEntry.slice(1)}.ts`).replaceAll('\\', '/')
  const entryText = [...new Set([...runtimeImports, ...typeImports])].map(name => `import ${JSON.stringify(name)}`).join('\n')
  const helpers = ['template-helpers.d.ts', 'props-fallback.d.ts', 'vue-3.4-shims.d.ts']
  const references = Object.fromEntries(helpers.map(name => [`${storyTypesRoot}/${name}`, virtualPath(join(vueTypes, name))]))
  const modules: Record<string, Record<string, ts.ResolvedModuleFull>> = {}
  const resolutionCache = ts.createModuleResolutionCache(projectRoot, host.getCanonicalFileName, options)
  const files = ts.createProgram([entry, ...helpers.map(name => join(vueTypes, name))], options, {
    ...host,
    fileExists: file => file === entry || host.fileExists(file),
    getSourceFile: (file, target) => file === entry
      ? ts.createSourceFile(file, entryText, target)
      : host.getSourceFile(file, target),
    resolveModuleNames(names, from) {
      const key = from === entry ? declarationEntry : virtualPath(from)
      const imports = modules[key] ??= {}
      return names.map((name) => {
        const { resolvedModule } = ts.resolveModuleName(name, from, options, host, resolutionCache)
        if (resolvedModule) {
          imports[name] = { ...resolvedModule, resolvedFileName: virtualPath(resolvedModule.resolvedFileName) }
        }
        return resolvedModule
      })
    },
  }).getSourceFiles()

  return {
    lib: virtualPath(ts.getDefaultLibFilePath(options)),
    files: Object.fromEntries(files.filter(file => file.isDeclarationFile).map(file => [virtualPath(file.fileName), file.text])),
    modules,
    references,
    runtimeImports,
  }
}
