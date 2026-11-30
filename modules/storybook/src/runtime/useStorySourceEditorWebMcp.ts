import { useStorybookTool } from './useStorybookTool'
import type { Ref } from 'vue'
import type { StoryIssue } from './storyLanguageTypes'
import type { StoryProject } from './storyProject'
import { contentProperty, emptyInput, existingFile, fileContent, filePath, filePathProperty, textPage, textPageProperties, textPageRange, toolArguments } from './storyWebMcpInput'

type SourceEditor = {
  project: Readonly<Ref<StoryProject>>
  activeFile: Readonly<Ref<string>>
  source: Ref<string>
  openFile: (path: string) => void
  checkDraft: (draft: StoryProject) => Promise<StoryIssue[]>
}

export function useStorySourceEditorWebMcp({ project, activeFile, source, openFile, checkDraft }: SourceEditor) {
  useStorybookTool({
    name: 'storybook_open_file',
    description: 'Switch the Storybook source editor to an existing file in the current draft.',
    inputSchema: { type: 'object', properties: { path: filePathProperty }, required: ['path'], additionalProperties: false },
    annotations: { readOnlyHint: false },
    execute(input: unknown) {
      const path = filePath(toolArguments(input))
      existingFile(project.value, path)
      openFile(path)
      return { path }
    },
  })

  useStorybookTool({
    name: 'storybook_update_active_file',
    description: 'Replace the complete content in the Storybook source editor. Pass the active path so the edit fails if the user has switched files.',
    inputSchema: {
      type: 'object', properties: { path: filePathProperty, content: contentProperty }, required: ['path', 'content'], additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
    execute(input: unknown) {
      const args = toolArguments(input)
      const path = filePath(args)
      if (activeFile.value !== path) throw new Error(`目前開啟的是「${activeFile.value}」，請重新讀取編輯器狀態。`)
      const content = fileContent(args)
      const changed = source.value !== content
      if (changed) source.value = content
      return { path, changed }
    },
  })

  useStorybookTool({
    name: 'storybook_check_active_file',
    description: 'Run Storybook source diagnostics and return issues for the file currently open in the editor. Includes issue kind, message, and range when available.',
    inputSchema: emptyInput,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    async execute() {
      const draft = project.value
      const path = activeFile.value
      const issues = (await checkDraft(draft)).filter(issue => issue.file === path || issue.file === undefined)
      return { path, current: project.value === draft && activeFile.value === path, hasErrors: issues.length > 0, issues }
    },
  })

  useStorybookTool({
    name: 'storybook_get_active_content',
    description: 'Read the unsaved source text from the active Storybook editor file. Use the returned nextOffset to read the rest of a large file.',
    inputSchema: { type: 'object', properties: textPageProperties, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute(input: unknown) {
      return { path: activeFile.value, ...textPage(source.value, textPageRange(toolArguments(input))) }
    },
  })
}
