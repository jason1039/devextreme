import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref('請在上班時間送達。')`,
  attributes: {
    'v-model:value': 'value',
    ':height': '115',
    ':max-length': '120',
    ':input-attr': "{ 'aria-label': '配送備註' }",
  },
} satisfies StoryTemplateDefinition
