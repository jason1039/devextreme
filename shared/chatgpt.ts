export type ChatSession =
  | { kind: 'signed-out' }
  | { kind: 'connected', account: string, planEnabled: boolean }

export type ChatModel = { id: string, name: string }
export type ChatMessage = { role: 'user' | 'assistant', content: string }
export type ChatTool = { name: string, description: string, parameters: Record<string, unknown> }
export type ChatToolCall = { id: string, name: string, arguments: string }
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
