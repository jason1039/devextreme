import release from '@jitl/quickjs-wasmfile-release-sync'
import wasmUrl from '@jitl/quickjs-wasmfile-release-sync/wasm?url'
import { newQuickJSWASMModuleFromVariant, newVariant, type QuickJSHandle } from 'quickjs-emscripten-core'
import compilerBase from '#build/storybook-compiler-url.mjs'
import type { StoryAnalysisRequest, StoryCompileRequest, StoryCompileResponse, StoryResponse } from './storyLanguageTypes'
import type { StoryProject } from './storyProject'

async function loadText(url: string) {
  const result = await fetch(url, { cache: 'no-cache' })
  if (!result.ok) throw new Error(`無法載入 Storybook WASM 編譯資源（HTTP ${result.status}）。`)
  return result.text()
}

async function compileStoryWasm() {
  const response = await fetch(wasmUrl)
  if (!response.ok) throw new Error(`無法載入 Storybook WebAssembly（HTTP ${response.status}）。`)
  return WebAssembly.compile(await response.arrayBuffer())
}

export async function loadStoryWasm() {
  const [wasmModule, compilerSource, declarations] = await Promise.all([
    compileStoryWasm(),
    loadText(`${compilerBase}/toolchain.txt`),
    loadText(`${compilerBase}/types.json`),
  ])
  const wasm = await newQuickJSWASMModuleFromVariant(newVariant(release, { wasmModule }))
  const context = wasm.newContext()

  function call(method: QuickJSHandle, input: string) {
    return context.newString(input).consume(argument =>
      context.unwrapResult(context.callFunction(method, context.undefined, argument)),
    )
  }

  try {
    // TypeScript uses Intl.Collator to sort completions. QuickJS doesn't provide Intl.
    const collator = new Intl.Collator(undefined, { usage: 'sort', sensitivity: 'variant', numeric: true })
    context.newFunction('compareStoryLabels', (a, b) =>
      context.newNumber(collator.compare(context.getString(a), context.getString(b))),
    ).consume(compare => context.setProp(context.global, 'compareStoryLabels', compare))
    const source = `
      globalThis.Intl ??= { Collator: class { compare = compareStoryLabels } };
      ${compilerSource}
    `
    context.unwrapResult(context.evalCode(source, 'storybook-toolchain.js', { type: 'global' })).dispose()
    const toolchain = context.getProp(context.global, 'storybookToolchain').consume(exports =>
      context.getProp(exports, 'createToolchain').consume(create => call(create, declarations)),
    )

    return {
      analyze(request: StoryAnalysisRequest): StoryResponse {
        return context.getProp(toolchain, 'analyze').consume(method =>
          call(method, JSON.stringify(request)).consume(result => JSON.parse(context.getString(result))),
        )
      },
      openProject(project: StoryProject) {
        const compile = context.getProp(toolchain, 'openProject').consume(method => call(method, JSON.stringify(project)))
        return {
          run(request: StoryCompileRequest): StoryCompileResponse {
            return call(compile, JSON.stringify(request)).consume(result => JSON.parse(context.getString(result)))
          },
          close: () => compile.dispose(),
        }
      },
    }
  } catch (cause) {
    context.dispose()
    throw cause
  }
}
