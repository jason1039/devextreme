import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref(2)`,
  attributes: {
    'v-model:value': 'value',
    ':min': '1',
    ':max': '10',
    ':show-spin-buttons': 'true',
    ':input-attr': "{ 'aria-label': '數量' }",
  },
} satisfies StoryTemplateDefinition
