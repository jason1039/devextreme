import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref('')`,
  attributes: {
    'v-model:value': 'value',
    placeholder: '輸入收件人姓名',
    ':show-clear-button': 'true',
    ':input-attr': "{ 'aria-label': '收件人姓名' }",
  },
} satisfies StoryTemplateDefinition
