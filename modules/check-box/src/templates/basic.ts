import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref(true)`,
  attributes: {
    'v-model:value': 'value',
    text: '訂閱到貨通知',
  },
} satisfies StoryTemplateDefinition
