import declarations from '#build/storybook-types.mjs'
import { createStoryLanguageEngine } from './storyLanguageEngine'
import { errorMessage, type StoryJob, type StoryJobResult, type StoryResponse } from './storyLanguageTypes'

const analyze = createStoryLanguageEngine(declarations)

async function run(request: StoryJob['request']): Promise<StoryResponse> {
  if (request.kind === 'format') {
    const { formatStoryFiles } = await import('./formatStory')
    return { kind: 'format', result: await formatStoryFiles(request.files) }
  }
  return analyze(request)
}

self.addEventListener('message', async ({ data }: MessageEvent<StoryJob>) => {
  const { id, request } = data
  try {
    self.postMessage({ id, response: await run(request) } satisfies StoryJobResult)
  } catch (cause) {
    self.postMessage({ id, response: { kind: 'error', message: errorMessage(cause) } } satisfies StoryJobResult)
  }
})
