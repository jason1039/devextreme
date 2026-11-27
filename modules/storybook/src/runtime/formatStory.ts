import { Linter, typescriptParser, vueParser } from '#build/storybook-eslint.mjs'
import type { Options } from 'prettier'
import * as babel from 'prettier/plugins/babel'
import * as estree from 'prettier/plugins/estree'
import * as graphql from 'prettier/plugins/graphql'
import * as html from 'prettier/plugins/html'
import * as markdown from 'prettier/plugins/markdown'
import * as postcss from 'prettier/plugins/postcss'
import * as typescript from 'prettier/plugins/typescript'
import * as yaml from 'prettier/plugins/yaml'
import { format } from 'prettier/standalone'
import { errorMessage, type StoryIssue, type StoryFormatResponse } from './storyLanguageTypes'
import { storyFileExtensions, type StoryProject } from './storyProject'

const prettierOptions = {
  semi: false,
  singleQuote: true,
  tabWidth: 2,
  useTabs: false,
  trailingComma: 'all',
  printWidth: 100,
  endOfLine: 'lf',
  vueIndentScriptAndStyle: false,
  embeddedLanguageFormatting: 'auto',
  plugins: [babel, estree, graphql, html, markdown, postcss, typescript, yaml],
} satisfies Options

const lintRules = { 'no-var': 'error', 'prefer-const': 'error' } satisfies Linter.RulesRecord
const parserOptions = { project: false, projectService: false, tsconfigRootDir: '/' }
const lintConfig: Linter.Config[] = [
  {
    files: ['**/*.{js,ts,vue}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { noInlineConfig: true },
    rules: lintRules,
  },
  { files: ['**/*.ts'], languageOptions: { parser: typescriptParser, parserOptions } },
  { files: ['**/*.vue'], languageOptions: { parser: vueParser, parserOptions: { ...parserOptions, parser: typescriptParser } } },
]

const parsers = { vue: 'vue', ts: 'typescript', js: 'babel', css: 'css', json: 'json' } satisfies Record<(typeof storyFileExtensions)[number], string>
const linter = new Linter({ cwd: '/' })

function formatIssue(kind: 'ESLint' | 'Prettier', file: string, source: string, message: string, line?: number, column?: number): StoryIssue {
  if (!line || !column) return { kind, file, message }
  const lines = source.split('\n')
  const offset = lines.slice(0, line - 1).reduce((length, text) => length + text.length + 1, 0)
  const from = Math.min(source.length, offset + column - 1)
  return { kind, file, message, range: { from, to: Math.min(source.length, from + 1) } }
}

function prettierIssue(file: string, source: string, cause: unknown): StoryIssue {
  const location = typeof cause === 'object' && cause !== null && 'loc' in cause ? cause.loc : undefined
  const start = typeof location === 'object' && location !== null && 'start' in location ? location.start : undefined
  if (typeof start === 'object' && start !== null && 'line' in start && typeof start.line === 'number'
    && 'column' in start && typeof start.column === 'number') {
    return formatIssue('Prettier', file, source, errorMessage(cause), start.line, start.column)
  }
  return { kind: 'Prettier', file, message: errorMessage(cause) }
}

export async function formatStoryFiles(files: StoryProject['files']): Promise<StoryFormatResponse> {
  const formatted: [string, string][] = []
  const issues: StoryIssue[] = []

  for (const [file, source] of Object.entries(files)) {
    const extension = storyFileExtensions.find(extension => file.endsWith(`.${extension}`))
    if (!extension) continue

    let input = source
    if (extension === 'js' || extension === 'ts' || extension === 'vue') {
      const result = linter.verifyAndFix(source, lintConfig, `story.${extension}`)
      const fatal = result.messages.find(message => message.fatal)
      if (fatal) {
        issues.push(formatIssue('ESLint', file, source, fatal.message, fatal.line, fatal.column))
        continue
      }
      input = result.output
    }

    try {
      formatted.push([file, await format(input, { ...prettierOptions, parser: parsers[extension] })])
    } catch (cause) {
      // Locations from Prettier refer to its input, which can already contain ESLint edits.
      issues.push(input === source ? prettierIssue(file, source, cause) : { kind: 'Prettier', file, message: errorMessage(cause) })
    }
  }

  return issues.length ? { issues } : { files: Object.fromEntries(formatted) }
}
