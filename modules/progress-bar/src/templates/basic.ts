import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':value': '65',
    ':max': '100',
  },
} satisfies StoryTemplateDefinition
