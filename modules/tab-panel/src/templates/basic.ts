import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ title: '簡介', text: '商品與價格' }, { title: '出貨', text: '預計兩個工作天送達' }]",
    ':height': '125',
  },
} satisfies StoryTemplateDefinition
