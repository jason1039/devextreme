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
  runtimeImports: string[]
}

export type StoryRuntimeImport = { name: string, start: number, end: number }
export type StoryBuildOutput = { code: string, styles: string, imports: StoryRuntimeImport[] }

export type StoryRequest =
  | { kind: 'build', project: StoryProject }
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
  | { kind: 'built', output: StoryBuildOutput }
  | { kind: 'build-error', issues: StoryIssue[] }
  | { kind: 'format', result: StoryFormatResponse }
  | { kind: 'check', issues: StoryIssue[] }
  | { kind: 'hover', text: string, range: StoryRange }
  | { kind: 'complete', suggestions: { label: string, type: string }[] }
  | { kind: 'transpile', code: string }
  | { kind: 'empty' }
  | { kind: 'error', message: string }

export type StoryJob = { id: number, request: StoryRequest }
export type StoryJobResult = { id: number, response: StoryResponse }

export type StoryAnalysisRequest = Extract<StoryRequest, { kind: 'check' | 'hover' | 'complete' | 'transpile' }>

export type StoryCompileRequest =
  | { kind: 'resolve', specifier: string, importer?: string }
  | { kind: 'load', file: string }

export type StoryCompileResponse =
  | { kind: 'resolved', id: string, external?: true }
  | { kind: 'loaded', code: string, styles?: string }
  | Extract<StoryResponse, { kind: 'build-error' }>

export function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause)
}

export const declarationEntry = '/Story.vue'
export const storyTypesRoot = '@vue/language-core/types'
