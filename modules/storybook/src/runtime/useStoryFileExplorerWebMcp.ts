import { useStorybookTool } from './useStorybookTool'
import type { Ref } from 'vue'
import { projectFolders, removeStoryPath, replaceStoryFile, setStoryPath, type StoryProject } from './storyProject'
import { contentProperty, emptyInput, existingFile, fileContent, filePath, filePathProperty, toolArguments } from './storyWebMcpInput'

type FileExplorer = {
  project: Readonly<Ref<StoryProject>>
  activeFile: Readonly<Ref<string>>
  updateProject: (project: StoryProject, file?: string) => void
}

const pathInput = { type: 'object', properties: { path: filePathProperty }, required: ['path'], additionalProperties: false }

export function useStoryFileExplorerWebMcp({ project, activeFile, updateProject }: FileExplorer) {
  useStorybookTool({
    name: 'storybook_create_file',
    description: 'Create and open a new file in the current Storybook draft. Supports .vue, .ts, .js, .css, and .json. Omit content to use the default template.',
    inputSchema: { ...pathInput, properties: { path: filePathProperty, content: contentProperty } },
    annotations: { readOnlyHint: false },
    execute(input: unknown) {
      const args = toolArguments(input)
      const path = filePath(args)
      let next = setStoryPath(project.value, path, 'file')
      if (args.content !== undefined) next = replaceStoryFile(next, path, fileContent(args))
      updateProject(next, path)
      return { path, activeFile: activeFile.value }
    },
  })

  useStorybookTool({
    name: 'storybook_delete_file',
    description: 'Delete one file from the current Storybook draft. The entry file is protected. Returns the resulting active file.',
    inputSchema: pathInput,
    annotations: { readOnlyHint: false, consequentialHint: true },
    execute(input: unknown) {
      const path = filePath(toolArguments(input))
      existingFile(project.value, path)
      updateProject(removeStoryPath(project.value, path))
      return { path, activeFile: activeFile.value }
    },
  })

  useStorybookTool({
    name: 'storybook_list_files',
    description: 'List file and folder paths in the current Storybook draft. Includes the entry and the file open in the editor, regardless of collapsed folders.',
    inputSchema: emptyInput,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute() {
      const draft = project.value
      return { entry: draft.entry, activeFile: activeFile.value, files: Object.keys(draft.files).sort(), folders: [...projectFolders(draft)].sort() }
    },
  })

  useStorybookTool({
    name: 'storybook_edit_file',
    description: 'Replace the complete source of an existing file by path in the current Storybook draft. Keeps the selected file and current preview.',
    inputSchema: { ...pathInput, properties: { path: filePathProperty, content: contentProperty }, required: ['path', 'content'] },
    annotations: { readOnlyHint: false },
    execute(input: unknown) {
      const args = toolArguments(input)
      const path = filePath(args)
      const current = project.value
      const next = replaceStoryFile(current, path, fileContent(args))
      if (next !== current) updateProject(next)
      return { path, changed: next !== current }
    },
  })

  useStorybookTool({
    name: 'storybook_get_active_file',
    description: 'Get the path of the file currently open in the Storybook source editor.',
    inputSchema: emptyInput,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => ({ path: activeFile.value }),
  })
}
