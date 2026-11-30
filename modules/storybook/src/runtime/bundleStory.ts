import { init, parse as parseImports } from 'es-module-lexer'
import { StoryBuildError } from './storyBuildError'
import type { StoryBuildOutput, StoryRuntimeImport } from './storyLanguageTypes'
import type { StoryProject } from './storyProject'
import type { loadStoryWasm } from './storyWasm'

type StoryWasm = Awaited<ReturnType<typeof loadStoryWasm>>

export async function bundleStory(wasm: StoryWasm, project: StoryProject): Promise<StoryBuildOutput> {
  if (!Object.hasOwn(project.files, project.entry) || !project.entry.endsWith('.vue')) {
    throw new StoryBuildError([{ kind: 'Vue', message: '請選擇一個 Vue 檔案作為入口。' }])
  }

  const { rollup } = await import('@rollup/browser')
  const session = wasm.openProject(project)
  const styles = new Map<string, string>()
  const orderedStyles: string[] = []
  try {
    const bundle = await rollup({
      input: project.entry,
      plugins: [{
        name: 'storybook-files',
        resolveId(specifier, importer) {
          const result = session.run({ kind: 'resolve', specifier, importer })
          if (result.kind === 'build-error') throw new StoryBuildError(result.issues)
          if (result.kind !== 'resolved') throw new Error(`無法解析匯入「${specifier}」。`)
          const { id, external } = result
          return { id, external }
        },
        load(file) {
          const result = session.run({ kind: 'load', file })
          if (result.kind === 'build-error') throw new StoryBuildError(result.issues)
          if (result.kind !== 'loaded') throw new Error(`無法編譯檔案「${file}」。`)
          if (result.styles) styles.set(file, result.styles)
          return result.code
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
      const { code } = output[0]
      await init
      const [entries] = parseImports(code)
      const imports: StoryRuntimeImport[] = []
      for (const { type, specifier: name, start, end } of entries) {
        if (type === 'import-meta') continue
        if (type === 'dynamic' || !name) throw new Error('套件請使用靜態 import。')
        imports.push({ name, start, end })
      }
      return { code, styles: orderedStyles.join('\n'), imports }
    } finally {
      await bundle.close()
    }
  } finally {
    session.close()
  }
}
