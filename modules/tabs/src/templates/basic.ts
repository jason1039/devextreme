import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ text: '全部' }, { text: '待出貨' }, { text: '已完成' }]",
    ':selected-index': '0',
  },
} satisfies StoryTemplateDefinition
