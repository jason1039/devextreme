import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref(['文具'])`,
  attributes: {
    'v-model:value': 'value',
    ':items': "['文具', '家飾', '餐具', '食品']",
    ':search-enabled': 'true',
    ':input-attr': "{ 'aria-label': '商品分類' }",
  },
} satisfies StoryTemplateDefinition
