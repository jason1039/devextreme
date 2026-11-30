import { onBeforeUnmount } from 'vue'
import { StoryBuildError } from './storyBuildError'
import type { StoryJob, StoryJobResult, StoryRequest, StoryResponse } from './storyLanguageTypes'

export function useStoryLanguage() {
  let worker: Worker | undefined
  let nextId = 0
  const pending = new Map<number, { resolve: (response: StoryResponse) => void, reject: (reason: Error) => void }>()

  function stop(reason: Error) {
    worker?.terminate()
    worker = undefined
    for (const job of pending.values()) job.reject(reason)
    pending.clear()
  }

  function createWorker() {
    const instance = new Worker(new URL('./storyLanguage.worker.ts', import.meta.url), { type: 'module' })
    instance.addEventListener('message', ({ data }: MessageEvent<StoryJobResult>) => {
      const job = pending.get(data.id)
      pending.delete(data.id)
      if (data.response.kind === 'build-error') job?.reject(new StoryBuildError(data.response.issues))
      else if (data.response.kind === 'error') job?.reject(new Error(data.response.message))
      else job?.resolve(data.response)
    })
    instance.addEventListener('error', event => stop(new Error(event.message || '無法載入 TypeScript 語言服務。')))
    return instance
  }

  onBeforeUnmount(() => stop(new Error('編輯器已關閉。')))

  return function request(request: StoryRequest) {
    return new Promise<StoryResponse>((resolve, reject) => {
      const target = worker ??= createWorker()
      const id = ++nextId
      pending.set(id, { resolve, reject })
      target.postMessage({ id, request } satisfies StoryJob)
    })
  }
}
