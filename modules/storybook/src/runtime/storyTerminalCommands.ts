import type { StoryProject } from './storyProject'
import { codeCommand, mkdirCommand, rmCommand } from './storyFileCommands'

export type StoryCommandContext = {
  storyName: string
  activeFile: string
  project: {
    readonly entry: string
    readonly files: Readonly<StoryProject['files']>
    readonly folders: readonly string[]
  }
  signal: AbortSignal
  write: (text: string, kind?: 'output' | 'error') => void
}

export type StoryCommand = {
  name: string
  run: (context: StoryCommandContext & { args: readonly string[] }) => void | StoryCommandResult | Promise<void | StoryCommandResult>
}

export type StoryCommandResult = {
  project?: StoryProject
  navigation?: { kind: 'file', path: string, line: number, column: number } | { kind: 'folder', path: string }
}

export const storyCommands: readonly StoryCommand[] = [mkdirCommand, rmCommand, codeCommand]

export function parseStoryCommand(line: string): string[] {
  const words: string[] = []
  let word = ''
  let started = false
  let quote: '"' | "'" | undefined

  for (let index = 0; index < line.length; index += 1) {
    const character = line.charAt(index)
    const next = line.charAt(index + 1)
    const escaped = quote === '"' ? next === quote : !quote && /["'\s]/.test(next)
    if (character === '\\' && escaped) {
      word += next
      started = true
      index += 1
      continue
    }
    if (quote) {
      if (character === quote) quote = undefined
      else word += character
    } else if (character === '"' || character === "'") {
      quote = character
      started = true
    } else if (/\s/.test(character)) {
      if (started) words.push(word)
      word = ''
      started = false
    } else {
      word += character
      started = true
    }
  }
  if (quote) throw new Error('指令中的引號未閉合。')
  if (started) words.push(word)
  return words
}

export function createStoryCommandRunner(commands: readonly StoryCommand[]) {
  const registered = new Map<string, StoryCommand>()
  for (const command of commands) {
    if (!command.name || /[\s"'\\]/.test(command.name)) throw new Error(`無效的指令名稱「${command.name}」。`)
    if (registered.has(command.name)) throw new Error(`指令「${command.name}」已重複註冊。`)
    registered.set(command.name, command)
  }

  return async (line: string, context: StoryCommandContext) => {
    const [name, ...args] = parseStoryCommand(line)
    if (name === undefined) return
    if (!name) throw new Error('請輸入指令名稱。')
    const command = registered.get(name)
    if (!command) throw new Error(`找不到指令「${name}」。`)
    context.signal.throwIfAborted()
    return command.run({ ...context, args })
  }
}
