import { useStorybookTool } from './useStorybookTool'
import type { Ref } from 'vue'
import { buildStory, storyBuildIssues, type StoryCompiler } from './compileStory'
import { emptyInput, existingFile, filePath, filePathProperty, textPage, textPageProperties, textPageRange, toolArguments } from './storyWebMcpInput'
import type { StoryIssue } from './storyLanguageTypes'
import type { StoryProject } from './storyProject'

export type StoryApplyResult =
  | { status: 'applied', entry: string }
  | { status: 'failed', issues: StoryIssue[] }
  | { status: 'busy' | 'unavailable' | 'stale' }

type StoryWorkbench = {
  project: Readonly<Ref<StoryProject>>
  compiler: Readonly<Ref<StoryCompiler | undefined>>
  checkDraft: (draft: StoryProject) => Promise<StoryIssue[]>
  transpile: (source: string, file: string) => Promise<string>
  apply: (formatChanges?: boolean) => Promise<StoryApplyResult>
}

export function useStoryWorkbenchWebMcp({ project, compiler, checkDraft, transpile, apply }: StoryWorkbench) {
  useStorybookTool({
    name: 'storybook_transpile_file',
    description: 'Transpile a .ts file from the current Storybook draft to JavaScript. Returns generated code in pages. For TypeScript inside Vue SFCs use storybook_check_build.',
    inputSchema: {
      type: 'object', properties: { path: filePathProperty, ...textPageProperties }, required: ['path'], additionalProperties: false,
    },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    async execute(input: unknown) {
      const args = toolArguments(input)
      const path = filePath(args)
      if (!path.endsWith('.ts')) throw new Error('請指定 .ts 檔案。Vue 檔可使用 storybook_check_build。')
      const range = textPageRange(args)
      const draft = project.value
      const code = await transpile(existingFile(draft, path), path)
      return { path, current: project.value === draft, ...textPage(code, range) }
    },
  })

  useStorybookTool({
    name: 'storybook_check_build',
    description: 'Run diagnostics and compile the current Storybook draft, including Vue SFCs, TypeScript and local imports. Returns the failed stage and diagnostics or the generated JS and CSS sizes. Does not execute the compiled code or update the preview.',
    inputSchema: emptyInput,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    async execute() {
      const draft = project.value
      const currentCompiler = compiler.value
      if (!currentCompiler) throw new Error('編譯器尚未載入。')
      let stage: StoryIssue['kind'] = '編輯器'
      try {
        const issues = await checkDraft(draft)
        if (issues.length) return { ok: false, entry: draft.entry, current: project.value === draft, stage, issues }
        stage = '編譯'
        const { code, styles } = await buildStory(currentCompiler, draft, transpile)
        const bytes = new TextEncoder()
        return { ok: true, entry: draft.entry, current: project.value === draft, javascriptBytes: bytes.encode(code).length, cssBytes: bytes.encode(styles).length }
      } catch (cause) {
        return { ok: false, entry: draft.entry, current: project.value === draft, stage, issues: storyBuildIssues(cause, stage) }
      }
    },
  })

  useStorybookTool({
    name: 'storybook_apply_preview',
    description: 'Apply the current Storybook draft with the same workflow as the Apply button. Checks and compiles the draft, then runs it in the preview. Returns the outcome and any issues.',
    inputSchema: {
      type: 'object',
      properties: { format: { type: 'boolean', default: true, description: 'Format the draft before applying the preview.' } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, consequentialHint: true, untrustedContentHint: true },
    execute(input: unknown) {
      const { format = true } = toolArguments(input)
      if (typeof format !== 'boolean') throw new Error('format 必須是布林值。')
      return apply(format)
    },
  })
}
