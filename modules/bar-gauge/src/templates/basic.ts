import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':values': '[42, 68, 87]',
    ':start-value': '0',
    ':end-value': '100',
    ':size': '{ height: 220 }',
  },
} satisfies StoryTemplateDefinition
