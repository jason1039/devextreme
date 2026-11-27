import { createTemplateProject, type StoryTemplate, type TemplateFile } from './runtime/storyCatalog'
import { defaultStoryEntry } from './runtime/storyProject'

export type StoryAttributes = Readonly<Record<string, string | true>>

export type StoryTemplateDefinition = {
  id: string
  title: string
  scriptSetup?: string
  styles?: readonly { source: string, scoped?: boolean }[]
  files?: readonly TemplateFile[]
} & (
  | { attributes?: StoryAttributes, template?: never }
  | { template: string, attributes?: never }
)

export type StoryTemplateDefinitions = readonly [StoryTemplateDefinition, ...StoryTemplateDefinition[]]

function componentMarkup(component: string, attributes: StoryAttributes = {}) {
  const props = Object.entries(attributes).map(([name, value]) => {
    if (value === true) return name
    return `${name}="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`
  })

  if (!props.length) return `  <${component} />`
  if (props.length === 1) return `  <${component} ${props[0]} />`
  return `  <${component}\n${props.map(prop => `    ${prop}`).join('\n')}\n  />`
}

export function generateStoryTemplate(definition: StoryTemplateDefinition, component: string, runtime: string): StoryTemplate {
  const { id, title, scriptSetup, attributes, template, styles = [], files = [] } = definition
  const script = [`import ${component} from '${runtime}'`, scriptSetup?.trim()].filter(Boolean).join('\n')
  const markup = template?.replace(/^\r?\n|\r?\n$/g, '') ?? componentMarkup(component, attributes)
  const blocks = [
    `<script setup lang="ts">\n${script}\n</script>`,
    `<template>\n${markup}\n</template>`,
    ...styles.map(({ source, scoped }) => `<style${scoped ? ' scoped' : ''}>\n${source.trim()}\n</style>`),
  ]
  const story = { id, title, files: [{ path: defaultStoryEntry, source: `${blocks.join('\n\n')}\n` }, ...files] }
  createTemplateProject(story)
  return story
}
