import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':width': '36',
    ':height': '36',
    ':element-attr': "{ 'aria-label': '載入中' }",
  },
} satisfies StoryTemplateDefinition
