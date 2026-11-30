import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ title: '配送方式', text: '宅配約 2 個工作天' }, { title: '退貨期限', text: '到貨後 7 天內' }]",
    ':collapsible': 'true',
  },
} satisfies StoryTemplateDefinition
