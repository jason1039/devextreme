import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': '[4, 8, 7, 15, 13, 17, 20]',
    type: 'line',
    ':show-min-max': 'true',
    ':size': '{ width: 240, height: 65 }',
  },
} satisfies StoryTemplateDefinition
