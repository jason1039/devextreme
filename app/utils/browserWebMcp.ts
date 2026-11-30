/// <reference types="webmcp-types" />
import { isRegisteredStorybookTool } from '@devextreme-storybook/storybook/webmcp'
import { defaultDocument, useEventListener, useSupported } from '@vueuse/core'
import { isRecord, type ChatTool, type ChatToolCall } from '#shared/chatgpt'

export type BrowserTool = {
  handle: WebMCP.Tool
  definition: ChatTool
  needsConfirmation: boolean
}

function browserContext() {
  const context = defaultDocument?.modelContext
  return typeof context?.getTools === 'function' && typeof context.executeTool === 'function' ? context : undefined
}

export function useBrowserWebMcp(onToolChange: () => void) {
  useEventListener(browserContext, 'toolchange', onToolChange)
  return {
    isSupported: useSupported(browserContext),
    discoverTools,
    executeTool,
  }
}

async function discoverTools(provider?: { origin: string, frame: HTMLIFrameElement }) {
  const context = browserContext()
  if (!context) return []

  const origin = provider?.origin ?? location.origin
  const source = provider ? provider.frame.contentWindow : window
  if (!source) return []
  const handles = await context.getTools(provider ? { fromOrigins: [origin] } : undefined)
  const tools = new Map<string, BrowserTool>()
  for (const handle of handles) {
    const frame = handle.source ?? Reflect.get(handle, 'window')
    if (handle.origin !== origin || frame !== source || handle.annotations?.debugging ||
        !/^[a-zA-Z0-9_.-]{1,64}$/.test(handle.name) || tools.has(handle.name)) continue

    const parameters = handle.inputSchema ?? { type: 'object', properties: {} }
    if (!isRecord(parameters) || parameters.type !== 'object' || JSON.stringify(parameters).length > 12_000) continue
    const ownedTool = !provider && isRegisteredStorybookTool(handle.name)
    tools.set(handle.name, {
      handle,
      definition: { name: handle.name, description: handle.description.slice(0, 2_000), parameters },
      needsConfirmation: !ownedTool && (handle.annotations?.readOnlyHint !== true || handle.annotations?.consequentialHint === true),
    })
  }
  return [...tools.values()]
}

async function executeTool(tool: BrowserTool, call: ChatToolCall, signal: AbortSignal) {
  const context = browserContext()
  if (!context) return 'Error: WebMCP is unavailable.'
  try {
    const args: unknown = JSON.parse(call.arguments)
    if (!isRecord(args)) return 'Error: Tool arguments must be a JSON object.'
    const result = await context.executeTool(tool.handle, args, { signal })
    const output = typeof result === 'string' ? result : JSON.stringify(result) ?? 'null'
    return output.length <= 32_000 ? output : 'Error: Tool result exceeded the size limit.'
  } catch {
    return 'Error: The browser tool could not complete the request.'
  }
}
