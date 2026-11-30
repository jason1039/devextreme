import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref('宅配')`,
  attributes: {
    'v-model:value': 'value',
    ':items': "['宅配', '超商取貨']",
    ':input-attr': "{ 'aria-label': '配送方式' }",
  },
} satisfies StoryTemplateDefinition
