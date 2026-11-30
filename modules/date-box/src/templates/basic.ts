import type { StoryAttributes, StoryTemplateDefinition, StoryTemplateDefinitions } from '@devextreme-storybook/storybook'

export const dateBoxAttributes = {
  'v-model:value': 'value',
  ':input-attr': "{ 'aria-label': 'DateBox 預覽' }",
} satisfies StoryAttributes

const sampleDate = 'new Date(2026, 10, 26)'
const sampleTime = 'new Date(2026, 10, 26, 9, 30)'

function dateBoxTemplate(id: string, title: string, initialValue: string, attributes: StoryAttributes = {}): StoryTemplateDefinition {
  return {
    id,
    title,
    scriptSetup: `import { ref } from 'vue'\n\nconst value = ref<Date | null>(${initialValue})`,
    attributes: { ...dateBoxAttributes, ...attributes },
  }
}

export const basicDateBoxTemplates = [
  dateBoxTemplate('basic', '基本範例', sampleDate, {
    type: 'date',
    ':show-clear-button': 'true',
  }),
  dateBoxTemplate('date', '日期', sampleDate),
  dateBoxTemplate('time', '時間', sampleTime, { type: 'time' }),
  dateBoxTemplate('datetime', '日期與時間', sampleTime, { type: 'datetime' }),
  dateBoxTemplate('format', '格式與遮罩', sampleDate, {
    'display-format': 'yyyy-MM-dd',
    ':use-mask-behavior': 'true',
  }),
  dateBoxTemplate('state', '欄位狀態', 'null', {
    placeholder: '選擇日期',
    ':show-clear-button': 'true',
  }),
] satisfies StoryTemplateDefinitions
