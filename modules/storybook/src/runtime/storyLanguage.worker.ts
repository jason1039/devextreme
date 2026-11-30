import { bundleStory } from './bundleStory'
import { StoryBuildError } from './storyBuildError'
import { errorMessage, type StoryJob, type StoryJobResult, type StoryResponse } from './storyLanguageTypes'
import { loadStoryWasm } from './storyWasm'

let engine: ReturnType<typeof loadStoryWasm> | undefined

async function run(request: StoryJob['request']): Promise<StoryResponse> {
  if (request.kind === 'format') {
    const { formatStoryFiles } = await import('./formatStory')
    return { kind: 'format', result: await formatStoryFiles(request.files) }
  }
  engine ??= loadStoryWasm().catch((cause: unknown) => {
    engine = undefined
    throw cause
  })
  const wasm = await engine
  if (request.kind === 'build') return { kind: 'built', output: await bundleStory(wasm, request.project) }
  return wasm.analyze(request)
}

self.addEventListener('message', async ({ data }: MessageEvent<StoryJob>) => {
  const { id, request } = data
  try {
    self.postMessage({ id, response: await run(request) } satisfies StoryJobResult)
  } catch (cause) {
    const response: StoryResponse = cause instanceof StoryBuildError
      ? { kind: 'build-error', issues: cause.issues }
      : { kind: 'error', message: errorMessage(cause) }
    self.postMessage({ id, response } satisfies StoryJobResult)
  }
})
