import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref<[Date | null, Date | null]>([new Date(2026, 10, 26), new Date(2026, 10, 30)])`,
  attributes: {
    'v-model:value': 'value',
    'start-date-label': '起始日期',
    'end-date-label': '結束日期',
  },
} satisfies StoryTemplateDefinition
