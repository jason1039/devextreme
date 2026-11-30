export type StoryProject = {
  entry: string
  files: Record<string, string>
  folders: string[]
}

export const defaultStoryEntry = '/Story.vue'
export const storyFileExtensions = ['vue', 'ts', 'js', 'css', 'json'] as const

export function sameStoryProject(a: StoryProject, b: StoryProject) {
  if (a === b) return true
  if (a.entry !== b.entry || a.folders.length !== b.folders.length || Object.keys(a.files).length !== Object.keys(b.files).length) return false
  return a.folders.every(folder => b.folders.includes(folder))
    && Object.entries(a.files).every(([file, source]) => b.files[file] === source)
}

export function parentFolder(path: string) {
  return path.slice(0, path.lastIndexOf('/')) || '/'
}

export function storyPath(value: string) {
  const parts = value.trim().replace(/^\/|\/$/g, '').split('/')
  if (parts.some(part => !part.trim() || part !== part.trim() || part === '.' || part === '..' || /[\\:#?<>*"|\u0000-\u001f]/.test(part))) {
    throw new Error('請輸入有效的路徑，例如 components/DateInput.vue。')
  }
  return `/${parts.join('/')}`
}

export function projectFolders(project: StoryProject) {
  const paths = new Set(project.folders)
  for (const path of [...Object.keys(project.files), ...paths]) {
    for (let parent = parentFolder(path); parent !== '/'; parent = parentFolder(parent)) paths.add(parent)
  }
  return paths
}

export function setStoryPath(project: StoryProject, path: string, kind: 'file' | 'folder') {
  if (Object.hasOwn(project.files, path) || projectFolders(project).has(path)) throw new Error('此路徑已存在。')
  for (let parent = parentFolder(path); parent !== '/'; parent = parentFolder(parent)) {
    if (Object.hasOwn(project.files, parent)) throw new Error(`${parent.slice(1)} 是檔案，無法在其中新增項目。`)
  }

  if (kind === 'folder') return { ...project, folders: [...project.folders, path] }
  if (!storyFileExtensions.some(extension => path.endsWith(`.${extension}`))) {
    throw new Error(`可新增 ${storyFileExtensions.map(extension => `.${extension}`).join('、')} 檔案。`)
  }
  const source = path.endsWith('.vue') ? '<template>\n  <div />\n</template>\n'
    : path.endsWith('.json') ? '{}\n' : ''
  return { ...project, files: { ...project.files, [path]: source } }
}

export function replaceStoryFile(project: StoryProject, path: string, content: string) {
  if (!Object.hasOwn(project.files, path)) throw new Error(`找不到檔案「${path}」。`)
  if (project.files[path] === content) return project
  return { ...project, files: { ...project.files, [path]: content } }
}

export function isInFolder(path: string, folder: string) {
  return path === folder || path.startsWith(`${folder}/`)
}

export function removeStoryPath(project: StoryProject, path: string) {
  if (isInFolder(project.entry, path)) throw new Error('請先將另一個 Vue 檔設為入口。')
  return {
    ...project,
    files: Object.fromEntries(Object.entries(project.files).filter(([file]) => !isInFolder(file, path))),
    folders: project.folders.filter(folder => !isInFolder(folder, path)),
  }
}

export function moveStoryPath(project: StoryProject, from: string, to: string) {
  if (from === to) return project
  const file = Object.hasOwn(project.files, from)
  if (!file && isInFolder(to, from)) throw new Error('無法將資料夾移到自己的下層。')
  if (project.entry === from && !to.endsWith('.vue')) throw new Error('入口檔案必須是 .vue。')
  setStoryPath(project, to, file ? 'file' : 'folder')

  const relocate = (path: string) => isInFolder(path, from) ? to + path.slice(from.length) : path
  return {
    entry: relocate(project.entry),
    files: Object.fromEntries(Object.entries(project.files).map(([path, source]) => [relocate(path), source])),
    folders: project.folders.map(relocate),
  }
}

export function resolveStoryFile(files: Record<string, string>, specifier: string, importer: string) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../') && !specifier.startsWith('/')) return undefined
  const parts = specifier.startsWith('/') ? [] : parentFolder(importer).split('/').filter(Boolean)
  for (const part of specifier.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (!parts.length) return undefined
      parts.pop()
    } else {
      parts.push(part)
    }
  }
  const path = `/${parts.join('/')}`
  const extensions = ['.ts', '.js', '.vue', '.json']
  const typeScriptFile = path.endsWith('.js') ? `${path.slice(0, -3)}.ts` : path
  return [path, typeScriptFile, ...extensions.map(extension => path + extension), ...extensions.map(extension => `${path}/index${extension}`)]
    .find(candidate => Object.hasOwn(files, candidate))
}
