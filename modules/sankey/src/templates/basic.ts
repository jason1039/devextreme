import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': "[{ from: '網站', to: '購物車', count: 12 }, { from: '門市', to: '購物車', count: 8 }, { from: '購物車', to: '結帳', count: 20 }]",
    'source-field': 'from',
    'target-field': 'to',
    'weight-field': 'count',
    ':size': '{ height: 220 }',
  },
} satisfies StoryTemplateDefinition
