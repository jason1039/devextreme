import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': "[{ name: '文具', value: 18 }, { name: '家飾', value: 12 }, { name: '餐具', value: 8 }]",
    'label-field': 'name',
    'value-field': 'value',
    ':size': '{ height: 210 }',
  },
} satisfies StoryTemplateDefinition
