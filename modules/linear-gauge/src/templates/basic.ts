import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':value': '24',
    ':scale': '{ startValue: 0, endValue: 40, tickInterval: 10 }',
    ':size': '{ height: 100 }',
  },
} satisfies StoryTemplateDefinition
