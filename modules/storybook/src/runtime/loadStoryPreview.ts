import * as Vue from 'vue'
import { storybookRuntime } from '#build/storybook-runtime.mjs'
import type { StoryBuildOutput, StoryRuntimeImport } from './storyLanguageTypes'

const instanceId = Math.random().toString(36).slice(2)
let sequence = 0

function nextId() {
  sequence += 1
  return `storybook-${instanceId}-${sequence}`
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
        const load = Object.hasOwn(storybookRuntime, name) && storybookRuntime[name]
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

export async function loadStoryPreview({ code, styles, imports }: StoryBuildOutput): Promise<Vue.Component> {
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
