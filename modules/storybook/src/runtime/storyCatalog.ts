import { defaultStoryEntry, setStoryPath, storyPath, type StoryProject } from './storyProject'

export type TemplateFile = {
  path: string
  source: string
}

export type StoryTemplate = { id: string, title: string, files: TemplateFile[] }

export type StorybookEntry = {
  name: string
  title: string
  templates: [StoryTemplate, ...StoryTemplate[]]
}

export function createTemplateProject(template: StoryTemplate): StoryProject {
  let project: StoryProject = { entry: defaultStoryEntry, files: {}, folders: [] }
  for (const { path: name, source } of template.files) {
    const path = storyPath(name)
    project = setStoryPath(project, path, 'file')
    project.files[path] = source
  }

  const entry = Object.hasOwn(project.files, defaultStoryEntry)
    ? defaultStoryEntry : Object.keys(project.files).find(path => path.endsWith('.vue'))
  if (!entry) throw new Error(`樣板「${template.title}」至少需要一個 Vue 檔案。`)
  return { ...project, entry }
}
