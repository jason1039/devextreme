import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':start-scale-value': '0',
    ':end-scale-value': '100',
    ':value': '67',
    ':target': '80',
    ':size': '{ width: 240, height: 44 }',
  },
} satisfies StoryTemplateDefinition
