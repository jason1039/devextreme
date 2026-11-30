import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref('#2563eb')`,
  attributes: {
    'v-model:value': 'value',
    ':input-attr': "{ 'aria-label': '主色' }",
    ':edit-alpha-channel': 'true',
  },
} satisfies StoryTemplateDefinition
