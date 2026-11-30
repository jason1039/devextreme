import { storyPath, type StoryProject } from './storyProject'

export const filePathProperty = { type: 'string', description: 'Current draft file path, for example /Story.vue.' }
export const contentProperty = { type: 'string', description: 'Complete replacement source text. An empty string clears the file.' }
export const emptyInput = { type: 'object', properties: {}, additionalProperties: false }

export function toolArguments(input: unknown): Record<string, unknown> {
  if (input === undefined) return {}
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new Error('工具參數必須是物件。')
  return { ...input }
}

export function filePath(args: Record<string, unknown>) {
  if (typeof args.path !== 'string') throw new Error('請提供檔案路徑 path。')
  return storyPath(args.path)
}

export function fileContent(args: Record<string, unknown>) {
  if (typeof args.content !== 'string') throw new Error('請提供完整檔案內容 content。')
  return args.content
}

export function existingFile(project: StoryProject, path: string) {
  const content = project.files[path]
  if (content === undefined || !Object.hasOwn(project.files, path)) throw new Error(`找不到檔案「${path}」。`)
  return content
}

const maxTextPage = 3000

export const textPageProperties = {
  offset: { type: 'integer', minimum: 0, default: 0, description: 'Starting UTF-16 offset. Use nextOffset to continue reading.' },
  limit: { type: 'integer', minimum: 1, maximum: maxTextPage, default: maxTextPage, description: 'Maximum UTF-16 units to return.' },
}

export function textPageRange(args: Record<string, unknown>) {
  const offset = args.offset === undefined ? 0 : args.offset
  const limit = args.limit === undefined ? maxTextPage : args.limit
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) throw new Error('offset 必須是非負整數。')
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > maxTextPage) throw new Error(`limit 必須是 1 到 ${maxTextPage} 的整數。`)
  return { offset, limit }
}

export function textPage(text: string, { offset, limit }: ReturnType<typeof textPageRange>) {
  const end = Math.min(offset + limit, text.length)
  return { content: text.slice(offset, end), offset, nextOffset: end < text.length ? end : null, length: text.length }
}
