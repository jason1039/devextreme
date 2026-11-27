import type { ResolvedModuleFull } from 'typescript'
import type { StoryProject } from './storyProject'

export type StoryRange = { from: number, to: number }

export type StoryIssue = {
  message: string
  kind: 'Vue' | 'TypeScript' | 'CSS' | 'JSON' | 'ESLint' | 'Prettier' | '格式化' | '編譯' | '執行' | '編輯器'
  code?: number
  file?: string
  range?: StoryRange
}

export type StoryFormatResponse = { files: StoryProject['files'] } | { issues: StoryIssue[] }

export type StoryDeclarations = {
  lib: string
  files: Record<string, string>
  modules: Record<string, Record<string, ResolvedModuleFull>>
  references: Record<string, string>
}

export type StoryRequest =
  | { kind: 'format', files: StoryProject['files'] }
  | { kind: 'check', files: StoryProject['files'] }
  | { kind: 'hover' | 'complete', files: StoryProject['files'], file: string, position: number }
  | { kind: 'transpile', source: string, file: string }

export type StoryEditorQuery = {
  kind: 'hover' | 'complete'
  file: string
  source: string
  position: number
}

export type StoryResponse =
  | { kind: 'format', result: StoryFormatResponse }
  | { kind: 'check', issues: StoryIssue[] }
  | { kind: 'hover', text: string, range: StoryRange }
  | { kind: 'complete', suggestions: { label: string, type: string }[] }
  | { kind: 'transpile', code: string }
  | { kind: 'empty' }
  | { kind: 'error', message: string }

export type StoryJob = { id: number, request: StoryRequest }
export type StoryJobResult = { id: number, response: StoryResponse }

export function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause)
}

export const declarationEntry = '/Story.vue'
export const storyTypesRoot = '@vue/language-core/types'
