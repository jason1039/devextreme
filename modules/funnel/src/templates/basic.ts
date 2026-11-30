import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': "[{ stage: '瀏覽', count: 160 }, { stage: '加入購物車', count: 70 }, { stage: '下單', count: 25 }]",
    'argument-field': 'stage',
    'value-field': 'count',
    ':size': '{ height: 240 }',
  },
} satisfies StoryTemplateDefinition
