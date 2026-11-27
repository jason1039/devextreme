/// <reference types="webmcp-types" />
import { isRecord, type ChatTool, type ChatToolCall } from '#shared/chatgpt'

export type BrowserTool = {
  handle: WebMCP.Tool
  definition: ChatTool
  needsConfirmation: boolean
}

function browserContext() {
  const context = document.modelContext
  return typeof context?.getTools === 'function' && typeof context.executeTool === 'function' ? context : undefined
}

export function supportsBrowserWebMcp() {
  return Boolean(browserContext())
}

export async function discoverBrowserTools(provider?: { origin: string, frame: HTMLIFrameElement }) {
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
    tools.set(handle.name, {
      handle,
      definition: { name: handle.name, description: handle.description.slice(0, 2_000), parameters },
      needsConfirmation: handle.annotations?.readOnlyHint !== true || handle.annotations?.consequentialHint === true,
    })
    if (tools.size === 24) break
  }
  return [...tools.values()]
}

export async function executeBrowserTool(tool: BrowserTool, call: ChatToolCall, signal: AbortSignal) {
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
