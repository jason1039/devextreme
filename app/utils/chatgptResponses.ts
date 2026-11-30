import { isRecord, type ChatMessage, type ChatTool, type ChatToolCall } from '#shared/chatgpt'
import { ChatgptError } from './localChatgpt'

const namespace = 'webmcp'

function responseError(status?: number, code?: string) {
  if (status === 401) return new ChatgptError('ChatGPT 登入已失效，請重新登入。')
  if (code === 'model_not_found') return new ChatgptError('此帳號無法使用指定模型，請確認模型 ID。')
  if (status === 429 || code === 'subscription_sharing_usage_limit_exceeded') {
    return new ChatgptError('已達 ChatGPT 方案使用限制，請查看「管理用量」。')
  }
  if (status === 403 || code === 'subscription_sharing_usage_unavailable') {
    return new ChatgptError('這個帳號或模型暫時無法使用 ChatGPT 方案。')
  }
  return new ChatgptError('ChatGPT 這次沒有完成回覆，請再試一次。')
}

async function readOutput(response: Response) {
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null)
    const code = isRecord(payload) && isRecord(payload.error) ? payload.error.code : undefined
    throw responseError(response.status, typeof code === 'string' ? code : undefined)
  }
  if (!response.body) throw responseError()

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let data: string[] = []
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) throw responseError()
      buffer += chunk.value
      let end = buffer.indexOf('\n')
      while (end !== -1) {
        const line = buffer.slice(0, end).replace(/\r$/, '')
        buffer = buffer.slice(end + 1)
        if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
        if (!line && data.length) {
          const payload = data.join('\n')
          data = []
          if (payload !== '[DONE]') {
            const event: unknown = JSON.parse(payload)
            const result = isRecord(event) && isRecord(event.response) ? event.response : undefined
            if (isRecord(event) && event.type === 'response.completed' && Array.isArray(result?.output)) {
              return result.output.filter(isRecord)
            }
            if (isRecord(event) && ['response.failed', 'response.incomplete', 'error'].includes(String(event.type))) {
              const code = isRecord(result?.error) ? result.error.code : event.code
              throw responseError(undefined, typeof code === 'string' ? code : undefined)
            }
          }
        }
        end = buffer.indexOf('\n')
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function respondWithChatgpt(options: {
  apiBase: string
  model: string
  messages: ChatMessage[]
  tools: ChatTool[]
  accessToken: () => Promise<string>
  executeTool: (call: ChatToolCall) => Promise<string>
  signal: AbortSignal
}) {
  const input: Array<ChatMessage | Record<string, unknown>> = [...options.messages]
  const allowed = new Set(options.tools.map(tool => tool.name))
  const tools = options.tools.length ? [{
    type: 'namespace', name: namespace, description: 'Tools available on the current web page.',
    tools: options.tools.map(tool => ({ type: 'function', strict: false, ...tool })),
  }] : []

  for (;;) {
    options.signal.throwIfAborted()
    const response = await fetch(`${options.apiBase}/responses`, {
      method: 'POST', credentials: 'omit', redirect: 'error',
      headers: { Authorization: `Bearer ${await options.accessToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: options.model, input, tools, store: false, stream: true,
        include: ['reasoning.encrypted_content'], parallel_tool_calls: false,
      }),
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(120_000)]),
    }).catch((error: unknown) => {
      if (error instanceof TypeError) throw new ChatgptError('瀏覽器無法連線或讀取 OpenAI 的對話回應。')
      throw error
    })
    const output = await readOutput(response)
    const calls = output.filter(item => item.type === 'function_call')
    if (!calls.length) {
      const text = output.flatMap((item) => {
        if (item.type !== 'message' || !Array.isArray(item.content)) return []
        return item.content.filter(isRecord).flatMap(part => {
          const value = part.type === 'output_text' ? part.text : part.type === 'refusal' ? part.refusal : undefined
          return typeof value === 'string' ? [value] : []
        })
      }).join('\n').trim()
      if (text) return text
      throw responseError()
    }

    const requestedTools = calls.map((call): ChatToolCall => {
      if (typeof call.name !== 'string' || !allowed.has(call.name) || typeof call.call_id !== 'string' ||
          typeof call.arguments !== 'string' || (call.namespace && call.namespace !== namespace)) {
        throw new ChatgptError('ChatGPT 提出了一個不可用的工具呼叫。')
      }
      return { name: call.name, id: call.call_id, arguments: call.arguments }
    })
    input.push(...output.filter(item => item.type === 'function_call' || item.type === 'reasoning' || item.type === 'message'))
    for (const call of requestedTools) {
      options.signal.throwIfAborted()
      input.push({ type: 'function_call_output', call_id: call.id, output: await options.executeTool(call) })
    }
  }
}
