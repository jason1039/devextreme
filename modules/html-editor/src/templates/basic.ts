import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref('<p><strong>會議記錄</strong></p><p>在這裡輸入內容。</p>')`,
  attributes: {
    'v-model:value': 'value',
    ':height': '220',
    ':toolbar': "{ items: ['bold', 'italic', 'separator', 'orderedList', 'bulletList'] }",
  },
} satisfies StoryTemplateDefinition
