import { errorMessage } from './storyLanguageTypes'
import { isInFolder, parentFolder, projectFolders, removeStoryPath, setStoryPath, storyPath, type StoryProject } from './storyProject'
import type { StoryCommand, StoryCommandContext, StoryCommandResult } from './storyTerminalCommands'

function parseOptions<Flag extends string>(args: readonly string[], aliases: Readonly<Record<string, Flag>>) {
  const flags = new Set<Flag>()
  const operands: string[] = []
  let options = true
  for (const arg of args) {
    if (options && arg === '--') {
      options = false
    } else if (options && arg.startsWith('-') && arg.length > 1) {
      const keys = arg.startsWith('--') ? [arg] : [...arg.slice(1)].map(flag => `-${flag}`)
      for (const key of keys) {
        const flag = Object.hasOwn(aliases, key) ? aliases[key] : undefined
        if (!flag) throw new Error(`不支援選項「${key}」。`)
        flags.add(flag)
      }
    } else {
      operands.push(arg)
    }
  }
  return { flags, operands }
}

function copyProject(project: StoryCommandContext['project']): StoryProject {
  return { entry: project.entry, files: { ...project.files }, folders: [...project.folders] }
}

function terminalPath(project: StoryProject, operand: string) {
  if (!operand) throw new Error('路徑不能為空。')
  const parts: string[] = []
  for (const part of operand.split('/').filter(Boolean)) {
    const path = `/${parts.join('/')}`
    if (Object.hasOwn(project.files, path)) throw new Error(`「${path}」是檔案。`)
    if (part === '.') continue
    if (part === '..') {
      if (parts.length && !projectFolders(project).has(path)) throw new Error(`找不到資料夾「${path}」。`)
      parts.pop()
    } else {
      parts.push(part)
    }
  }
  return parts.length ? storyPath(parts.join('/')) : '/'
}

function parentPaths(path: string) {
  const parents: string[] = []
  for (let parent = parentFolder(path); parent !== '/'; parent = parentFolder(parent)) parents.unshift(parent)
  return parents
}

function changePaths(
  context: StoryCommandContext,
  name: string,
  operands: readonly string[],
  change: (project: StoryProject, operand: string) => StoryProject,
): StoryCommandResult | undefined {
  const original = copyProject(context.project)
  let project = original
  for (const operand of operands) {
    try {
      project = change(project, operand)
    } catch (cause) {
      context.write(`${name}: ${operand}: ${errorMessage(cause)}`, 'error')
    }
  }
  if (project !== original) return { project }
}

export const mkdirCommand: StoryCommand = {
  name: 'mkdir',
  run(context) {
    const { flags, operands } = parseOptions(context.args, {
      '-p': 'parents', '--parents': 'parents', '-v': 'verbose', '--verbose': 'verbose', '--help': 'help',
    })
    if (flags.has('help')) return context.write('mkdir [-pv] [--] 目錄…')
    if (!operands.length) throw new Error('mkdir: 請指定要建立的資料夾。')

    return changePaths(context, 'mkdir', operands, (project, operand) => {
      const path = terminalPath(project, operand)
      const folders = projectFolders(project)
      if (!flags.has('parents')) {
        const parent = parentFolder(path)
        if (path === '/') throw new Error('根目錄已存在。')
        if (parent !== '/' && !folders.has(parent)) throw new Error(`找不到上層資料夾「${parent}」。`)
        const next = setStoryPath(project, path, 'folder')
        if (flags.has('verbose')) context.write(`mkdir: 已建立資料夾「${path}」。`)
        return next
      }

      if (path === '/') return project
      const paths = [...parentPaths(path), path]
      const file = paths.find(path => Object.hasOwn(project.files, path))
      if (file) throw new Error(`「${file}」是檔案。`)
      if (flags.has('verbose')) {
        for (const path of paths.filter(path => !folders.has(path))) context.write(`mkdir: 已建立資料夾「${path}」。`)
      }
      const explicit = new Set(project.folders)
      const additions = paths.filter(path => !explicit.has(path))
      return additions.length ? { ...project, folders: [...project.folders, ...additions] } : project
    })
  },
}

export const rmCommand: StoryCommand = {
  name: 'rm',
  run(context) {
    const { flags, operands } = parseOptions(context.args, {
      '-r': 'recursive', '-R': 'recursive', '--recursive': 'recursive', '-f': 'force', '--force': 'force',
      '-d': 'directory', '--dir': 'directory', '-v': 'verbose', '--verbose': 'verbose', '--help': 'help',
    })
    if (flags.has('help')) return context.write('rm [-rRfdv] [--] 路徑…')
    if (!operands.length && !flags.has('force')) throw new Error('rm: 請指定要移除的路徑。')

    return changePaths(context, 'rm', operands, (project, operand) => {
      const path = terminalPath(project, operand)
      const leaf = operand.split('/').filter(Boolean).at(-1)
      if (path === '/' || leaf === '.' || leaf === '..') throw new Error('無法移除根目錄、. 或 ..。')
      const folders = projectFolders(project)
      const directory = folders.has(path)
      if (!directory) {
        if (!Object.hasOwn(project.files, path)) {
          if (flags.has('force')) return project
          throw new Error('找不到路徑。')
        }
        if (operand.endsWith('/')) throw new Error('此路徑是檔案。')
      } else if (!flags.has('recursive')) {
        if (!flags.has('directory')) throw new Error('這是資料夾，請使用 -r 進行遞迴移除。')
        if ([...folders, ...Object.keys(project.files)].some(candidate => candidate !== path && isInFolder(candidate, path))) {
          throw new Error('資料夾不是空的。')
        }
      }

      const next = removeStoryPath(project, path)
      const remaining = projectFolders(next)
      const parents = parentPaths(path).filter(parent => !remaining.has(parent))
      if (flags.has('verbose')) context.write(`rm: 已移除「${path}」。`)
      return parents.length ? { ...next, folders: [...next.folders, ...parents] } : next
    })
  },
}

export const codeCommand: StoryCommand = {
  name: 'code',
  run(context) {
    const { flags, operands } = parseOptions(context.args, { '-g': 'goto', '--goto': 'goto', '-h': 'help', '--help': 'help' })
    if (flags.has('help')) return context.write('code [檔案或資料夾]\ncode -g 檔案:行[:欄]')
    if (operands.length > 1) throw new Error('code: 每次可開啟一個檔案或資料夾。')
    const goto = flags.has('goto')
    const target = operands[0] ?? '.'
    const location = goto ? /^([^:]+):([1-9]\d*)(?::([1-9]\d*))?$/.exec(target) : undefined
    if (goto && !location) throw new Error('code: 請使用 code -g 檔案:行[:欄]。')

    const project = copyProject(context.project)
    const operand = location?.[1] ?? target
    const path = terminalPath(project, operand)
    const folders = projectFolders(project)
    if (path === '/' || folders.has(path)) {
      if (goto) throw new Error('code: 行欄定位需要檔案路徑。')
      return { navigation: { kind: 'folder', path } }
    }

    const parent = parentFolder(path)
    const existing = Object.hasOwn(project.files, path)
    if (operand.endsWith('/')) throw new Error(`code: 找不到資料夾「${path}」。`)
    if (!existing && parent !== '/' && !folders.has(parent)) throw new Error(`code: 找不到上層資料夾「${parent}」。`)

    return {
      project: existing ? undefined : setStoryPath(project, path, 'file'),
      navigation: { kind: 'file', path, line: Number(location?.[2] ?? 1), column: Number(location?.[3] ?? 1) },
    }
  },
}
