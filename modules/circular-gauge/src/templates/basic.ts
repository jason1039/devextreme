import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':value': '65',
    ':scale': '{ startValue: 0, endValue: 100, tickInterval: 20 }',
    ':size': '{ height: 220 }',
  },
} satisfies StoryTemplateDefinition
